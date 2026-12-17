package registrations

import (
	"context"
	"errors"
	"fmt"
	"strings"
	"time"

	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/hash"
	"go.laravel.com/inertia"
	"go.laravel.com/mail"
	"go.laravel.com/model"
	"go.laravel.com/urls"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/jobs"
	"app/mails"
	"app/models"
	"app/whatsapp"
)

const defaultNewUserPassword = "password"

var (
	errRegistrationAlreadyProcessed = errors.New("registration already processed")
	errAdminEmailConflict           = errors.New("email belongs to an admin account")
)

type ApproveForm struct {
	CourseClassID int64 `json:"course_class_id"`
}

func (f *ApproveForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.CourseClassID,
			rule.Required,
			rule.Func(func(ctx context.Context, field validation.Field) error {
				exists, err := model.Query[models.CourseClass]().
					WhereEq("id", f.CourseClassID).
					WhereEq("is_active", true).
					Exists(ctx)
				if err != nil {
					return err
				}
				if !exists {
					return field.Fail("Jadwal kelas yang dipilih tidak tersedia atau sudah nonaktif.")
				}
				return nil
			}),
		),
	)
}

func Index(r *web.Request) *web.Response {
	registrations, err := model.Query[models.Registration]().
		With("program", "course_class").
		OrderByDesc("id").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	classes, err := model.Query[models.CourseClass]().
		WhereEq("is_active", true).
		With("program").
		WithCountQuery("enrollments", func(q *model.Builder[models.Enrollment]) *model.Builder[models.Enrollment] {
			return q.WhereEq("status", models.EnrollmentActive)
		}).
		OrderBy("id").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Admin/Registrations/Index", inertia.Props{
		"registrations":   registrations,
		"classes":         classes,
		"defaultPassword": defaultNewUserPassword,
	})
}

