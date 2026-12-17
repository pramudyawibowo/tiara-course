package routes

import (
	laravel "go.laravel.com"
	"go.laravel.com/config"
	laravelmw "go.laravel.com/middleware"
	"go.laravel.com/rate"
	"go.laravel.com/routing"
	"go.laravel.com/web"

	"app/handlers/aichat"
	mcphandler "app/handlers/mcp"
	gowahook "app/handlers/webhooks/gowa"
)

func API(route *routing.Router, cfg *config.Config) {
	route.Get("/version", version)
	route.Post("/webhooks/gowa", gowahook.Store).Name("webhooks.gowa")

	route.Get("/mcp", mcphandler.Show).
		Middleware(laravelmw.ThrottlePerMinute(60).WithBucket("mcp")).
		Name("mcp.show")
	route.Post("/mcp", mcphandler.Store).
		Middleware(laravelmw.ThrottlePerMinute(60).WithBucket("mcp")).
		Name("mcp.store")

	route.Post("/chat", aichat.Store).
		Middleware(laravelmw.ThrottlePerMinute(15).WithLimits(rate.PerHour(60)).WithBucket("ai-chat")).
		Name("ai.chat")
}

func version(*web.Request) *web.Response {
	return web.JSON(map[string]string{"laravel": laravel.Version})
}
