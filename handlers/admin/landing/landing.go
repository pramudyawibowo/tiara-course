package landing

import (
	"context"
	"errors"
	"strings"

	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/storage"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
	"app/whatsapp"
)

type UpdateLandingForm struct {
	HeroBadge        string      `json:"hero_badge"`
	HeroTitle        string      `json:"hero_title"`
	HeroSubtitle     string      `json:"hero_subtitle"`
	HeroCtaPrimary   string      `json:"hero_cta_primary"`
	HeroCtaSecondary string      `json:"hero_cta_secondary"`
	HeroImageURL     string      `json:"hero_image_url"`
	HeroImage        *web.Upload `json:"hero_image"`
	Stat1Value       string      `json:"stat_1_value"`
	Stat1Label       string      `json:"stat_1_label"`
	Stat2Value       string      `json:"stat_2_value"`
	Stat2Label       string      `json:"stat_2_label"`
	Stat3Value       string      `json:"stat_3_value"`
	Stat3Label       string      `json:"stat_3_label"`
	AboutTitle       string      `json:"about_title"`
	AboutDescription string      `json:"about_description"`
	AboutImageURL    string      `json:"about_image_url"`
	AboutImage       *web.Upload `json:"about_image"`
	ProgramsTitle    string      `json:"programs_title"`
	ProgramsSubtitle string      `json:"programs_subtitle"`
	CtaTitle         string      `json:"cta_title"`
	CtaSubtitle      string      `json:"cta_subtitle"`
	CtaButton        string      `json:"cta_button"`
	ContactWhatsapp  string      `json:"contact_whatsapp"`
	ContactEmail     string      `json:"contact_email" transform:"lowercase"`
	FooterTagline    string      `json:"footer_tagline"`
}

func (f *UpdateLandingForm) Rules() validation.Rules {
	safeImageURL := rule.Func(func(_ context.Context, field validation.Field) error {
		raw := strings.TrimSpace(field.String())
		if raw == "" {
			return nil
		}
		if strings.HasPrefix(raw, "/") || strings.HasPrefix(raw, "https://") || strings.HasPrefix(raw, "http://") {
			return nil
		}
		return field.Fail("URL gambar harus berupa path lokal (/images/...) atau alamat http(s)://.")
	})

	return validation.For(f,
		rule.Field(&f.HeroBadge, rule.Required, rule.Max(150)),
		rule.Field(&f.HeroTitle, rule.Required, rule.Max(200)),
		rule.Field(&f.HeroSubtitle, rule.Required, rule.Max(1000)),
		rule.Field(&f.HeroCtaPrimary, rule.Required, rule.Max(80)),
		rule.Field(&f.HeroCtaSecondary, rule.Required, rule.Max(80)),
		rule.Field(&f.HeroImageURL, rule.Required, rule.Max(500), safeImageURL),
		rule.Field(&f.HeroImage, rule.Image, rule.Max(4096)),
		rule.Field(&f.Stat1Value, rule.Required, rule.Max(40)),
		rule.Field(&f.Stat1Label, rule.Required, rule.Max(100)),
		rule.Field(&f.Stat2Value, rule.Required, rule.Max(40)),
		rule.Field(&f.Stat2Label, rule.Required, rule.Max(100)),
		rule.Field(&f.Stat3Value, rule.Required, rule.Max(40)),
		rule.Field(&f.Stat3Label, rule.Required, rule.Max(100)),
		rule.Field(&f.AboutTitle, rule.Required, rule.Max(200)),
		rule.Field(&f.AboutDescription, rule.Required, rule.Max(1200)),
		rule.Field(&f.AboutImageURL, rule.Required, rule.Max(500), safeImageURL),
		rule.Field(&f.AboutImage, rule.Image, rule.Max(4096)),
		rule.Field(&f.ProgramsTitle, rule.Required, rule.Max(200)),
		rule.Field(&f.ProgramsSubtitle, rule.Required, rule.Max(500)),
		rule.Field(&f.CtaTitle, rule.Required, rule.Max(200)),
		rule.Field(&f.CtaSubtitle, rule.Required, rule.Max(500)),
		rule.Field(&f.CtaButton, rule.Required, rule.Max(80)),
		rule.Field(&f.ContactWhatsapp,
			rule.Required,
			rule.Max(60),
			rule.Func(func(_ context.Context, field validation.Field) error {
				if raw := strings.TrimSpace(field.String()); raw != "" && !whatsapp.IsValidPhone(raw) {
					return field.Fail("Format nomor WhatsApp tidak valid (contoh: 081234567890 atau +6281234567890).")
				}
				return nil
			}),
		),
		rule.Field(&f.ContactEmail, rule.Required, rule.Email, rule.Max(150)),
		rule.Field(&f.FooterTagline, rule.Required, rule.Max(255)),
	)
}

