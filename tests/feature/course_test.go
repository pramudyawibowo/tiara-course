package feature_test

import (
	"bytes"
	"fmt"
	"image"
	"image/png"
	"net/url"
	"testing"

	"go.laravel.com/db"
	"go.laravel.com/laraveltest"
	"go.laravel.com/model"
	"go.laravel.com/webtest"

	"app/database/factories"
	"app/models"
	"app/tests"
)

func TestPublicRegistrationFlowWithOptionalGuardian(t *testing.T) {
	client := tests.New(t)
	program := client.Create(factories.Program)
	courseClass := client.Create(factories.CourseClass.For("program", program))

	client.Get("/register").
		AssertOK().
		AssertInertia("Registrations/Create")

	client.PostJSON("/register", map[string]any{
		"program_id":      program.ID,
		"course_class_id": courseClass.ID,
		"student_name":    "Alya Putri",
		"student_email":   "alya@example.com",
		"student_phone":   "081234567890",
		"english_level":   "Beginner",
		"has_guardian":    true,
		"guardian_name":   "Budi Santoso",
		"guardian_email":  "budi@example.com",
		"guardian_phone":  "081298765432",
	}).AssertRedirectContains("/register/status?code=")

	client.AssertDatabaseHas("registrations", db.Values{
		"student_email":  "alya@example.com",
		"guardian_email": "budi@example.com",
		"status":         models.RegistrationPending,
	})
}

func TestRegistrationValidationRequiresGuardianFieldsWhenEnabled(t *testing.T) {
	client := tests.New(t)
	program := client.Create(factories.Program)

	client.PostJSON("/register", map[string]any{
		"program_id":    program.ID,
		"student_name":  "Alya Putri",
		"student_email": "alya@example.com",
		"student_phone": "081234567890",
		"english_level": "Beginner",
		"has_guardian":  true,
	}).AssertUnprocessable()
}

func TestProtectedRoutesRequireAuthenticationAndAdminRole(t *testing.T) {
	client := tests.New(t)
	student := client.Create(factories.User)

	client.Get("/dashboard").AssertRedirect("/login")
	client.Get("/admin").AssertRedirect("/login")

	client.ActingAs(&student).Get("/admin").AssertForbidden()
	client.ActingAs(&student).Get("/dashboard").AssertOK().AssertInertia("Dashboard/Index")
}

func TestAdminCanApproveRegistrationAndCreateAccountsEnrollmentAndInvoice(t *testing.T) {
	client := tests.New(t)
	admin := client.Create(factories.User.State(factories.Admin))
	program := client.Create(factories.Program)
	courseClass := client.Create(factories.CourseClass.For("program", program))
	reg := client.Create(factories.Registration.For("program", program), func(r *models.Registration) {
		r.HasGuardian = true
		r.GuardianName = new("Ibu Rina")
		r.GuardianEmail = new("rina@example.com")
		r.GuardianPhone = new("081200001111")
	})

	client.ActingAs(&admin).
		From("/admin/registrations").
		PostJSON(fmt.Sprintf("/admin/registrations/%d/approve", reg.ID), map[string]any{
			"course_class_id": courseClass.ID,
		}).
		AssertRedirectBack()

	client.AssertDatabaseHas("registrations", db.Values{
		"id":     reg.ID,
		"status": models.RegistrationApproved,
	})
	client.AssertDatabaseHas("users", db.Values{
		"email": reg.StudentEmail,
		"role":  models.RoleStudent,
	})
	client.AssertDatabaseHas("users", db.Values{
		"email": "rina@example.com",
		"role":  models.RoleGuardian,
	})

	student, err := model.Query[models.User]().Where("email", "=", reg.StudentEmail).First(client.Context())
	if err != nil {
		t.Fatalf("expected student user: %v", err)
	}

	client.AssertDatabaseHas("enrollments", db.Values{
		"student_id":      student.ID,
		"course_class_id": courseClass.ID,
		"status":          models.EnrollmentActive,
	})
	client.AssertDatabaseHas("invoices", db.Values{
		"student_id": student.ID,
		"amount":     program.Fee,
		"status":     models.InvoiceUnpaid,
	})
}

