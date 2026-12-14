package config

import "os"

type Config struct {
	Address     string
	DatabaseURL string
}

func Load() Config {
	return Config{
		Address:     env("API_ADDRESS", ":8080"),
		DatabaseURL: env("DATABASE_URL", ""),
	}
}

func env(key, fallback string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return fallback
}
