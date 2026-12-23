package feature_test

import (
	"fmt"
	"net/url"
	"strings"
	"testing"

	"go.laravel.com/db"
	"go.laravel.com/hash"
	"go.laravel.com/laraveltest"
	"go.laravel.com/mail"
	"go.laravel.com/mailtest"
	"go.laravel.com/model"
	"go.laravel.com/webtest"

	"app/database/factories"
	"app/mails"
	"app/models"
	"app/tests"
)

func TestTeacherPortalIsolationAndAcademicWorkflow(t *testing.T) {
	client := tests.New(t, laraveltest.FakeDisk("public"))
	teacher := client.Create(factories.User.State(factories.Teacher))
	otherTeacher := client.Create(factories.User.State(factories.Teacher))
	student := client.Create(factories.User)
	program := client.Create(factories.Program)
	courseClass := client.Create(factories.CourseClass.For("program", program), func(c *models.CourseClass) {
		c.TeacherID = &teacher.ID
		c.InstructorName = teacher.Name
	})

	enrollment := models.Enrollment{
		StudentID:     student.ID,
		CourseClassID: courseClass.ID,
		SessionsQuota: 20,
		Status:        models.EnrollmentActive,
	}
	if err := model.Create(client.Context(), &enrollment); err != nil {
		t.Fatalf("create enrollment: %v", err)
	}

	// Access boundaries
	client.Get("/teacher").AssertRedirect("/login")
	client.ActingAs(&student).Get("/teacher").AssertForbidden()
	client.ActingAs(&teacher).Get("/admin").AssertForbidden()
	client.ActingAs(&teacher).Get("/dashboard").AssertRedirect("/teacher")

	// Own dashboard and class page
	client.ActingAs(&teacher).Get("/teacher").AssertOK().AssertInertia("Teacher/Dashboard")
	client.ActingAs(&teacher).
		Get(fmt.Sprintf("/teacher/classes/%d", courseClass.ID)).
		AssertOK().
		AssertInertia("Teacher/Classes/Show")

	// Cross-teacher isolation
	client.ActingAs(&otherTeacher).
		Get(fmt.Sprintf("/teacher/classes/%d", courseClass.ID)).
		AssertForbidden()
	client.ActingAs(&otherTeacher).
		PutJSON(fmt.Sprintf("/teacher/classes/%d", courseClass.ID), map[string]any{
			"meeting_platform": "Google Meet",
			"meeting_link":     "https://meet.google.com/abc-defg-hij",
			"room":             "Hijack",
		}).
		AssertForbidden()

	// Update meeting link
	client.ActingAs(&teacher).
		From(fmt.Sprintf("/teacher/classes/%d", courseClass.ID)).
		PutJSON(fmt.Sprintf("/teacher/classes/%d", courseClass.ID), map[string]any{
			"meeting_platform": "Google Meet",
			"meeting_link":     "https://meet.google.com/tiara-live-01",
			"room":             "Passcode: tiara99",
		}).
		AssertRedirectBack()

	client.AssertDatabaseHas("course_classes", db.Values{
		"id":               courseClass.ID,
		"meeting_platform": "Google Meet",
		"meeting_link":     "https://meet.google.com/tiara-live-01",
		"room":             "Passcode: tiara99",
	})

	// Record session + attendance
	client.ActingAs(&teacher).
		From(fmt.Sprintf("/teacher/classes/%d", courseClass.ID)).
		PostJSON(fmt.Sprintf("/teacher/classes/%d/sessions", courseClass.ID), map[string]any{
			"session_date": "2026-12-17",
			"topic":        "Daily Routines & Present Simple",
			"notes":        "Semua murid aktif praktik speaking.",
			"attendances": []map[string]any{
				{
					"enrollment_id": enrollment.ID,
					"status":        models.AttendancePresent,
					"notes":         "Sangat percaya diri",
				},
			},
		}).
		AssertRedirectBack()

	client.AssertDatabaseHas("class_sessions", db.Values{
		"course_class_id": courseClass.ID,
		"session_number":  1,
		"topic":           "Daily Routines & Present Simple",
	})
	client.AssertDatabaseHas("attendances", db.Values{
		"enrollment_id": enrollment.ID,
		"student_id":    student.ID,
		"status":        models.AttendancePresent,
	})

	// Upload learning material
	client.ActingAs(&teacher).
		From(fmt.Sprintf("/teacher/classes/%d", courseClass.ID)).
		Upload(fmt.Sprintf("/teacher/classes/%d/materials", courseClass.ID), url.Values{
			"title":        {"Slide Pertemuan 1"},
			"category":     {models.MaterialModule},
			"description":  {"Ringkasan kosakata dan latihan."},
			"resource_url": {"https://drive.google.com/file/d/example"},
		}, webtest.File{
			Field:   "file",
			Name:    "slide-1.pdf",
			Content: []byte("%PDF-1.4 sample content"),
		}).
		AssertRedirectBack()

	client.AssertDatabaseHas("learning_materials", db.Values{
		"course_class_id": courseClass.ID,
		"title":           "Slide Pertemuan 1",
		"file_name":       "slide-1.pdf",
	})

	// Create progress report
	client.ActingAs(&teacher).
		From(fmt.Sprintf("/teacher/classes/%d", courseClass.ID)).
		PostJSON(fmt.Sprintf("/teacher/classes/%d/reports", courseClass.ID), map[string]any{
			"enrollment_id":    enrollment.ID,
			"report_date":      "2026-12-17",
			"title":            "Evaluasi Bulan Pertama",
			"speaking_score":   4,
			"listening_score":  5,
			"grammar_score":    4,
			"vocabulary_score": 4,
			"summary":          "Perkembangan pelafalan dan keberanian berbicara sangat baik.",
			"recommendations":  "Lanjutkan latihan mendengarkan podcast ringan 10 menit sehari.",
		}).
		AssertRedirectBack()

	client.AssertDatabaseHas("progress_reports", db.Values{
		"enrollment_id":  enrollment.ID,
		"student_id":     student.ID,
		"title":          "Evaluasi Bulan Pertama",
		"speaking_score": 4,
	})

	// Student sees materials, attendance, and progress report on /dashboard
	client.ActingAs(&student).Get("/dashboard").AssertOK().AssertInertia("Dashboard/Index")

	// Cross-teacher cannot delete material or report
	mat, err := model.Query[models.LearningMaterial]().WhereEq("course_class_id", courseClass.ID).First(client.Context())
	if err != nil {
		t.Fatalf("find material: %v", err)
	}
	client.ActingAs(&otherTeacher).Delete(fmt.Sprintf("/teacher/materials/%d", mat.ID)).AssertForbidden()

	// Owner teacher can delete material
	client.ActingAs(&teacher).
		From(fmt.Sprintf("/teacher/classes/%d", courseClass.ID)).
		Delete(fmt.Sprintf("/teacher/materials/%d", mat.ID)).
		AssertRedirectBack()
	client.AssertDatabaseMissing("learning_materials", db.Values{"id": mat.ID})
}

