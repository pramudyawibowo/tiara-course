package faqs

import (
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

type FAQForm struct {
	Question  string `json:"question"`
	Answer    string `json:"answer"`
	IsActive  bool   `json:"is_active"`
	SortOrder int64  `json:"sort_order"`
}

func (f *FAQForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Question, rule.Required, rule.Max(255)),
		rule.Field(&f.Answer, rule.Required, rule.Max(1500)),
		rule.Field(&f.SortOrder, rule.Min(0), rule.Max(999)),
	)
}

func Store(r *web.Request) *web.Response {
	form, err := r.Validate[FAQForm]()
	if err != nil {
		return web.Fail(err)
	}

	item := models.FAQ{
		Question:  form.Question,
		Answer:    form.Answer,
		IsActive:  form.IsActive,
		SortOrder: form.SortOrder,
	}
	if err := model.Create(r, &item); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "FAQ berhasil ditambahkan.")
	return web.Back()
}

func Update(r *web.Request) *web.Response {
	item, err := model.FromRoute[models.FAQ](r, "faq")
	if err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[FAQForm]()
	if err != nil {
		return web.Fail(err)
	}

	item.Question = form.Question
	item.Answer = form.Answer
	item.IsActive = form.IsActive
	item.SortOrder = form.SortOrder

	if err := model.Save(r, &item); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "FAQ berhasil diperbarui.")
	return web.Back()
}

func Destroy(r *web.Request) *web.Response {
	item, err := model.FromRoute[models.FAQ](r, "faq")
	if err != nil {
		return web.Fail(err)
	}

	if err := model.Delete(r, &item); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "FAQ berhasil dihapus.")
	return web.Back()
}
