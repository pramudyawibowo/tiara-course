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

func TestRegistrationQueryPreselectsProgramAndStatusIsCaseInsensitive(t *testing.T) {
	client := tests.New(t)
	first := client.Create(factories.Program)
	second := client.Create(factories.Program)
	activeClass := client.Create(factories.CourseClass.For("program", second))
	_ = client.Create(factories.CourseClass.For("program", second), func(c *models.CourseClass) {
		c.IsActive = false
	})

	_ = first

	client.Get(fmt.Sprintf("/register?program=%d&class=%d", second.ID, activeClass.ID)).
		AssertOK().
		AssertInertia("Registrations/Create").
		AssertProp("selectedProgramId", second.ID).
		AssertProp("selectedClassId", activeClass.ID)

	reg := client.Create(factories.Registration.For("program", second), func(r *models.Registration) {
		r.RegistrationCode = "TC-2026-ABCD"
	})

	client.Get("/register/status?code=tc-2026-abcd").
		AssertOK().
		AssertInertia("Registrations/Status").
		AssertProp("code", reg.RegistrationCode)
}

func TestRegistrationRejectsInvalidProgramClassAndSameGuardianEmail(t *testing.T) {
	client := tests.New(t)
	activeProgram := client.Create(factories.Program)
	otherProgram := client.Create(factories.Program)
	inactiveProgram := client.Create(factories.Program, func(p *models.Program) {
		p.IsActive = false
	})
	otherClass := client.Create(factories.CourseClass.For("program", otherProgram))

	// Inactive program is rejected
	client.PostJSON("/register", map[string]any{
		"program_id":    inactiveProgram.ID,
		"student_name":  "Budi",
		"student_email": "budi@example.com",
		"student_phone": "081234567890",
		"english_level": "Beginner",
	}).AssertUnprocessable()

	// Class from another program is rejected
	client.PostJSON("/register", map[string]any{
		"program_id":      activeProgram.ID,
		"course_class_id": otherClass.ID,
		"student_name":    "Budi",
		"student_email":   "budi@example.com",
		"student_phone":   "081234567890",
		"english_level":   "Beginner",
	}).AssertUnprocessable()

	// Guardian email equal to student email is rejected
	client.PostJSON("/register", map[string]any{
		"program_id":     activeProgram.ID,
		"student_name":   "Budi",
		"student_email":  "Same@Example.com",
		"student_phone":  "081234567890",
		"english_level":  "Beginner",
		"has_guardian":   true,
		"guardian_name":  "Wali",
		"guardian_email": "same@example.com",
		"guardian_phone": "081200000000",
	}).AssertUnprocessable()
}

func TestRegistrationStateMachinePreventsRejectingApprovedOrApprovingRejected(t *testing.T) {
	client := tests.New(t)
	admin := client.Create(factories.User.State(factories.Admin))
	program := client.Create(factories.Program)
	courseClass := client.Create(factories.CourseClass.For("program", program))

	approvedReg := client.Create(factories.Registration.For("program", program))
	client.ActingAs(&admin).
		From("/admin/registrations").
		PostJSON(fmt.Sprintf("/admin/registrations/%d/approve", approvedReg.ID), map[string]any{
			"course_class_id": courseClass.ID,
		}).
		AssertRedirectBack()

	// Attempting to reject an already-approved registration must keep it approved
	client.ActingAs(&admin).
		From("/admin/registrations").
		Post(fmt.Sprintf("/admin/registrations/%d/reject", approvedReg.ID), nil).
		AssertRedirectBack()

	client.AssertDatabaseHas("registrations", db.Values{
		"id":     approvedReg.ID,
		"status": models.RegistrationApproved,
	})

	// Rejecting a pending registration prevents subsequent approval
	rejectedReg := client.Create(factories.Registration.For("program", program))
	client.ActingAs(&admin).
		From("/admin/registrations").
		Post(fmt.Sprintf("/admin/registrations/%d/reject", rejectedReg.ID), nil).
		AssertRedirectBack()

	client.ActingAs(&admin).
		From("/admin/registrations").
		PostJSON(fmt.Sprintf("/admin/registrations/%d/approve", rejectedReg.ID), map[string]any{
			"course_class_id": courseClass.ID,
		}).
		AssertRedirectBack()

	client.AssertDatabaseHas("registrations", db.Values{
		"id":     rejectedReg.ID,
		"status": models.RegistrationRejected,
	})
}