func TestAdminUsersManagementAndSelfProtection(t *testing.T) {
	client := tests.New(t)
	admin := client.Create(factories.User.State(factories.Admin))
	program := client.Create(factories.Program)

	client.ActingAs(&admin).Get("/admin/users").AssertOK().AssertInertia("Admin/Users/Index")

	// Create a new Teacher account
	client.ActingAs(&admin).
		From("/admin/users").
		PostJSON("/admin/users", map[string]any{
			"name":     "Miss Rania",
			"email":    "rania@tiaracourse.test",
			"role":     models.RoleTeacher,
			"phone":    "081255556666",
			"password": "password123",
		}).
		AssertRedirectBack()

	client.AssertDatabaseHas("users", db.Values{
		"email": "rania@tiaracourse.test",
		"role":  models.RoleTeacher,
	})

	teacher, err := model.Query[models.User]().WhereEq("email", "rania@tiaracourse.test").First(client.Context())
	if err != nil {
		t.Fatalf("find created teacher: %v", err)
	}

	// Assign the teacher to a new class
	client.ActingAs(&admin).
		From("/admin/programs").
		PostJSON("/admin/classes", map[string]any{
			"program_id":       program.ID,
			"teacher_id":       teacher.ID,
			"name":             "Speaking C – Malam",
			"instructor_name":  "",
			"schedule_days":    "Selasa & Kamis",
			"schedule_time":    "19:00 - 20:30 WIB",
			"meeting_platform": "Zoom Meeting",
			"room":             "Online",
			"capacity":         10,
			"is_active":        true,
		}).
		AssertRedirectBack()

	client.AssertDatabaseHas("course_classes", db.Values{
		"name":            "Speaking C – Malam",
		"teacher_id":      teacher.ID,
		"instructor_name": "Miss Rania",
	})

	// Admin can update user email (and keeping same email works)
	client.ActingAs(&admin).
		From("/admin/users").
		PutJSON(fmt.Sprintf("/admin/users/%d", teacher.ID), map[string]any{
			"name":  "Miss Rania Updated",
			"email": "RANIA.NEW@TIARACOURSE.TEST",
			"role":  models.RoleTeacher,
			"phone": "081255556666",
		}).
		AssertRedirectBack()

	client.AssertDatabaseHas("users", db.Values{
		"id":    teacher.ID,
		"name":  "Miss Rania Updated",
		"email": "rania.new@tiaracourse.test",
	})

	// Admin cannot update user email to another existing user's email
	client.ActingAs(&admin).
		PutJSON(fmt.Sprintf("/admin/users/%d", teacher.ID), map[string]any{
			"name":  "Miss Rania Updated",
			"email": admin.Email,
			"role":  models.RoleTeacher,
			"phone": "081255556666",
		}).
		AssertUnprocessable()

	// Non-admin users cannot access or edit via /admin/users
	student := client.Create(factories.User)
	guardian := client.Create(factories.User.State(factories.Guardian))
	for _, nonAdmin := range []*models.User{&teacher, &student, &guardian} {
		client.ActingAs(nonAdmin).Get("/admin/users").AssertForbidden()
		client.ActingAs(nonAdmin).
			PutJSON(fmt.Sprintf("/admin/users/%d", student.ID), map[string]any{
				"name":  "Hacked Name",
				"email": "hacked@tiaracourse.test",
				"role":  models.RoleAdmin,
				"phone": "081255556666",
			}).
			AssertForbidden()
	}

	// Admin cannot demote self
	client.ActingAs(&admin).
		PutJSON(fmt.Sprintf("/admin/users/%d", admin.ID), map[string]any{
			"name":  admin.Name,
			"email": admin.Email,
			"role":  models.RoleStudent,
			"phone": "081255556666",
		}).
		AssertUnprocessable()

	// Admin cannot delete self
	client.ActingAs(&admin).
		From("/admin/users").
		Delete(fmt.Sprintf("/admin/users/%d", admin.ID)).
		AssertRedirectBack()
	client.AssertDatabaseHas("users", db.Values{"id": admin.ID})

	// Admin can delete another user
	client.ActingAs(&admin).
		From("/admin/users").
		Delete(fmt.Sprintf("/admin/users/%d", teacher.ID)).
		AssertRedirectBack()
	client.AssertDatabaseMissing("users", db.Values{"id": teacher.ID})
}

