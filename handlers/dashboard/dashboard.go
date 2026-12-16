package dashboard

import (
	"errors"

	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/storage"
	"go.laravel.com/web"

	"app/models"
)

type InvoiceItem struct {
	models.Invoice
	PaymentProofURL string `json:"payment_proof_url,omitempty"`
}

type StudentOverview struct {
	Student     models.User         `json:"student"`
	Enrollments []models.Enrollment `json:"enrollments"`
	Invoices    []InvoiceItem       `json:"invoices"`
}

func Show(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	if user.IsAdmin() {
		return web.Redirect("/admin")
	}

	if user.IsGuardian() {
		children, err := model.Query[models.User]().
			WhereEq("guardian_id", user.ID).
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
		found, err := model.Query[models.User]().WhereEq("id", *user.GuardianID).First(r)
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
		WhereEq("student_id", student.ID).
		With("course_class.program").
		OrderByDesc("id").
		Get(r)
	if err != nil {
		return StudentOverview{}, err
	}

	invoices, err := model.Query[models.Invoice]().
		WhereEq("student_id", student.ID).
		OrderByDesc("id").
		Get(r)
	if err != nil {
		return StudentOverview{}, err
	}

	disk := storage.Use("public")
	invoiceItems := make([]InvoiceItem, 0, len(invoices))
	for _, inv := range invoices {
		item := InvoiceItem{Invoice: inv}
		if inv.PaymentProofPath != nil && *inv.PaymentProofPath != "" {
			if url, err := disk.URL(r, *inv.PaymentProofPath); err == nil {
				item.PaymentProofURL = url
			}
		}
		invoiceItems = append(invoiceItems, item)
	}

	return StudentOverview{
		Student:     student,
		Enrollments: enrollments,
		Invoices:    invoiceItems,
	}, nil
}
