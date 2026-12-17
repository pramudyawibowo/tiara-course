package registrations

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"errors"
	"fmt"
	"strings"
	"time"

	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/head"
	"go.laravel.com/head/jsonld"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/urls"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/jobs"
	"app/models"
	"app/whatsapp"
)

type StoreRegistration struct {
	ProgramID          int64   `json:"program_id"`
	CourseClassID      *int64  `json:"course_class_id"`
	StudentName        string  `json:"student_name"`
	StudentEmail       string  `json:"student_email" transform:"lowercase"`
	StudentPhone       *string `json:"student_phone"`
	StudentBirthDate   *string `json:"student_birth_date"`
	SchoolOrOccupation *string `json:"school_or_occupation"`
	EnglishLevel       string  `json:"english_level"`
	PlacementScore     *int64  `json:"placement_score"`
	Notes              *string `json:"notes"`
	HasGuardian        bool    `json:"has_guardian"`
	GuardianName       *string `json:"guardian_name"`
	GuardianEmail      *string `json:"guardian_email" transform:"lowercase"`
	GuardianPhone      *string `json:"guardian_phone"`
}

func (f *StoreRegistration) Rules() validation.Rules {
	studentPhoneRules := []validation.Rule{
		rule.Max(30),
		rule.Func(func(_ context.Context, field validation.Field) error {
			if raw := strings.TrimSpace(field.String()); raw != "" && !whatsapp.IsValidPhone(raw) {
				return field.Fail("Format nomor WhatsApp murid tidak valid (contoh: 081234567890).")
			}
			return nil
		}),
	}
	if !f.HasGuardian {
		studentPhoneRules = append([]validation.Rule{rule.Required}, studentPhoneRules...)
	}

	fields := []validation.FieldRules{
		rule.Field(&f.ProgramID,
			rule.Required,
			rule.Func(func(ctx context.Context, field validation.Field) error {
				exists, err := model.Query[models.Program]().
					WhereEq("id", f.ProgramID).
					WhereEq("is_active", true).
					Exists(ctx)
				if err != nil {
					return err
				}
				if !exists {
					return field.Fail("Program yang dipilih tidak tersedia atau sudah nonaktif.")
				}
				return nil
			}),
		),
		rule.Field(&f.CourseClassID,
			rule.Func(func(ctx context.Context, field validation.Field) error {
				if f.CourseClassID == nil {
					return nil
				}
				exists, err := model.Query[models.CourseClass]().
					WhereEq("id", *f.CourseClassID).
					WhereEq("program_id", f.ProgramID).
					WhereEq("is_active", true).
					Exists(ctx)
				if err != nil {
					return err
				}
				if !exists {
					return field.Fail("Jadwal kelas yang dipilih tidak sesuai dengan program atau sudah nonaktif.")
				}
				return nil
			}),
		),
		rule.Field(&f.StudentName, rule.Required, rule.Max(150)),
		rule.Field(&f.StudentEmail, rule.Required, rule.Email, rule.Max(150)),
		rule.Field(&f.StudentPhone, studentPhoneRules...),
		rule.Field(&f.StudentBirthDate,
			rule.Max(20),
			rule.Func(func(_ context.Context, field validation.Field) error {
				raw := field.String()
				if raw == "" {
					return nil
				}
				if _, err := time.Parse(time.DateOnly, raw); err != nil {
					return field.Fail("Format tanggal lahir harus YYYY-MM-DD.")
				}
				return nil
			}),
		),
		rule.Field(&f.SchoolOrOccupation, rule.Max(150)),
		rule.Field(&f.EnglishLevel, rule.Required, rule.In("Beginner", "Elementary", "Intermediate", "Advanced")),
		rule.Field(&f.PlacementScore, rule.Min(0), rule.Max(100)),
		rule.Field(&f.Notes, rule.Max(1000)),
	}

	if f.HasGuardian {
		fields = append(fields,
			rule.Field(&f.GuardianName, rule.Required, rule.Max(150)),
			rule.Field(&f.GuardianEmail,
				rule.Required,
				rule.Email,
				rule.Max(150),
				rule.Func(func(_ context.Context, field validation.Field) error {
					if strings.EqualFold(field.String(), f.StudentEmail) {
						return field.Fail("Email wali murid harus berbeda dari email murid.")
					}
					return nil
				}),
			),
			rule.Field(&f.GuardianPhone,
				rule.Required,
				rule.Max(30),
				rule.Func(func(_ context.Context, field validation.Field) error {
					if raw := strings.TrimSpace(field.String()); raw != "" && !whatsapp.IsValidPhone(raw) {
						return field.Fail("Format nomor WhatsApp wali murid tidak valid (contoh: 081234567890).")
					}
					return nil
				}),
			),
		)
	}

	return validation.For(f, fields...)
}

