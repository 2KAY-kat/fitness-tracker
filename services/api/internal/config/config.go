package config

import "os"

type Config struct {
	Address         string
	DatabaseURL     string
	AuthTokenSecret string
}

func Load() Config {
	return Config{
		Address:         env("API_ADDRESS", ":8080"),
		DatabaseURL:     env("DATABASE_URL", ""),
		AuthTokenSecret: env("AUTH_TOKEN_SECRET", ""),
	}
}

func env(key, fallback string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return fallback
}
