package models

import "time"

const (
	WhatsAppDirectionOutbound = "outbound"
	WhatsAppDirectionInbound  = "inbound"

	WhatsAppStatusQueued   = "queued"
	WhatsAppStatusSent     = "sent"
	WhatsAppStatusFailed   = "failed"
	WhatsAppStatusSkipped  = "skipped"
	WhatsAppStatusReceived = "received"
)

type WhatsappLog struct {
	ID                int64     `json:"id"`
	Direction         string    `json:"direction" db:",default"`
	Phone             string    `json:"phone"`
	RecipientName     *string   `json:"recipient_name"`
	EventType         string    `json:"event_type"`
	Message           string    `json:"message"`
	Status            string    `json:"status" db:",default"`
	ProviderMessageID *string   `json:"provider_message_id"`
	ErrorMessage      *string   `json:"error_message"`
	CreatedAt         time.Time `json:"created_at"`
	UpdatedAt         time.Time `json:"updated_at"`
}
