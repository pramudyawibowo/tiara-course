package placement

import (
	"go.laravel.com/head"
	"go.laravel.com/head/jsonld"
	"go.laravel.com/inertia"
	"go.laravel.com/urls"
	"go.laravel.com/web"
)

func Show(r *web.Request) *web.Response {
	pageURL := urls.To(r, "/placement-test")
	description := "Ikuti Placement Test bahasa Inggris gratis dari Tiara Course selama 3 menit untuk mengetahui perkiraan level Anda (Beginner, Elementary, Intermediate, atau Advanced)."

	head.Merge(r, head.Head{
		Title:       "Placement Test Bahasa Inggris Gratis",
		Description: description,
		Schemas: []head.Schema{
			jsonld.WebPage{
				Name:        "Placement Test Bahasa Inggris Gratis — Tiara Course",
				Description: description,
				URL:         pageURL,
			},
			jsonld.Breadcrumbs{
				{Name: "Beranda", URL: urls.To(r, "/")},
				{Name: "Placement Test", URL: pageURL},
			},
		},
	})

	return inertia.Render("PlacementTest/Show", inertia.Props{})
}
