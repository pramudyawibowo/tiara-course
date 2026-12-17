package bootstrap

import (
	laravel "go.laravel.com"
	"go.laravel.com/auth"
	"go.laravel.com/config"
	"go.laravel.com/db"
	"go.laravel.com/db/postgres"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/commands"
	"app/database/migrations"
	"app/database/schema"
	"app/database/seeders"
	"app/jobs"
	"app/listeners"
	"app/models"
	"app/resources"
	"app/routes"
	"app/services"
)

func Options() laravel.Options {
	return laravel.Options{
		Routes: laravel.Routes{
			Web:      routes.Web,
			API:      routes.API,
			Channels: routes.Channels,
			Health:   "/up",
		},
		Middleware: func(m *laravel.Middleware, cfg *config.Config) {
			m.Web.Append(auth.Session[models.User]{})

			m.Web.Append(inertia.Middleware{
				Share:     share,
				ErrorPage: "Error",
			})
		},
		Views: resources.Views,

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

		props["adminCounts"] = map[string]int{
			"pendingRegistrations": pendingRegs,
			"pendingInvoices":      pendingInvs,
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
