package invoices

import (
	"context"
	"errors"

	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/storage"
	"go.laravel.com/web"

	"app/models"
)

var errInvoiceNotPending = errors.New("invoice is not pending verification")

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
	routeInv, err := model.FromRoute[models.Invoice](r, "invoice")
	if err != nil {
		return web.Fail(err)
	}

	var invNumber string
	err = db.Transaction(r, func(ctx context.Context) error {
		invoice, err := model.Query[models.Invoice]().
			WhereEq("id", routeInv.ID).
			LockForUpdate().
			First(ctx)
		if err != nil {
			return err
		}

		if invoice.Status != models.InvoicePendingVerification {
			return errInvoiceNotPending
		}

		now := date.Now(ctx)
		invoice.Status = models.InvoicePaid
		invoice.VerifiedAt = &now
		if invoice.PaidAt == nil {
			invoice.PaidAt = &now
		}

		if err := model.Save(ctx, &invoice); err != nil {
			return err
		}

		invNumber = invoice.InvoiceNumber
		return nil
	})
	if errors.Is(err, errInvoiceNotPending) {
		inertia.Flash(r, "error", "Hanya tagihan berstatus Menunggu Verifikasi yang dapat diverifikasi.")
		return web.Back()
	}
	if err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Pembayaran "+invNumber+" berhasil diverifikasi (Lunas).")
	return web.Back()
}

func Reject(r *web.Request) *web.Response {
	routeInv, err := model.FromRoute[models.Invoice](r, "invoice")
	if err != nil {
		return web.Fail(err)
	}

	var invNumber string
	err = db.Transaction(r, func(ctx context.Context) error {
		invoice, err := model.Query[models.Invoice]().
			WhereEq("id", routeInv.ID).
			LockForUpdate().
			First(ctx)
		if err != nil {
			return err
		}

		if invoice.Status != models.InvoicePendingVerification {
			return errInvoiceNotPending
		}

		invoice.Status = models.InvoiceRejected
		invoice.VerifiedAt = nil

		if err := model.Save(ctx, &invoice); err != nil {
			return err
		}

		invNumber = invoice.InvoiceNumber
		return nil
	})
	if errors.Is(err, errInvoiceNotPending) {
		inertia.Flash(r, "error", "Hanya tagihan berstatus Menunggu Verifikasi yang dapat ditolak.")
		return web.Back()
	}
	if err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Bukti pembayaran "+invNumber+" ditolak. Murid/wali dapat mengunggah ulang bukti baru.")
	return web.Back()
}
