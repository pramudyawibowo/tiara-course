package services

import (
	"context"
	"strings"

	laravel "go.laravel.com"
	"go.laravel.com/config"

	"app/whatsapp"
)

type Services struct {
	WhatsApp *whatsapp.Client
}

func New(env *config.Env, app *laravel.App) Services {
	baseURL := strings.TrimSpace(env.String("GOWA_URL", ""))
	enabled := env.Bool("GOWA_ENABLED", baseURL != "")

	return Services{
		WhatsApp: whatsapp.NewClient(whatsapp.Config{
			Enabled:       enabled,
			BaseURL:       baseURL,
			Username:      env.String("GOWA_BASIC_AUTH_USER", ""),
			Password:      env.String("GOWA_BASIC_AUTH_PASSWORD", ""),
			DeviceID:      env.String("GOWA_DEVICE_ID", ""),
			WebhookSecret: env.String("GOWA_WEBHOOK_SECRET", ""),
		}),
	}
}

func From(ctx context.Context) *Services {
	return laravel.ServicesOf[*Services](ctx)
}