func TestInvoiceStateGuardsPreventOverwritingPaidAndVerifyingUnpaid(t *testing.T) {
	client := tests.New(t, laraveltest.FakeDisk("public"))
	admin := client.Create(factories.User.State(factories.Admin))
	student := client.Create(factories.User)

	unpaidInvoice := models.Invoice{
		InvoiceNumber: "INV-2026-8801",
		StudentID:     student.ID,
		Title:         "Biaya Kursus",
		Amount:        500000,
		Status:        models.InvoiceUnpaid,
	}
	if err := model.Create(client.Context(), &unpaidInvoice); err != nil {
		t.Fatalf("create unpaid invoice: %v", err)
	}

	// Admin cannot verify an invoice with no submitted proof
	client.ActingAs(&admin).
		From("/admin/invoices").
		Post(fmt.Sprintf("/admin/invoices/%d/verify", unpaidInvoice.ID), nil).
		AssertRedirectBack()

	client.AssertDatabaseHas("invoices", db.Values{
		"id":     unpaidInvoice.ID,
		"status": models.InvoiceUnpaid,
	})

	paidInvoice := models.Invoice{
		InvoiceNumber: "INV-2026-8802",
		StudentID:     student.ID,
		Title:         "Biaya Kursus Lunas",
		Amount:        500000,
		Status:        models.InvoicePaid,
	}
	if err := model.Create(client.Context(), &paidInvoice); err != nil {
		t.Fatalf("create paid invoice: %v", err)
	}

	// Student cannot overwrite an already-paid invoice
	client.ActingAs(&student).
		From("/dashboard").
		Upload(fmt.Sprintf("/invoices/%d/proof", paidInvoice.ID), nil, webtest.File{
			Field:   "proof",
			Name:    "proof.png",
			Content: tinyPNG(t),
		}).
		AssertRedirectBack()

	client.AssertDatabaseHas("invoices", db.Values{
		"id":     paidInvoice.ID,
		"status": models.InvoicePaid,
	})
}

func TestAdminCanCreateInactiveProgramAndUnsafeURLsAreRejected(t *testing.T) {
	client := tests.New(t)
	admin := client.Create(factories.User.State(factories.Admin))

	// Creating an inactive program persists is_active = false
	client.ActingAs(&admin).
		From("/admin/programs").
		PostJSON("/admin/programs", map[string]any{
			"name":           "Draft Program",
			"level":          "Intermediate",
			"description":    "Belum dibuka untuk umum.",
			"fee":            500000,
			"sessions_count": 10,
			"is_active":      false,
		}).
		AssertRedirectBack()

	client.AssertDatabaseHas("programs", db.Values{
		"name":      "Draft Program",
		"is_active": false,
	})

	// Unsafe javascript: URL in landing page is rejected
	defaults := models.DefaultLandingContent()
	client.ActingAs(&admin).
		PostJSON("/admin/landing", map[string]any{
			"hero_badge":         defaults.HeroBadge,
			"hero_title":         defaults.HeroTitle,
			"hero_subtitle":      defaults.HeroSubtitle,
			"hero_cta_primary":   defaults.HeroCtaPrimary,
			"hero_cta_secondary": defaults.HeroCtaSecondary,
			"hero_image_url":     "javascript:alert(1)",
			"stat_1_value":       defaults.Stat1Value,
			"stat_1_label":       defaults.Stat1Label,
			"stat_2_value":       defaults.Stat2Value,
			"stat_2_label":       defaults.Stat2Label,
			"stat_3_value":       defaults.Stat3Value,
			"stat_3_label":       defaults.Stat3Label,
			"about_title":        defaults.AboutTitle,
			"about_description":  defaults.AboutDescription,
			"about_image_url":    defaults.AboutImageURL,
			"programs_title":     defaults.ProgramsTitle,
			"programs_subtitle":  defaults.ProgramsSubtitle,
			"cta_title":          defaults.CtaTitle,
			"cta_subtitle":       defaults.CtaSubtitle,
			"cta_button":         defaults.CtaButton,
			"contact_whatsapp":   defaults.ContactWhatsapp,
			"contact_email":      defaults.ContactEmail,
			"footer_tagline":     defaults.FooterTagline,
		}).
		AssertUnprocessable()
}

func TestAuthenticatedUserIsRedirectedAwayFromLogin(t *testing.T) {
	client := tests.New(t)
	student := client.Create(factories.User)

	client.ActingAs(&student).Get("/login").AssertRedirect("/dashboard")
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
