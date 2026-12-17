package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createAiChatLogsTable(ctx context.Context) error {
	return schema.Create(ctx, "ai_chat_logs", func(table *schema.Blueprint) {
		table.ID()
		table.String("session_id").Length(80)
		table.String("ip_hash").Length(32).Nullable()
		table.Text("user_message")
		table.Text("assistant_reply")
		table.String("provider").Length(80).Nullable()
		table.String("model").Length(120).Nullable()
		table.Text("tools_used").Nullable()
		table.String("status").Length(32).Default("completed")
		table.Integer("latency_ms").Default(0)
		table.Text("error_message").Nullable()
		table.Timestamps()

		table.Index("status", "created_at")
		table.Index("session_id")
	})
}