func Approve(r *web.Request) *web.Response {
	routeReg, err := model.FromRoute[models.Registration](r, "registration")
	if err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[ApproveForm]()
	if err != nil {
		return web.Fail(err)
	}

	var (
		approvedCode  string
		studentID     int64
		studentName   string
		studentEmail  string
		guardianEmail string
		programName   string
		className     string
		classSchedule string
		invoiceNumber string
		invoiceAmount int64
		invoiceDue    string
	)

	err = db.Transaction(r, func(ctx context.Context) error {
		reg, err := model.Query[models.Registration]().
			WhereEq("id", routeReg.ID).
			LockForUpdate().
			First(ctx)
		if err != nil {
			return err
		}

		if reg.Status != models.RegistrationPending {
			return errRegistrationAlreadyProcessed
		}

		program, err := model.Query[models.Program]().WhereEq("id", reg.ProgramID).First(ctx)
		if err != nil {
			return err
		}

		courseClass, err := model.Query[models.CourseClass]().WhereEq("id", form.CourseClassID).First(ctx)
		if err != nil {
			return err
		}

		now := date.Now(ctx)
		var guardianID *int64

		studentEmailNormalized := strings.ToLower(strings.TrimSpace(reg.StudentEmail))

		if reg.HasGuardian && reg.GuardianEmail != nil && strings.TrimSpace(*reg.GuardianEmail) != "" {
			guardianEmailNormalized := strings.ToLower(strings.TrimSpace(*reg.GuardianEmail))
			if guardianEmailNormalized != studentEmailNormalized {
				guardianName := reg.StudentName + " (Wali)"
				if reg.GuardianName != nil && *reg.GuardianName != "" {
					guardianName = *reg.GuardianName
				}

				guardianUser, err := findOrCreateUser(ctx, guardianName, guardianEmailNormalized, models.RoleGuardian, reg.GuardianPhone, nil)
				if err != nil {
					return err
				}
				guardianID = &guardianUser.ID
				guardianEmail = guardianUser.Email
			}
		}

		studentUser, err := findOrCreateUser(ctx, reg.StudentName, studentEmailNormalized, models.RoleStudent, reg.StudentPhone, guardianID)
		if err != nil {
			return err
		}

		enrollment := models.Enrollment{
			StudentID:      studentUser.ID,
			CourseClassID:  form.CourseClassID,
			RegistrationID: &reg.ID,
			SessionsQuota:  program.SessionsCount,
			Status:         models.EnrollmentActive,
			EnrolledAt:     now,
		}
		if err := model.Create(ctx, &enrollment); err != nil {
			return err
		}

		invNumber, err := generateInvoiceNumber(ctx, now, reg.ID)
		if err != nil {
			return err
		}

		dueStr := now.AddDate(0, 0, 7).Format("2006-01-02")
		invoice := models.Invoice{
			InvoiceNumber:  invNumber,
			StudentID:      studentUser.ID,
			RegistrationID: &reg.ID,
			EnrollmentID:   &enrollment.ID,
			Title:          fmt.Sprintf("Biaya Paket (%dx Pertemuan) – %s", program.SessionsCount, program.Name),
			Amount:         program.Fee,
			DueDate:        new(dueStr),
			Status:         models.InvoiceUnpaid,
		}
		if err := model.Create(ctx, &invoice); err != nil {
			return err
		}

		reg.CourseClassID = &form.CourseClassID
		reg.StudentUserID = &studentUser.ID
		reg.GuardianUserID = guardianID
		reg.Status = models.RegistrationApproved
		reg.ReviewedAt = &now

		if err := model.Save(ctx, &reg); err != nil {
			return err
		}

		approvedCode = reg.RegistrationCode
		studentID = studentUser.ID
		studentName = studentUser.Name
		studentEmail = studentUser.Email
		programName = program.Name
		className = courseClass.Name
		classSchedule = fmt.Sprintf("%s • %s", courseClass.ScheduleDays, courseClass.ScheduleTime)
		invoiceNumber = invoice.InvoiceNumber
		invoiceAmount = invoice.Amount
		invoiceDue = dueStr
		return nil
	})
	if errors.Is(err, errRegistrationAlreadyProcessed) {
		inertia.Flash(r, "error", "Pendaftaran ini sudah diproses sebelumnya dan tidak dapat disetujui ulang.")
		return web.Back()
	}
	if errors.Is(err, errAdminEmailConflict) {
		inertia.Flash(r, "error", "Email pendaftar atau wali terdaftar sebagai akun Admin. Gunakan email lain.")
		return web.Back()
	}
	if err != nil {
		return web.Fail(err)
	}

	_ = mail.To(mail.Address{Name: studentName, Email: studentEmail}).Queue(r, mails.RegistrationApprovedMail{
		StudentName:      studentName,
		RegistrationCode: approvedCode,
		ProgramName:      programName,
		ClassName:        className,
		Schedule:         classSchedule,
		LoginEmail:       studentEmail,
		InitialPassword:  defaultNewUserPassword,
		InvoiceNumber:    invoiceNumber,
		AmountFormatted:  jobs.FormatIDR(invoiceAmount),
		DueDate:          invoiceDue,
	})
	if guardianEmail != "" {
		_ = mail.To(mail.Addr(guardianEmail)).Queue(r, mails.RegistrationApprovedMail{
			StudentName:      studentName,
			RegistrationCode: approvedCode,
			ProgramName:      programName,
			ClassName:        className,
			Schedule:         classSchedule,
			LoginEmail:       guardianEmail,
			InitialPassword:  defaultNewUserPassword,
			InvoiceNumber:    invoiceNumber,
			AmountFormatted:  jobs.FormatIDR(invoiceAmount),
			DueDate:          invoiceDue,
			IsGuardianCopy:   true,
		})
	}

	loginURL := urls.To(r, "/login")
	amountStr := jobs.FormatIDR(invoiceAmount)
	studentWA := fmt.Sprintf(
		"*Tiara Course — Pendaftaran Disetujui*\n\n"+
			"Selamat %s! Pendaftaran *%s* telah disetujui dan akun portal Anda sudah aktif.\n\n"+
			"• Program: %s\n"+
			"• Kelas: %s (%s)\n"+
			"• Email Login: %s\n"+
			"• Password Awal: %s\n"+
			"• Tagihan: %s (%s, jatuh tempo %s)\n\n"+
			"Masuk ke Portal: %s\n"+
			"Ketik *menu* untuk bantuan cepat lewat bot WhatsApp.",
		studentName, approvedCode, programName, className, classSchedule, studentEmail, defaultNewUserPassword, invoiceNumber, amountStr, invoiceDue, loginURL,
	)
	guardianWA := fmt.Sprintf(
		"*Tiara Course — Pendaftaran Murid Disetujui*\n\n"+
			"Halo Wali dari *%s*, pendaftaran *%s* telah disetujui dan akun portal sudah aktif.\n\n"+
			"• Program: %s\n"+
			"• Kelas: %s (%s)\n"+
			"• Email Login Wali: %s\n"+
			"• Email Login Murid: %s\n"+
			"• Password Awal: %s\n"+
			"• Tagihan: %s (%s, jatuh tempo %s)\n\n"+
			"Masuk ke Portal: %s\n"+
			"Ketik *jadwal* atau *tagihan* kapan saja untuk memantau lewat WhatsApp.",
		studentName, approvedCode, programName, className, classSchedule, guardianEmail, studentEmail, defaultNewUserPassword, invoiceNumber, amountStr, invoiceDue, loginURL,
	)
	jobs.QueueStudentWhatsApp(r, studentID, "registration_approved", studentWA, guardianWA)

	inertia.Flash(r, "toast", fmt.Sprintf("Pendaftaran %s disetujui! Akun murid (%s) & tagihan %s telah dibuat (password awal: %s).", approvedCode, studentEmail, invoiceNumber, defaultNewUserPassword))
	return web.Back()
}

