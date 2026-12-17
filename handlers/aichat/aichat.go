package aichat

import (
	"crypto/rand"
	"encoding/hex"
	"net/http"
	"strings"

	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/ai"
	"app/models"
	"app/services"
)

type ChatForm struct {
	SessionID string           `json:"session_id"`
	Message   string           `json:"message"`
	History   []ai.ChatMessage `json:"history"`
}

func (f *ChatForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.SessionID, rule.Max(80)),
		rule.Field(&f.Message, rule.Required, rule.Max(ai.MaxMessageLength)),
	)
}

func Store(r *web.Request) *web.Response {
	svc := services.From(r)
	if !svc.AI.IsEnabled() {
		return web.JSON(map[string]any{
			"error": "Layanan live chat AI sedang dinonaktifkan sementara.",
		}).WithStatus(http.StatusServiceUnavailable)
	}

	form, err := r.Validate[ChatForm]()
	if err != nil {
		return web.Fail(err)
	}

	sessionID := strings.TrimSpace(form.SessionID)
	if sessionID == "" {
		sessionID = generateSessionID()
	}

	sanitizedMessage := ai.SanitizeUserInput(form.Message)
	result := svc.AI.Chat(r, svc.MCP, form.History, sanitizedMessage)

	logEntry := models.AiChatLog{
		SessionID:      sessionID,
		UserMessage:    sanitizedMessage,
		AssistantReply: result.Reply,
		Status:         result.Status,
		LatencyMS:      result.LatencyMS,
	}
	if ipHash := ai.HashClientIP(r.IP()); ipHash != "" {
		logEntry.IPHash = &ipHash
	}
	if result.Provider != "" {
		logEntry.Provider = &result.Provider
	}
	if result.Model != "" {
		logEntry.Model = &result.Model
	}
	if len(result.ToolsUsed) > 0 {
		tools := strings.Join(result.ToolsUsed, ",")
		logEntry.ToolsUsed = &tools
	}
	if result.Error != "" {
		errText := result.Error
		logEntry.ErrorMessage = &errText
	}
	_ = model.Create(r, &logEntry)

	return web.JSON(map[string]any{
		"session_id": sessionID,
		"reply":      result.Reply,
		"sources":    result.Sources,
		"blocked":    result.Blocked,
		"fallback":   result.Fallback,
		"latency_ms": result.LatencyMS,
	})
}

func generateSessionID() string {
	var b [8]byte
	if _, err := rand.Read(b[:]); err != nil {
		return "web-chat"
	}
	return "chat-" + hex.EncodeToString(b[:])
}
