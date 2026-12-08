package registrations

import (
	"crypto/rand"
	"encoding/hex"
	"errors"
	"fmt"
	"strings"
	"time"

	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

type StoreRegistration struct {
	ProgramID          int64   `json:"program_id"`
	CourseClassID      *int64  `json:"course_class_id"`
	StudentName        string  `json:"student_name"`
	StudentEmail       string  `json:"student_email"`
	StudentPhone       string  `json:"student_phone"`
	StudentBirthDate   *string `json:"student_birth_date"`
	SchoolOrOccupation *string `json:"school_or_occupation"`
	EnglishLevel       string  `json:"english_level"`
	Notes              *string `json:"notes"`
	HasGuardian        bool    `json:"has_guardian"`
	GuardianName       *string `json:"guardian_name"`
	GuardianEmail      *string `json:"guardian_email"`
	GuardianPhone      *string `json:"guardian_phone"`
}

func (f *StoreRegistration) Rules() validation.Rules {
	fields := []validation.FieldRules{
		rule.Field(&f.ProgramID, rule.Required, model.Exists[models.Program]()),
		rule.Field(&f.CourseClassID, model.Exists[models.CourseClass]()),
		rule.Field(&f.StudentName, rule.Required, rule.Max(150)),
		rule.Field(&f.StudentEmail, rule.Required, rule.Email, rule.Max(150)),
		rule.Field(&f.StudentPhone, rule.Required, rule.Max(30)),
		rule.Field(&f.EnglishLevel, rule.Required, rule.In("Beginner", "Elementary", "Intermediate", "Advanced")),
	}

	if f.HasGuardian {
		fields = append(fields,
			rule.Field(&f.GuardianName, rule.Required, rule.Max(150)),
			rule.Field(&f.GuardianEmail, rule.Required, rule.Email, rule.Max(150)),
			rule.Field(&f.GuardianPhone, rule.Required, rule.Max(30)),
		)
	}

	return validation.For(f, fields...)
}

type TrackQuery struct {
	Code string `json:"code"`
}

func Create(r *web.Request) *web.Response {
	programs, err := model.Query[models.Program]().
		Where("is_active", "=", true).
		With("course_classes").
		OrderBy("id").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Registrations/Create", inertia.Props{
		"programs": programs,
	})
}

func Store(r *web.Request) *web.Response {
	form, err := r.Validate[StoreRegistration]()
	if err != nil {
		return web.Fail(err)
	}

	code, err := generateCode()
	if err != nil {
		return web.Fail(err)
	}

	reg := models.Registration{
		RegistrationCode:   code,
		ProgramID:          form.ProgramID,
		CourseClassID:      form.CourseClassID,
		StudentName:        form.StudentName,
		StudentEmail:       form.StudentEmail,
		StudentPhone:       form.StudentPhone,
		StudentBirthDate:   form.StudentBirthDate,
		SchoolOrOccupation: form.SchoolOrOccupation,
		EnglishLevel:       form.EnglishLevel,
		Notes:              form.Notes,
		HasGuardian:        form.HasGuardian,
		Status:             models.RegistrationPending,
	}

	if form.HasGuardian {
		reg.GuardianName = form.GuardianName
		reg.GuardianEmail = form.GuardianEmail
		reg.GuardianPhone = form.GuardianPhone
	}

	if err := model.Create(r, &reg); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", fmt.Sprintf("Pendaftaran berhasil dikirim! Kode pendaftaran Anda: %s", code))

	return web.Redirect("/register/status?code=" + code)
}

func Status(r *web.Request) *web.Response {
	query, err := r.Query[TrackQuery]()
	if err != nil {
		return web.Fail(err)
	}

	var registration *models.Registration
	code := strings.TrimSpace(query.Code)
	if code != "" {
		found, err := model.Query[models.Registration]().
			Where("registration_code", "=", code).
			With("program", "course_class").
			First(r)
		var notFound *db.NotFoundError
		if err != nil && !errors.As(err, &notFound) {
			return web.Fail(err)
		}
		if err == nil {
			registration = &found
		}
	}

	return inertia.Render("Registrations/Status", inertia.Props{
		"code":         code,
		"registration": registration,
	})
}

func generateCode() (string, error) {
	buf := make([]byte, 3)
	if _, err := rand.Read(buf); err != nil {
		return "", err
	}
	return fmt.Sprintf("TC-%d-%s", time.Now().Year(), strings.ToUpper(hex.EncodeToString(buf))), nil
}
