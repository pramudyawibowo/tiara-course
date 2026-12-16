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
		WhereEq("is_active", true).
		WithQuery("course_classes", func(q *model.Builder[models.CourseClass]) *model.Builder[models.CourseClass] {
			return q.WhereEq("is_active", true).OrderBy("id")
		}).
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
