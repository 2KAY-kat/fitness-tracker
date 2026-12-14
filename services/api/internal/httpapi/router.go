package httpapi

import (
	"encoding/json"
	"net/http"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type healthResponse struct {
	Status   string `json:"status"`
	Database string `json:"database"`
	Time     string `json:"time"`
}

func NewRouter(db *pgxpool.Pool) http.Handler {
	r := chi.NewRouter()
	r.Get("/health", func(w http.ResponseWriter, req *http.Request) {
		databaseStatus := "not_configured"
		statusCode := http.StatusOK

		if db != nil {
			if err := db.Ping(req.Context()); err != nil {
				databaseStatus = "unavailable"
				statusCode = http.StatusServiceUnavailable
			} else {
				databaseStatus = "connected"
			}
		}

		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(statusCode)
		_ = json.NewEncoder(w).Encode(healthResponse{
			Status:   map[bool]string{true: "ok", false: "degraded"}[statusCode == http.StatusOK],
			Database: databaseStatus,
			Time:     time.Now().UTC().Format(time.RFC3339),
		})
	})
	return r
}
