package middleware

import (
	"net/url"
	"strings"

	"go.laravel.com/config"
	"go.laravel.com/web"
)

// UpgradeHTTPSRedirects prevents mixed-content redirect errors on XHR/Inertia
// visits when APP_URL is configured for HTTPS but an upstream proxy omits
// X-Forwarded-Proto.
type UpgradeHTTPSRedirects struct{}

func (UpgradeHTTPSRedirects) Handle(r *web.Request, next web.Next) *web.Response {
	res := next(r)

	appURL := strings.TrimSpace(config.From(r).App.URL)
	if !strings.HasPrefix(strings.ToLower(appURL), "https://") {
		return res
	}

	parsedApp, err := url.Parse(appURL)
	if err != nil || parsedApp.Host == "" {
		return res
	}

	for _, header := range []string{"Location", "X-Inertia-Location"} {
		if value := res.Header.Get(header); value != "" {
			if upgraded, ok := upgradeSameHostHTTP(value, r.Host, parsedApp.Host); ok {
				res.Header.Set(header, upgraded)
			}
		}
	}

	return res
}

func upgradeSameHostHTTP(raw, requestHost, appHost string) (string, bool) {
	parsed, err := url.Parse(raw)
	if err != nil || !strings.EqualFold(parsed.Scheme, "http") || parsed.Host == "" {
		return "", false
	}

	if !strings.EqualFold(parsed.Host, requestHost) && !strings.EqualFold(parsed.Host, appHost) {
		return "", false
	}

	parsed.Scheme = "https"
	return parsed.String(), true
}
