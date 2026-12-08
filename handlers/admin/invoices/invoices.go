package invoices

import (
	"time"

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

func Index(r *web.Request) *web.Response {
	invoices, err := model.Query[models.Invoice]().
		With("student").
		OrderByDesc("id").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	disk := storage.Use("public")
	items := make([]InvoiceItem, 0, len(invoices))
	for _, inv := range invoices {
		item := InvoiceItem{Invoice: inv}
		if inv.PaymentProofPath != nil && *inv.PaymentProofPath != "" {
			if url, err := disk.URL(r, *inv.PaymentProofPath); err == nil {
				item.PaymentProofURL = url
			}
		}
		items = append(items, item)
	}

	return inertia.Render("Admin/Invoices/Index", inertia.Props{
		"invoices": items,
	})
}

func Verify(r *web.Request) *web.Response {
	invoice, err := model.FromRoute[models.Invoice](r, "invoice")
	if err != nil {
		return web.Fail(err)
	}

	now := time.Now()
	invoice.Status = models.InvoicePaid
	invoice.VerifiedAt = &now

	if err := model.Save(r, &invoice); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Pembayaran "+invoice.InvoiceNumber+" berhasil diverifikasi (Lunas).")
	return web.Back()
}

func Reject(r *web.Request) *web.Response {
	invoice, err := model.FromRoute[models.Invoice](r, "invoice")
	if err != nil {
		return web.Fail(err)
	}

	invoice.Status = models.InvoiceRejected

	if err := model.Save(r, &invoice); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Bukti pembayaran "+invoice.InvoiceNumber+" ditolak.")
	return web.Back()
}
