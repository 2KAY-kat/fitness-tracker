package auth

import (
	"encoding/json"
	"errors"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
)

type profileResponse struct {
	DisplayName   string     `json:"display_name"`
	HeightCM      *float64   `json:"height_cm"`
	PreferredUnit string     `json:"preferred_unit"`
	CreatedAt     time.Time  `json:"created_at"`
	UpdatedAt     time.Time  `json:"updated_at"`
}

type profileInput struct {
	DisplayName   string   `json:"display_name"`
	HeightCM      *float64 `json:"height_cm"`
	PreferredUnit string   `json:"preferred_unit"`
}

type weightEntry struct {
	ID         string    `json:"id"`
	WeightKG   float64   `json:"weight_kg"`
	MeasuredAt time.Time `json:"measured_at"`
	Notes      *string   `json:"notes"`
	CreatedAt  time.Time `json:"created_at"`
	UpdatedAt  time.Time `json:"updated_at"`
}

type weightEntryInput struct {
	WeightKG   *float64   `json:"weight_kg"`
	MeasuredAt *time.Time `json:"measured_at"`
	Notes      *string    `json:"notes"`
}

type weightListResponse struct {
	Items  []weightEntry `json:"items"`
	Limit  int            `json:"limit"`
	Offset int            `json:"offset"`
	Total  int64          `json:"total"`
}

func (h *Handler) registerDataRoutes(r chiRouter) {
	r.Get("/api/v1/profile", h.protect(h.getProfile))
	r.Put("/api/v1/profile", h.protect(h.putProfile))
	r.Get("/api/v1/weight-entries", h.protect(h.listWeightEntries))
	r.Post("/api/v1/weight-entries", h.protect(h.createWeightEntry))
	r.Patch("/api/v1/weight-entries/{id}", h.protect(h.updateWeightEntry))
	r.Delete("/api/v1/weight-entries/{id}", h.protect(h.deleteWeightEntry))
}

func requestUserID(r *http.Request) string {
	id, _ := r.Context().Value(userIDKey).(string)
	return id
}

func (h *Handler) getProfile(w http.ResponseWriter, r *http.Request) {
	userID := requestUserID(r)
	_, err := h.db.Exec(r.Context(), `INSERT INTO user_profiles (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING`, userID)
	if err != nil {
		fail(w, 500, "could not load profile")
		return
	}
	var p profileResponse
	err = h.db.QueryRow(r.Context(), `SELECT display_name, height_cm, preferred_unit, created_at, updated_at FROM user_profiles WHERE user_id=$1`, userID).
		Scan(&p.DisplayName, &p.HeightCM, &p.PreferredUnit, &p.CreatedAt, &p.UpdatedAt)
	if err != nil {
		fail(w, 500, "could not load profile")
		return
	}
	write(w, 200, p)
}

func (h *Handler) putProfile(w http.ResponseWriter, r *http.Request) {
	var in profileInput
	if !decode(w, r, &in) {
		return
	}
	in.DisplayName = strings.TrimSpace(in.DisplayName)
	in.PreferredUnit = strings.ToLower(strings.TrimSpace(in.PreferredUnit))
	if len(in.DisplayName) > 80 {
		fail(w, 400, "display_name must be 80 characters or fewer")
		return
	}
	if in.PreferredUnit != "kg" && in.PreferredUnit != "lb" {
		fail(w, 400, "preferred_unit must be kg or lb")
		return
	}
	if in.HeightCM != nil && (*in.HeightCM < 50 || *in.HeightCM > 250) {
		fail(w, 400, "height_cm must be between 50 and 250")
		return
	}
	var p profileResponse
	err := h.db.QueryRow(r.Context(), `
		INSERT INTO user_profiles (user_id, display_name, height_cm, preferred_unit)
		VALUES ($1, $2, $3, $4)
		ON CONFLICT (user_id) DO UPDATE SET
			display_name=EXCLUDED.display_name,
			height_cm=EXCLUDED.height_cm,
			preferred_unit=EXCLUDED.preferred_unit,
			updated_at=NOW()
		RETURNING display_name, height_cm, preferred_unit, created_at, updated_at
	`, requestUserID(r), in.DisplayName, in.HeightCM, in.PreferredUnit).
		Scan(&p.DisplayName, &p.HeightCM, &p.PreferredUnit, &p.CreatedAt, &p.UpdatedAt)
	if err != nil {
		fail(w, 500, "could not save profile")
		return
	}
	write(w, 200, p)
}

func (h *Handler) listWeightEntries(w http.ResponseWriter, r *http.Request) {
	limit := 20
	offset := 0
	var err error
	if raw := r.URL.Query().Get("limit"); raw != "" {
		limit, err = strconv.Atoi(raw)
		if err != nil || limit < 1 || limit > 100 {
			fail(w, 400, "limit must be between 1 and 100")
			return
		}
	}
	if raw := r.URL.Query().Get("offset"); raw != "" {
		offset, err = strconv.Atoi(raw)
		if err != nil || offset < 0 {
			fail(w, 400, "offset must be zero or greater")
			return
		}
	}
	userID := requestUserID(r)
	var total int64
	if err := h.db.QueryRow(r.Context(), `SELECT COUNT(*) FROM weight_entries WHERE user_id=$1 AND deleted_at IS NULL`, userID).Scan(&total); err != nil {
		fail(w, 500, "could not load weight history")
		return
	}
	rows, err := h.db.Query(r.Context(), `
		SELECT id::text, weight_kg, measured_at, notes, created_at, updated_at
		FROM weight_entries
		WHERE user_id=$1 AND deleted_at IS NULL
		ORDER BY measured_at DESC, id DESC
		LIMIT $2 OFFSET $3
	`, userID, limit, offset)
	if err != nil {
		fail(w, 500, "could not load weight history")
		return
	}
	defer rows.Close()
	items := make([]weightEntry, 0)
	for rows.Next() {
		var item weightEntry
		if err := rows.Scan(&item.ID, &item.WeightKG, &item.MeasuredAt, &item.Notes, &item.CreatedAt, &item.UpdatedAt); err != nil {
			fail(w, 500, "could not load weight history")
			return
		}
		items = append(items, item)
	}
	if rows.Err() != nil {
		fail(w, 500, "could not load weight history")
		return
	}
	write(w, 200, weightListResponse{Items: items, Limit: limit, Offset: offset, Total: total})
}

