package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func addWhatsAppSupport(ctx context.Context) error {
	if err := schema.Alter(ctx, "registrations", func(table *schema.Blueprint) {
		table.String("student_phone").Nullable().Change()
	}); err != nil {
		return err
	}

	return schema.Create(ctx, "whatsapp_logs", func(table *schema.Blueprint) {
		table.ID()
		table.String("direction").Default("outbound")
		table.String("phone")
		table.String("recipient_name").Nullable()
		table.String("event_type")
		table.Text("message")
		table.String("status").Default("queued")
		table.String("provider_message_id").Nullable()
		table.Text("error_message").Nullable()
		table.Timestamps()

		table.Index("direction")
		table.Index("status")
		table.Index("phone")
	})
}
