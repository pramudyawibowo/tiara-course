package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func addOnlineMeetingToCourseClassesTable(ctx context.Context) error {
	return schema.Alter(ctx, "course_classes", func(table *schema.Blueprint) {
		table.String("meeting_platform").Default("Zoom Meeting")
		table.String("meeting_link").Nullable()
	})
}
