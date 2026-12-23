package support

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"errors"
	"fmt"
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

type StoreTicketForm struct {
	Type        string  `json:"type"`
	Category    string  `json:"category"`
	Priority    string  `json:"priority"`
	Subject     string  `json:"subject"`
	Description string  `json:"description"`
	PageURL     *string `json:"page_url"`
	Rating      *int64  `json:"rating"`
}

func (f *StoreTicketForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Type, rule.Required, rule.In(models.TicketTypeSupport, models.TicketTypeFeedback)),
		rule.Field(&f.Category, rule.Required, rule.In(
			models.TicketCategoryBug,
			models.TicketCategoryFeature,
			models.TicketCategoryScheduleBilling,
			models.TicketCategoryAccount,
			models.TicketCategoryGeneral,
		)),
		rule.Field(&f.Priority, rule.Required, rule.In(models.TicketPriorityLow, models.TicketPriorityNormal, models.TicketPriorityHigh)),
		rule.Field(&f.Subject, rule.Required, rule.Max(180)),
		rule.Field(&f.Description, rule.Required, rule.Max(4000)),
		rule.Field(&f.PageURL, rule.Max(255)),
		rule.Field(&f.Rating, rule.Min(1), rule.Max(5)),
	)
}

func Index(r *web.Request) *web.Response {
	user := models.CurrentUser(r)

	tickets, err := model.Query[models.SupportTicket]().
		WhereEq("user_id", user.ID).
		WithCount("replies").
		OrderByDesc("updated_at").
		OrderByDesc("id").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Support/Index", inertia.Props{
		"tickets": tickets,
	})
}

func Store(r *web.Request) *web.Response {
	form, err := r.Validate[StoreTicketForm]()
	if err != nil {
		return web.Fail(err)
	}

	code, err := generateUniqueCode(r)
	if err != nil {
		return web.Fail(err)
	}

	var pageURL *string
	if form.PageURL != nil {
		if trimmed := strings.TrimSpace(*form.PageURL); trimmed != "" {
			pageURL = &trimmed
		}
	}

	var rating *int64
	if form.Type == models.TicketTypeFeedback && form.Rating != nil {
		rating = form.Rating
	}

	priority := form.Priority
	if form.Type == models.TicketTypeFeedback {
		priority = models.TicketPriorityNormal
	}

	user := models.CurrentUser(r)
	ticket := models.SupportTicket{
		TicketCode:  code,
		UserID:      user.ID,
		Type:        form.Type,
		Category:    form.Category,
		Priority:    priority,
		Subject:     strings.TrimSpace(form.Subject),
		Description: strings.TrimSpace(form.Description),
		PageURL:     pageURL,
		Rating:      rating,
		Status:      models.TicketStatusOpen,
	}
	if err := model.Create(r, &ticket); err != nil {
		return web.Fail(err)
	}

	label := "Tiket bantuan"
	if ticket.Type == models.TicketTypeFeedback {
		label = "Masukan & feedback"
	}
	inertia.Flash(r, "toast", fmt.Sprintf("%s (%s) berhasil dikirim. Terima kasih!", label, ticket.TicketCode))

	return web.RedirectRoute("support.show", "ticket", ticket.ID)
}

func Show(r *web.Request) *web.Response {
	ticket, err := model.FromRoute[models.SupportTicket](r, "ticket")
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.Authorize(r, models.ViewSupportTicket(&ticket)); err != nil {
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

	return inertia.Render("Support/Show", inertia.Props{
		"ticket": loaded,
	})
}

func generateUniqueCode(ctx context.Context) (string, error) {
	year := date.Now(ctx).Year()
	for range 5 {
		buf := make([]byte, 3)
		if _, err := rand.Read(buf); err != nil {
			return "", err
		}
		code := fmt.Sprintf("TK-%d-%s", year, strings.ToUpper(hex.EncodeToString(buf)))
		exists, err := model.Query[models.SupportTicket]().WhereEq("ticket_code", code).Exists(ctx)
		if err != nil {
			return "", err
		}
		if !exists {
			return code, nil
		}
	}

	return "", errors.New("failed to generate unique ticket code")
}
