package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func addGradingColumns(ctx context.Context) error {
	if err := schema.Alter(ctx, "attendances", func(table *schema.Blueprint) {
		table.Integer("score").Nullable()
		table.Timestamp("graded_at").Nullable()
	}); err != nil {
		return err
	}

	return schema.Alter(ctx, "enrollments", func(table *schema.Blueprint) {
		table.Integer("final_score").Nullable()
		table.String("final_grade").Nullable()
		table.Text("final_notes").Nullable()
		table.Timestamp("final_graded_at").Nullable()
	})
}
