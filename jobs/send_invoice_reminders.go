package jobs

import (
	"context"
	"fmt"
	"strings"
	"time"

	"go.laravel.com/date"
	"go.laravel.com/mail"
	"go.laravel.com/model"

	"app/mails"
	"app/models"
)

type SendDueInvoiceReminders struct{}

func (SendDueInvoiceReminders) JobName() string {
	return "invoices.send_due_reminders"
}

func (SendDueInvoiceReminders) Handle(ctx context.Context) error {
	now := date.Now(ctx)
	today := now.Format(time.DateOnly)
	threshold := now.AddDate(0, 0, 2).Format(time.DateOnly)

	invoices, err := model.Query[models.Invoice]().
		WhereEq("status", models.InvoiceUnpaid).
		WhereNotNull("due_date").
		With("student").
		OrderBy("id").
		Get(ctx)
	if err != nil {
		return fmt.Errorf("query unpaid invoices: %w", err)
	}

	for _, inv := range invoices {
		if inv.DueDate == nil || *inv.DueDate == "" || inv.Student == nil {
			continue
		}
		if *inv.DueDate < today || *inv.DueDate > threshold {
			continue
		}

		msg := mails.InvoiceDueReminderMail{
			StudentName:     inv.Student.Name,
			InvoiceNumber:   inv.InvoiceNumber,
			InvoiceTitle:    inv.Title,
			AmountFormatted: FormatIDR(inv.Amount),
			DueDate:         *inv.DueDate,
		}

		if err := mail.To(inv.Student.MailAddress()).Send(ctx, msg); err != nil {
			return fmt.Errorf("send reminder to student %d: %w", inv.Student.ID, err)
		}

		if inv.Student.GuardianID != nil {
			guardian, err := model.Query[models.User]().WhereEq("id", *inv.Student.GuardianID).First(ctx)
			if err == nil {
				_ = mail.To(guardian.MailAddress()).Send(ctx, msg)
			}
		}

		waMsg := fmt.Sprintf(
			"*Tiara Course — Pengingat Jatuh Tempo Tagihan*\n\n"+
				"Halo, tagihan atas nama *%s* akan segera jatuh tempo:\n\n"+
				"• No. Tagihan: *%s*\n"+
				"• Keterangan: %s\n"+
				"• Nominal: *%s*\n"+
				"• Jatuh Tempo: *%s*\n\n"+
				"Silakan unggah bukti pembayaran melalui portal Tiara Course atau balas *tagihan* untuk melihat info rekening.",
			inv.Student.Name, inv.InvoiceNumber, inv.Title, FormatIDR(inv.Amount), *inv.DueDate,
		)
		QueueStudentWhatsApp(ctx, inv.Student.ID, "invoice_reminder", waMsg, waMsg)
	}

	return nil
}

func FormatIDR(amount int64) string {
	neg := amount < 0
	if neg {
		amount = -amount
	}
	raw := fmt.Sprintf("%d", amount)
	var b strings.Builder
	if neg {
		b.WriteString("-")
	}
	b.WriteString("Rp ")
	rem := len(raw) % 3
	if rem > 0 {
		b.WriteString(raw[:rem])
		if len(raw) > rem {
			b.WriteString(".")
		}
	}
	for i := rem; i < len(raw); i += 3 {
		b.WriteString(raw[i : i+3])
		if i+3 < len(raw) {
			b.WriteString(".")
		}
	}
	return b.String()
}
