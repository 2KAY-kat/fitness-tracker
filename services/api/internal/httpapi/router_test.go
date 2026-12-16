package httpapi

import (
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestHealthWithoutDatabaseIsUnavailable(t *testing.T) {
	handler := NewRouter(nil, "")
	req := httptest.NewRequest(http.MethodGet, "/health", nil)
	res := httptest.NewRecorder()
	handler.ServeHTTP(res, req)
	if res.Code != http.StatusServiceUnavailable {
		t.Fatalf("expected status %d, got %d", http.StatusServiceUnavailable, res.Code)
	}
	if got := res.Header().Get("Content-Type"); got != "application/json" {
		t.Fatalf("expected application/json content type, got %q", got)
	}
}
