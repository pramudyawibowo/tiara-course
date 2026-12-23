package routes

import (
	"net/http"

	"go.laravel.com/auth"
	"go.laravel.com/config"
	"go.laravel.com/head"
	laravelmw "go.laravel.com/middleware"
	"go.laravel.com/routing"
	"go.laravel.com/web"

	adminai "app/handlers/admin/ai"
	adminaichat "app/handlers/admin/aichat"
	adminaitests "app/handlers/admin/aitests"
	adminclasses "app/handlers/admin/classes"
	admindashboard "app/handlers/admin/dashboard"
	adminexports "app/handlers/admin/exports"
	adminfaqs "app/handlers/admin/faqs"
	admininvoices "app/handlers/admin/invoices"
	adminlanding "app/handlers/admin/landing"
	adminpaymentmethods "app/handlers/admin/paymentmethods"
	adminprograms "app/handlers/admin/programs"
	adminregistrations "app/handlers/admin/registrations"
	adminsupport "app/handlers/admin/support"
	adminsupportreplies "app/handlers/admin/supportreplies"
	admintestimonials "app/handlers/admin/testimonials"
	adminusers "app/handlers/admin/users"
	adminwhatsapp "app/handlers/admin/whatsapp"
	adminwhatsapptests "app/handlers/admin/whatsapptests"
	"app/handlers/dashboard"
	"app/handlers/guide"
	"app/handlers/invoices"
	"app/handlers/passwords"
	"app/handlers/placement"
	"app/handlers/profile"
	"app/handlers/registrations"
	"app/handlers/seo"
	"app/handlers/sessions"
	"app/handlers/support"
	"app/handlers/supportclosures"
	"app/handlers/supportreplies"
	teacherclasses "app/handlers/teacher/classes"
	teacherdashboard "app/handlers/teacher/dashboard"
	teacherfinalgrades "app/handlers/teacher/finalgrades"
	teachermaterials "app/handlers/teacher/materials"
	teacherreports "app/handlers/teacher/reports"
	teachersessiongrades "app/handlers/teacher/sessiongrades"
	teachersessions "app/handlers/teacher/sessions"
	"app/handlers/userpasswords"
	"app/handlers/welcome"
	"app/middleware"
)

