package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createSupportTicketsTable(ctx context.Context) error {
	if err := schema.Create(ctx, "support_tickets", func(table *schema.Blueprint) {
		table.ID()
		table.String("ticket_code").Length(32).Unique()
		table.ForeignID("user_id").References("users").CascadeOnDelete()
		table.String("type").Length(24).Default("support")
		table.String("category").Length(40).Default("general")
		table.String("priority").Length(24).Default("normal")
		table.String("subject").Length(180)
		table.Text("description")
		table.String("page_url").Length(255).Nullable()
		table.Integer("rating").Nullable()
		table.String("status").Length(24).Default("open")
		table.Timestamp("resolved_at").Nullable()
		table.Timestamps()

		table.Index("user_id", "status")
		table.Index("status", "created_at")
		table.Index("type")
	}); err != nil {
		return err
	}

	return schema.Create(ctx, "support_ticket_replies", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("support_ticket_id").Constrained().CascadeOnDelete()
		table.ForeignID("user_id").References("users").CascadeOnDelete()
		table.Text("message")
		table.Boolean("is_admin_reply").Default(false)
		table.Timestamps()

		table.Index("support_ticket_id", "created_at")
	})
}
