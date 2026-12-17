package feature_test

import (
	"fmt"
	"testing"

	"go.laravel.com/db"
	"go.laravel.com/model"

	"app/database/factories"
	"app/models"
	"app/tests"
)

func TestTeacherSessionGradingAlertsAndFinalGrade(t *testing.T) {
	client := tests.New(t)
	teacher := client.Create(factories.User.State(factories.Teacher))
	otherTeacher := client.Create(factories.User.State(factories.Teacher))
	student := client.Create(factories.User)
	program := client.Create(factories.Program, func(p *models.Program) {
		p.SessionsCount = 2
	})
	courseClass := client.Create(factories.CourseClass.For("program", program), func(c *models.CourseClass) {
		c.TeacherID = &teacher.ID
		c.InstructorName = teacher.Name
	})

	enrollment := models.Enrollment{
		StudentID:     student.ID,
		CourseClassID: courseClass.ID,
		SessionsQuota: 2,
		Status:        models.EnrollmentActive,
	}
	if err := model.Create(client.Context(), &enrollment); err != nil {
		t.Fatalf("create enrollment: %v", err)
	}

	// Session #1 recorded WITH score -> no pending grading alerts yet
	client.ActingAs(&teacher).
		From(fmt.Sprintf("/teacher/classes/%d", courseClass.ID)).
		PostJSON(fmt.Sprintf("/teacher/classes/%d/sessions", courseClass.ID), map[string]any{
			"session_date": "2026-12-10",
			"topic":        "Session 1 — Warmup",
			"attendances": []map[string]any{
				{
					"enrollment_id": enrollment.ID,
					"status":        models.AttendancePresent,
					"score":         85,
					"notes":         "Bagus",
				},
			},
		}).
		AssertRedirectBack()

	client.AssertDatabaseHas("attendances", db.Values{
		"enrollment_id": enrollment.ID,
		"score":         85,
	})

	client.ActingAs(&teacher).
		Get("/teacher").
		AssertOK().
		AssertInertia("Teacher/Dashboard").
		AssertProp("stats.ungradedSessions", 0).
		AssertProp("stats.ungradedFinals", 0)

	// Session #2 (last session of 2/2 quota) recorded WITHOUT score -> triggers both alerts
	client.ActingAs(&teacher).
		From(fmt.Sprintf("/teacher/classes/%d", courseClass.ID)).
		PostJSON(fmt.Sprintf("/teacher/classes/%d/sessions", courseClass.ID), map[string]any{
			"session_date": "2026-12-17",
			"topic":        "Session 2 — Final Presentation",
			"attendances": []map[string]any{
				{
					"enrollment_id": enrollment.ID,
					"status":        models.AttendancePresent,
				},
			},
		}).
		AssertRedirectBack()

	client.ActingAs(&teacher).
		Get("/teacher").
		AssertOK().
		AssertInertia("Teacher/Dashboard").
		AssertProp("stats.ungradedSessions", 1).
		AssertProp("stats.ungradedFinals", 1)

	session2, err := model.Query[models.ClassSession]().
		WhereEq("course_class_id", courseClass.ID).
		WhereEq("session_number", 2).
		First(client.Context())
	if err != nil {
		t.Fatalf("find session 2: %v", err)
	}

	att2, err := model.Query[models.Attendance]().
		WhereEq("class_session_id", session2.ID).
		WhereEq("enrollment_id", enrollment.ID).
		First(client.Context())
	if err != nil {
		t.Fatalf("find attendance 2: %v", err)
	}

	// Cross-teacher cannot grade another teacher's session or enrollment
	client.ActingAs(&otherTeacher).
		PutJSON(fmt.Sprintf("/teacher/sessions/%d/grades", session2.ID), map[string]any{
			"grades": []map[string]any{
				{"attendance_id": att2.ID, "score": 95},
			},
		}).
		AssertForbidden()

	client.ActingAs(&otherTeacher).
		PutJSON(fmt.Sprintf("/teacher/enrollments/%d/final-grade", enrollment.ID), map[string]any{
			"final_score": 90,
		}).
		AssertForbidden()

	// Out-of-range score rejected
	client.ActingAs(&teacher).
		PutJSON(fmt.Sprintf("/teacher/sessions/%d/grades", session2.ID), map[string]any{
			"grades": []map[string]any{
				{"attendance_id": att2.ID, "score": 150},
			},
		}).
		AssertUnprocessable()

	// Owner teacher inputs session #2 score -> ungradedSessions alert clears
	client.ActingAs(&teacher).
		From(fmt.Sprintf("/teacher/classes/%d", courseClass.ID)).
		PutJSON(fmt.Sprintf("/teacher/sessions/%d/grades", session2.ID), map[string]any{
			"grades": []map[string]any{
				{
					"attendance_id": att2.ID,
					"score":         95,
					"notes":         "Presentasi sangat lancar",
				},
			},
		}).
		AssertRedirectBack()

	client.AssertDatabaseHas("attendances", db.Values{
		"id":    att2.ID,
		"score": 95,
	})

	client.ActingAs(&teacher).
		Get("/teacher").
		AssertOK().
		AssertProp("stats.ungradedSessions", 0).
		AssertProp("stats.ungradedFinals", 1)

	// Owner teacher inputs final grade -> auto letter grade "A" & ungradedFinals clears
	client.ActingAs(&teacher).
		From(fmt.Sprintf("/teacher/classes/%d", courseClass.ID)).
		PutJSON(fmt.Sprintf("/teacher/enrollments/%d/final-grade", enrollment.ID), map[string]any{
			"final_score": 90,
			"final_grade": "",
			"final_notes": "Siap naik ke level berikutnya.",
		}).
		AssertRedirectBack()

	client.AssertDatabaseHas("enrollments", db.Values{
		"id":          enrollment.ID,
		"final_score": 90,
		"final_grade": "A",
	})

	client.ActingAs(&teacher).
		Get("/teacher").
		AssertOK().
		AssertProp("stats.ungradedSessions", 0).
		AssertProp("stats.ungradedFinals", 0)

	// Student sees grades cleanly on /dashboard
	client.ActingAs(&student).Get("/dashboard").AssertOK().AssertInertia("Dashboard/Index")
}

