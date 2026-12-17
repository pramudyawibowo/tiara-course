package ai

import (
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/urls"
	"go.laravel.com/web"

	"app/models"
	"app/services"
)

func Index(r *web.Request) *web.Response {
	svc := services.From(r)
	health := svc.AI.CheckHealth(r)

	logs, err := model.Query[models.AiChatLog]().
		OrderByDesc("id").
		Limit(60).
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	totalCount, err := model.Query[models.AiChatLog]().Count(r)
	if err != nil {
		return web.Fail(err)
	}

	completedCount, err := model.Query[models.AiChatLog]().
		WhereEq("status", models.AiChatStatusCompleted).
		Count(r)
	if err != nil {
		return web.Fail(err)
	}

	blockedCount, err := model.Query[models.AiChatLog]().
		WhereEq("status", models.AiChatStatusBlocked).
		Count(r)
	if err != nil {
		return web.Fail(err)
	}

	fallbackCount, err := model.Query[models.AiChatLog]().
		WhereEq("status", models.AiChatStatusFallback).
		Count(r)
	if err != nil {
		return web.Fail(err)
	}

	failedCount, err := model.Query[models.AiChatLog]().
		WhereEq("status", models.AiChatStatusFailed).
		Count(r)
	if err != nil {
		return web.Fail(err)
	}

	var totalLatency int64
	for _, entry := range logs {
		totalLatency += entry.LatencyMS
	}
	avgLatency := int64(0)
	if len(logs) > 0 {
		avgLatency = totalLatency / int64(len(logs))
	}

	return inertia.Render("Admin/AI/Index", inertia.Props{
		"aiConfig":       svc.AI.ConfigSummary(),
		"aiHealth":       health,
		"mcpConfig":      svc.MCP.ConfigSummary(),
		"mcpEndpointUrl": urls.To(r, "/api/mcp"),
		"chatEndpoint":   urls.To(r, "/api/chat"),
		"mcpTools":       svc.MCP.Tools(),
		"mcpResources":   svc.MCP.Resources(),
		"stats": map[string]int64{
			"total":          int64(totalCount),
			"completed":      int64(completedCount),
			"blocked":        int64(blockedCount),
			"fallback":       int64(fallbackCount),
			"failed":         int64(failedCount),
			"avg_latency_ms": avgLatency,
		},
		"logs": logs,
	})
}