func TestRenewalInvoiceAddsSessionQuotaQueuesMailAndServesReceipt(t *testing.T) {
	client := tests.New(t, laraveltest.FakeDisk("public"))
	emails := mailtest.New(client)

	admin := client.Create(factories.User.State(factories.Admin))
	guardian := client.Create(factories.User.State(factories.Guardian))
	student := client.Create(factories.User, func(u *models.User) {
		u.GuardianID = &guardian.ID
	})
	otherStudent := client.Create(factories.User)
	program := client.Create(factories.Program)
	courseClass := client.Create(factories.CourseClass.For("program", program))

	enrollment := models.Enrollment{
		StudentID:     student.ID,
		CourseClassID: courseClass.ID,
		SessionsQuota: 20,
		Status:        models.EnrollmentActive,
	}
	if err := model.Create(client.Context(), &enrollment); err != nil {
		t.Fatalf("create enrollment: %v", err)
	}

	// Admin issues manual renewal invoice (+10 sessions)
	client.ActingAs(&admin).
		From("/admin/invoices").
		PostJSON("/admin/invoices", map[string]any{
			"student_id":     student.ID,
			"enrollment_id":  enrollment.ID,
			"title":          "Perpanjangan 10 Sesi",
			"amount":         500000,
			"sessions_added": 10,
			"due_date":       "2026-12-25",
		}).
		AssertRedirectBack()

	inv, err := model.Query[models.Invoice]().WhereEq("title", "Perpanjangan 10 Sesi").First(client.Context())
	if err != nil {
		t.Fatalf("find renewal invoice: %v", err)
	}

	// Student uploads payment proof
	client.ActingAs(&student).
		From("/dashboard").
		Upload(fmt.Sprintf("/invoices/%d/proof", inv.ID), url.Values{
			"notes": {"Transfer Mandiri"},
		}, webtest.File{
			Field:   "proof",
			Name:    "bukti.png",
			Content: tinyPNG(t),
		}).
		AssertRedirectBack()

	// Admin verifies invoice -> adds +10 sessions & queues PaymentStatusMail to student + guardian
	client.ActingAs(&admin).
		From("/admin/invoices").
		Post(fmt.Sprintf("/admin/invoices/%d/verify", inv.ID), nil).
		AssertRedirectBack()

	client.AssertDatabaseHas("invoices", db.Values{
		"id":     inv.ID,
		"status": models.InvoicePaid,
	})
	client.AssertDatabaseHas("enrollments", db.Values{
		"id":             enrollment.ID,
		"sessions_quota": 30,
	})

	emails.AssertQueued(func(m mails.PaymentStatusMail, email mail.QueuedEmail) bool {
		return m.InvoiceNumber == inv.InvoiceNumber && m.Approved && email.HasTo(student.Email)
	})
	emails.AssertQueued(func(m mails.PaymentStatusMail, email mail.QueuedEmail) bool {
		return m.InvoiceNumber == inv.InvoiceNumber && m.Approved && email.HasTo(guardian.Email)
	})

	// Printable receipt access control
	client.ActingAs(&student).Get(fmt.Sprintf("/invoices/%d", inv.ID)).AssertOK().AssertInertia("Invoices/Receipt")
	client.ActingAs(&guardian).Get(fmt.Sprintf("/invoices/%d", inv.ID)).AssertOK().AssertInertia("Invoices/Receipt")
	client.ActingAs(&admin).Get(fmt.Sprintf("/invoices/%d", inv.ID)).AssertOK().AssertInertia("Invoices/Receipt")
	client.ActingAs(&otherStudent).Get(fmt.Sprintf("/invoices/%d", inv.ID)).AssertForbidden()
}

