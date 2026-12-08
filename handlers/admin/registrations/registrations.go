package registrations

import (
	"errors"
	"fmt"
	"time"

	"go.laravel.com/db"
	"go.laravel.com/hash"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

const defaultNewUserPassword = "password"

type ApproveForm struct {
	CourseClassID int64 `json:"course_class_id"`
}

func (f *ApproveForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.CourseClassID, rule.Required, model.Exists[models.CourseClass]()),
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
		Where("is_active", "=", true).
		With("program").
		OrderBy("id").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Admin/Registrations/Index", inertia.Props{
		"registrations": registrations,
		"classes":       classes,
	})
}

func Approve(r *web.Request) *web.Response {
	reg, err := model.FromRoute[models.Registration](r, "registration")
	if err != nil {
		return web.Fail(err)
	}

	if reg.Status == models.RegistrationApproved {
		inertia.Flash(r, "toast", "Pendaftaran ini sudah disetujui sebelumnya.")
		return web.Back()
	}

	form, err := r.Validate[ApproveForm]()
	if err != nil {
		return web.Fail(err)
	}

	program, err := model.Query[models.Program]().Where("id", "=", reg.ProgramID).First(r)
	if err != nil {
		return web.Fail(err)
	}

	now := time.Now()
	var guardianID *int64

	if reg.HasGuardian && reg.GuardianEmail != nil && *reg.GuardianEmail != "" {
		guardianName := reg.StudentName + " (Wali)"
		if reg.GuardianName != nil && *reg.GuardianName != "" {
			guardianName = *reg.GuardianName
		}

		guardianUser, err := findOrCreateUser(r, guardianName, *reg.GuardianEmail, models.RoleGuardian, reg.GuardianPhone, nil)
		if err != nil {
			return web.Fail(err)
		}
		guardianID = &guardianUser.ID
	}

	studentUser, err := findOrCreateUser(r, reg.StudentName, reg.StudentEmail, models.RoleStudent, &reg.StudentPhone, guardianID)
	if err != nil {
		return web.Fail(err)
	}

	enrollment := models.Enrollment{
		StudentID:      studentUser.ID,
		CourseClassID:  form.CourseClassID,
		RegistrationID: &reg.ID,
		Status:         models.EnrollmentActive,
		EnrolledAt:     now,
	}
	if err := model.Create(r, &enrollment); err != nil {
		return web.Fail(err)
	}

	invoice := models.Invoice{
		InvoiceNumber:  fmt.Sprintf("INV-%d-%04d", now.Year(), reg.ID),
		StudentID:      studentUser.ID,
		RegistrationID: &reg.ID,
		Title:          fmt.Sprintf("Biaya Paket (%dx Pertemuan) – %s", program.SessionsCount, program.Name),
		Amount:         program.Fee,
		DueDate:        new(now.AddDate(0, 0, 7).Format("2006-01-02")),
		Status:         models.InvoiceUnpaid,
	}
	if err := model.Create(r, &invoice); err != nil {
		return web.Fail(err)
	}

	reg.CourseClassID = &form.CourseClassID
	reg.StudentUserID = &studentUser.ID
	reg.GuardianUserID = guardianID
	reg.Status = models.RegistrationApproved
	reg.ReviewedAt = &now

	if err := model.Save(r, &reg); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", fmt.Sprintf("Pendaftaran %s disetujui! Akun murid (%s) & tagihan %s telah dibuat (password awal: %s).", reg.RegistrationCode, studentUser.Email, invoice.InvoiceNumber, defaultNewUserPassword))
	return web.Back()
}

func Reject(r *web.Request) *web.Response {
	reg, err := model.FromRoute[models.Registration](r, "registration")
	if err != nil {
		return web.Fail(err)
	}

	now := time.Now()
	reg.Status = models.RegistrationRejected
	reg.ReviewedAt = &now

	if err := model.Save(r, &reg); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", fmt.Sprintf("Pendaftaran %s ditolak.", reg.RegistrationCode))
	return web.Back()
}

func findOrCreateUser(r *web.Request, name, email, role string, phone *string, guardianID *int64) (models.User, error) {
	existing, err := model.Query[models.User]().Where("email", "=", email).First(r)
	if err == nil {
		if guardianID != nil && existing.GuardianID == nil {
			existing.GuardianID = guardianID
			if err := model.Save(r, &existing); err != nil {
				return models.User{}, err
			}
		}
		return existing, nil
	}
	var notFound *db.NotFoundError
	if !errors.As(err, &notFound) {
		return models.User{}, err
	}

	pw, err := hash.Make(r, defaultNewUserPassword)
	if err != nil {
		return models.User{}, err
	}

	now := time.Now()
	user := models.User{
		Name:            name,
		Email:           email,
		Role:            role,
		Phone:           phone,
		GuardianID:      guardianID,
		EmailVerifiedAt: &now,
		Password:        pw,
	}
	if err := model.Create(r, &user); err != nil {
		return models.User{}, err
	}

	return user, nil
}
