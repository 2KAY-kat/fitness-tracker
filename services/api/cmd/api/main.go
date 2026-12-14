package main

import (
	"context"
	"errors"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/2KAY-kat/fitness-tracker/services/api/internal/config"
	"github.com/2KAY-kat/fitness-tracker/services/api/internal/database"
	"github.com/2KAY-kat/fitness-tracker/services/api/internal/httpapi"
	"github.com/joho/godotenv"
)

func main() {
	if err := godotenv.Load(); err != nil {
		log.Println("No .env file found; using environment variables")
	}

	cfg := config.Load()
	if len(cfg.AuthTokenSecret) < 32 {
		log.Printf("AUTH_TOKEN_SECRET is missing or shorter than 32 characters; authentication routes will be unavailable")
	}

	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	db, err := database.Connect(ctx, cfg.DatabaseURL)
	if err != nil {
		log.Printf("database connection unavailable; starting in degraded mode: %v", err)
	} else {
		defer db.Close()
	}

	handler := httpapi.NewRouter(db, cfg.AuthTokenSecret)
	server := &http.Server{Addr: cfg.Address, Handler: handler, ReadHeaderTimeout: 5 * time.Second}

	go func() {
		log.Printf("WeightLess API listening on %s", cfg.Address)
		if err := server.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			log.Fatalf("server failed: %v", err)
		}
	}()

	<-ctx.Done()
	shutdownCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	if err := server.Shutdown(shutdownCtx); err != nil {
		log.Printf("server shutdown error: %v", err)
	}
}
