package middleware

import (
	"go.laravel.com/auth"
	"go.laravel.com/web"

	"app/models"
)

type RequireTeacher struct{}

func (RequireTeacher) Handle(r *web.Request, next web.Next) *web.Response {
	if err := auth.Authorize(r, models.RequireTeacher()); err != nil {
		return web.Fail(err)
	}
	return next(r)
}
