package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createPaymentMethodsAndCMSTables(ctx context.Context) error {
	if err := schema.Create(ctx, "payment_methods", func(table *schema.Blueprint) {
		table.ID()
		table.String("bank_name")
		table.String("account_name")
		table.String("account_number")
		table.Text("instructions").Nullable()
		table.String("qris_image_path").Nullable()
		table.Boolean("is_active").Default(true)
		table.Integer("sort_order").Default(0)
		table.Timestamps()
	}); err != nil {
		return err
	}

	if err := schema.Create(ctx, "testimonials", func(table *schema.Blueprint) {
		table.ID()
		table.String("author_name")
		table.String("author_role")
		table.Text("quote")
		table.Integer("rating").Default(5)
		table.Boolean("is_active").Default(true)
		table.Integer("sort_order").Default(0)
		table.Timestamps()
	}); err != nil {
		return err
	}

	if err := schema.Create(ctx, "faqs", func(table *schema.Blueprint) {
		table.ID()
		table.String("question")
		table.Text("answer")
		table.Boolean("is_active").Default(true)
		table.Integer("sort_order").Default(0)
		table.Timestamps()
	}); err != nil {
		return err
	}

	return schema.Alter(ctx, "invoices", func(table *schema.Blueprint) {
		table.ForeignID("enrollment_id").Nullable().Constrained().NullOnDelete()
		table.Integer("sessions_added").Default(0)
	})
}
