package invoices

import (
	"time"

	"go.laravel.com/auth"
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

func UploadProof(r *web.Request) *web.Response {
	invoice, err := model.FromRoute[models.Invoice](r, "invoice")
	if err != nil {
		return web.Fail(err)
	}

	student, err := model.Query[models.User]().Where("id", "=", invoice.StudentID).First(r)
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.Authorize(r, models.ManageInvoice(&invoice, &student)); err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[UploadProofForm]()
	if err != nil {
		return web.Fail(err)
	}

	path, err := form.Proof.Store(r, storage.Use("public"), "payment-proofs")
	if err != nil {
		return web.Fail(err)
	}

	now := time.Now()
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
