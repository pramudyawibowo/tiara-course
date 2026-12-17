package feature_test

import (
	"bytes"
	"encoding/json/v2"
	"fmt"
	"net/http"
	"net/http/httptest"
	"regexp"
	"strings"
	"testing"

	"go.laravel.com/laraveltest"
	"go.laravel.com/webtest"

	"app/database/factories"
	"app/models"
	"app/tests"
)

var dataPagePattern = regexp.MustCompile(`(?is)<script[^>]*data-page="app"[^>]*>(.*?)</script>`)

func extractInertiaVersion(t *testing.T, htmlBody string) string {
	t.Helper()
	match := dataPagePattern.FindStringSubmatch(htmlBody)
	if match == nil {
		t.Fatalf("missing data-page script in HTML response")
	}
	var page struct {
		Version string `json:"version"`
	}
	if err := json.Unmarshal([]byte(match[1]), &page); err != nil {
		t.Fatalf("unmarshal data-page JSON: %v", err)
	}
	return page.Version
}

func inertiaLoginPost(t *testing.T, client *laraveltest.Client, version, email, password string) *webtest.Response {
	t.Helper()

	body, err := json.Marshal(map[string]any{
		"email":    email,
		"password": password,
		"remember": false,
	})
	if err != nil {
		t.Fatalf("marshal login payload: %v", err)
	}

	req := httptest.NewRequest(http.MethodPost, "/login", bytes.NewReader(body))
	req.Header.Set("Accept", "text/html, application/xhtml+xml")
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("X-Requested-With", "XMLHttpRequest")
	req.Header.Set("X-Inertia", "true")
	if version != "" {
		req.Header.Set("X-Inertia-Version", version)
	}
	return client.Do(req)
}

func TestInertiaLoginRedirectsDirectlyToRolePanelWithRelativeLocation(t *testing.T) {
	client := tests.New(t)
	admin := client.Create(factories.User.State(factories.Admin))
	teacher := client.Create(factories.User.State(factories.Teacher))
	student := client.Create(factories.User)
	guardian := client.Create(factories.User.State(factories.Guardian))

	cases := []struct {
		name          string
		email         string
		wantLocation  string
		wantComponent string
	}{
		{name: "admin", email: admin.Email, wantLocation: "/admin", wantComponent: "Admin/Dashboard"},
		{name: "teacher", email: teacher.Email, wantLocation: "/teacher", wantComponent: "Teacher/Dashboard"},
		{name: "student", email: student.Email, wantLocation: "/dashboard", wantComponent: "Dashboard/Index"},
		{name: "guardian", email: guardian.Email, wantLocation: "/dashboard", wantComponent: "Dashboard/Index"},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			browser := client.NewBrowser()
			loginPage := browser.Get("/login").AssertOK()
			version := extractInertiaVersion(t, loginPage.Body)

			// Verify raw redirect uses a relative path (never http://... that breaks XHR on HTTPS)
			redirectRes := inertiaLoginPost(t, browser.WithoutRedirects(), version, tc.email, "password")
			redirectRes.AssertStatus(http.StatusFound)
			if got := redirectRes.Header.Get("Location"); got != tc.wantLocation {
				t.Fatalf("POST /login Location = %q, want relative %q", got, tc.wantLocation)
			}

			// Verify following the redirect renders the target panel as an Inertia JSON response
			panelReq := httptest.NewRequest(http.MethodGet, tc.wantLocation, nil)
			panelReq.Header.Set("Accept", "text/html, application/xhtml+xml")
			panelReq.Header.Set("X-Requested-With", "XMLHttpRequest")
			panelReq.Header.Set("X-Inertia", "true")
			if version != "" {
				panelReq.Header.Set("X-Inertia-Version", version)
			}
			browser.Do(panelReq).
				AssertOK().
				AssertHeader("X-Inertia", "true").
				AssertInertia(tc.wantComponent).
				AssertProp("auth.user.email", tc.email)
		})
	}
}

func TestHTTPSReverseProxyPreservesSchemeOnAuthAndInertiaLogin(t *testing.T) {
	client := tests.New(t)
	admin := client.Create(factories.User.State(factories.Admin))

	proxyBrowser := client.NewBrowser().
		WithIP("172.18.0.1").
		WithHeader("X-Forwarded-Proto", "https")

	// Unauthenticated visit to /admin behind HTTPS proxy redirects over HTTPS, never HTTP
	guestRes := proxyBrowser.WithoutRedirects().Get("/admin")
	guestRes.AssertStatus(http.StatusFound)
	if loc := guestRes.Header.Get("Location"); !strings.HasPrefix(loc, "https://") {
		t.Fatalf("guest redirect behind HTTPS proxy = %q, want https:// URL", loc)
	}

	// Inertia POST /login behind HTTPS proxy redirects via relative /admin path
	loginRes := inertiaLoginPost(t, proxyBrowser.WithoutRedirects(), "", admin.Email, "password")
	loginRes.AssertStatus(http.StatusFound)
	if loc := loginRes.Header.Get("Location"); loc != "/admin" {
		t.Fatalf("POST /login behind HTTPS proxy Location = %q, want /admin", loc)
	}

	// Authenticated GET /login (RedirectIfAuthenticated) redirects over HTTPS, never HTTP
	authedLoginRes := proxyBrowser.WithoutRedirects().Get("/login")
	authedLoginRes.AssertStatus(http.StatusFound)
	if loc := authedLoginRes.Header.Get("Location"); !strings.HasPrefix(loc, "https://") {
		t.Fatalf("authenticated /login redirect behind HTTPS proxy = %q, want https:// URL", loc)
	}
}

