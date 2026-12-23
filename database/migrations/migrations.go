package migrations

import "go.laravel.com/db"

var All = []db.Migration{
	{Name: "0001_01_01_000000_create_users_table", Run: createUsersTable},
	{Name: "0001_01_01_000001_create_cache_table", Run: createCacheTable},
	{Name: "0001_01_01_000002_create_jobs_table", Run: createJobsTable},
	{Name: "0001_01_01_000003_add_role_and_guardian_to_users_table", Run: addRoleAndGuardianToUsersTable},
	{Name: "0001_01_01_000004_create_course_tables", Run: createCourseTables},
	{Name: "0001_01_01_000005_add_online_meeting_to_course_classes_table", Run: addOnlineMeetingToCourseClassesTable},
	{Name: "0001_01_01_000006_rename_duration_weeks_to_sessions_count", Run: renameDurationWeeksToSessionsCount},
	{Name: "0001_01_01_000007_create_landing_contents_table", Run: createLandingContentsTable},
	{Name: "0001_01_01_000008_add_teacher_and_learning_tables", Run: addTeacherAndLearningTables},
	{Name: "0001_01_01_000009_create_payment_methods_and_cms_tables", Run: createPaymentMethodsAndCMSTables},
	{Name: "0001_01_01_000010_add_grading_columns", Run: addGradingColumns},
	{Name: "0001_01_01_000011_add_whatsapp_support", Run: addWhatsAppSupport},
	{Name: "0001_01_01_000012_create_ai_chat_logs_table", Run: createAiChatLogsTable},
	{Name: "0001_01_01_000013_create_support_tickets_table", Run: createSupportTicketsTable},
}
