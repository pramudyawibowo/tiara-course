package whatsapptests

import (
	"context"
	"strings"

	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
	"app/services"
	"app/whatsapp"
)

type SendTestForm struct {
	Phone   string `json:"phone"`
	Message string `json:"message"`
}

func (f *SendTestForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Phone,
			rule.Required,
			rule.Max(30),
			rule.Func(func(_ context.Context, field validation.Field) error {
				if !whatsapp.IsValidPhone(field.String()) {
					return field.Fail("Format nomor WhatsApp tidak valid (contoh: 081234567890 atau 6281234567890).")
				}
				return nil
			}),
		),
		rule.Field(&f.Message, rule.Required, rule.Max(1000)),
	)
}

func Store(r *web.Request) *web.Response {
	form, err := r.Validate[SendTestForm]()
	if err != nil {
		return web.Fail(err)
	}

	normalized, _ := whatsapp.NormalizePhone(form.Phone)
	client := services.From(r).WhatsApp
	recipient := "Uji Kirim Admin"

	if !client.IsConfigured() {
		entry := models.WhatsappLog{
			Direction:     models.WhatsAppDirectionOutbound,
			Phone:         normalized,
			RecipientName: &recipient,
			EventType:     "admin_test",
			Message:       strings.TrimSpace(form.Message),
			Status:        models.WhatsAppStatusSkipped,
			ErrorMessage:  new("GOWA belum dikonfigurasi (GOWA_URL kosong)."),
		}
		_ = model.Create(r, &entry)
		inertia.Flash(r, "error", "GOWA belum dikonfigurasi. Atur variabel GOWA_URL di file .env terlebih dahulu.")
		return web.Back()
	}

	result, sendErr := client.SendText(r, normalized, strings.TrimSpace(form.Message))
	entry := models.WhatsappLog{
		Direction:     models.WhatsAppDirectionOutbound,
		Phone:         normalized,
		RecipientName: &recipient,
		EventType:     "admin_test",
		Message:       strings.TrimSpace(form.Message),
		Status:        models.WhatsAppStatusSent,
	}
	if result.MessageID != "" {
		entry.ProviderMessageID = &result.MessageID
	}
	if sendErr != nil {
		entry.Status = models.WhatsAppStatusFailed
		entry.ErrorMessage = new(sendErr.Error())
		_ = model.Create(r, &entry)
		inertia.Flash(r, "error", "Gagal mengirim pesan via GOWA: "+sendErr.Error())
		return web.Back()
	}

	_ = model.Create(r, &entry)
	inertia.Flash(r, "toast", "Pesan uji coba berhasil dikirim ke WhatsApp "+normalized+" melalui GOWA.")
	return web.Back()
}
