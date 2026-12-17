package services

import (
	"context"
	"strconv"
	"strings"

	laravel "go.laravel.com"
	"go.laravel.com/config"

	"app/ai"
	"app/mcp"
	"app/whatsapp"
)

type Services struct {
	WhatsApp *whatsapp.Client
	MCP      *mcp.Server
	AI       *ai.Client
}

func New(env *config.Env, app *laravel.App) Services {
	gowaURL := strings.TrimSpace(env.String("GOWA_URL", ""))
	gowaEnabled := env.Bool("GOWA_ENABLED", gowaURL != "")

	appURL := strings.TrimRight(strings.TrimSpace(env.String("APP_URL", "")), "/")
	mcpEnabled := env.Bool("MCP_ENABLED", true)

	aiBaseURL := strings.TrimSpace(env.String("AI_BASE_URL", ""))
	aiModel := strings.TrimSpace(env.String("AI_MODEL", ""))
	aiFallbackURL := strings.TrimSpace(env.String("AI_FALLBACK_BASE_URL", ""))
	aiEnabled := env.Bool("AI_CHAT_ENABLED", true)

	temperature := 0.2
	if rawTemp := strings.TrimSpace(env.String("AI_TEMPERATURE", "")); rawTemp != "" {
		if parsed, err := strconv.ParseFloat(rawTemp, 64); err == nil {
			temperature = parsed
		}
	}

	return Services{
		WhatsApp: whatsapp.NewClient(whatsapp.Config{
			Enabled:       gowaEnabled,
			BaseURL:       gowaURL,
			Username:      env.String("GOWA_BASIC_AUTH_USER", ""),
			Password:      env.String("GOWA_BASIC_AUTH_PASSWORD", ""),
			DeviceID:      env.String("GOWA_DEVICE_ID", ""),
			WebhookSecret: env.String("GOWA_WEBHOOK_SECRET", ""),
		}),
		MCP: mcp.NewServer(mcp.Config{
			Enabled:       mcpEnabled,
			AuthToken:     env.String("MCP_AUTH_TOKEN", ""),
			PublicBaseURL: appURL,
		}),
		AI: ai.NewClient(ai.Config{
			Enabled:         aiEnabled,
			ProviderName:    env.String("AI_PROVIDER_NAME", "9Router / Local Qwen"),
			BaseURL:         aiBaseURL,
			APIKey:          env.String("AI_API_KEY", ""),
			Model:           aiModel,
			FallbackBaseURL: aiFallbackURL,
			FallbackAPIKey:  env.String("AI_FALLBACK_API_KEY", ""),
			FallbackModel:   env.String("AI_FALLBACK_MODEL", ""),
			TimeoutSeconds:  env.Int("AI_TIMEOUT_SECONDS", 45),
			MaxTokens:       env.Int("AI_MAX_TOKENS", 600),
			Temperature:     temperature,
			EnableTools:     env.Bool("AI_ENABLE_TOOLS", true),
		}),
	}
}

func From(ctx context.Context) *Services {
	return laravel.ServicesOf[*Services](ctx)
}
