package welcome

import (
	"fmt"
	"strings"

	laravel "go.laravel.com"
	"go.laravel.com/head"
	"go.laravel.com/head/jsonld"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/urls"
	"go.laravel.com/web"

	"app/models"
	"app/services"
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

	applyHomeHead(r, landing, programs, testimonials, faqs)

	return inertia.Render("Welcome", inertia.Props{
		"laravelVersion": laravel.Version,
		"programs":       programs,
		"landing":        landing,
		"testimonials":   testimonials,
		"faqs":           faqs,
		"aiChatEnabled":  services.From(r).AI.IsEnabled(),
	})
}

func applyHomeHead(
	r *web.Request,
	landing models.LandingContent,
	programs []models.Program,
	testimonials []models.Testimonial,
	faqs []models.FAQ,
) {
	homeURL := urls.To(r, "/")
	logoURL := urls.To(r, "/images/logo.png")

	description := strings.TrimSpace(landing.HeroSubtitle)
	if description == "" {
		description = "Kursus bahasa Inggris online interaktif via Zoom & Google Meet untuk anak, remaja, dan dewasa."
	}

	org := jsonld.Thing{
		"@type":       "EducationalOrganization",
		"name":        "Tiara Course",
		"url":         homeURL,
		"logo":        logoURL,
		"description": description,
	}
	if email := strings.TrimSpace(landing.ContactEmail); email != "" {
		org["email"] = email
	}
	if wa := strings.TrimSpace(landing.ContactWhatsapp); wa != "" {
		org["telephone"] = wa
	}
	if len(testimonials) > 0 {
		var sum int64
		for _, t := range testimonials {
			sum += max(1, min(5, t.Rating))
		}
		avg := float64(sum) / float64(len(testimonials))
		org["aggregateRating"] = jsonld.Thing{
			"@type":       "AggregateRating",
			"ratingValue": fmt.Sprintf("%.1f", avg),
			"bestRating":  "5",
			"worstRating": "1",
			"ratingCount": len(testimonials),
		}
	}

	schemas := []head.Schema{
		jsonld.WebSite{
			Name: "Tiara Course",
			URL:  homeURL,
		},
		org,
	}

	if len(programs) > 0 {
		items := make([]jsonld.Thing, 0, len(programs))
		for idx, p := range programs {
			course := jsonld.Thing{
				"@type": "Course",
				"name":  p.Name,
				"provider": jsonld.Thing{
					"@type": "EducationalOrganization",
					"name":  "Tiara Course",
					"url":   homeURL,
				},
				"offers": jsonld.Offer{
					Price:        fmt.Sprintf("%d", p.Fee),
					Currency:     "IDR",
					Availability: jsonld.OnlineOnly,
					URL:          urls.To(r, fmt.Sprintf("/register?program=%d", p.ID)),
				},
			}
			if desc := strings.TrimSpace(p.Description); desc != "" {
				course["description"] = desc
			}
			if lvl := strings.TrimSpace(p.Level); lvl != "" {
				course["educationalLevel"] = lvl
			}
			items = append(items, jsonld.Thing{
				"@type":    "ListItem",
				"position": idx + 1,
				"item":     course,
			})
		}
		schemas = append(schemas, jsonld.Thing{
			"@type":           "ItemList",
			"name":            "Program Kursus Bahasa Inggris Tiara Course",
			"itemListElement": items,
		})
	}

	if len(faqs) > 0 {
		faqList := make(jsonld.FAQ, 0, len(faqs))
		for _, item := range faqs {
			q := strings.TrimSpace(item.Question)
			a := strings.TrimSpace(item.Answer)
			if q != "" && a != "" {
				faqList = append(faqList, jsonld.Question{Question: q, Answer: a})
			}
		}
		if len(faqList) > 0 {
			schemas = append(schemas, faqList)
		}
	}

	pageHead := head.Head{
		Title:         "Tiara Course — Kursus Bahasa Inggris Online Interaktif",
		TitleTemplate: "%s",
		Description:   description,
		Schemas:       schemas,
	}
	if img := strings.TrimSpace(landing.HeroImageURL); img != "" {
		pageHead.Images = []head.Image{
			{
				URL:    img,
				Alt:    "Suasana kelas bahasa Inggris online interaktif di Tiara Course",
				Width:  1200,
				Height: 800,
			},
		}
	}

	head.Merge(r, pageHead)
}