func (h *Handler) createWeightEntry(w http.ResponseWriter, r *http.Request) {
	var in weightEntryInput
	if !decode(w, r, &in) {
		return
	}
	if in.WeightKG == nil || !validWeight(*in.WeightKG) {
		fail(w, 400, "weight_kg must be greater than 0 and no more than 500")
		return
	}
	measuredAt := time.Now().UTC()
	if in.MeasuredAt != nil {
		measuredAt = in.MeasuredAt.UTC()
	}
	if measuredAt.After(time.Now().UTC().Add(5 * time.Minute)) {
		fail(w, 400, "measured_at cannot be more than 5 minutes in the future")
		return
	}
	notes, ok := cleanNotes(in.Notes)
	if !ok {
		fail(w, 400, "notes must be 500 characters or fewer")
		return
	}
	var item weightEntry
	err := h.db.QueryRow(r.Context(), `
		INSERT INTO weight_entries (id, user_id, weight_kg, measured_at, notes)
		VALUES ($1, $2, $3, $4, $5)
		RETURNING id::text, weight_kg, measured_at, notes, created_at, updated_at
	`, uuid.New(), requestUserID(r), *in.WeightKG, measuredAt, notes).
		Scan(&item.ID, &item.WeightKG, &item.MeasuredAt, &item.Notes, &item.CreatedAt, &item.UpdatedAt)
	if err != nil {
		fail(w, 500, "could not record weight")
		return
	}
	write(w, 201, item)
}

func (h *Handler) updateWeightEntry(w http.ResponseWriter, r *http.Request) {
	id, err := uuid.Parse(chiURLParam(r, "id"))
	if err != nil {
		fail(w, 400, "invalid weight entry id")
		return
	}
	var in weightEntryInput
	if !decode(w, r, &in) {
		return
	}
	if in.WeightKG == nil && in.MeasuredAt == nil && in.Notes == nil {
		fail(w, 400, "provide at least one field to update")
		return
	}
	if in.WeightKG != nil && !validWeight(*in.WeightKG) {
		fail(w, 400, "weight_kg must be greater than 0 and no more than 500")
		return
	}
	if in.MeasuredAt != nil && in.MeasuredAt.After(time.Now().UTC().Add(5*time.Minute)) {
		fail(w, 400, "measured_at cannot be more than 5 minutes in the future")
		return
	}
	notes := (*string)(nil)
	if in.Notes != nil {
		cleaned, ok := cleanNotes(in.Notes)
		if !ok {
			fail(w, 400, "notes must be 500 characters or fewer")
			return
		}
		notes = &cleaned
	}
	var item weightEntry
	err = h.db.QueryRow(r.Context(), `
		UPDATE weight_entries SET
			weight_kg=COALESCE($3, weight_kg),
			measured_at=COALESCE($4, measured_at),
			notes=CASE WHEN $5::boolean THEN NULLIF($6, '') ELSE notes END,
			updated_at=NOW()
		WHERE id=$1 AND user_id=$2 AND deleted_at IS NULL
		RETURNING id::text, weight_kg, measured_at, notes, created_at, updated_at
	`, id, requestUserID(r), in.WeightKG, in.MeasuredAt, in.Notes != nil, notes).
		Scan(&item.ID, &item.WeightKG, &item.MeasuredAt, &item.Notes, &item.CreatedAt, &item.UpdatedAt)
	if errors.Is(err, pgx.ErrNoRows) {
		fail(w, 404, "weight entry not found")
		return
	}
	if err != nil {
		fail(w, 500, "could not update weight entry")
		return
	}
	write(w, 200, item)
}

func (h *Handler) deleteWeightEntry(w http.ResponseWriter, r *http.Request) {
	id, err := uuid.Parse(chiURLParam(r, "id"))
	if err != nil {
		fail(w, 400, "invalid weight entry id")
		return
	}
	tag, err := h.db.Exec(r.Context(), `
		UPDATE weight_entries SET deleted_at=NOW(), updated_at=NOW()
		WHERE id=$1 AND user_id=$2 AND deleted_at IS NULL
	`, id, requestUserID(r))
	if err != nil {
		fail(w, 500, "could not delete weight entry")
		return
	}
	if tag.RowsAffected() == 0 {
		fail(w, 404, "weight entry not found")
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func validWeight(value float64) bool {
	return value > 0 && value <= 500
}

func cleanNotes(value *string) (string, bool) {
	if value == nil {
		return "", true
	}
	cleaned := strings.TrimSpace(*value)
	return cleaned, len([]rune(cleaned)) <= 500
}

func chiURLParam(r *http.Request, key string) string {
	// The route parameter is provided by chi's request context.
	return chi.URLParam(r, key)
}

var _ = json.Valid
