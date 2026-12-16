package auth

import (
	"testing"
	"time"
)

func TestNormalizeIdentifier(t *testing.T) {
	cases := []struct { input, want, kind string; ok bool }{
		{" Person@Example.com ", "person@example.com", "email", true},
		{"+265991234567", "+265991234567", "phone", true},
		{"not-an-identifier", "", "", false},
		{"991234567", "", "", false},
	}
	for _, tc := range cases {
		got, kind, ok := normalize(tc.input)
		if got != tc.want || kind != tc.kind || ok != tc.ok {
			t.Fatalf("normalize(%q) = (%q, %q, %v), want (%q, %q, %v)", tc.input, got, kind, ok, tc.want, tc.kind, tc.ok)
		}
	}
}

func TestAccessTokenSignatureAndExpiry(t *testing.T) {
	secret := []byte("0123456789abcdef0123456789abcdef")
	now := time.Now().UTC()
	token, err := newAccessToken(secret, "user-id", now)
	if err != nil { t.Fatal(err) }
	id, err := parseAccessToken(secret, token, now)
	if err != nil || id != "user-id" { t.Fatalf("valid token rejected: id=%q err=%v", id, err) }
	if _, err := parseAccessToken([]byte("another-secret-012345678901234567"), token, now); err == nil {
		t.Fatal("token with wrong signing secret was accepted")
	}
	if _, err := parseAccessToken(secret, token, now.Add(accessTokenTTL+time.Second)); err == nil {
		t.Fatal("expired token was accepted")
	}
}