type CreateQuery struct {
	Program int64  `json:"program"`
	Class   int64  `json:"class"`
	Level   string `json:"level"`
	Score   int64  `json:"score"`
}

type TrackQuery struct {
	Code string `json:"code"`
}

func Create(r *web.Request) *web.Response {
	query, _ := r.Query[CreateQuery]()

	programs, err := model.Query[models.Program]().
		WhereEq("is_active", true).
		WithQuery("course_classes", func(q *model.Builder[models.CourseClass]) *model.Builder[models.CourseClass] {
			return q.WhereEq("is_active", true).OrderBy("id")
		}).
		OrderBy("id").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	var selectedProgramID int64
	var selectedClassID int64

	if query.Program > 0 {
		for _, p := range programs {
			if p.ID == query.Program {
				selectedProgramID = p.ID
				if query.Class > 0 {
					for _, cls := range p.CourseClasses {
						if cls.ID == query.Class {
							selectedClassID = cls.ID
							break
						}
					}
				}
				break
			}
		}
	}

	recommendedLevel := ""
	switch query.Level {
	case "Beginner", "Elementary", "Intermediate", "Advanced":
		recommendedLevel = query.Level
	}

	var placementScore *int64
	if query.Score > 0 && query.Score <= 100 {
		placementScore = &query.Score
	}

	pageURL := urls.To(r, "/register")
	desc := "Daftar kursus bahasa Inggris online di Tiara Course. Pilih program kelas kelompok kecil via Zoom & Google Meet dengan paket pertemuan fleksibel dan pemantauan wali murid."
	head.Merge(r, head.Head{
		Title:       "Daftar Les Bahasa Inggris Online",
		Description: desc,
		Schemas: []head.Schema{
			jsonld.WebPage{
				Name:        "Formulir Pendaftaran Les — Tiara Course",
				Description: desc,
				URL:         pageURL,
			},
			jsonld.Breadcrumbs{
				{Name: "Beranda", URL: urls.To(r, "/")},
				{Name: "Daftar Les", URL: pageURL},
			},
		},
	})

	return inertia.Render("Registrations/Create", inertia.Props{
		"programs":          programs,
		"selectedProgramId": selectedProgramID,
		"selectedClassId":   selectedClassID,
		"recommendedLevel":  recommendedLevel,
		"placementScore":    placementScore,
	})
}

func Store(r *web.Request) *web.Response {
	form, err := r.Validate[StoreRegistration]()
	if err != nil {
		return web.Fail(err)
	}

	code, err := generateUniqueCode(r)
	if err != nil {
		return web.Fail(err)
	}

	var studentPhone *string
	if form.StudentPhone != nil {
		if trimmed := strings.TrimSpace(*form.StudentPhone); trimmed != "" {
			studentPhone = &trimmed
		}
	}

	reg := models.Registration{
		RegistrationCode:   code,
		ProgramID:          form.ProgramID,
		CourseClassID:      form.CourseClassID,
		StudentName:        form.StudentName,
		StudentEmail:       form.StudentEmail,
		StudentPhone:       studentPhone,
		StudentBirthDate:   form.StudentBirthDate,
		SchoolOrOccupation: form.SchoolOrOccupation,
		EnglishLevel:       form.EnglishLevel,
		PlacementScore:     form.PlacementScore,
		Notes:              form.Notes,
		HasGuardian:        form.HasGuardian,
		Status:             models.RegistrationPending,
	}

	if form.HasGuardian {
		reg.GuardianName = form.GuardianName
		reg.GuardianEmail = form.GuardianEmail
		if form.GuardianPhone != nil {
			if trimmed := strings.TrimSpace(*form.GuardianPhone); trimmed != "" {
				reg.GuardianPhone = &trimmed
			}
		}
	}

	if err := model.Create(r, &reg); err != nil {
		return web.Fail(err)
	}

	notifyRegistrationReceived(r, &reg)

	inertia.Flash(r, "toast", fmt.Sprintf("Pendaftaran berhasil dikirim! Kode pendaftaran Anda: %s", code))

	return web.Redirect("/register/status?code=" + code)
}

