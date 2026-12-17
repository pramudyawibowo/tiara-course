package mails

import (
	"fmt"

	"go.laravel.com/mail"
)

type RegistrationApprovedMail struct {
	StudentName      string
	RegistrationCode string
	ProgramName      string
	ClassName        string
	Schedule         string
	LoginEmail       string
	InitialPassword  string
	InvoiceNumber    string
	AmountFormatted  string
	DueDate          string
	IsGuardianCopy   bool
}

func (m RegistrationApprovedMail) Build() mail.Message {
	return mail.Message{
		Subject: fmt.Sprintf("Pendaftaran %s Disetujui — Tiara Course", m.RegistrationCode),
		View:    "mails.registration-approved",
		Data:    m,
	}
}

type PaymentStatusMail struct {
	RecipientName   string
	InvoiceNumber   string
	InvoiceTitle    string
	AmountFormatted string
	Approved        bool
}

func (m PaymentStatusMail) Build() mail.Message {
	subject := fmt.Sprintf("Pembayaran %s Terverifikasi (Lunas) — Tiara Course", m.InvoiceNumber)
	if !m.Approved {
		subject = fmt.Sprintf("Bukti Pembayaran %s Perlu Diunggah Ulang — Tiara Course", m.InvoiceNumber)
	}
	return mail.Message{
		Subject: subject,
		View:    "mails.payment-status",
		Data:    m,
	}
}

type InvoiceDueReminderMail struct {
	StudentName     string
	InvoiceNumber   string
	InvoiceTitle    string
	AmountFormatted string
	DueDate         string
}

func (m InvoiceDueReminderMail) Build() mail.Message {
	return mail.Message{
		Subject: fmt.Sprintf("Pengingat Tagihan %s — Tiara Course", m.InvoiceNumber),
		View:    "mails.invoice-reminder",
		Data:    m,
	}
}
