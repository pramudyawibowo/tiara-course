package welcome

import (
	laravel "go.laravel.com"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

func Show(r *web.Request) *web.Response {
	programs, err := model.Query[models.Program]().
		WhereEq("is_active", true).
		WithQuery("course_classes", func(q *model.Builder[models.CourseClass]) *model.Builder[models.CourseClass] {
			return q.WhereEq("is_active", true).OrderBy("id")
		}).
		OrderBy("id").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	landing, err := models.CurrentLandingContent(r)
	if err != nil {
		return web.Fail(err)
	}

	totalTestimonials, err := model.Query[models.Testimonial]().Count(r)
	if err != nil {
		return web.Fail(err)
	}
	var testimonials []models.Testimonial
	if totalTestimonials == 0 {
		testimonials = models.DefaultTestimonials()
	} else {
		testimonials, err = model.Query[models.Testimonial]().
			WhereEq("is_active", true).
			OrderBy("sort_order").
			OrderBy("id").
			Get(r)
		if err != nil {
			return web.Fail(err)
		}
	}

	totalFAQs, err := model.Query[models.FAQ]().Count(r)
	if err != nil {
		return web.Fail(err)
	}
	var faqs []models.FAQ
	if totalFAQs == 0 {
		faqs = models.DefaultFAQs()
	} else {
		faqs, err = model.Query[models.FAQ]().
			WhereEq("is_active", true).
			OrderBy("sort_order").
			OrderBy("id").
			Get(r)
		if err != nil {
			return web.Fail(err)
		}
	}

	return inertia.Render("Welcome", inertia.Props{
		"laravelVersion": laravel.Version,
		"programs":       programs,
		"landing":        landing,
		"testimonials":   testimonials,
		"faqs":           faqs,
	})
}
