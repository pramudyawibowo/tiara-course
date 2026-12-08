package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func renameDurationWeeksToSessionsCount(ctx context.Context) error {
	return schema.Alter(ctx, "programs", func(table *schema.Blueprint) {
		table.RenameColumn("duration_weeks", "sessions_count")
	})
}
