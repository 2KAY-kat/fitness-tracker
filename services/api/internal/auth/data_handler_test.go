package auth

import "testing"

func TestValidWeight(t *testing.T) {
	cases := []struct {
		value float64
		want  bool
	}{
		{0, false},
		{-1, false},
		{0.1, true},
		{72.45, true},
		{500, true},
		{500.01, false},
	}
	for _, tc := range cases {
		if got := validWeight(tc.value); got != tc.want {
			t.Errorf("validWeight(%v) = %v, want %v", tc.value, got, tc.want)
		}
	}
}

func TestCleanNotes(t *testing.T) {
	empty := "   "
	if got, ok := cleanNotes(&empty); !ok || got != "" {
		t.Fatalf("cleanNotes(empty) = (%q, %v)", got, ok)
	}
	long := string(make([]rune, 501))
	if _, ok := cleanNotes(&long); ok {
		t.Fatal("expected notes longer than 500 characters to be rejected")
	}
	if got, ok := cleanNotes(nil); !ok || got != "" {
		t.Fatalf("cleanNotes(nil) = (%q, %v)", got, ok)
	}
}
