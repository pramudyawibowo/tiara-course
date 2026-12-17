package profile

import (
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

type UpdateProfileForm struct {
	Name  string  `json:"name"`
	Phone *string `json:"phone"`
}

func (f *UpdateProfileForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(150)),
		rule.Field(&f.Phone, rule.Max(30)),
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
	user.Name = form.Name
	user.Phone = form.Phone

	if err := model.Save(r, user); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Profil akun berhasil diperbarui.")
	return web.Back()
}
