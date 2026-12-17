package commands

import (
	"context"
	"os"

	"go.laravel.com/console"

	"app/services"
)

// MCPServe runs the Tiara Course MCP server over stdio (JSON-RPC 2.0).
type MCPServe struct{}

func (*MCPServe) Name() string        { return "mcp:serve" }
func (*MCPServe) Description() string { return "Run the Tiara Course read-only MCP server over stdio" }

func (*MCPServe) Run(ctx context.Context, _ *console.Console) error {
	return services.From(ctx).MCP.ServeStdio(ctx, os.Stdin, os.Stdout)
}
