package feature_test

import (
	"encoding/xml"
	"strings"
	"testing"

	"app/database/factories"
	"app/tests"
)

func TestPublicPagesRenderServerSEOHeadOpenGraphCanonicalAndJSONLD(t *testing.T) {
	client := tests.New(t)
	_ = client.Create(factories.Program)

	// Home page: title, OG/Twitter tags, canonical without query noise, and JSON-LD rich schemas
	client.Get("/?utm_source=instagram&utm_medium=bio").
		AssertOK().
		AssertTitle("Tiara Course — Kursus Bahasa Inggris Online Interaktif").
		AssertMeta("og:type", "website").
		AssertMeta("og:site_name", "Tiara Course").
		AssertMeta("og:locale", "id_ID").
		AssertMeta("twitter:card", "summary_large_image").
		AssertLink("canonical", "http://example.com/").
		AssertLink("manifest", "/site.webmanifest").
		AssertMetaMissing("robots").
		AssertSchema("WebSite").
		AssertSchema("EducationalOrganization").
		AssertSchema("ItemList").
		AssertSchema("FAQPage")

	// Placement test page: indexable with WebPage & BreadcrumbList schema
	client.Get("/placement-test").
		AssertOK().
		AssertTitle("Placement Test Bahasa Inggris Gratis — Tiara Course").
		AssertLink("canonical", "http://example.com/placement-test").
		AssertMetaMissing("robots").
		AssertSchema("WebPage").
		AssertSchema("BreadcrumbList")

	// Public registration page: indexable with clean canonical stripping query params
	client.Get("/register?level=Intermediate&score=75").
		AssertOK().
		AssertTitle("Daftar Les Bahasa Inggris Online — Tiara Course").
		AssertLink("canonical", "http://example.com/register").
		AssertMetaMissing("robots").
		AssertSchema("WebPage").
		AssertSchema("BreadcrumbList")
}

func TestPrivateAuthStatusAndErrorPagesSetNoIndex(t *testing.T) {
	client := tests.New(t)
	admin := client.Create(factories.User.State(factories.Admin))
	teacher := client.Create(factories.User.State(factories.Teacher))
	student := client.Create(factories.User)

	// Auth & registration tracking pages
	client.Get("/login").AssertOK().AssertMeta("robots", "noindex, nofollow")
	client.Get("/forgot-password").AssertOK().AssertMeta("robots", "noindex, nofollow")
	client.Get("/register/status").AssertOK().AssertMeta("robots", "noindex, follow")

	// Authenticated portals
	client.ActingAs(&student).Get("/dashboard").AssertOK().AssertMeta("robots", "noindex, nofollow")
	client.ActingAs(&student).Get("/guide").AssertOK().AssertMeta("robots", "noindex, nofollow")
	client.ActingAs(&teacher).Get("/teacher").AssertOK().AssertMeta("robots", "noindex, nofollow")
	client.ActingAs(&admin).Get("/admin").AssertOK().AssertMeta("robots", "noindex, nofollow")

	// 404 error page: noindex and no canonical
	client.Get("/halaman-tidak-ditemukan-xyz").
		AssertNotFound().
		AssertMeta("robots", "noindex, follow").
		AssertLinkMissing("canonical")
}

func TestRobotsTxtAndSitemapXML(t *testing.T) {
	client := tests.New(t)
	_ = client.Create(factories.Program)

	robots := client.Get("/robots.txt").AssertOK()
	if !strings.Contains(robots.Header.Get("Content-Type"), "text/plain") {
		t.Errorf("expected text/plain content type, got %q", robots.Header.Get("Content-Type"))
	}
	for _, expected := range []string{
		"User-agent: *",
		"Allow: /",
		"Disallow: /admin",
		"Disallow: /teacher",
		"Disallow: /dashboard",
		"Sitemap: http://example.com/sitemap.xml",
	} {
		if !strings.Contains(robots.Body, expected) {
			t.Errorf("robots.txt missing %q\nbody:\n%s", expected, robots.Body)
		}
	}

	sitemap := client.Get("/sitemap.xml").AssertOK()
	if !strings.Contains(sitemap.Header.Get("Content-Type"), "application/xml") {
		t.Errorf("expected application/xml content type, got %q", sitemap.Header.Get("Content-Type"))
	}

	var parsed struct {
		URLs []struct {
			Loc string `xml:"loc"`
		} `xml:"url"`
	}
	if err := xml.Unmarshal([]byte(sitemap.Body), &parsed); err != nil {
		t.Fatalf("sitemap.xml is not valid XML: %v\nbody:\n%s", err, sitemap.Body)
	}

	locs := make(map[string]bool, len(parsed.URLs))
	for _, u := range parsed.URLs {
		locs[u.Loc] = true
	}
	for _, want := range []string{
		"http://example.com/",
		"http://example.com/register",
		"http://example.com/placement-test",
	} {
		if !locs[want] {
			t.Errorf("sitemap.xml missing expected URL %q (got %v)", want, locs)
		}
	}
	for _, forbidden := range []string{"/admin", "/login", "/dashboard", "/teacher"} {
		if strings.Contains(sitemap.Body, forbidden) {
			t.Errorf("sitemap.xml should not contain private path %q", forbidden)
		}
	}
}