func Reject(r *web.Request) *web.Response {
	routeReg, err := model.FromRoute[models.Registration](r, "registration")
	if err != nil {
		return web.Fail(err)
	}

	var rejected models.Registration

	err = db.Transaction(r, func(ctx context.Context) error {
		reg, err := model.Query[models.Registration]().
			WhereEq("id", routeReg.ID).
			LockForUpdate().
			First(ctx)
		if err != nil {
			return err
		}

		if reg.Status != models.RegistrationPending {
			return errRegistrationAlreadyProcessed
		}

		now := date.Now(ctx)
		reg.Status = models.RegistrationRejected
		reg.ReviewedAt = &now

		if err := model.Save(ctx, &reg); err != nil {
			return err
		}

		rejected = reg
		return nil
	})
	if errors.Is(err, errRegistrationAlreadyProcessed) {
		inertia.Flash(r, "error", "Pendaftaran ini sudah diproses sebelumnya dan tidak dapat ditolak.")
		return web.Back()
	}
	if err != nil {
		return web.Fail(err)
	}

	rejectMsg := fmt.Sprintf(
		"*Tiara Course — Informasi Pendaftaran*\n\n"+
			"Halo %s,\n"+
			"Mohon maaf, pendaftaran dengan kode *%s* saat ini belum dapat kami setujui. "+
			"Silakan hubungi Admin Tiara Course untuk informasi jadwal kelas lain atau ajukan pendaftaran ulang.",
		rejected.StudentName, rejected.RegistrationCode,
	)
	var sentPhone string
	if rejected.StudentPhone != nil {
		if normalized, ok := whatsapp.NormalizePhone(*rejected.StudentPhone); ok {
			sentPhone = normalized
			_ = jobs.QueueWhatsApp(r, normalized, rejected.StudentName, "registration_rejected", rejectMsg, "")
		}
	}
	if rejected.HasGuardian && rejected.GuardianPhone != nil {
		if gPhone, ok := whatsapp.NormalizePhone(*rejected.GuardianPhone); ok && gPhone != sentPhone {
			gName := "Wali dari " + rejected.StudentName
			if rejected.GuardianName != nil && strings.TrimSpace(*rejected.GuardianName) != "" {
				gName = strings.TrimSpace(*rejected.GuardianName)
			}
			_ = jobs.QueueWhatsApp(r, gPhone, gName, "registration_rejected", rejectMsg, "")
		}
	}

	inertia.Flash(r, "toast", fmt.Sprintf("Pendaftaran %s ditolak.", rejected.RegistrationCode))
	return web.Back()
}

func findOrCreateUser(ctx context.Context, name, email, role string, phone *string, guardianID *int64) (models.User, error) {
	existing, err := model.Query[models.User]().WhereEq("email", email).First(ctx)
	if err == nil {
		if existing.IsAdmin() {
			return models.User{}, errAdminEmailConflict
		}
		if guardianID != nil && existing.IsStudent() && existing.GuardianID == nil && existing.ID != *guardianID {
			existing.GuardianID = guardianID
			if err := model.Save(ctx, &existing); err != nil {
				return models.User{}, err
			}
		}
		return existing, nil
	}
	var notFound *db.NotFoundError
	if !errors.As(err, &notFound) {
		return models.User{}, err
	}

	pw, err := hash.Make(ctx, defaultNewUserPassword)
	if err != nil {
		return models.User{}, err
	}

	now := date.Now(ctx)
	user := models.User{
		Name:            name,
		Email:           email,
		Role:            role,
		Phone:           phone,
		GuardianID:      guardianID,
		EmailVerifiedAt: &now,
		Password:        pw,
	}
	if err := model.Create(ctx, &user); err != nil {
		return models.User{}, err
	}

	return user, nil
}

func generateInvoiceNumber(ctx context.Context, now time.Time, regID int64) (string, error) {
	base := fmt.Sprintf("INV-%d-%04d", now.Year(), regID)
	exists, err := model.Query[models.Invoice]().WhereEq("invoice_number", base).Exists(ctx)
	if err != nil {
		return "", err
	}
	if !exists {
		return base, nil
	}

	for suffix := 2; suffix <= 99; suffix++ {
		candidate := fmt.Sprintf("%s-%d", base, suffix)
		exists, err := model.Query[models.Invoice]().WhereEq("invoice_number", candidate).Exists(ctx)
		if err != nil {
			return "", err
		}
		if !exists {
			return candidate, nil
		}
	}

	return "", errors.New("failed to generate unique invoice number")
}
