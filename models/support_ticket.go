package models

import (
	"context"
	"time"

	"go.laravel.com/auth"
)

const (
	TicketTypeSupport  = "support"
	TicketTypeFeedback = "feedback"

	TicketCategoryBug             = "bug"
	TicketCategoryFeature         = "feature"
	TicketCategoryScheduleBilling = "schedule_billing"
	TicketCategoryAccount         = "account"
	TicketCategoryGeneral         = "general"

	TicketPriorityLow    = "low"
	TicketPriorityNormal = "normal"
	TicketPriorityHigh   = "high"

	TicketStatusOpen       = "open"
	TicketStatusInProgress = "in_progress"
	TicketStatusResolved   = "resolved"
	TicketStatusClosed     = "closed"
)

type SupportTicket struct {
	ID          int64      `json:"id"`
	TicketCode  string     `json:"ticket_code"`
	UserID      int64      `json:"user_id"`
	Type        string     `json:"type" db:",default"`
	Category    string     `json:"category" db:",default"`
	Priority    string     `json:"priority" db:",default"`
	Subject     string     `json:"subject"`
	Description string     `json:"description"`
	PageURL     *string    `json:"page_url"`
	Rating      *int64     `json:"rating"`
	Status      string     `json:"status" db:",default"`
	ResolvedAt  *time.Time `json:"resolved_at"`
	CreatedAt   time.Time  `json:"created_at"`
	UpdatedAt   time.Time  `json:"updated_at"`

	User         *User                `json:"user,omitzero" model:"belongs_to"`
	Replies      []SupportTicketReply `json:"replies,omitzero" model:"has_many,foreign_key=support_ticket_id"`
	RepliesCount *int                 `json:"replies_count,omitzero" model:"count"`
}

type SupportTicketReply struct {
	ID              int64     `json:"id"`
	SupportTicketID int64     `json:"support_ticket_id"`
	UserID          int64     `json:"user_id"`
	Message         string    `json:"message"`
	IsAdminReply    bool      `json:"is_admin_reply" db:",default"`
	CreatedAt       time.Time `json:"created_at"`
	UpdatedAt       time.Time `json:"updated_at"`

	User          *User          `json:"user,omitzero" model:"belongs_to"`
	SupportTicket *SupportTicket `json:"support_ticket,omitzero" model:"belongs_to,foreign_key=support_ticket_id"`
}

func ViewSupportTicket(ticket *SupportTicket) auth.Ability[User] {
	return func(_ context.Context, user *User) error {
		return auth.Allow(user.IsAdmin() || user.ID == ticket.UserID)
	}
}

func ReplySupportTicket(ticket *SupportTicket) auth.Ability[User] {
	return func(_ context.Context, user *User) error {
		if user.IsAdmin() {
			return auth.Allow(true)
		}
		if user.ID != ticket.UserID {
			return auth.Allow(false)
		}
		if ticket.Status == TicketStatusClosed {
			return auth.Deny("Tiket ini sudah ditutup. Silakan buat tiket baru jika masih memerlukan bantuan.")
		}
		return auth.Allow(true)
	}
}
