package aitests

import (
	"strings"

	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/ai"
	"app/models"
	"app/services"
)

type TestChatForm struct {
	Message string `json:"message"`
}

func (f *TestChatForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Message, rule.Required, rule.Max(ai.MaxMessageLength)),
	)
}

func Store(r *web.Request) *web.Response {
	form, err := r.Validate[TestChatForm]()
	if err != nil {
		return web.Fail(err)
	}

	svc := services.From(r)
	sanitized := ai.SanitizeUserInput(form.Message)
	result := svc.AI.Chat(r, svc.MCP, nil, sanitized)

	entry := models.AiChatLog{
		SessionID:      "admin-test",
		UserMessage:    sanitized,
		AssistantReply: result.Reply,
		Status:         result.Status,
		LatencyMS:      result.LatencyMS,
	}
	if ipHash := ai.HashClientIP(r.IP()); ipHash != "" {
		entry.IPHash = &ipHash
	}
	if result.Provider != "" {
		entry.Provider = &result.Provider
	}
	if result.Model != "" {
		entry.Model = &result.Model
	}
	if len(result.ToolsUsed) > 0 {
		tools := strings.Join(result.ToolsUsed, ",")
		entry.ToolsUsed = &tools
	}
	if result.Error != "" {
		errText := result.Error
		entry.ErrorMessage = &errText
	}
	_ = model.Create(r, &entry)

	inertia.Flash(r, "aiTestResult", map[string]any{
		"prompt":     sanitized,
		"reply":      result.Reply,
		"provider":   result.Provider,
		"model":      result.Model,
		"tools_used": result.ToolsUsed,
		"sources":    result.Sources,
		"status":     result.Status,
		"blocked":    result.Blocked,
		"fallback":   result.Fallback,
		"latency_ms": result.LatencyMS,
		"error":      result.Error,
	})

	switch result.Status {
	case models.AiChatStatusFailed:
		inertia.Flash(r, "error", "Uji AI gagal menghubungi endpoint: "+result.Error)
	case models.AiChatStatusBlocked:
		inertia.Flash(r, "toast", "Guardrail keamanan memblokir/menyaring prompt uji sesuai aturan.")
	case models.AiChatStatusFallback:
		inertia.Flash(r, "toast", "Uji AI dijawab menggunakan mode fallback.")
	default:
		inertia.Flash(r, "toast", "Uji AI selesai melalui "+result.Provider+" ("+result.Model+").")
	}

	return web.Back()
}
