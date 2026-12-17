package feature_test

import (
	"testing"
	"time"

	"go.laravel.com/date"
	"go.laravel.com/mail"
	"go.laravel.com/mailtest"
	"go.laravel.com/model"

	"app/database/factories"
	"app/jobs"
	"app/mails"
	"app/models"
	"app/tests"
)

func TestSendDueInvoiceRemindersJobSendsOnlyForUpcomingUnpaidInvoices(t *testing.T) {
	client := tests.New(t)
	client.Freeze()
	emails := mailtest.New(client)

	now := date.Now(client.Context())
	tomorrow := now.AddDate(0, 0, 1).Format(time.DateOnly)
	inFiveDays := now.AddDate(0, 0, 5).Format(time.DateOnly)
	yesterday := now.AddDate(0, 0, -1).Format(time.DateOnly)

	guardian := client.Create(factories.User.State(factories.Guardian))
	dueStudent := client.Create(factories.User, func(u *models.User) {
		u.GuardianID = &guardian.ID
	})
	otherStudent := client.Create(factories.User)

	// 1. Unpaid & due tomorrow -> MUST trigger reminder to student + guardian
	dueInvoice := models.Invoice{
		InvoiceNumber: "INV-2026-DUE01",
		StudentID:     dueStudent.ID,
		Title:         "Biaya Paket Speaking",
		Amount:        1000000,
		DueDate:       &tomorrow,
		Status:        models.InvoiceUnpaid,
	}
	// 2. Unpaid & due in 5 days -> NOT within 2-day window
	laterInvoice := models.Invoice{
		InvoiceNumber: "INV-2026-LAT02",
		StudentID:     otherStudent.ID,
		Title:         "Biaya Paket Later",
		Amount:        750000,
		DueDate:       &inFiveDays,
		Status:        models.InvoiceUnpaid,
	}
	// 3. Paid & due tomorrow -> already paid
	paidInvoice := models.Invoice{
		InvoiceNumber: "INV-2026-PAD03",
		StudentID:     otherStudent.ID,
		Title:         "Biaya Paket Lunas",
		Amount:        750000,
		DueDate:       &tomorrow,
		Status:        models.InvoicePaid,
	}
	// 4. Unpaid & due yesterday -> past window
	overdueInvoice := models.Invoice{
		InvoiceNumber: "INV-2026-OVR04",
		StudentID:     otherStudent.ID,
		Title:         "Biaya Paket Lewat",
		Amount:        750000,
		DueDate:       &yesterday,
		Status:        models.InvoiceUnpaid,
	}

	for _, inv := range []*models.Invoice{&dueInvoice, &laterInvoice, &paidInvoice, &overdueInvoice} {
		if err := model.Create(client.Context(), inv); err != nil {
			t.Fatalf("create invoice %s: %v", inv.InvoiceNumber, err)
		}
	}

	client.Attempt(jobs.SendDueInvoiceReminders{}).AssertSucceeded()

	emails.AssertSentTimes[mails.InvoiceDueReminderMail](2)
	emails.AssertSent(func(m mails.InvoiceDueReminderMail, email *mail.Email) bool {
		return m.InvoiceNumber == dueInvoice.InvoiceNumber && email.HasTo(dueStudent.Email)
	})
	emails.AssertSent(func(m mails.InvoiceDueReminderMail, email *mail.Email) bool {
		return m.InvoiceNumber == dueInvoice.InvoiceNumber && email.HasTo(guardian.Email)
	})
}
