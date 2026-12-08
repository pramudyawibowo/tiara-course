package welcome

import (
	laravel "go.laravel.com"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

func Show(r *web.Request) *web.Response {
	programs, err := model.Query[models.Program]().
		Where("is_active", "=", true).
		With("course_classes").
		OrderBy("id").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	landing, err := models.CurrentLandingContent(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Welcome", inertia.Props{
		"laravelVersion": laravel.Version,
		"programs":       programs,
		"landing":        landing,
	})
}
