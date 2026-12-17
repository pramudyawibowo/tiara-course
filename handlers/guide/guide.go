package guide

import (
	"go.laravel.com/inertia"
	"go.laravel.com/web"

	"app/models"
)

func Show(r *web.Request) *web.Response {
	user := models.CurrentUser(r)

	return inertia.Render("Guide/Show", inertia.Props{
		"role":            user.Role,
		"canViewAllRoles": user.IsAdmin(),
	})
}
