package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createCourseTables(ctx context.Context) error {
	if err := schema.Create(ctx, "programs", func(table *schema.Blueprint) {
		table.ID()
		table.String("name")
		table.String("slug").Unique()
		table.String("level")
		table.Text("description")
		table.BigInteger("fee")
		table.Integer("duration_weeks").Default(12)
		table.Boolean("is_active").Default(true)
		table.Timestamps()
	}); err != nil {
		return err
	}

	if err := schema.Create(ctx, "course_classes", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("program_id").Constrained().CascadeOnDelete()
		table.String("name")
		table.String("instructor_name")
		table.String("schedule_days")
		table.String("schedule_time")
		table.String("room")
		table.Integer("capacity").Default(15)
		table.Boolean("is_active").Default(true)
		table.Timestamps()

		table.Index("program_id")
	}); err != nil {
		return err
	}

	if err := schema.Create(ctx, "registrations", func(table *schema.Blueprint) {
		table.ID()
		table.String("registration_code").Unique()
		table.ForeignID("program_id").Constrained().CascadeOnDelete()
		table.ForeignID("course_class_id").Nullable().Constrained().NullOnDelete()
		table.String("student_name")
		table.String("student_email")
		table.String("student_phone")
		table.String("student_birth_date").Nullable()
		table.String("school_or_occupation").Nullable()
		table.String("english_level")
		table.Text("notes").Nullable()
		table.Boolean("has_guardian").Default(false)
		table.String("guardian_name").Nullable()
		table.String("guardian_email").Nullable()
		table.String("guardian_phone").Nullable()
		table.ForeignID("student_user_id").Nullable().References("users").NullOnDelete()
		table.ForeignID("guardian_user_id").Nullable().References("users").NullOnDelete()
		table.String("status").Default("pending")
		table.Timestamp("reviewed_at").Nullable()
		table.Timestamps()

		table.Index("status")
		table.Index("student_email")
	}); err != nil {
		return err
	}

	if err := schema.Create(ctx, "enrollments", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("student_id").References("users").CascadeOnDelete()
		table.ForeignID("course_class_id").Constrained().CascadeOnDelete()
		table.ForeignID("registration_id").Nullable().Constrained().NullOnDelete()
		table.String("status").Default("active")
		table.Timestamp("enrolled_at")
		table.Timestamps()

		table.Index("student_id")
		table.Index("course_class_id")
	}); err != nil {
		return err
	}

	return schema.Create(ctx, "invoices", func(table *schema.Blueprint) {
		table.ID()
		table.String("invoice_number").Unique()
		table.ForeignID("student_id").References("users").CascadeOnDelete()
		table.ForeignID("registration_id").Nullable().Constrained().NullOnDelete()
		table.String("title")
		table.BigInteger("amount")
		table.String("due_date").Nullable()
		table.String("status").Default("unpaid")
		table.String("payment_proof_path").Nullable()
		table.Text("payment_notes").Nullable()
		table.Timestamp("paid_at").Nullable()
		table.Timestamp("verified_at").Nullable()
		table.Timestamps()

		table.Index("student_id")
		table.Index("status")
	})
}
