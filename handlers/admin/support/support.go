package support

import (
	"go.laravel.com/date"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

type UpdateTicketForm struct {
	Status   string `json:"status"`
	Priority string `json:"priority"`
}

func (f *UpdateTicketForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Status, rule.Required, rule.In(
			models.TicketStatusOpen,
			models.TicketStatusInProgress,
			models.TicketStatusResolved,
			models.TicketStatusClosed,
		)),
		rule.Field(&f.Priority, rule.Required, rule.In(
			models.TicketPriorityLow,
			models.TicketPriorityNormal,
			models.TicketPriorityHigh,
		)),
	)
}

func Index(r *web.Request) *web.Response {
	tickets, err := model.Query[models.SupportTicket]().
		With("user").
		WithCount("replies").
		OrderByDesc("updated_at").
		OrderByDesc("id").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Admin/Support/Index", inertia.Props{
		"tickets": tickets,
	})
}

func Show(r *web.Request) *web.Response {
	ticket, err := model.FromRoute[models.SupportTicket](r, "ticket")
	if err != nil {
		return web.Fail(err)
	}

	loaded, err := model.Query[models.SupportTicket]().
		WhereEq("id", ticket.ID).
		With("user").
		WithQuery("replies", func(q *model.Builder[models.SupportTicketReply]) *model.Builder[models.SupportTicketReply] {
			return q.With("user").OrderBy("id")
		}).
		First(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Admin/Support/Show", inertia.Props{
		"ticket": loaded,
	})
}

func Update(r *web.Request) *web.Response {
	ticket, err := model.FromRoute[models.SupportTicket](r, "ticket")
	if err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[UpdateTicketForm]()
	if err != nil {
		return web.Fail(err)
	}

	now := date.Now(r)
	ticket.Status = form.Status
	ticket.Priority = form.Priority
	if form.Status == models.TicketStatusResolved || form.Status == models.TicketStatusClosed {
		if ticket.ResolvedAt == nil {
			ticket.ResolvedAt = &now
		}
	} else {
		ticket.ResolvedAt = nil
	}

	if err := model.Save(r, &ticket); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Status tiket "+ticket.TicketCode+" berhasil diperbarui.")
	return web.Back()
}
