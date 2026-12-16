package routes

import (
	"net/http"

	"go.laravel.com/auth"
	"go.laravel.com/config"
	laravelmw "go.laravel.com/middleware"
	"go.laravel.com/routing"
	"go.laravel.com/web"

	adminclasses "app/handlers/admin/classes"
	admindashboard "app/handlers/admin/dashboard"
	admininvoices "app/handlers/admin/invoices"
	adminlanding "app/handlers/admin/landing"
	adminprograms "app/handlers/admin/programs"
	adminregistrations "app/handlers/admin/registrations"
	"app/handlers/dashboard"
	"app/handlers/invoices"
	"app/handlers/registrations"
	"app/handlers/sessions"
	"app/handlers/welcome"
	"app/middleware"
)

func Web(route *routing.Router, cfg *config.Config) {
	route.Get("/", welcome.Show).Name("home")

	route.Prefix("/register").Name("register.").Group(func(route *routing.Router) {
		route.Get("/", registrations.Create).Name("create")
		route.Post("/", registrations.Store).
			Middleware(laravelmw.ThrottlePerMinute(20).WithBucket("register")).
			Name("store")
		route.Get("/status", registrations.Status).Name("status")
	})

	route.Middleware(auth.RedirectIfAuthenticated{}).Group(func(route *routing.Router) {
		route.Get("/login", sessions.Create).Name("login")
		route.Post("/login", sessions.Store).
			Middleware(laravelmw.ThrottlePerMinute(10).WithBucket("login")).
			Name("login.store")
	})

	route.Middleware(auth.Authenticate{}).Group(func(route *routing.Router) {
		route.Post("/logout", sessions.Destroy).Name("logout")
		route.Get("/dashboard", dashboard.Show).Name("dashboard")
		route.Post("/invoices/{invoice}/proof", invoices.UploadProof).Name("invoices.proof")

		route.Prefix("/admin").Name("admin.").Middleware(middleware.RequireAdmin{}).Group(func(route *routing.Router) {
			route.Get("/", admindashboard.Show).Name("dashboard")

			route.Resource("programs", routing.Resource{
				Index:   adminprograms.Index,
				Store:   adminprograms.Store,
				Update:  adminprograms.Update,
				Destroy: adminprograms.Destroy,
			})

			route.Resource("classes", routing.Resource{
				Store:   adminclasses.Store,
				Update:  adminclasses.Update,
				Destroy: adminclasses.Destroy,
			})

			route.Resource("registrations", routing.Resource{
				Index: adminregistrations.Index,
			})
			route.Post("/registrations/{registration}/approve", adminregistrations.Approve).Name("registrations.approve")
			route.Post("/registrations/{registration}/reject", adminregistrations.Reject).Name("registrations.reject")

			route.Resource("invoices", routing.Resource{
				Index: admininvoices.Index,
			})
			route.Post("/invoices/{invoice}/verify", admininvoices.Verify).Name("invoices.verify")
			route.Post("/invoices/{invoice}/reject", admininvoices.Reject).Name("invoices.reject")

			route.Get("/landing", adminlanding.Edit).Name("landing.edit")
			route.Post("/landing", adminlanding.Update).Name("landing.update")
		})
	})

	route.Fallback(func(*web.Request) *web.Response {
		return web.Abort(http.StatusNotFound)
	})
}
