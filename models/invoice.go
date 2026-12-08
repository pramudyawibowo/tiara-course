package models

import (
	"context"
	"time"

	"go.laravel.com/auth"
)

const (
	InvoiceUnpaid              = "unpaid"
	InvoicePendingVerification = "pending_verification"
	InvoicePaid                = "paid"
	InvoiceRejected            = "rejected"
)

type Invoice struct {
	ID               int64      `json:"id"`
	InvoiceNumber    string     `json:"invoice_number"`
	StudentID        int64      `json:"student_id"`
	RegistrationID   *int64     `json:"registration_id"`
	Title            string     `json:"title"`
	Amount           int64      `json:"amount"`
	DueDate          *string    `json:"due_date"`
	Status           string     `json:"status" db:",default"`
	PaymentProofPath *string    `json:"payment_proof_path"`
	PaymentNotes     *string    `json:"payment_notes"`
	PaidAt           *time.Time `json:"paid_at"`
	VerifiedAt       *time.Time `json:"verified_at"`
	CreatedAt        time.Time  `json:"created_at"`
	UpdatedAt        time.Time  `json:"updated_at"`

	Student *User `json:"student,omitzero" model:"belongs_to"`
}

func ManageInvoice(invoice *Invoice, student *User) auth.Ability[User] {
	return func(_ context.Context, user *User) error {
		if user.IsAdmin() {
			return auth.Allow(true)
		}
		if user.ID == invoice.StudentID {
			return auth.Allow(true)
		}
		if user.IsGuardian() && student != nil && student.GuardianID != nil && *student.GuardianID == user.ID {
			return auth.Allow(true)
		}
		return auth.Allow(false)
	}
}