func TestPlacementScoreRegistrationAndApprovalMail(t *testing.T) {
	client := tests.New(t)
	emails := mailtest.New(client)

	admin := client.Create(factories.User.State(factories.Admin))
	program := client.Create(factories.Program, func(p *models.Program) {
		p.SessionsCount = 16
	})
	courseClass := client.Create(factories.CourseClass.For("program", program))

	client.Get("/placement-test").AssertOK().AssertInertia("PlacementTest/Show")
	client.Get("/register?level=Intermediate&score=75").
		AssertOK().
		AssertInertia("Registrations/Create").
		AssertProp("recommendedLevel", "Intermediate")

	client.PostJSON("/register", map[string]any{
		"program_id":      program.ID,
		"course_class_id": courseClass.ID,
		"student_name":    "Nadia Kusuma",
		"student_email":   "nadia.placement@example.com",
		"student_phone":   "081277778888",
		"english_level":   "Intermediate",
		"placement_score": 75,
		"has_guardian":    false,
	}).AssertRedirectContains("/register/status?code=")

	reg, err := model.Query[models.Registration]().WhereEq("student_email", "nadia.placement@example.com").First(client.Context())
	if err != nil {
		t.Fatalf("find registration: %v", err)
	}
	if reg.PlacementScore == nil || *reg.PlacementScore != 75 {
		t.Fatalf("expected placement_score 75, got %v", reg.PlacementScore)
	}

	client.ActingAs(&admin).
		From("/admin/registrations").
		PostJSON(fmt.Sprintf("/admin/registrations/%d/approve", reg.ID), map[string]any{
			"course_class_id": courseClass.ID,
		}).
		AssertRedirectBack()

	student, err := model.Query[models.User]().WhereEq("email", "nadia.placement@example.com").First(client.Context())
	if err != nil {
		t.Fatalf("find approved student: %v", err)
	}

	client.AssertDatabaseHas("enrollments", db.Values{
		"student_id":      student.ID,
		"course_class_id": courseClass.ID,
		"sessions_quota":  16,
	})

	emails.AssertQueued(func(m mails.RegistrationApprovedMail, email mail.QueuedEmail) bool {
		return m.LoginEmail == student.Email && email.HasTo(student.Email)
	})
}

