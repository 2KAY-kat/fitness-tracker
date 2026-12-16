package auth

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"regexp"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Handler struct { db *pgxpool.Pool; secret []byte }
type account struct {
	ID string `json:"id"`
	Email *string `json:"email"`
	Phone *string `json:"phone"`
	EmailVerified bool `json:"email_verified"`
	PhoneVerified bool `json:"phone_verified"`
	CreatedAt time.Time `json:"created_at"`
}
type credentials struct { Identifier string `json:"identifier"`; Password string `json:"password"` }
type refreshInput struct { RefreshToken string `json:"refresh_token"` }
type tokens struct {
	AccessToken string `json:"access_token"`
	RefreshToken string `json:"refresh_token"`
	TokenType string `json:"token_type"`
	ExpiresIn int64 `json:"expires_in"`
	User account `json:"user"`
}

func NewHandler(db *pgxpool.Pool, secret string) *Handler { return &Handler{db:db,secret:[]byte(secret)} }

func (h *Handler) RegisterRoutes(r chiRouter) {
	r.Post("/api/v1/auth/register",h.register)
	r.Post("/api/v1/auth/login",h.login)
	r.Post("/api/v1/auth/refresh",h.refresh)
	r.Post("/api/v1/auth/logout",h.logout)
	r.Get("/api/v1/me",h.protect(h.me))
	h.registerDataRoutes(r)
}
type chiRouter interface {
	Post(string, http.HandlerFunc)
	Get(string, http.HandlerFunc)
	Put(string, http.HandlerFunc)
	Patch(string, http.HandlerFunc)
	Delete(string, http.HandlerFunc)
}

func (h *Handler) register(w http.ResponseWriter,r *http.Request) {
	var in credentials
	if !decode(w,r,&in) { return }
	identifier,kind,ok:=normalize(in.Identifier)
	if !ok { fail(w,400,"identifier must be a valid email or international phone number"); return }
	if len(in.Password)<12 || len(in.Password)>128 { fail(w,400,"password must be between 12 and 128 characters"); return }
	if !h.ready(w) { return }
	hash,err:=HashPassword(in.Password)
	if err!=nil { fail(w,500,"could not create account"); return }
	var email,phone any
	if kind=="email" { email=identifier } else { phone=identifier }
	var a account
	err=h.db.QueryRow(r.Context(),"INSERT INTO users (id,email,phone,password_hash) VALUES ($1,$2,$3,$4) RETURNING id::text,email,phone,email_verified_at IS NOT NULL,phone_verified_at IS NOT NULL,created_at",uuid.New(),email,phone,hash).
		Scan(&a.ID,&a.Email,&a.Phone,&a.EmailVerified,&a.PhoneVerified,&a.CreatedAt)
	if unique(err) { fail(w,409,"an account already exists for that identifier"); return }
	if err!=nil { fail(w,500,"could not create account"); return }
	h.issue(w,r.Context(),a)
}

func (h *Handler) login(w http.ResponseWriter,r *http.Request) {
	var in credentials
	if !decode(w,r,&in) { return }
	identifier,_,ok:=normalize(in.Identifier)
	if !ok || in.Password=="" { fail(w,401,"invalid identifier or password"); return }
	if !h.ready(w) { return }
	var a account
	var passwordHash string
	err:=h.db.QueryRow(r.Context(),"SELECT id::text,email,phone,email_verified_at IS NOT NULL,phone_verified_at IS NOT NULL,created_at,password_hash FROM users WHERE lower(email)=lower($1) OR phone=$1 LIMIT 1",identifier).
		Scan(&a.ID,&a.Email,&a.Phone,&a.EmailVerified,&a.PhoneVerified,&a.CreatedAt,&passwordHash)
	if err!=nil || !VerifyPassword(passwordHash,in.Password) { fail(w,401,"invalid identifier or password"); return }
	h.issue(w,r.Context(),a)
}

func (h *Handler) issue(w http.ResponseWriter,ctx context.Context,a account) {
	refresh,hash,err:=newRefreshToken()
	if err!=nil { fail(w,500,"could not create session"); return }
	_,err=h.db.Exec(ctx,"INSERT INTO refresh_tokens (token_hash,user_id,expires_at) VALUES ($1,$2,$3)",hash,a.ID,time.Now().UTC().Add(refreshTokenTTL))
	if err!=nil { fail(w,500,"could not create session"); return }
	access,err:=newAccessToken(h.secret,a.ID,time.Now().UTC())
	if err!=nil { fail(w,500,"could not create session"); return }
	write(w,200,tokens{AccessToken:access,RefreshToken:refresh,TokenType:"Bearer",ExpiresIn:int64(accessTokenTTL.Seconds()),User:a})
}

