package supportreplies

import (
	"strings"

	"go.laravel.com/auth"
	"go.laravel.com/date"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

type StoreReplyForm struct {
	Message string `json:"message"`
}

func (f *StoreReplyForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Message, rule.Required, rule.Max(4000)),
	)
}

func Store(r *web.Request) *web.Response {
	ticket, err := model.FromRoute[models.SupportTicket](r, "ticket")
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.Authorize(r, models.ReplySupportTicket(&ticket)); err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[StoreReplyForm]()
	if err != nil {
		return web.Fail(err)
	}

	user := models.CurrentUser(r)
	reply := models.SupportTicketReply{
		SupportTicketID: ticket.ID,
		UserID:          user.ID,
		Message:         strings.TrimSpace(form.Message),
		IsAdminReply:    user.IsAdmin(),
	}
	if err := model.Create(r, &reply); err != nil {
		return web.Fail(err)
	}

	if !user.IsAdmin() && ticket.Status == models.TicketStatusResolved {
		ticket.Status = models.TicketStatusOpen
		ticket.ResolvedAt = nil
	} else {
		now := date.Now(r)
		ticket.UpdatedAt = now
	}
	if err := model.Save(r, &ticket); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Balasan berhasil dikirim.")
	return web.Back()
}
