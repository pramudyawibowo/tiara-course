package reports

import (
	"context"
	"fmt"
	"time"

	"go.laravel.com/auth"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/jobs"
	"app/models"
)

type StoreReportForm struct {
	EnrollmentID    int64   `json:"enrollment_id"`
	ReportDate      string  `json:"report_date"`
	Title           string  `json:"title"`
	SpeakingScore   int64   `json:"speaking_score"`
	ListeningScore  int64   `json:"listening_score"`
	GrammarScore    int64   `json:"grammar_score"`
	VocabularyScore int64   `json:"vocabulary_score"`
	Summary         string  `json:"summary"`
	Recommendations *string `json:"recommendations"`
}

func (f *StoreReportForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.EnrollmentID, rule.Required),
		rule.Field(&f.ReportDate,
			rule.Required,
			rule.Func(func(_ context.Context, field validation.Field) error {
				if _, err := time.Parse(time.DateOnly, field.String()); err != nil {
					return field.Fail("Format tanggal laporan harus YYYY-MM-DD.")
				}
				return nil
			}),
		),
		rule.Field(&f.Title, rule.Required, rule.Max(160)),
		rule.Field(&f.SpeakingScore, rule.Min(1), rule.Max(5)),
		rule.Field(&f.ListeningScore, rule.Min(1), rule.Max(5)),
		rule.Field(&f.GrammarScore, rule.Min(1), rule.Max(5)),
		rule.Field(&f.VocabularyScore, rule.Min(1), rule.Max(5)),
		rule.Field(&f.Summary, rule.Required, rule.Max(1500)),
		rule.Field(&f.Recommendations, rule.Max(1000)),
	)
}

func Store(r *web.Request) *web.Response {
	class, err := model.FromRoute[models.CourseClass](r, "class")
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.Authorize(r, models.ManageClass(&class)); err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[StoreReportForm]()
	if err != nil {
		return web.Fail(err)
	}

	enr, err := model.Query[models.Enrollment]().
		WhereEq("id", form.EnrollmentID).
		WhereEq("course_class_id", class.ID).
		First(r)
	if err != nil {
		return web.Invalid("enrollment_id", "Murid tidak terdaftar pada kelas ini.")
	}

	user := models.CurrentUser(r)
	report := models.ProgressReport{
		CourseClassID:   class.ID,
		EnrollmentID:    enr.ID,
		StudentID:       enr.StudentID,
		TeacherID:       &user.ID,
		ReportDate:      form.ReportDate,
		Title:           form.Title,
		SpeakingScore:   form.SpeakingScore,
		ListeningScore:  form.ListeningScore,
		GrammarScore:    form.GrammarScore,
		VocabularyScore: form.VocabularyScore,
		Summary:         form.Summary,
		Recommendations: form.Recommendations,
	}
	if err := model.Create(r, &report); err != nil {
		return web.Fail(err)
	}

	waMsg := fmt.Sprintf(
		"*Tiara Course — Rapor Perkembangan Baru*\n\n"+
			"Guru telah menerbitkan rapor perkembangan untuk kelas *%s*:\n\n"+
			"• Judul: *%s* (%s)\n"+
			"• Speaking: %d/5 | Listening: %d/5\n"+
			"• Grammar: %d/5 | Vocabulary: %d/5\n"+
			"• Ringkasan: %s\n\n"+
			"Lihat detail lengkapnya di Portal Tiara Course.",
		class.Name, report.Title, report.ReportDate,
		report.SpeakingScore, report.ListeningScore,
		report.GrammarScore, report.VocabularyScore,
		report.Summary,
	)
	jobs.QueueStudentWhatsApp(r, report.StudentID, "progress_report_created", waMsg, waMsg)

	inertia.Flash(r, "toast", "Laporan perkembangan murid berhasil disimpan.")
	return web.Back()
}

func Destroy(r *web.Request) *web.Response {
	report, err := model.FromRoute[models.ProgressReport](r, "report")
	if err != nil {
		return web.Fail(err)
	}

	class, err := model.Query[models.CourseClass]().WhereEq("id", report.CourseClassID).First(r)
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.Authorize(r, models.ManageClass(&class)); err != nil {
		return web.Fail(err)
	}

	if err := model.Delete(r, &report); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Laporan perkembangan berhasil dihapus.")
	return web.Back()
}
