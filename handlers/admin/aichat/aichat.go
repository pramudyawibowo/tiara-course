package aichat

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"net/http"
	"strings"

	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/ai"
	"app/jobs"
	"app/models"
	"app/services"
)

type AdminChatForm struct {
	SessionID string           `json:"session_id"`
	Message   string           `json:"message"`
	History   []ai.ChatMessage `json:"history"`
}

func (f *AdminChatForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.SessionID, rule.Max(80)),
		rule.Field(&f.Message, rule.Required, rule.Max(ai.MaxMessageLength)),
	)
}

func Store(r *web.Request) *web.Response {
	admin := models.CurrentUser(r)
	if admin == nil || !admin.IsAdmin() {
		return web.Abort(http.StatusForbidden)
	}

	form, err := r.Validate[AdminChatForm]()
	if err != nil {
		return web.Fail(err)
	}

	sessionID := strings.TrimSpace(form.SessionID)
	if sessionID == "" {
		sessionID = generateAdminSessionID()
	}
	if !strings.HasPrefix(sessionID, "admin-") {
		sessionID = "admin-" + sessionID
	}

	sanitized := ai.SanitizeUserInput(form.Message)
	callbacks := ai.AdminCallbacks{
		QueueWhatsApp: func(ctx context.Context, phone, recipientName, eventType, message string) error {
			return jobs.QueueWhatsApp(ctx, phone, recipientName, eventType, message, "")
		},
		QueueStudentWhatsApp: jobs.QueueStudentWhatsApp,
	}
	result := services.From(r).AI.AdminChat(r, admin.Name, callbacks, form.History, sanitized)

	entry := models.AiChatLog{
		SessionID:      sessionID,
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

	return web.JSON(map[string]any{
		"session_id":        sessionID,
		"reply":             result.Reply,
		"sources":           result.Sources,
		"actions_performed": result.ActionsPerformed,
		"mutated":           result.Mutated,
		"fallback":          result.Fallback,
		"latency_ms":        result.LatencyMS,
	})
}

func generateAdminSessionID() string {
	var b [6]byte
	if _, err := rand.Read(b[:]); err != nil {
		return "admin-copilot"
	}
	return "admin-copilot-" + hex.EncodeToString(b[:])
}