func (h *Handler) refresh(w http.ResponseWriter,r *http.Request) {
	var in refreshInput
	if !decode(w,r,&in) { return }
	if in.RefreshToken=="" { fail(w,401,"invalid refresh token"); return }
	if !h.ready(w) { return }
	newToken,newHash,err:=newRefreshToken()
	if err!=nil { fail(w,500,"could not refresh session"); return }
	tx,err:=h.db.Begin(r.Context())
	if err!=nil { fail(w,500,"could not refresh session"); return }
	defer tx.Rollback(r.Context())
	var a account
	oldHash:=hashRefreshToken(in.RefreshToken)
	err=tx.QueryRow(r.Context(),"SELECT u.id::text,u.email,u.phone,u.email_verified_at IS NOT NULL,u.phone_verified_at IS NOT NULL,u.created_at FROM refresh_tokens t JOIN users u ON u.id=t.user_id WHERE t.token_hash=$1 AND t.revoked_at IS NULL AND t.expires_at>NOW() FOR UPDATE OF t",oldHash).
		Scan(&a.ID,&a.Email,&a.Phone,&a.EmailVerified,&a.PhoneVerified,&a.CreatedAt)
	if err!=nil { fail(w,401,"invalid refresh token"); return }
	_,err=tx.Exec(r.Context(),"UPDATE refresh_tokens SET revoked_at=NOW() WHERE token_hash=$1",oldHash)
	if err==nil { _,err=tx.Exec(r.Context(),"INSERT INTO refresh_tokens(token_hash,user_id,expires_at) VALUES($1,$2,$3)",newHash,a.ID,time.Now().UTC().Add(refreshTokenTTL)) }
	if err!=nil { fail(w,500,"could not refresh session"); return }
	if err=tx.Commit(r.Context()); err!=nil { fail(w,500,"could not refresh session"); return }
	access,err:=newAccessToken(h.secret,a.ID,time.Now().UTC())
	if err!=nil { fail(w,500,"could not refresh session"); return }
	write(w,200,tokens{AccessToken:access,RefreshToken:newToken,TokenType:"Bearer",ExpiresIn:int64(accessTokenTTL.Seconds()),User:a})
}

func (h *Handler) logout(w http.ResponseWriter,r *http.Request) {
	var in refreshInput
	if !decode(w,r,&in) { return }
	if in.RefreshToken!="" && h.db!=nil { _,_=h.db.Exec(r.Context(),"UPDATE refresh_tokens SET revoked_at=NOW() WHERE token_hash=$1 AND revoked_at IS NULL",hashRefreshToken(in.RefreshToken)) }
	w.WriteHeader(http.StatusNoContent)
}

type contextKey string
const userIDKey contextKey="user_id"
func (h *Handler) protect(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter,r *http.Request) {
		if !h.ready(w) { return }
		header:=strings.TrimSpace(r.Header.Get("Authorization"))
		if !strings.HasPrefix(header,"Bearer ") { fail(w,401,"missing bearer token"); return }
		id,err:=parseAccessToken(h.secret,strings.TrimSpace(strings.TrimPrefix(header,"Bearer ")),time.Now())
		if err!=nil { fail(w,401,"invalid or expired access token"); return }
		next(w,r.WithContext(context.WithValue(r.Context(),userIDKey,id)))
	}
}
func (h *Handler) me(w http.ResponseWriter,r *http.Request) {
	id,_:=r.Context().Value(userIDKey).(string)
	var a account
	err:=h.db.QueryRow(r.Context(),"SELECT id::text,email,phone,email_verified_at IS NOT NULL,phone_verified_at IS NOT NULL,created_at FROM users WHERE id=$1",id).
		Scan(&a.ID,&a.Email,&a.Phone,&a.EmailVerified,&a.PhoneVerified,&a.CreatedAt)
	if errors.Is(err,pgx.ErrNoRows) { fail(w,404,"account not found"); return }
	if err!=nil { fail(w,500,"could not load account"); return }
	write(w,200,a)
}

func (h *Handler) ready(w http.ResponseWriter) bool {
	if h.db==nil { fail(w,503,"database is unavailable"); return false }
	if len(h.secret)<32 { fail(w,503,"AUTH_TOKEN_SECRET must contain at least 32 characters"); return false }
	return true
}

var emailRE=regexp.MustCompile(`^[^\s@]+@[^\s@]+\.[^\s@]+$`)
var phoneRE=regexp.MustCompile(`^\+[1-9][0-9]{7,14}$`)
func normalize(raw string)(string,string,bool) {
	v:=strings.TrimSpace(raw)
	if emailRE.MatchString(v) { return strings.ToLower(v),"email",true }
	if phoneRE.MatchString(v) { return v,"phone",true }
	return "","",false
}
func decode(w http.ResponseWriter,r *http.Request,v any) bool {
	r.Body=http.MaxBytesReader(w,r.Body,16*1024)
	d:=json.NewDecoder(r.Body); d.DisallowUnknownFields()
	if err:=d.Decode(v); err!=nil { fail(w,400,"invalid JSON request"); return false }
	return true
}
func write(w http.ResponseWriter,status int,v any) { w.Header().Set("Content-Type","application/json"); w.WriteHeader(status); _=json.NewEncoder(w).Encode(v) }
func fail(w http.ResponseWriter,status int,message string) { write(w,status,map[string]string{"error":message}) }
func unique(err error) bool { var e *pgconn.PgError; return errors.As(err,&e) && e.Code=="23505" }
