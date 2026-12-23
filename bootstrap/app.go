package bootstrap

import (
	"net/http"
	"strings"

	laravel "go.laravel.com"
	"go.laravel.com/auth"
	"go.laravel.com/config"
	"go.laravel.com/db"
	"go.laravel.com/db/postgres"
	"go.laravel.com/head"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/commands"
	"app/database/migrations"
	"app/database/schema"
	"app/database/seeders"
	"app/jobs"
	"app/listeners"
	"app/middleware"
	"app/models"
	"app/resources"
	"app/routes"
	"app/services"
)

var defaultTrustedProxies = []string{
	"127.0.0.0/8",
	"::1/128",
	"10.0.0.0/8",
	"172.16.0.0/12",
	"192.168.0.0/16",
	"100.64.0.0/10",
	"fc00::/7",
}

func Options() laravel.Options {
	var (
		trustedProxies    []string
		hasTrustedProxies bool
	)

	return laravel.Options{
		Configure: func(_ *config.Config, env *config.Env) {
			if raw := strings.TrimSpace(env.String("TRUSTED_PROXIES", "")); raw != "" {
				hasTrustedProxies = true
				trustedProxies = parseTrustedProxies(raw)
			}
		},
		Routes: laravel.Routes{
			Web:      routes.Web,
			API:      routes.API,
			Channels: routes.Channels,
			Health:   "/up",
		},
		Middleware: func(m *laravel.Middleware, cfg *config.Config) {
			switch {
			case hasTrustedProxies:
				m.Proxies = trustedProxies
			case len(m.Proxies) == 0:
				m.Proxies = defaultTrustedProxies
			}

			m.Web.Prepend(middleware.UpgradeHTTPSRedirects{})
			m.Web.Append(auth.Session[models.User]{})

			m.Web.Append(inertia.Middleware{
				Share:     share,
				ErrorPage: "Error",
			})
		},
		Views: resources.Views,

		Head: head.Config{
			Defaults: head.Head{
				Title:         "Tiara Course — Kursus Bahasa Inggris Online Interaktif",
				TitleTemplate: "%s — Tiara Course",
				Description:   "Tiara Course adalah kursus bahasa Inggris online interaktif via Zoom & Google Meet untuk anak, remaja, dan dewasa. Tersedia kelas uji coba, placement test gratis, dan portal pantauan wali murid.",
				Canonical:     head.CurrentURL(),
				Type:          "website",
				SiteName:      "Tiara Course",
				TwitterCard:   "summary_large_image",
				Images: []head.Image{
					{
						URL:    "/images/hero-english.jpg",
						Alt:    "Tiara Course — Kursus Bahasa Inggris Online Interaktif",
						Width:  1200,
						Height: 800,
					},
				},
				Meta: map[string]string{
					"og:locale": "id_ID",
					"keywords":  "kursus bahasa inggris online, les bahasa inggris anak, les bahasa inggris SD SMP SMA, belajar speaking online, persiapan TOEFL IELTS, Tiara Course",
					"author":    "Tiara Course",
				},
				ThemeColors: []head.ThemeColor{
					{Color: "#164B38"},
					{Color: "#101513", Media: head.Dark},
				},
				Icons: []head.Icon{
					{Href: "/favicon.ico", Sizes: "any"},
					{Href: "/favicon-32x32.png", Type: "image/png", Sizes: "32x32"},
					head.AppleTouchIcon("/apple-touch-icon.png", "180x180"),
				},
				Manifest:   "/site.webmanifest",
				Preconnect: []string{"https://fonts.bunny.net"},
			},
			Errors: func(status int) head.Head {
				if status == http.StatusNotFound {
					return head.Head{
						Title:       "Halaman Tidak Ditemukan",
						Description: "Halaman yang Anda cari tidak ditemukan di Tiara Course.",
						Robots:      "noindex, follow",
					}
				}
				return head.Head{
					Robots: "noindex, follow",
				}
			},
		},

		Drivers:    []db.Driver{postgres.Driver},
		Migrations: migrations.All,
		Schema:     schema.Dumps,
		Seeders:    seeders.All,

		Commands:  commands.All,
		Schedule:  commands.Schedule,
		Listeners: listeners.All,
		Jobs:      jobs.All,

		Services: laravel.BuildServices(services.New),
	}
}

func share(r *web.Request) (inertia.Props, error) {
	user := models.CurrentUser(r)
	props := inertia.Props{
		"name":   config.From(r).App.Name,
		"status": r.Session().Get("status"),
		"auth": map[string]any{
			"user": user,
		},
	}

	if user != nil && user.IsAdmin() {
		pendingRegs, err := model.Query[models.Registration]().
			WhereEq("status", models.RegistrationPending).
			Count(r)
		if err != nil {
			return nil, err
		}

		pendingInvs, err := model.Query[models.Invoice]().
			WhereEq("status", models.InvoicePendingVerification).
			Count(r)
		if err != nil {
			return nil, err
		}

		openSupportTickets, err := model.Query[models.SupportTicket]().
			WhereIn("status", []string{models.TicketStatusOpen, models.TicketStatusInProgress}).
			Count(r)
		if err != nil {
			return nil, err
		}

		props["adminCounts"] = map[string]int{
			"pendingRegistrations": pendingRegs,
			"pendingInvoices":      pendingInvs,
			"openSupportTickets":   openSupportTickets,
		}
	}

	if user != nil && (user.IsTeacher() || user.IsAdmin()) {
		pendingGrades, err := countPendingGrades(r, user)
		if err != nil {
			return nil, err
		}
		props["teacherCounts"] = map[string]int{
			"pendingGrades": pendingGrades,
		}
	}

	return props, nil
}

func countPendingGrades(r *web.Request, user *models.User) (int, error) {
	query := model.Query[models.CourseClass]().
		WithQuery("class_sessions", func(q *model.Builder[models.ClassSession]) *model.Builder[models.ClassSession] {
			return q.With("attendances")
		}).
		WithQuery("enrollments", func(q *model.Builder[models.Enrollment]) *model.Builder[models.Enrollment] {
			return q.WhereEq("status", models.EnrollmentActive).With("attendances")
		})
	if !user.IsAdmin() {
		query = query.WhereEq("teacher_id", user.ID)
	}

	classes, err := query.Get(r)
	if err != nil {
		return 0, err
	}

	count := 0
	for _, cls := range classes {
		for _, sess := range cls.ClassSessions {
			for _, a := range sess.Attendances {
				if a.Status == models.AttendancePresent && a.Score == nil {
					count++
					break
				}
			}
		}
		for _, enr := range cls.Enrollments {
			if enr.FinalScore != nil || enr.SessionsQuota <= 0 {
				continue
			}
			var used int64
			for _, a := range enr.Attendances {
				if a.Status == models.AttendancePresent || a.Status == models.AttendanceAbsent {
					used++
				}
			}
			if used >= enr.SessionsQuota {
				count++
			}
		}
	}
	return count, nil
}

func parseTrustedProxies(raw string) []string {
	switch strings.ToLower(strings.TrimSpace(raw)) {
	case "", "none", "false", "off":
		return nil
	}

	var proxies []string
	for part := range strings.SplitSeq(raw, ",") {
		if trimmed := strings.TrimSpace(part); trimmed != "" {
			proxies = append(proxies, trimmed)
		}
	}
	return proxies
}
