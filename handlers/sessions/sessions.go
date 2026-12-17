package sessions

import (
	"net/url"
	"strings"

	"go.laravel.com/auth"
	"go.laravel.com/inertia"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

type LoginForm struct {
	Email    string `json:"email" transform:"lowercase"`
	Password string `json:"password"`
	Remember bool   `json:"remember"`
}

func (f *LoginForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Email, rule.Required, rule.Email),
		rule.Field(&f.Password, rule.Required),
	)
}

func Create(r *web.Request) *web.Response {
	return inertia.Render("Auth/Login", inertia.Props{})
}

func Store(r *web.Request) *web.Response {
	form, err := r.Validate[LoginForm]()
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.Attempt(r, form.Email, form.Password, form.Remember); err != nil {
		return web.Fail(err)
	}

	return web.Redirect(postLoginTarget(r, models.CurrentUser(r)))
}

func Destroy(r *web.Request) *web.Response {
	if err := auth.Logout(r); err != nil {
		return web.Fail(err)
	}

	inertia.ClearHistory(r)

	return web.Redirect("/")
}

func postLoginTarget(r *web.Request, user *models.User) string {
	fallback := roleHomePath(user)
	if !r.HasSession() {
		return fallback
	}

	intended, ok := r.Session().Pull[string]("url.intended")
	if !ok || intended == "" {
		return fallback
	}

	return resolveIntendedPath(r.Host, intended, user, fallback)
}

func roleHomePath(user *models.User) string {
	if user == nil {
		return "/dashboard"
	}
	if user.IsAdmin() {
		return "/admin"
	}
	if user.IsTeacher() {
		return "/teacher"
	}
	return "/dashboard"
}

func resolveIntendedPath(requestHost, intended string, user *models.User, fallback string) string {
	parsed, err := url.Parse(strings.TrimSpace(intended))
	if err != nil {
		return fallback
	}
	if parsed.Scheme != "" && parsed.Scheme != "http" && parsed.Scheme != "https" {
		return fallback
	}
	if parsed.Host != "" && !strings.EqualFold(parsed.Host, requestHost) {
		return fallback
	}

	path := parsed.Path
	if path == "" || !strings.HasPrefix(path, "/") || strings.HasPrefix(path, "//") {
		return fallback
	}

	if isGuestOnlyPath(path) || !canAccessPath(user, path) {
		return fallback
	}

	if path == "/dashboard" {
		return fallback
	}

	target := parsed.RequestURI()
	if !strings.HasPrefix(target, "/") || strings.HasPrefix(target, "//") {
		return fallback
	}

	return target
}

func isGuestOnlyPath(path string) bool {
	return path == "/login" ||
		path == "/logout" ||
		path == "/forgot-password" ||
		path == "/reset-password" ||
		strings.HasPrefix(path, "/reset-password/")
}

func canAccessPath(user *models.User, path string) bool {
	if path == "/admin" || strings.HasPrefix(path, "/admin/") {
		return user != nil && user.IsAdmin()
	}
	if path == "/teacher" || strings.HasPrefix(path, "/teacher/") {
		return user != nil && (user.IsTeacher() || user.IsAdmin())
	}
	return true
}
