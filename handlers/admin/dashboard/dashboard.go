package dashboard

import (
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/storage"
	"go.laravel.com/web"

	"app/models"
)

type InvoiceSummary struct {
	models.Invoice
	PaymentProofURL string `json:"payment_proof_url,omitempty"`
}

func Show(r *web.Request) *web.Response {
	pendingRegistrations, err := model.Query[models.Registration]().
		WhereEq("status", models.RegistrationPending).
		With("program", "course_class").
		OrderByDesc("id").
		Limit(5).
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	pendingInvoices, err := model.Query[models.Invoice]().
		WhereEq("status", models.InvoicePendingVerification).
		With("student").
		OrderByDesc("id").
		Limit(5).
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	disk := storage.Use("public")
	invoiceItems := make([]InvoiceSummary, 0, len(pendingInvoices))
	for _, inv := range pendingInvoices {
		item := InvoiceSummary{Invoice: inv}
		if inv.PaymentProofPath != nil && *inv.PaymentProofPath != "" {
			if url, err := disk.URL(r, *inv.PaymentProofPath); err == nil {
				item.PaymentProofURL = url
			}
		}
		invoiceItems = append(invoiceItems, item)
	}

	pendingRegCount, err := model.Query[models.Registration]().
		WhereEq("status", models.RegistrationPending).
		Count(r)
	if err != nil {
		return web.Fail(err)
	}

	activeStudentCount, err := model.Query[models.User]().
		WhereEq("role", models.RoleStudent).
		Count(r)
	if err != nil {
		return web.Fail(err)
	}

	activeClassCount, err := model.Query[models.CourseClass]().
		WhereEq("is_active", true).
		Count(r)
	if err != nil {
		return web.Fail(err)
	}

	activeProgramCount, err := model.Query[models.Program]().
		WhereEq("is_active", true).
		Count(r)
	if err != nil {
		return web.Fail(err)
	}

	pendingInvoiceCount, err := model.Query[models.Invoice]().
		WhereEq("status", models.InvoicePendingVerification).
		Count(r)
	if err != nil {
		return web.Fail(err)
	}

	unpaidInvoiceCount, err := model.Query[models.Invoice]().
		WhereEq("status", models.InvoiceUnpaid).
		Count(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Admin/Dashboard", inertia.Props{
		"stats": map[string]any{
			"pendingRegistrations": pendingRegCount,
			"activeStudents":       activeStudentCount,
			"activeClasses":        activeClassCount,
			"activePrograms":       activeProgramCount,
			"pendingInvoices":      pendingInvoiceCount,
			"unpaidInvoices":       unpaidInvoiceCount,
		},
		"pendingRegistrations": pendingRegistrations,
		"pendingInvoices":      invoiceItems,
	})
}