func TestUntrustedPublicIPCannotSpoofForwardedProtoUnlessConfigured(t *testing.T) {
	client := tests.New(t)
	untrusted := client.NewBrowser().
		WithIP("203.0.113.5").
		WithHeader("X-Forwarded-Proto", "https")

	res := untrusted.WithoutRedirects().Get("/admin")
	res.AssertStatus(http.StatusFound)
	if loc := res.Header.Get("Location"); !strings.HasPrefix(loc, "http://") {
		t.Fatalf("untrusted public IP spoofed HTTPS redirect: %q", loc)
	}

	wildcardClient := tests.New(t, laraveltest.Env(map[string]string{
		"TRUSTED_PROXIES": "*",
	}))
	resWildcard := wildcardClient.NewBrowser().
		WithIP("203.0.113.5").
		WithHeader("X-Forwarded-Proto", "https").
		WithoutRedirects().
		Get("/admin")
	resWildcard.AssertStatus(http.StatusFound)
	if loc := resWildcard.Header.Get("Location"); !strings.HasPrefix(loc, "https://") {
		t.Fatalf("TRUSTED_PROXIES=* redirect = %q, want https:// URL", loc)
	}
}

func TestLoginRespectsPermittedIntendedPathAndBlocksCrossRoleOrExternalIntended(t *testing.T) {
	client := tests.New(t)
	teacher := client.Create(factories.User.State(factories.Teacher))
	student := client.Create(factories.User)
	program := client.Create(factories.Program)
	class := client.Create(factories.CourseClass.For("program", program), func(c *models.CourseClass) {
		c.TeacherID = &teacher.ID
	})

	// Permitted intended URL is converted to a relative path
	teacherClassPath := fmt.Sprintf("/teacher/classes/%d", class.ID)
	teacherBrowser := client.NewBrowser()
	teacherBrowser.WithoutRedirects().Get(teacherClassPath).AssertStatus(http.StatusFound)

	res := inertiaLoginPost(t, teacherBrowser.WithoutRedirects(), "", teacher.Email, "password")
	res.AssertStatus(http.StatusFound)
	if got := res.Header.Get("Location"); got != teacherClassPath {
		t.Fatalf("teacher intended redirect = %q, want %q", got, teacherClassPath)
	}

	// Cross-role intended URL (/admin) falls back to /dashboard for a student instead of 403
	studentBrowser := client.NewBrowser()
	studentBrowser.WithoutRedirects().Get("/admin/invoices").AssertStatus(http.StatusFound)

	res = inertiaLoginPost(t, studentBrowser.WithoutRedirects(), "", student.Email, "password")
	res.AssertStatus(http.StatusFound)
	if got := res.Header.Get("Location"); got != "/dashboard" {
		t.Fatalf("student cross-role intended redirect = %q, want /dashboard", got)
	}
}

func TestHTTPSAppURLUpgradesSameHostRedirectsEvenWithoutForwardedProto(t *testing.T) {
	client := tests.New(t, laraveltest.Env(map[string]string{
		"APP_URL": "https://tiaracourse.mooo.com",
	}))
	admin := client.Create(factories.User.State(factories.Admin))

	// Proxy did not send X-Forwarded-Proto, request arrived over HTTP for tiaracourse.mooo.com
	browser := client.NewBrowser()

	guestRes := browser.WithoutRedirects().Get("http://tiaracourse.mooo.com/admin")
	guestRes.AssertStatus(http.StatusFound)
	if loc := guestRes.Header.Get("Location"); !strings.HasPrefix(loc, "https://tiaracourse.mooo.com/") {
		t.Fatalf("guest redirect with HTTPS APP_URL = %q, want https://tiaracourse.mooo.com/...", loc)
	}

	loginRes := inertiaLoginPost(t, browser.WithoutRedirects(), "", admin.Email, "password")
	loginRes.AssertStatus(http.StatusFound)
	if loc := loginRes.Header.Get("Location"); loc != "/admin" {
		t.Fatalf("POST /login Location = %q, want /admin", loc)
	}

	authedRes := browser.WithoutRedirects().Get("http://tiaracourse.mooo.com/login")
	authedRes.AssertStatus(http.StatusFound)
	if loc := authedRes.Header.Get("Location"); !strings.HasPrefix(loc, "https://tiaracourse.mooo.com/") {
		t.Fatalf("authenticated /login redirect with HTTPS APP_URL = %q, want https://tiaracourse.mooo.com/...", loc)
	}
}
