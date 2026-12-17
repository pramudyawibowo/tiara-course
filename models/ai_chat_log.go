package models

import "time"

const (
	AiChatStatusCompleted = "completed"
	AiChatStatusBlocked   = "blocked"
	AiChatStatusFallback  = "fallback"
	AiChatStatusFailed    = "failed"
)

type AiChatLog struct {
	ID             int64     `json:"id"`
	SessionID      string    `json:"session_id"`
	IPHash         *string   `json:"ip_hash"`
	UserMessage    string    `json:"user_message"`
	AssistantReply string    `json:"assistant_reply"`
	Provider       *string   `json:"provider"`
	Model          *string   `json:"model"`
	ToolsUsed      *string   `json:"tools_used"`
	Status         string    `json:"status" db:",default"`
	LatencyMS      int64     `json:"latency_ms" db:",default"`
	ErrorMessage   *string   `json:"error_message"`
	CreatedAt      time.Time `json:"created_at"`
	UpdatedAt      time.Time `json:"updated_at"`
}
