package auth

import (
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"errors"
	"strings"
	"time"
)

const accessTokenTTL = 15 * time.Minute
const refreshTokenTTL = 30 * 24 * time.Hour

type accessClaims struct {
	Subject string `json:"sub"`
	Issued int64 `json:"iat"`
	Expires int64 `json:"exp"`
}

func newAccessToken(secret []byte, userID string, now time.Time) (string, error) {
	header, _ := json.Marshal(map[string]string{"alg":"HS256","typ":"JWT"})
	claims, err := json.Marshal(accessClaims{Subject:userID, Issued:now.Unix(), Expires:now.Add(accessTokenTTL).Unix()})
	if err != nil { return "", err }
	enc := base64.RawURLEncoding
	unsigned := enc.EncodeToString(header)+"."+enc.EncodeToString(claims)
	mac := hmac.New(sha256.New, secret)
	_, _ = mac.Write([]byte(unsigned))
	return unsigned+"."+enc.EncodeToString(mac.Sum(nil)), nil
}

func parseAccessToken(secret []byte, token string, now time.Time) (string, error) {
	parts := strings.Split(token, ".")
	if len(parts)!=3 { return "", errors.New("invalid access token") }
	unsigned := parts[0]+"."+parts[1]
	mac := hmac.New(sha256.New, secret)
	_, _ = mac.Write([]byte(unsigned))
	signature, err := base64.RawURLEncoding.DecodeString(parts[2])
	if err!=nil || !hmac.Equal(signature,mac.Sum(nil)) { return "", errors.New("invalid access token") }
	headerJSON, headerErr := base64.RawURLEncoding.DecodeString(parts[0])
	if headerErr != nil { return "", errors.New("invalid access token") }
	var header struct { Algorithm string `json:"alg"`; Type string `json:"typ"` }
	if json.Unmarshal(headerJSON, &header) != nil || header.Algorithm != "HS256" || header.Type != "JWT" { return "", errors.New("invalid access token") }
	payload, err := base64.RawURLEncoding.DecodeString(parts[1])
	if err!=nil { return "", errors.New("invalid access token") }
	var claims accessClaims
	if err=json.Unmarshal(payload,&claims); err!=nil || claims.Subject=="" || claims.Expires<=now.Unix() { return "", errors.New("expired or invalid access token") }
	return claims.Subject,nil
}

func newRefreshToken() (string, []byte, error) {
	raw:=make([]byte,32)
	if _,err:=rand.Read(raw); err!=nil { return "",nil,err }
	token:=base64.RawURLEncoding.EncodeToString(raw)
	sum:=sha256.Sum256([]byte(token))
	return token,sum[:],nil
}

func hashRefreshToken(token string) []byte {
	sum:=sha256.Sum256([]byte(token))
	return sum[:]
}
