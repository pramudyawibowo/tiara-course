package dashboard

import (
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

func Show(r *web.Request) *web.Response {
	pendingRegistrations, err := model.Query[models.Registration]().
		Where("status", "=", models.RegistrationPending).
		With("program", "course_class").
		OrderByDesc("id").
		Limit(5).
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	pendingInvoices, err := model.Query[models.Invoice]().
		Where("status", "=", models.InvoicePendingVerification).
		With("student").
		OrderByDesc("id").
		Limit(5).
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	pendingRegCount, err := model.Query[models.Registration]().
		Where("status", "=", models.RegistrationPending).
		Count(r)
	if err != nil {
		return web.Fail(err)
	}

	activeStudentCount, err := model.Query[models.User]().
		Where("role", "=", models.RoleStudent).
		Count(r)
	if err != nil {
		return web.Fail(err)
	}

	activeClassCount, err := model.Query[models.CourseClass]().
		Where("is_active", "=", true).
		Count(r)
	if err != nil {
		return web.Fail(err)
	}

	pendingInvoiceCount, err := model.Query[models.Invoice]().
		Where("status", "=", models.InvoicePendingVerification).
		Count(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Admin/Dashboard", inertia.Props{
		"stats": map[string]any{
			"pendingRegistrations": pendingRegCount,
			"activeStudents":       activeStudentCount,
			"activeClasses":        activeClassCount,
			"pendingInvoices":      pendingInvoiceCount,
		},
		"pendingRegistrations": pendingRegistrations,
		"pendingInvoices":      pendingInvoices,
	})
}