func Edit(r *web.Request) *web.Response {
	content, err := models.CurrentLandingContent(r)
	if err != nil {
		return web.Fail(err)
	}

	testimonials, err := model.Query[models.Testimonial]().
		OrderBy("sort_order").
		OrderBy("id").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	faqs, err := model.Query[models.FAQ]().
		OrderBy("sort_order").
		OrderBy("id").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Admin/Landing/Index", inertia.Props{
		"landing":      content,
		"defaults":     models.DefaultLandingContent(),
		"testimonials": testimonials,
		"faqs":         faqs,
	})
}

func Update(r *web.Request) *web.Response {
	form, err := r.Validate[UpdateLandingForm]()
	if err != nil {
		return web.Fail(err)
	}

	content, err := model.Query[models.LandingContent]().OrderBy("id").First(r)
	isNew := false
	if err != nil {
		var notFound *db.NotFoundError
		if !errors.As(err, &notFound) {
			return web.Fail(err)
		}
		content = models.DefaultLandingContent()
		isNew = true
	}

	disk := storage.Use("public")
	heroURL := form.HeroImageURL
	if form.HeroImage != nil {
		path, err := form.HeroImage.Store(r, disk, "landing")
		if err != nil {
			return web.Fail(err)
		}
		if url, err := disk.URL(r, path); err == nil {
			heroURL = url
		}
	}

	aboutURL := form.AboutImageURL
	if form.AboutImage != nil {
		path, err := form.AboutImage.Store(r, disk, "landing")
		if err != nil {
			return web.Fail(err)
		}
		if url, err := disk.URL(r, path); err == nil {
			aboutURL = url
		}
	}

	content.HeroBadge = form.HeroBadge
	content.HeroTitle = form.HeroTitle
	content.HeroSubtitle = form.HeroSubtitle
	content.HeroCtaPrimary = form.HeroCtaPrimary
	content.HeroCtaSecondary = form.HeroCtaSecondary
	content.HeroImageURL = heroURL
	content.Stat1Value = form.Stat1Value
	content.Stat1Label = form.Stat1Label
	content.Stat2Value = form.Stat2Value
	content.Stat2Label = form.Stat2Label
	content.Stat3Value = form.Stat3Value
	content.Stat3Label = form.Stat3Label
	content.AboutTitle = form.AboutTitle
	content.AboutDescription = form.AboutDescription
	content.AboutImageURL = aboutURL
	content.ProgramsTitle = form.ProgramsTitle
	content.ProgramsSubtitle = form.ProgramsSubtitle
	content.CtaTitle = form.CtaTitle
	content.CtaSubtitle = form.CtaSubtitle
	content.CtaButton = form.CtaButton
	content.ContactWhatsapp = form.ContactWhatsapp
	content.ContactEmail = form.ContactEmail
	content.FooterTagline = form.FooterTagline

	if isNew {
		err = model.Create(r, &content)
	} else {
		err = model.Save(r, &content)
	}
	if err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Konten landing page berhasil diperbarui.")
	return web.Back()
}
