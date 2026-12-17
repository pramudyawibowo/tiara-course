package invoices

import (
	"go.laravel.com/auth"
	"go.laravel.com/date"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/storage"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

type UploadProofForm struct {
	Proof *web.Upload `json:"proof"`
	Notes *string     `json:"notes"`
}

func (f *UploadProofForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Proof, rule.Required, rule.Image, rule.Max(4096)),
		rule.Field(&f.Notes, rule.Max(500)),
	)
}

func Show(r *web.Request) *web.Response {
	invoice, err := model.FromRoute[models.Invoice](r, "invoice")
	if err != nil {
		return web.Fail(err)
	}

	student, err := model.Query[models.User]().WhereEq("id", invoice.StudentID).First(r)
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.Authorize(r, models.ManageInvoice(&invoice, &student)); err != nil {
		return web.Fail(err)
	}

	var proofURL string
	if invoice.PaymentProofPath != nil && *invoice.PaymentProofPath != "" {
		if u, err := storage.Use("public").URL(r, *invoice.PaymentProofPath); err == nil {
			proofURL = u
		}
	}

	landing, err := models.CurrentLandingContent(r)
	if err != nil {
		return web.Fail(err)
	}

	var className, programName string
	if invoice.EnrollmentID != nil {
		enr, err := model.Query[models.Enrollment]().
			WhereEq("id", *invoice.EnrollmentID).
			With("course_class.program").
			First(r)
		if err == nil && enr.CourseClass != nil {
			className = enr.CourseClass.Name
			if enr.CourseClass.Program != nil {
				programName = enr.CourseClass.Program.Name
			}
		}
	} else if invoice.RegistrationID != nil {
		reg, err := model.Query[models.Registration]().
			WhereEq("id", *invoice.RegistrationID).
			With("program", "course_class").
			First(r)
		if err == nil {
			if reg.Program != nil {
				programName = reg.Program.Name
			}
			if reg.CourseClass != nil {
				className = reg.CourseClass.Name
			}
		}
	}

	return inertia.Render("Invoices/Receipt", inertia.Props{
		"invoice": map[string]any{
			"id":                invoice.ID,
			"invoice_number":    invoice.InvoiceNumber,
			"title":             invoice.Title,
			"amount":            invoice.Amount,
			"due_date":          invoice.DueDate,
			"status":            invoice.Status,
			"payment_notes":     invoice.PaymentNotes,
			"payment_proof_url": proofURL,
			"paid_at":           invoice.PaidAt,
			"verified_at":       invoice.VerifiedAt,
			"created_at":        invoice.CreatedAt,
			"sessions_added":    invoice.SessionsAdded,
			"student":           student,
		},
		"programName": programName,
		"className":   className,
		"contact": map[string]string{
			"whatsapp": landing.ContactWhatsapp,
			"email":    landing.ContactEmail,
		},
	})
}

func UploadProof(r *web.Request) *web.Response {
	invoice, err := model.FromRoute[models.Invoice](r, "invoice")
	if err != nil {
		return web.Fail(err)
	}

	student, err := model.Query[models.User]().WhereEq("id", invoice.StudentID).First(r)
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.Authorize(r, models.ManageInvoice(&invoice, &student)); err != nil {
		return web.Fail(err)
	}

	if invoice.Status != models.InvoiceUnpaid && invoice.Status != models.InvoiceRejected {
		inertia.Flash(r, "error", "Tagihan ini tidak dapat diunggah ulang karena sudah diverifikasi atau sedang menunggu verifikasi.")
		return web.Back()
	}

	form, err := r.Validate[UploadProofForm]()
	if err != nil {
		return web.Fail(err)
	}

	path, err := form.Proof.Store(r, storage.Use("public"), "payment-proofs")
	if err != nil {
		return web.Fail(err)
	}

	now := date.Now(r)
	invoice.PaymentProofPath = &path
	invoice.PaymentNotes = form.Notes
	invoice.Status = models.InvoicePendingVerification
	invoice.PaidAt = &now

	if err := model.Save(r, &invoice); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Bukti pembayaran berhasil diunggah dan menunggu verifikasi Admin.")

	return web.Back()
}
