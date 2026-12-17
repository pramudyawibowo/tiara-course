package whatsapp

import (
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/urls"
	"go.laravel.com/web"

	"app/models"
	"app/services"
)

func Index(r *web.Request) *web.Response {
	client := services.From(r).WhatsApp
	status := client.CheckStatus(r)

	logs, err := model.Query[models.WhatsappLog]().
		OrderByDesc("id").
		Limit(60).
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	sentCount, err := model.Query[models.WhatsappLog]().
		WhereEq("status", models.WhatsAppStatusSent).
		Count(r)
	if err != nil {
		return web.Fail(err)
	}

	failedCount, err := model.Query[models.WhatsappLog]().
		WhereEq("status", models.WhatsAppStatusFailed).
		Count(r)
	if err != nil {
		return web.Fail(err)
	}

	inboundCount, err := model.Query[models.WhatsappLog]().
		WhereEq("direction", models.WhatsAppDirectionInbound).
		Count(r)
	if err != nil {
		return web.Fail(err)
	}

	skippedCount, err := model.Query[models.WhatsappLog]().
		WhereEq("status", models.WhatsAppStatusSkipped).
		Count(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Admin/WhatsApp/Index", inertia.Props{
		"config":     client.ConfigSummary(),
		"status":     status,
		"webhookUrl": urls.To(r, "/api/webhooks/gowa"),
		"stats": map[string]int{
			"sent":    sentCount,
			"failed":  failedCount,
			"inbound": inboundCount,
			"skipped": skippedCount,
		},
		"logs": logs,
	})
}