func Web(route *routing.Router, cfg *config.Config) {
	route.Get("/robots.txt", seo.Robots).Name("seo.robots")
	route.Get("/sitemap.xml", seo.Sitemap).Name("seo.sitemap")

	route.Get("/", welcome.Show).Name("home")
	route.Get("/placement-test", placement.Show).Name("placement.show")

	route.Prefix("/register").Name("register.").Group(func(route *routing.Router) {
		route.Get("/", registrations.Create).Name("create")
		route.Post("/", registrations.Store).
			Middleware(laravelmw.ThrottlePerMinute(20).WithBucket("register")).
			Name("store")
		route.Get("/status", registrations.Status).Name("status")
	})

	route.Middleware(auth.RedirectIfAuthenticated{}).WithHead(head.Head{
		Robots: "noindex, nofollow",
	}).Group(func(route *routing.Router) {
		route.Get("/login", sessions.Create).WithHead(head.Head{
			Title:       "Masuk Portal",
			Description: "Masuk ke Portal Tiara Course untuk Admin, Guru, Murid, dan Wali Murid.",
		}).Name("login")
		route.Post("/login", sessions.Store).
			Middleware(laravelmw.ThrottlePerMinute(10).WithBucket("login")).
			Name("login.store")

		route.Get("/forgot-password", passwords.Create).WithHead(head.Head{
			Title:       "Lupa Password",
			Description: "Minta tautan reset password akun Tiara Course Anda.",
		}).Name("password.request")
		route.Post("/forgot-password", passwords.Store).
			Middleware(laravelmw.ThrottlePerMinute(5).WithBucket("password-reset")).
			Name("password.email")
		route.Get("/reset-password/{token}", passwords.Edit).WithHead(head.Head{
			Title: "Reset Password",
		}).Name("password.reset")
		route.Post("/reset-password", passwords.Update).
			Middleware(laravelmw.ThrottlePerMinute(10).WithBucket("password-reset")).
			Name("password.update")
	})

	route.Middleware(auth.Authenticate{}).WithHead(head.Head{
		Robots: "noindex, nofollow",
	}).Group(func(route *routing.Router) {
		route.Post("/logout", sessions.Destroy).Name("logout")
		route.Get("/dashboard", dashboard.Show).WithHead(head.Head{Title: "Portal Belajar"}).Name("dashboard")
		route.Get("/guide", guide.Show).WithHead(head.Head{Title: "Buku Pedoman"}).Name("guide.show")

		route.Get("/settings/profile", profile.Edit).WithHead(head.Head{Title: "Pengaturan Akun"}).Name("profile.edit")
		route.Put("/settings/profile", profile.Update).Name("profile.update")
		route.Put("/settings/password", userpasswords.Update).Name("profile.password")

		route.Get("/invoices/{invoice}", invoices.Show).WithHead(head.Head{Title: "Kuitansi Pembayaran"}).Name("invoices.show")
		route.Post("/invoices/{invoice}/proof", invoices.UploadProof).Name("invoices.proof")

		route.Prefix("/support").Name("support.").Group(func(route *routing.Router) {
			route.Get("/", support.Index).WithHead(head.Head{Title: "Bantuan & Feedback"}).Name("index")
			route.Post("/", support.Store).Name("store")
			route.Get("/{ticket}", support.Show).WithHead(head.Head{Title: "Detail Tiket"}).Name("show")
			route.Post("/{ticket}/replies", supportreplies.Store).Name("replies.store")
			route.Post("/{ticket}/close", supportclosures.Store).Name("close")
		})

		route.Prefix("/teacher").Name("teacher.").Middleware(middleware.RequireTeacher{}).Group(func(route *routing.Router) {
			route.Get("/", teacherdashboard.Show).WithHead(head.Head{Title: "Dashboard Guru"}).Name("dashboard")
			route.Get("/classes/{class}", teacherclasses.Show).WithHead(head.Head{Title: "Kelola Kelas"}).Name("classes.show")
			route.Put("/classes/{class}", teacherclasses.Update).Name("classes.update")

			route.Post("/classes/{class}/sessions", teachersessions.Store).Name("sessions.store")
			route.Put("/sessions/{session}/grades", teachersessiongrades.Update).Name("sessions.grades")
			route.Delete("/sessions/{session}", teachersessions.Destroy).Name("sessions.destroy")
			route.Put("/enrollments/{enrollment}/final-grade", teacherfinalgrades.Update).Name("enrollments.final-grade")

			route.Post("/classes/{class}/materials", teachermaterials.Store).Name("materials.store")
			route.Delete("/materials/{material}", teachermaterials.Destroy).Name("materials.destroy")

			route.Post("/classes/{class}/reports", teacherreports.Store).Name("reports.store")
			route.Delete("/reports/{report}", teacherreports.Destroy).Name("reports.destroy")
		})

		route.Prefix("/admin").Name("admin.").Middleware(middleware.RequireAdmin{}).Group(func(route *routing.Router) {
			route.Get("/", admindashboard.Show).WithHead(head.Head{Title: "Dashboard Admin"}).Name("dashboard")

			route.Resource("users", routing.Resource{
				Index:   adminusers.Index,
				Store:   adminusers.Store,
				Update:  adminusers.Update,
				Destroy: adminusers.Destroy,
			})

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
				Store: admininvoices.Store,
			})
			route.Post("/invoices/{invoice}/verify", admininvoices.Verify).Name("invoices.verify")
			route.Post("/invoices/{invoice}/reject", admininvoices.Reject).Name("invoices.reject")

			route.Post("/payment-methods", adminpaymentmethods.Store).Name("payment-methods.store")
			route.Post("/payment-methods/{method}", adminpaymentmethods.Update).Name("payment-methods.update")
			route.Delete("/payment-methods/{method}", adminpaymentmethods.Destroy).Name("payment-methods.destroy")

			route.Get("/landing", adminlanding.Edit).Name("landing.edit")
			route.Post("/landing", adminlanding.Update).Name("landing.update")

			route.Get("/whatsapp", adminwhatsapp.Index).WithHead(head.Head{Title: "Bot WhatsApp (GOWA)"}).Name("whatsapp.index")
			route.Post("/whatsapp/test", adminwhatsapptests.Store).Name("whatsapp.test")

			route.Get("/ai", adminai.Index).WithHead(head.Head{Title: "Asisten AI & Live Chat"}).Name("ai.index")
			route.Post("/ai/test", adminaitests.Store).Name("ai.test")
			route.Post("/ai/chat", adminaichat.Store).
				Middleware(laravelmw.ThrottlePerMinute(30).WithBucket("admin-ai-chat")).
				Name("ai.chat")

			route.Get("/support", adminsupport.Index).WithHead(head.Head{Title: "Tiket Support & Feedback"}).Name("support.index")
			route.Get("/support/{ticket}", adminsupport.Show).WithHead(head.Head{Title: "Detail Tiket Support"}).Name("support.show")
			route.Put("/support/{ticket}", adminsupport.Update).Name("support.update")
			route.Post("/support/{ticket}/replies", adminsupportreplies.Store).Name("support.replies.store")

			route.Resource("testimonials", routing.Resource{
				Store:   admintestimonials.Store,
				Update:  admintestimonials.Update,
				Destroy: admintestimonials.Destroy,
			})

			route.Resource("faqs", routing.Resource{
				Store:   adminfaqs.Store,
				Update:  adminfaqs.Update,
				Destroy: adminfaqs.Destroy,
			})

			route.Get("/exports/registrations", adminexports.Registrations).Name("exports.registrations")
			route.Get("/exports/invoices", adminexports.Invoices).Name("exports.invoices")
			route.Get("/exports/students", adminexports.Students).Name("exports.students")
		})
	})

	route.Fallback(func(*web.Request) *web.Response {
		return web.Abort(http.StatusNotFound)
	})
}
