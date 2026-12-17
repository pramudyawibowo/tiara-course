package seo

import (
	"encoding/xml"
	"fmt"
	"strings"
	"time"

	"go.laravel.com/date"
	"go.laravel.com/model"
	"go.laravel.com/urls"
	"go.laravel.com/web"

	"app/models"
)

type urlSet struct {
	XMLName xml.Name     `xml:"urlset"`
	Xmlns   string       `xml:"xmlns,attr"`
	URLs    []sitemapURL `xml:"url"`
}

type sitemapURL struct {
	Loc        string `xml:"loc"`
	LastMod    string `xml:"lastmod,omitempty"`
	ChangeFreq string `xml:"changefreq,omitempty"`
	Priority   string `xml:"priority,omitempty"`
}

func Robots(r *web.Request) *web.Response {
	sitemapURL := urls.To(r, "/sitemap.xml")

	body := strings.Join([]string{
		"User-agent: *",
		"Allow: /",
		"Allow: /placement-test",
		"Allow: /register",
		"Disallow: /admin",
		"Disallow: /teacher",
		"Disallow: /dashboard",
		"Disallow: /settings",
		"Disallow: /invoices",
		"Disallow: /guide",
		"Disallow: /login",
		"Disallow: /forgot-password",
		"Disallow: /reset-password",
		"Disallow: /register/status",
		"",
		fmt.Sprintf("Sitemap: %s", sitemapURL),
		"",
	}, "\n")

	return web.Text(body).
		WithHeader("Content-Type", "text/plain; charset=utf-8").
		WithHeader("Cache-Control", "public, max-age=3600")
}

func Sitemap(r *web.Request) *web.Response {
	lastMod := date.Now(r).Format(time.DateOnly)

	if landing, err := model.Query[models.LandingContent]().OrderByDesc("updated_at").First(r); err == nil && !landing.UpdatedAt.IsZero() {
		lastMod = landing.UpdatedAt.Format(time.DateOnly)
	}
	if latestProgram, err := model.Query[models.Program]().WhereEq("is_active", true).OrderByDesc("updated_at").First(r); err == nil && !latestProgram.UpdatedAt.IsZero() {
		if progDate := latestProgram.UpdatedAt.Format(time.DateOnly); progDate > lastMod {
			lastMod = progDate
		}
	}

	doc := urlSet{
		Xmlns: "http://www.sitemaps.org/schemas/sitemap/0.9",
		URLs: []sitemapURL{
			{
				Loc:        urls.To(r, "/"),
				LastMod:    lastMod,
				ChangeFreq: "weekly",
				Priority:   "1.0",
			},
			{
				Loc:        urls.To(r, "/register"),
				LastMod:    lastMod,
				ChangeFreq: "weekly",
				Priority:   "0.9",
			},
			{
				Loc:        urls.To(r, "/placement-test"),
				LastMod:    lastMod,
				ChangeFreq: "monthly",
				Priority:   "0.8",
			},
		},
	}

	raw, err := xml.MarshalIndent(doc, "", "  ")
	if err != nil {
		return web.Fail(err)
	}

	return web.Text(xml.Header+string(raw)+"\n").
		WithHeader("Content-Type", "application/xml; charset=utf-8").
		WithHeader("Cache-Control", "public, max-age=3600")
}
