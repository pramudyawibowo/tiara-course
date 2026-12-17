package paymentmethods

import (
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/storage"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

type PaymentMethodForm struct {
	BankName      string      `json:"bank_name"`
	AccountName   string      `json:"account_name"`
	AccountNumber string      `json:"account_number"`
	Instructions  *string     `json:"instructions"`
	QrisImage     *web.Upload `json:"qris_image"`
	IsActive      bool        `json:"is_active"`
	SortOrder     int64       `json:"sort_order"`
}

func (f *PaymentMethodForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.BankName, rule.Required, rule.Max(100)),
		rule.Field(&f.AccountName, rule.Required, rule.Max(150)),
		rule.Field(&f.AccountNumber, rule.Required, rule.Max(80)),
		rule.Field(&f.Instructions, rule.Max(500)),
		rule.Field(&f.QrisImage, rule.Image, rule.Max(4096)),
		rule.Field(&f.SortOrder, rule.Min(0), rule.Max(999)),
	)
}

func Store(r *web.Request) *web.Response {
	form, err := r.Validate[PaymentMethodForm]()
	if err != nil {
		return web.Fail(err)
	}

	var qrisPath *string
	if form.QrisImage != nil {
		path, err := form.QrisImage.Store(r, storage.Use("public"), "qris")
		if err != nil {
			return web.Fail(err)
		}
		qrisPath = &path
	}

	method := models.PaymentMethod{
		BankName:      form.BankName,
		AccountName:   form.AccountName,
		AccountNumber: form.AccountNumber,
		Instructions:  form.Instructions,
		QrisImagePath: qrisPath,
		IsActive:      form.IsActive,
		SortOrder:     form.SortOrder,
	}
	if err := model.Create(r, &method); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Metode pembayaran "+method.BankName+" berhasil ditambahkan.")
	return web.Back()
}

func Update(r *web.Request) *web.Response {
	method, err := model.FromRoute[models.PaymentMethod](r, "method")
	if err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[PaymentMethodForm]()
	if err != nil {
		return web.Fail(err)
	}

	if form.QrisImage != nil {
		if method.QrisImagePath != nil && *method.QrisImagePath != "" {
			_ = storage.Use("public").Delete(r, *method.QrisImagePath)
		}
		path, err := form.QrisImage.Store(r, storage.Use("public"), "qris")
		if err != nil {
			return web.Fail(err)
		}
		method.QrisImagePath = &path
	}

	method.BankName = form.BankName
	method.AccountName = form.AccountName
	method.AccountNumber = form.AccountNumber
	method.Instructions = form.Instructions
	method.IsActive = form.IsActive
	method.SortOrder = form.SortOrder

	if err := model.Save(r, &method); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Metode pembayaran berhasil diperbarui.")
	return web.Back()
}

func Destroy(r *web.Request) *web.Response {
	method, err := model.FromRoute[models.PaymentMethod](r, "method")
	if err != nil {
		return web.Fail(err)
	}

	if method.QrisImagePath != nil && *method.QrisImagePath != "" {
		_ = storage.Use("public").Delete(r, *method.QrisImagePath)
	}

	if err := model.Delete(r, &method); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Metode pembayaran berhasil dihapus.")
	return web.Back()
}
