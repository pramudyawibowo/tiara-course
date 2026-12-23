package whatsapp

import "testing"

func TestNormalizeAndValidatePhone(t *testing.T) {
	tests := []struct {
		name      string
		raw       string
		wantPhone string
		wantOK    bool
	}{
		{name: "local 08", raw: "081234567890", wantPhone: "6281234567890", wantOK: true},
		{name: "formatted 08", raw: "0812-3456-7890", wantPhone: "6281234567890", wantOK: true},
		{name: "plus 628", raw: "+62 812-9876-5432", wantPhone: "6281298765432", wantOK: true},
		{name: "plain 628", raw: "628111112222", wantPhone: "628111112222", wantOK: true},
		{name: "international E164", raw: "+14155552671", wantPhone: "14155552671", wantOK: true},
		{name: "JID", raw: "6281234567890@s.whatsapp.net", wantPhone: "6281234567890", wantOK: true},
		{name: "empty", raw: "   ", wantOK: false},
		{name: "contains letters", raw: "0812abc567890", wantOK: false},
		{name: "double zero", raw: "008123456789", wantOK: false},
		{name: "620 prefix", raw: "+6208123456789", wantOK: false},
		{name: "ID non-mobile landline", raw: "02155512345", wantOK: false},
		{name: "ID too short", raw: "081234567", wantOK: false},
		{name: "too long", raw: "08123456789012345", wantOK: false},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			got, ok := NormalizePhone(tc.raw)
			if ok != tc.wantOK {
				t.Fatalf("NormalizePhone(%q) ok = %v, want %v (got=%q)", tc.raw, ok, tc.wantOK, got)
			}
			if got != tc.wantPhone {
				t.Fatalf("NormalizePhone(%q) = %q, want %q", tc.raw, got, tc.wantPhone)
			}
			if IsValidPhone(tc.raw) != tc.wantOK {
				t.Fatalf("IsValidPhone(%q) = %v, want %v", tc.raw, !tc.wantOK, tc.wantOK)
			}
		})
	}
}
