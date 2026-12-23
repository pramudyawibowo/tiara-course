package supportclosures

import (
	"go.laravel.com/auth"
	"go.laravel.com/date"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

func Store(r *web.Request) *web.Response {
	ticket, err := model.FromRoute[models.SupportTicket](r, "ticket")
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.Authorize(r, models.ViewSupportTicket(&ticket)); err != nil {
		return web.Fail(err)
	}

	if ticket.Status != models.TicketStatusClosed {
		now := date.Now(r)
		ticket.Status = models.TicketStatusClosed
		if ticket.ResolvedAt == nil {
			ticket.ResolvedAt = &now
		}
		if err := model.Save(r, &ticket); err != nil {
			return web.Fail(err)
		}
	}

	inertia.Flash(r, "toast", "Tiket "+ticket.TicketCode+" telah ditutup.")
	return web.Back()
}
