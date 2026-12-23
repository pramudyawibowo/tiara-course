package feature_test

import (
	"fmt"
	"testing"

	"go.laravel.com/db"
	"go.laravel.com/model"

	"app/database/factories"
	"app/models"
	"app/tests"
)

func TestSupportTicketsAndFeedbackWorkflow(t *testing.T) {
	client := tests.New(t)
	admin := client.Create(factories.User.State(factories.Admin))
	student := client.Create(factories.User)
	otherStudent := client.Create(factories.User)
	teacher := client.Create(factories.User.State(factories.Teacher))

	// Guests are redirected to login
	client.Get("/support").AssertRedirect("/login")
	client.Get("/admin/support").AssertRedirect("/login")

	// Invalid ticket input is rejected
	client.ActingAs(&student).
		From("/support").
		PostJSON("/support", map[string]any{
			"type":        "support",
			"category":    "bug",
			"priority":    "high",
			"subject":     "",
			"description": "",
		}).
		AssertUnprocessable()

	// Student creates a support ticket
	res := client.ActingAs(&student).
		From("/support").
		PostJSON("/support", map[string]any{
			"type":        models.TicketTypeSupport,
			"category":    models.TicketCategoryBug,
			"priority":    models.TicketPriorityHigh,
			"subject":     "Link Zoom tidak muncul",
			"description": "Pada portal belajar tombol buka link Zoom belum tampil.",
			"page_url":    "/dashboard",
		})
	res.AssertRedirectContains("/support/")

	ticket, err := model.Query[models.SupportTicket]().
		WhereEq("user_id", student.ID).
		First(client.Context())
	if err != nil {
		t.Fatalf("expected created support ticket: %v", err)
	}
	if ticket.Status != models.TicketStatusOpen || ticket.Priority != models.TicketPriorityHigh {
		t.Fatalf("unexpected ticket state: status=%q priority=%q", ticket.Status, ticket.Priority)
	}

	// Teacher submits app feedback with star rating
	client.ActingAs(&teacher).
		From("/support").
		PostJSON("/support", map[string]any{
			"type":        models.TicketTypeFeedback,
			"category":    models.TicketCategoryFeature,
			"priority":    models.TicketPriorityNormal,
			"subject":     "Tambahkan ekspor nilai CSV",
			"description": "Sangat membantu jika nilai sesi bisa diunduh per kelas.",
			"rating":      5,
		}).
		AssertRedirectContains("/support/")

	client.AssertDatabaseHas("support_tickets", db.Values{
		"user_id": teacher.ID,
		"type":    models.TicketTypeFeedback,
		"rating":  int64(5),
	})

	// Cross-user isolation: another student cannot view, reply to, or close student's ticket
	client.ActingAs(&otherStudent).Get(fmt.Sprintf("/support/%d", ticket.ID)).AssertForbidden()
	client.ActingAs(&otherStudent).
		PostJSON(fmt.Sprintf("/support/%d/replies", ticket.ID), map[string]any{
			"message": "Mencoba membalas tiket orang lain",
		}).
		AssertForbidden()
	client.ActingAs(&otherStudent).
		PostJSON(fmt.Sprintf("/support/%d/close", ticket.ID), map[string]any{}).
		AssertForbidden()

	// Non-admin cannot access admin support routes
	client.ActingAs(&student).Get("/admin/support").AssertForbidden()
	client.ActingAs(&teacher).Get("/admin/support").AssertForbidden()

	// Admin views all tickets and replies + resolves ticket
	client.ActingAs(&admin).
		Get("/admin/support").
		AssertOK().
		AssertInertia("Admin/Support/Index")

	client.ActingAs(&admin).
		Get(fmt.Sprintf("/admin/support/%d", ticket.ID)).
		AssertOK().
		AssertInertia("Admin/Support/Show")

	client.ActingAs(&admin).
		From(fmt.Sprintf("/admin/support/%d", ticket.ID)).
		PostJSON(fmt.Sprintf("/admin/support/%d/replies", ticket.ID), map[string]any{
			"message": "Sudah kami perbaiki dan link Zoom sudah ditautkan ke kelas Anda.",
			"status":  models.TicketStatusResolved,
		}).
		AssertRedirectBack()

	client.AssertDatabaseHas("support_ticket_replies", db.Values{
		"support_ticket_id": ticket.ID,
		"user_id":           admin.ID,
		"is_admin_reply":    true,
	})
	client.AssertDatabaseHas("support_tickets", db.Values{
		"id":     ticket.ID,
		"status": models.TicketStatusResolved,
	})

	// Student replying to a resolved ticket reopens it to open
	client.ActingAs(&student).
		From(fmt.Sprintf("/support/%d", ticket.ID)).
		PostJSON(fmt.Sprintf("/support/%d/replies", ticket.ID), map[string]any{
			"message": "Terima kasih, sekarang sudah bisa dibuka namun passcode belum terlihat.",
		}).
		AssertRedirectBack()

	client.AssertDatabaseHas("support_tickets", db.Values{
		"id":     ticket.ID,
		"status": models.TicketStatusOpen,
	})

	// Admin can update status & priority directly
	client.ActingAs(&admin).
		From(fmt.Sprintf("/admin/support/%d", ticket.ID)).
		PutJSON(fmt.Sprintf("/admin/support/%d", ticket.ID), map[string]any{
			"status":   models.TicketStatusInProgress,
			"priority": models.TicketPriorityNormal,
		}).
		AssertRedirectBack()

	client.AssertDatabaseHas("support_tickets", db.Values{
		"id":       ticket.ID,
		"status":   models.TicketStatusInProgress,
		"priority": models.TicketPriorityNormal,
	})

	// Ticket owner can close their ticket; subsequent replies from owner are rejected
	client.ActingAs(&student).
		From(fmt.Sprintf("/support/%d", ticket.ID)).
		PostJSON(fmt.Sprintf("/support/%d/close", ticket.ID), map[string]any{}).
		AssertRedirectBack()

	client.AssertDatabaseHas("support_tickets", db.Values{
		"id":     ticket.ID,
		"status": models.TicketStatusClosed,
	})

	client.ActingAs(&student).
		PostJSON(fmt.Sprintf("/support/%d/replies", ticket.ID), map[string]any{
			"message": "Balasan setelah ditutup",
		}).
		AssertForbidden()
}