func notifyRegistrationReceived(r *web.Request, reg *models.Registration) {
	programName := "Program Tiara Course"
	if program, err := model.Query[models.Program]().WhereEq("id", reg.ProgramID).First(r); err == nil {
		programName = program.Name
	}

	statusURL := urls.To(r, "/register/status?code="+reg.RegistrationCode)
	msg := fmt.Sprintf(
		"*Tiara Course — Pendaftaran Diterima*\n\n"+
			"Halo %s,\n"+
			"Pendaftaran kursus bahasa Inggris Anda telah kami terima dan sedang menunggu verifikasi Admin.\n\n"+
			"• Kode Daftar: *%s*\n"+
			"• Program: %s\n"+
			"• Level: %s\n\n"+
			"Cek status kapan saja di:\n%s\n"+
			"Atau balas pesan ini dengan: *status %s*",
		reg.StudentName, reg.RegistrationCode, programName, reg.EnglishLevel, statusURL, reg.RegistrationCode,
	)

	var sentPhone string
	if reg.StudentPhone != nil {
		if normalized, ok := whatsapp.NormalizePhone(*reg.StudentPhone); ok {
			sentPhone = normalized
			_ = jobs.QueueWhatsApp(r, normalized, reg.StudentName, "registration_received", msg, "")
		}
	}

	if reg.HasGuardian && reg.GuardianPhone != nil {
		if guardianPhone, ok := whatsapp.NormalizePhone(*reg.GuardianPhone); ok && guardianPhone != sentPhone {
			guardianName := "Wali dari " + reg.StudentName
			if reg.GuardianName != nil && strings.TrimSpace(*reg.GuardianName) != "" {
				guardianName = strings.TrimSpace(*reg.GuardianName)
			}
			guardianMsg := fmt.Sprintf(
				"*Tiara Course — Pendaftaran Anak Diterima*\n\n"+
					"Halo %s,\n"+
					"Pendaftaran atas nama *%s* telah kami terima dan sedang menunggu verifikasi Admin.\n\n"+
					"• Kode Daftar: *%s*\n"+
					"• Program: %s\n"+
					"• Level: %s\n\n"+
					"Cek status kapan saja di:\n%s\n"+
					"Atau balas pesan ini dengan: *status %s*",
				guardianName, reg.StudentName, reg.RegistrationCode, programName, reg.EnglishLevel, statusURL, reg.RegistrationCode,
			)
			_ = jobs.QueueWhatsApp(r, guardianPhone, guardianName, "registration_received", guardianMsg, "")
		}
	}
}

func Status(r *web.Request) *web.Response {
	query, err := r.Query[TrackQuery]()
	if err != nil {
		return web.Fail(err)
	}

	var registration *models.Registration
	code := strings.ToUpper(strings.TrimSpace(query.Code))
	if code != "" {
		found, err := model.Query[models.Registration]().
			WhereEq("registration_code", code).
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

	head.Merge(r, head.Head{
		Title:       "Cek Status Pendaftaran",
		Description: "Lacak status persetujuan pendaftaran dan penempatan kelas Anda di Tiara Course menggunakan kode pendaftaran.",
		Robots:      "noindex, follow",
	})

	return inertia.Render("Registrations/Status", inertia.Props{
		"code":         code,
		"registration": registration,
	})
}

func generateUniqueCode(ctx context.Context) (string, error) {
	year := date.Now(ctx).Year()
	for range 5 {
		buf := make([]byte, 3)
		if _, err := rand.Read(buf); err != nil {
			return "", err
		}
		code := fmt.Sprintf("TC-%d-%s", year, strings.ToUpper(hex.EncodeToString(buf)))
		exists, err := model.Query[models.Registration]().WhereEq("registration_code", code).Exists(ctx)
		if err != nil {
			return "", err
		}
		if !exists {
			return code, nil
		}
	}

	return "", errors.New("failed to generate unique registration code")
}
