package supportreplies

import (
	"strings"

	"go.laravel.com/date"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

type AdminReplyForm struct {
	Message string `json:"message"`
	Status  string `json:"status"`
}

func (f *AdminReplyForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Message, rule.Required, rule.Max(4000)),
		rule.Field(&f.Status, rule.In(
			"",
			models.TicketStatusOpen,
			models.TicketStatusInProgress,
			models.TicketStatusResolved,
			models.TicketStatusClosed,
		)),
	)
}

func Store(r *web.Request) *web.Response {
	ticket, err := model.FromRoute[models.SupportTicket](r, "ticket")
	if err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[AdminReplyForm]()
	if err != nil {
		return web.Fail(err)
	}

	admin := models.CurrentUser(r)
	reply := models.SupportTicketReply{
		SupportTicketID: ticket.ID,
		UserID:          admin.ID,
		Message:         strings.TrimSpace(form.Message),
		IsAdminReply:    true,
	}
	if err := model.Create(r, &reply); err != nil {
		return web.Fail(err)
	}

	now := date.Now(r)
	nextStatus := form.Status
	if nextStatus == "" && ticket.Status == models.TicketStatusOpen {
		nextStatus = models.TicketStatusInProgress
	}
	if nextStatus != "" {
		ticket.Status = nextStatus
		if nextStatus == models.TicketStatusResolved || nextStatus == models.TicketStatusClosed {
			if ticket.ResolvedAt == nil {
				ticket.ResolvedAt = &now
			}
		} else {
			ticket.ResolvedAt = nil
		}
	} else {
		ticket.UpdatedAt = now
	}

	if err := model.Save(r, &ticket); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Balasan Admin untuk tiket "+ticket.TicketCode+" berhasil dikirim.")
	return web.Back()
}