func TestGuardianAndStudentCanUploadPaymentProofAndAdminCanVerify(t *testing.T) {
	client := tests.New(t, laraveltest.FakeDisk("public"))
	admin := client.Create(factories.User.State(factories.Admin))
	guardian := client.Create(factories.User.State(factories.Guardian))
	student := client.Create(factories.User, func(u *models.User) {
		u.GuardianID = &guardian.ID
	})
	otherStudent := client.Create(factories.User)

	invoice := models.Invoice{
		InvoiceNumber: "INV-2026-9999",
		StudentID:     student.ID,
		Title:         "Biaya Kursus",
		Amount:        500000,
		Status:        models.InvoiceUnpaid,
	}
	if err := model.Create(client.Context(), &invoice); err != nil {
		t.Fatalf("create invoice: %v", err)
	}

	pngBytes := tinyPNG(t)

	// Unrelated student cannot upload proof for another student's invoice
	client.ActingAs(&otherStudent).
		Upload(fmt.Sprintf("/invoices/%d/proof", invoice.ID), nil, webtest.File{
			Field:   "proof",
			Name:    "proof.png",
			Content: pngBytes,
		}).
		AssertForbidden()

	// Guardian can upload proof for their child's invoice
	client.ActingAs(&guardian).
		From("/dashboard").
		Upload(fmt.Sprintf("/invoices/%d/proof", invoice.ID), url.Values{
			"notes": {"Transfer BCA"},
		}, webtest.File{
			Field:   "proof",
			Name:    "proof.png",
			Content: pngBytes,
		}).
		AssertRedirectBack()

	client.AssertDatabaseHas("invoices", db.Values{
		"id":     invoice.ID,
		"status": models.InvoicePendingVerification,
	})

	// Admin verifies the invoice
	client.ActingAs(&admin).
		From("/admin/invoices").
		Post(fmt.Sprintf("/admin/invoices/%d/verify", invoice.ID), nil).
		AssertRedirectBack()

	client.AssertDatabaseHas("invoices", db.Values{
		"id":     invoice.ID,
		"status": models.InvoicePaid,
	})
}

func TestAdminCanUpdateLandingContentAndVisitorsSeeIt(t *testing.T) {
	client := tests.New(t)
	admin := client.Create(factories.User.State(factories.Admin))
	student := client.Create(factories.User)

	client.ActingAs(&student).Get("/admin/landing").AssertForbidden()
	client.ActingAs(&admin).Get("/admin/landing").AssertOK().AssertInertia("Admin/Landing/Index")

	defaults := models.DefaultLandingContent()
	client.ActingAs(&admin).
		From("/admin/landing").
		Post("/admin/landing", url.Values{
			"hero_badge":         {defaults.HeroBadge},
			"hero_title":         {"Judul Baru Tiara Course"},
			"hero_subtitle":      {defaults.HeroSubtitle},
			"hero_cta_primary":   {defaults.HeroCtaPrimary},
			"hero_cta_secondary": {defaults.HeroCtaSecondary},
			"hero_image_url":     {defaults.HeroImageURL},
			"stat_1_value":       {defaults.Stat1Value},
			"stat_1_label":       {defaults.Stat1Label},
			"stat_2_value":       {defaults.Stat2Value},
			"stat_2_label":       {defaults.Stat2Label},
			"stat_3_value":       {defaults.Stat3Value},
			"stat_3_label":       {defaults.Stat3Label},
			"about_title":        {defaults.AboutTitle},
			"about_description":  {defaults.AboutDescription},
			"about_image_url":    {defaults.AboutImageURL},
			"programs_title":     {defaults.ProgramsTitle},
			"programs_subtitle":  {defaults.ProgramsSubtitle},
			"cta_title":          {defaults.CtaTitle},
			"cta_subtitle":       {defaults.CtaSubtitle},
			"cta_button":         {defaults.CtaButton},
			"contact_whatsapp":   {defaults.ContactWhatsapp},
			"contact_email":      {defaults.ContactEmail},
			"footer_tagline":     {defaults.FooterTagline},
		}).
		AssertRedirectBack()

	client.AssertDatabaseHas("landing_contents", db.Values{
		"hero_title": "Judul Baru Tiara Course",
	})
}

func tinyPNG(t *testing.T) []byte {
	t.Helper()
	var buf bytes.Buffer
	img := image.NewNRGBA(image.Rect(0, 0, 1, 1))
	if err := png.Encode(&buf, img); err != nil {
		t.Fatalf("encode png: %v", err)
	}
	return buf.Bytes()
}
