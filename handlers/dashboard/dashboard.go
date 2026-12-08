package dashboard

import (
	"errors"

	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

type StudentOverview struct {
	Student     models.User         `json:"student"`
	Enrollments []models.Enrollment `json:"enrollments"`
	Invoices    []models.Invoice    `json:"invoices"`
}

func Show(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	if user.IsAdmin() {
		return web.Redirect("/admin")
	}

	if user.IsGuardian() {
		children, err := model.Query[models.User]().
			Where("guardian_id", "=", user.ID).
			OrderBy("id").
			Get(r)
		if err != nil {
			return web.Fail(err)
		}

		overviews := make([]StudentOverview, 0, len(children))
		for _, child := range children {
			overview, err := buildStudentOverview(r, child)
			if err != nil {
				return web.Fail(err)
			}
			overviews = append(overviews, overview)
		}

		return inertia.Render("Dashboard/Index", inertia.Props{
			"role":     user.Role,
			"students": overviews,
		})
	}

	overview, err := buildStudentOverview(r, *user)
	if err != nil {
		return web.Fail(err)
	}

	var guardian *models.User
	if user.GuardianID != nil {
		found, err := model.Query[models.User]().Where("id", "=", *user.GuardianID).First(r)
		var notFound *db.NotFoundError
		if err != nil && !errors.As(err, &notFound) {
			return web.Fail(err)
		}
		if err == nil {
			guardian = &found
		}
	}

	return inertia.Render("Dashboard/Index", inertia.Props{
		"role":     user.Role,
		"students": []StudentOverview{overview},
		"guardian": guardian,
	})
}

func buildStudentOverview(r *web.Request, student models.User) (StudentOverview, error) {
	enrollments, err := model.Query[models.Enrollment]().
		Where("student_id", "=", student.ID).
		With("course_class").
		OrderByDesc("id").
		Get(r)
	if err != nil {
		return StudentOverview{}, err
	}

	for i := range enrollments {
		if enrollments[i].CourseClass != nil {
			prog, err := model.Query[models.Program]().
				Where("id", "=", enrollments[i].CourseClass.ProgramID).
				First(r)
			if err == nil {
				enrollments[i].CourseClass.Program = &prog
			}
		}
	}

	invoices, err := model.Query[models.Invoice]().
		Where("student_id", "=", student.ID).
		OrderByDesc("id").
		Get(r)
	if err != nil {
		return StudentOverview{}, err
	}

	return StudentOverview{
		Student:     student,
		Enrollments: enrollments,
		Invoices:    invoices,
	}, nil
}
