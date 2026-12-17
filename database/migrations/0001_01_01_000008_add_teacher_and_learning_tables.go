package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func addTeacherAndLearningTables(ctx context.Context) error {
	if err := schema.Alter(ctx, "course_classes", func(table *schema.Blueprint) {
		table.ForeignID("teacher_id").Nullable().References("users").NullOnDelete()
		table.Index("teacher_id")
	}); err != nil {
		return err
	}

	if err := schema.Alter(ctx, "enrollments", func(table *schema.Blueprint) {
		table.Integer("sessions_quota").Default(20)
	}); err != nil {
		return err
	}

	if err := schema.Alter(ctx, "registrations", func(table *schema.Blueprint) {
		table.Integer("placement_score").Nullable()
	}); err != nil {
		return err
	}

	if err := schema.Create(ctx, "class_sessions", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("course_class_id").Constrained().CascadeOnDelete()
		table.ForeignID("teacher_id").Nullable().References("users").NullOnDelete()
		table.Integer("session_number")
		table.String("session_date")
		table.String("topic")
		table.Text("notes").Nullable()
		table.Timestamps()

		table.Index("course_class_id")
	}); err != nil {
		return err
	}

	if err := schema.Create(ctx, "attendances", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("class_session_id").Constrained().CascadeOnDelete()
		table.ForeignID("enrollment_id").Constrained().CascadeOnDelete()
		table.ForeignID("student_id").References("users").CascadeOnDelete()
		table.String("status").Default("present")
		table.Text("notes").Nullable()
		table.Timestamps()

		table.Unique("class_session_id", "enrollment_id")
		table.Index("student_id")
	}); err != nil {
		return err
	}

	if err := schema.Create(ctx, "learning_materials", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("course_class_id").Constrained().CascadeOnDelete()
		table.ForeignID("teacher_id").Nullable().References("users").NullOnDelete()
		table.String("title")
		table.String("category").Default("module")
		table.Text("description").Nullable()
		table.String("resource_url").Nullable()
		table.String("file_path").Nullable()
		table.String("file_name").Nullable()
		table.Timestamps()

		table.Index("course_class_id")
	}); err != nil {
		return err
	}

	return schema.Create(ctx, "progress_reports", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("course_class_id").Constrained().CascadeOnDelete()
		table.ForeignID("enrollment_id").Constrained().CascadeOnDelete()
		table.ForeignID("student_id").References("users").CascadeOnDelete()
		table.ForeignID("teacher_id").Nullable().References("users").NullOnDelete()
		table.String("report_date")
		table.String("title")
		table.Integer("speaking_score")
		table.Integer("listening_score")
		table.Integer("grammar_score")
		table.Integer("vocabulary_score")
		table.Text("summary")
		table.Text("recommendations").Nullable()
		table.Timestamps()

		table.Index("student_id")
		table.Index("course_class_id")
	})
}
