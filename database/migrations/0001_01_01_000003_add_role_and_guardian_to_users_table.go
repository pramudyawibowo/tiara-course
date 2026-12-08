package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func addRoleAndGuardianToUsersTable(ctx context.Context) error {
	return schema.Alter(ctx, "users", func(table *schema.Blueprint) {
		table.String("role").Default("student")
		table.String("phone").Nullable()
		table.ForeignID("guardian_id").Nullable().References("users").NullOnDelete()

		table.Index("role")
		table.Index("guardian_id")
	})
}
