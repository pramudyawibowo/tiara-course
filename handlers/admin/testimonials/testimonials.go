package testimonials

import (
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

type TestimonialForm struct {
	AuthorName string `json:"author_name"`
	AuthorRole string `json:"author_role"`
	Quote      string `json:"quote"`
	Rating     int64  `json:"rating"`
	IsActive   bool   `json:"is_active"`
	SortOrder  int64  `json:"sort_order"`
}

func (f *TestimonialForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.AuthorName, rule.Required, rule.Max(120)),
		rule.Field(&f.AuthorRole, rule.Required, rule.Max(120)),
		rule.Field(&f.Quote, rule.Required, rule.Max(800)),
		rule.Field(&f.Rating, rule.Min(1), rule.Max(5)),
		rule.Field(&f.SortOrder, rule.Min(0), rule.Max(999)),
	)
}

func Store(r *web.Request) *web.Response {
	form, err := r.Validate[TestimonialForm]()
	if err != nil {
		return web.Fail(err)
	}

	item := models.Testimonial{
		AuthorName: form.AuthorName,
		AuthorRole: form.AuthorRole,
		Quote:      form.Quote,
		Rating:     form.Rating,
		IsActive:   form.IsActive,
		SortOrder:  form.SortOrder,
	}
	if err := model.Create(r, &item); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Testimoni berhasil ditambahkan.")
	return web.Back()
}

func Update(r *web.Request) *web.Response {
	item, err := model.FromRoute[models.Testimonial](r, "testimonial")
	if err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[TestimonialForm]()
	if err != nil {
		return web.Fail(err)
	}

	item.AuthorName = form.AuthorName
	item.AuthorRole = form.AuthorRole
	item.Quote = form.Quote
	item.Rating = form.Rating
	item.IsActive = form.IsActive
	item.SortOrder = form.SortOrder

	if err := model.Save(r, &item); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Testimoni berhasil diperbarui.")
	return web.Back()
}

func Destroy(r *web.Request) *web.Response {
	item, err := model.FromRoute[models.Testimonial](r, "testimonial")
	if err != nil {
		return web.Fail(err)
	}

	if err := model.Delete(r, &item); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Testimoni berhasil dihapus.")
	return web.Back()
}