func TestAdminHasHighestRoleSupervisionAccessToTeacherPortal(t *testing.T) {
	client := tests.New(t)
	admin := client.Create(factories.User.State(factories.Admin))
	teacher := client.Create(factories.User.State(factories.Teacher))
	student := client.Create(factories.User)
	program := client.Create(factories.Program)
	courseClass := client.Create(factories.CourseClass.For("program", program), func(c *models.CourseClass) {
		c.TeacherID = &teacher.ID
		c.InstructorName = teacher.Name
	})

	enrollment := models.Enrollment{
		StudentID:     student.ID,
		CourseClassID: courseClass.ID,
		SessionsQuota: 1,
		Status:        models.EnrollmentActive,
	}
	if err := model.Create(client.Context(), &enrollment); err != nil {
		t.Fatalf("create enrollment: %v", err)
	}

	// Admin accesses /teacher in supervision mode and manages any class
	client.ActingAs(&admin).
		Get("/teacher").
		AssertOK().
		AssertInertia("Teacher/Dashboard").
		AssertProp("isAdminView", true)

	client.ActingAs(&admin).
		Get(fmt.Sprintf("/teacher/classes/%d", courseClass.ID)).
		AssertOK().
		AssertInertia("Teacher/Classes/Show")

	// Admin can also record final grade when supervising
	client.ActingAs(&admin).
		From(fmt.Sprintf("/teacher/classes/%d", courseClass.ID)).
		PutJSON(fmt.Sprintf("/teacher/enrollments/%d/final-grade", enrollment.ID), map[string]any{
			"final_score": 86,
			"final_notes": "Diverifikasi langsung oleh Admin.",
		}).
		AssertRedirectBack()

	client.AssertDatabaseHas("enrollments", db.Values{
		"id":          enrollment.ID,
		"final_score": 86,
		"final_grade": "A-",
	})

	// Lower roles cannot access /admin
	client.ActingAs(&teacher).Get("/admin").AssertForbidden()
	client.ActingAs(&student).Get("/admin").AssertForbidden()
}

func TestUserGuideAvailableForAllAuthenticatedRoles(t *testing.T) {
	client := tests.New(t)
	admin := client.Create(factories.User.State(factories.Admin))
	teacher := client.Create(factories.User.State(factories.Teacher))
	student := client.Create(factories.User)
	guardian := client.Create(factories.User.State(factories.Guardian))

	client.Get("/guide").AssertRedirect("/login")

	client.ActingAs(&admin).
		Get("/guide").
		AssertOK().
		AssertInertia("Guide/Show").
		AssertProp("role", models.RoleAdmin).
		AssertProp("canViewAllRoles", true)

	client.ActingAs(&teacher).
		Get("/guide").
		AssertOK().
		AssertInertia("Guide/Show").
		AssertProp("role", models.RoleTeacher).
		AssertProp("canViewAllRoles", false)

	client.ActingAs(&student).
		Get("/guide").
		AssertOK().
		AssertInertia("Guide/Show").
		AssertProp("role", models.RoleStudent).
		AssertProp("canViewAllRoles", false)

	client.ActingAs(&guardian).
		Get("/guide").
		AssertOK().
		AssertInertia("Guide/Show").
		AssertProp("role", models.RoleGuardian).
		AssertProp("canViewAllRoles", false)
}
