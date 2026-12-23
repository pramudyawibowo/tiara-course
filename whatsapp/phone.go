package whatsapp

import (
	"strings"
)

// NormalizePhone strips formatting characters and converts Indonesian local
// numbers (08...) into international digits (628...) expected by GOWA.
func NormalizePhone(raw string) (string, bool) {
	cleaned := strings.TrimSpace(raw)
	if cleaned == "" {
		return "", false
	}

	isJID := strings.Contains(cleaned, "@")
	if at := strings.IndexByte(cleaned, '@'); at >= 0 {
		cleaned = cleaned[:at]
	}
	if colon := strings.IndexByte(cleaned, ':'); colon >= 0 {
		cleaned = cleaned[:colon]
	}

	if !isJID {
		for idx, r := range cleaned {
			switch {
			case r >= '0' && r <= '9':
			case r == '+' && idx == 0:
			case r == ' ' || r == '-' || r == '(' || r == ')' || r == '.':
			default:
				return "", false
			}
		}
	}

	var digits strings.Builder
	digits.Grow(len(cleaned))
	for _, r := range cleaned {
		if r >= '0' && r <= '9' {
			digits.WriteRune(r)
		}
	}

	num := digits.String()
	if num == "" || strings.HasPrefix(num, "00") {
		return "", false
	}

	if strings.HasPrefix(num, "0") {
		num = "62" + num[1:]
	}

	if strings.HasPrefix(num, "62") {
		if !strings.HasPrefix(num, "628") || len(num) < 11 || len(num) > 15 {
			return "", false
		}
		return num, true
	}

	if len(num) < 10 || len(num) > 15 {
		return "", false
	}

	return num, true
}

func IsValidPhone(raw string) bool {
	_, ok := NormalizePhone(raw)
	return ok
}

// ToJID formats a normalized phone number (or existing JID) into a WhatsApp JID
// accepted by GOWA's /send/message endpoint.
func ToJID(phone string) string {
	trimmed := strings.TrimSpace(phone)
	if strings.Contains(trimmed, "@") {
		return trimmed
	}
	if normalized, ok := NormalizePhone(trimmed); ok {
		return normalized + "@s.whatsapp.net"
	}
	return trimmed
}

func ExtractPhoneFromJID(jid string) (string, bool) {
	return NormalizePhone(jid)
}
