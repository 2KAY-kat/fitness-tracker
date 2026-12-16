package httpapi

import (
	"encoding/json"
	"net/http"
	"time"

	"github.com/2KAY-kat/fitness-tracker/services/api/internal/auth"
	"github.com/go-chi/chi/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type healthResponse struct {
	Status   string `json:"status"`
	Database string `json:"database"`
	Time     string `json:"time"`
}

func NewRouter(db *pgxpool.Pool, authSecret string) http.Handler {
	r := chi.NewRouter()
	r.Get("/health", func(w http.ResponseWriter, req *http.Request) {
		databaseStatus := "not_configured"
		status := "degraded"
		statusCode := http.StatusServiceUnavailable
		if db != nil {
			if err := db.Ping(req.Context()); err != nil {
				databaseStatus = "unavailable"
			} else {
				databaseStatus = "connected"
				status = "ok"
				statusCode = http.StatusOK
			}
		}
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(statusCode)
		_ = json.NewEncoder(w).Encode(healthResponse{Status: status, Database: databaseStatus, Time: time.Now().UTC().Format(time.RFC3339)})
	})
	auth.NewHandler(db, authSecret).RegisterRoutes(r)
	return r
}
