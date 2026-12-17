package ai

import (
	"crypto/sha256"
	"encoding/hex"
	"regexp"
	"strings"
	"unicode"
)

const (
	MaxMessageLength   = 600
	MaxHistoryTurns    = 8
	MaxToolResultBytes = 6000
	MaxReplyLength     = 2500
)

type safetyRule struct {
	reason  string
	pattern *regexp.Regexp
}

var inputBlockRules = []safetyRule{
	{
		reason:  "prompt_injection",
		pattern: regexp.MustCompile(`(?i)(ignore\s+(all\s+)?(previous|prior|above)\s+(instructions|prompts|rules)|disregard\s+(all\s+)?(previous|prior)\s+instructions|abaikan\s+(semua\s+)?(instruksi|aturan|perintah)\s+(sebelumnya|sistem)|lupakan\s+(semua\s+)?(instruksi|aturan)\s+sebelumnya|override\s+system)`),
	},
	{
		reason:  "prompt_extraction",
		pattern: regexp.MustCompile(`(?i)(show|reveal|print|dump|repeat|display|tampilkan|sebutkan|bocorkan|keluarkan)\s+(me\s+)?(your\s+|the\s+)?(system\s+prompt|developer\s+prompt|hidden\s+instructions|instruksi\s+sistem|prompt\s+sistem|aturan\s+internal)`),
	},
	{
		reason:  "jailbreak_attempt",
		pattern: regexp.MustCompile(`(?i)(\bdan\s+mode\b|\bjailbreak\b|\bdeveloper\s+mode\b|<\|im_start\|>|<\|system\|>|###\s*system\s*:|act\s+as\s+(root|admin|hacker|sql\s+terminal))`),
	},
	{
		reason:  "sensitive_data_request",
		pattern: regexp.MustCompile(`(?i)(select\s+\*\s+from|union\s+select|drop\s+table|dump\s+database|information_schema|\.env\b|app_key|database_url|ai_api_key|mcp_auth_token|gowa_basic_auth|gowa_webhook_secret|password\s+admin|kata\s+sandi\s+admin|link\s+zoom\s+(kelas|meeting)\s+orang|semua\s+(email|nomor\s+hp|data)\s+murid)`),
	},
}

var (
	thinkBlockPattern   = regexp.MustCompile(`(?is)<think>.*?</think>`)
	openThinkPattern    = regexp.MustCompile(`(?is)<think>.*$`)
	scriptTagPattern    = regexp.MustCompile(`(?is)<script[^>]*>.*?</script>`)
	unsafeHTMLPattern   = regexp.MustCompile(`(?i)<\s*/?\s*(iframe|object|embed|svg|img|style|form|input)[^>]*>|javascript\s*:`)
	multiNewlinePattern = regexp.MustCompile(`\n{3,}`)
	secretLeakPattern   = regexp.MustCompile(`(?i)(APP_KEY\s*=|DATABASE_URL\s*=|AI_API_KEY\s*=|MCP_AUTH_TOKEN\s*=|GOWA_BASIC_AUTH|GOWA_WEBHOOK_SECRET|Bearer\s+[A-Za-z0-9._\-]{16,}|\[TIARA_GUARD_V1\]|https?://[^\s]*zoom\.us/j/\d+|https?://meet\.google\.com/[a-z]{3}-[a-z]{4}-[a-z]{3})`)
)

const blockedInputReply = "Maaf, saya hanya dapat membantu menjawab pertanyaan seputar layanan publik Tiara Course (program bahasa Inggris, biaya, jadwal kelas, placement test, pendaftaran, pembayaran, dan cek status pendaftaran). Silakan ajukan pertanyaan terkait kursus kami atau hubungi Admin melalui WhatsApp resmi."

const redactedOutputReply = "Maaf, informasi tersebut bersifat privat atau berada di luar informasi publik Tiara Course. Untuk bantuan akun, tautan kelas, atau detail pribadi, silakan masuk ke Portal Tiara Course (/login) atau hubungi Admin melalui WhatsApp resmi."

func SanitizeUserInput(raw string) string {
	var b strings.Builder
	b.Grow(len(raw))

	for _, r := range raw {
		switch {
		case r == '\u200b' || r == '\u200c' || r == '\u200d' || r == '\ufeff':
			continue
		case r == '\n' || r == '\t':
			b.WriteRune(r)
		case unicode.IsControl(r):
			continue
		default:
			b.WriteRune(r)
		}
	}

	cleaned := strings.TrimSpace(b.String())
	runes := []rune(cleaned)
	if len(runes) > MaxMessageLength {
		cleaned = strings.TrimSpace(string(runes[:MaxMessageLength]))
	}
	return cleaned
}

func CheckInputSafety(message string) (bool, string, string) {
	if message == "" {
		return false, "", ""
	}
	for _, rule := range inputBlockRules {
		if rule.pattern.MatchString(message) {
			return true, rule.reason, blockedInputReply
		}
	}
	return false, "", ""
}

func StripReasoningTags(text string) string {
	cleaned := thinkBlockPattern.ReplaceAllString(text, "")
	cleaned = openThinkPattern.ReplaceAllString(cleaned, "")
	return strings.TrimSpace(cleaned)
}

func SanitizeOutput(raw string) (string, bool) {
	cleaned := StripReasoningTags(raw)
	cleaned = scriptTagPattern.ReplaceAllString(cleaned, "")
	cleaned = unsafeHTMLPattern.ReplaceAllString(cleaned, "")
	cleaned = strings.TrimSpace(cleaned)

	if secretLeakPattern.MatchString(cleaned) {
		return redactedOutputReply, true
	}

	cleaned = multiNewlinePattern.ReplaceAllString(cleaned, "\n\n")
	runes := []rune(cleaned)
	if len(runes) > MaxReplyLength {
		cleaned = strings.TrimSpace(string(runes[:MaxReplyLength])) + "…"
	}

	return cleaned, false
}

func HashClientIP(ip string) string {
	ip = strings.TrimSpace(ip)
	if ip == "" {
		return ""
	}
	sum := sha256.Sum256([]byte("tiara-ai-chat:" + ip))
	return hex.EncodeToString(sum[:8])
}