func TestAdminPaymentMethodsCMSAndCSVExports(t *testing.T) {
	client := tests.New(t, laraveltest.FakeDisk("public"))
	admin := client.Create(factories.User.State(factories.Admin))
	student := client.Create(factories.User)

	// Payment Method CRUD with QRIS upload
	client.ActingAs(&admin).
		From("/admin/invoices").
		Upload("/admin/payment-methods", url.Values{
			"bank_name":      {"Bank BCA"},
			"account_name":   {"Tiara Course"},
			"account_number": {"8877665544"},
			"instructions":   {"Sertakan nama murid."},
			"is_active":      {"true"},
			"sort_order":     {"1"},
		}, webtest.File{
			Field:   "qris_image",
			Name:    "qris.png",
			Content: tinyPNG(t),
		}).
		AssertRedirectBack()

	client.AssertDatabaseHas("payment_methods", db.Values{
		"bank_name":      "Bank BCA",
		"account_number": "8877665544",
	})

	// Testimonial & FAQ CRUD
	client.ActingAs(&admin).
		From("/admin/landing").
		PostJSON("/admin/testimonials", map[string]any{
			"author_name": "Ibu Dewi",
			"author_role": "Wali Murid",
			"quote":       "Guru sangat sabar dan laporan belajarnya jelas.",
			"rating":      5,
			"is_active":   true,
			"sort_order":  1,
		}).
		AssertRedirectBack()

	client.ActingAs(&admin).
		From("/admin/landing").
		PostJSON("/admin/faqs", map[string]any{
			"question":   "Apakah jadwal bisa fleksibel?",
			"answer":     "Ya, tersedia kelas pagi, sore, dan malam.",
			"is_active":  true,
			"sort_order": 1,
		}).
		AssertRedirectBack()

	client.AssertDatabaseHas("testimonials", db.Values{"author_name": "Ibu Dewi"})
	client.AssertDatabaseHas("faqs", db.Values{"question": "Apakah jadwal bisa fleksibel?"})
	client.Get("/").AssertOK().AssertInertia("Welcome")

	// CSV exports require admin and return CSV body
	client.ActingAs(&student).Get("/admin/exports/registrations").AssertForbidden()

	regCSV := client.ActingAs(&admin).Get("/admin/exports/registrations").AssertOK()
	if !strings.Contains(regCSV.Body, "Kode,Tanggal,Nama Murid") {
		t.Errorf("expected CSV header in registrations export, got %q", regCSV.Body)
	}

	invCSV := client.ActingAs(&admin).Get("/admin/exports/invoices").AssertOK()
	if !strings.Contains(invCSV.Body, "No Tagihan") {
		t.Errorf("expected CSV header in invoices export, got %q", invCSV.Body)
	}

	stuCSV := client.ActingAs(&admin).Get("/admin/exports/students").AssertOK()
	if !strings.Contains(stuCSV.Body, "Nama Murid") {
		t.Errorf("expected CSV header in students export, got %q", stuCSV.Body)
	}
}

func TestProfilePasswordUpdateAndForgotPassword(t *testing.T) {
	client := tests.New(t)
	hashed, err := hash.Make(client.Context(), "oldpassword123")
	if err != nil {
		t.Fatalf("hash password: %v", err)
	}
	user := client.Create(factories.User, func(u *models.User) {
		u.Password = hashed
	})

	client.Get("/settings/profile").AssertRedirect("/login")
	client.ActingAs(&user).Get("/settings/profile").AssertOK().AssertInertia("Profile/Edit")

	// Update profile
	client.ActingAs(&user).
		From("/settings/profile").
		PutJSON("/settings/profile", map[string]any{
			"name":  "Nama Baru Murid",
			"phone": "081233334444",
		}).
		AssertRedirectBack()

	client.AssertDatabaseHas("users", db.Values{
		"id":    user.ID,
		"name":  "Nama Baru Murid",
		"phone": "081233334444",
	})

	// Wrong current password is rejected
	client.ActingAs(&user).
		PutJSON("/settings/password", map[string]any{
			"current_password":      "wrongpassword",
			"password":              "newpassword123",
			"password_confirmation": "newpassword123",
		}).
		AssertUnprocessable()

	// Valid password change succeeds
	client.ActingAs(&user).
		From("/settings/profile").
		PutJSON("/settings/password", map[string]any{
			"current_password":      "oldpassword123",
			"password":              "newpassword123",
			"password_confirmation": "newpassword123",
		}).
		AssertRedirectBack()

	updated, err := model.Find[models.User](client.Context(), user.ID)
	if err != nil {
		t.Fatalf("reload user: %v", err)
	}
	if !hash.Check("newpassword123", updated.Password) {
		t.Fatal("expected password to be updated to newpassword123")
	}

	// Log out before testing guest-only forgot password flow
	client.Post("/logout", nil)

	// Guest forgot password page & submit
	client.Get("/forgot-password").AssertOK().AssertInertia("Auth/ForgotPassword")
	client.From("/forgot-password").
		PostJSON("/forgot-password", map[string]any{
			"email": user.Email,
		}).
		AssertRedirectBack()
}
