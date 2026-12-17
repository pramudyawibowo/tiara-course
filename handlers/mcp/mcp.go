package mcp

import (
	"encoding/json/jsontext"
	"io"
	"net/http"

	"go.laravel.com/urls"
	"go.laravel.com/web"

	mcpsvc "app/mcp"
	"app/services"
)

const maxMCPBodyBytes = 64 * 1024

func Show(r *web.Request) *web.Response {
	server := services.From(r).MCP
	if !server.IsEnabled() {
		return web.JSON(map[string]any{
			"error": "MCP server is disabled",
		}).WithStatus(http.StatusNotFound)
	}

	if !server.VerifyBearerToken(r.Header.Get("Authorization")) {
		return web.JSON(map[string]any{
			"error": "Unauthorized MCP bearer token",
		}).WithStatus(http.StatusUnauthorized).WithHeader("WWW-Authenticate", "Bearer")
	}

	summary := server.ConfigSummary()
	return web.JSON(map[string]any{
		"server":          mcpsvc.ServerName,
		"version":         mcpsvc.ServerVersion,
		"protocolVersion": summary.ProtocolVersion,
		"transport":       "streamable-http",
		"endpoint":        urls.To(r, "/api/mcp"),
		"read_only":       true,
		"tools_count":     summary.ToolsCount,
		"resources_count": summary.ResourcesCount,
	})
}

func Store(r *web.Request) *web.Response {
	server := services.From(r).MCP
	if !server.IsEnabled() {
		return web.JSON(map[string]any{
			"jsonrpc": "2.0",
			"error": map[string]any{
				"code":    -32000,
				"message": "MCP server is disabled",
			},
		}).WithStatus(http.StatusNotFound)
	}

	if !server.VerifyBearerToken(r.Header.Get("Authorization")) {
		return web.JSON(map[string]any{
			"jsonrpc": "2.0",
			"error": map[string]any{
				"code":    -32001,
				"message": "Unauthorized MCP bearer token",
			},
		}).WithStatus(http.StatusUnauthorized).WithHeader("WWW-Authenticate", "Bearer")
	}

	rawBody, err := io.ReadAll(io.LimitReader(r.Body, maxMCPBodyBytes+1))
	if err != nil {
		return web.Abort(http.StatusBadRequest)
	}
	if len(rawBody) > maxMCPBodyBytes {
		return web.JSON(map[string]any{
			"jsonrpc": "2.0",
			"error": map[string]any{
				"code":    -32600,
				"message": "Request payload too large",
			},
		}).WithStatus(http.StatusRequestEntityTooLarge)
	}

	out, isNotification, status := server.HandleJSONRPC(r, rawBody)
	if isNotification {
		return web.NoContent().WithStatus(http.StatusAccepted)
	}

	return web.JSON(jsontext.Value(out)).
		WithStatus(status).
		WithHeader("MCP-Protocol-Version", mcpsvc.DefaultProtocolVersion)
}
