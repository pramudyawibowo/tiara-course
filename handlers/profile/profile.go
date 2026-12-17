package profile

import (
	"context"
	"strings"

	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
	"app/whatsapp"
)

type UpdateProfileForm struct {
	Name  string  `json:"name"`
	Phone *string `json:"phone"`
}

func (f *UpdateProfileForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(150)),
		rule.Field(&f.Phone,
			rule.Max(30),
			rule.Func(func(_ context.Context, field validation.Field) error {
				raw := strings.TrimSpace(field.String())
				if raw != "" && !whatsapp.IsValidPhone(raw) {
					return field.Fail("Format nomor WhatsApp tidak valid (contoh: 081234567890).")
				}
				return nil
			}),
		),
	)
}

func Edit(r *web.Request) *web.Response {
	return inertia.Render("Profile/Edit", inertia.Props{})
}

func Update(r *web.Request) *web.Response {
	form, err := r.Validate[UpdateProfileForm]()
	if err != nil {
		return web.Fail(err)
	}

	user := models.CurrentUser(r)
	var phone *string
	if form.Phone != nil {
		if trimmed := strings.TrimSpace(*form.Phone); trimmed != "" {
			phone = &trimmed
		}
	}

	phoneOptional := user.IsStudent() && user.GuardianID != nil
	if phone == nil && !phoneOptional {
		return web.Invalid("phone", "Nomor WhatsApp wajib diisi (opsional hanya jika akun murid terhubung dengan wali murid).")
	}

	user.Name = form.Name
	user.Phone = phone

	if err := model.Save(r, user); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Profil akun berhasil diperbarui.")
	return web.Back()
}
