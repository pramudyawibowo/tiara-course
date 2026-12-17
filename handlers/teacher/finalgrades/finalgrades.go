package finalgrades

import (
	"fmt"
	"strings"

	"go.laravel.com/auth"
	"go.laravel.com/date"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/jobs"
	"app/models"
)

type UpdateFinalGradeForm struct {
	FinalScore *int64  `json:"final_score"`
	FinalGrade *string `json:"final_grade"`
	FinalNotes *string `json:"final_notes"`
}

func (f *UpdateFinalGradeForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.FinalScore, rule.Required, rule.Min(0), rule.Max(100)),
		rule.Field(&f.FinalGrade, rule.Max(20)),
		rule.Field(&f.FinalNotes, rule.Max(1000)),
	)
}

func Update(r *web.Request) *web.Response {
	enrollment, err := model.FromRoute[models.Enrollment](r, "enrollment")
	if err != nil {
		return web.Fail(err)
	}

	class, err := model.Query[models.CourseClass]().WhereEq("id", enrollment.CourseClassID).First(r)
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.Authorize(r, models.ManageClass(&class)); err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[UpdateFinalGradeForm]()
	if err != nil {
		return web.Fail(err)
	}

	score := *form.FinalScore
	grade := ""
	if form.FinalGrade != nil {
		grade = strings.TrimSpace(*form.FinalGrade)
	}
	if grade == "" {
		grade = models.LetterGrade(score)
	}

	now := date.Now(r)
	enrollment.FinalScore = &score
	enrollment.FinalGrade = &grade
	enrollment.FinalNotes = form.FinalNotes
	enrollment.FinalGradedAt = &now

	if err := model.Save(r, &enrollment); err != nil {
		return web.Fail(err)
	}

	notesLine := ""
	if enrollment.FinalNotes != nil && strings.TrimSpace(*enrollment.FinalNotes) != "" {
		notesLine = "\n• Catatan Guru: " + strings.TrimSpace(*enrollment.FinalNotes)
	}
	waMsg := fmt.Sprintf(
		"*Tiara Course — Nilai Akhir Paket*\n\n"+
			"Nilai akhir untuk kelas *%s* telah diterbitkan:\n\n"+
			"• Skor Akhir: *%d/100*\n"+
			"• Predikat: *%s*%s\n\n"+
			"Balas *nilai* untuk ringkasan nilai atau buka Portal Tiara Course.",
		class.Name, score, grade, notesLine,
	)
	jobs.QueueStudentWhatsApp(r, enrollment.StudentID, "final_grade_published", waMsg, waMsg)

	inertia.Flash(r, "toast", "Nilai akhir paket belajar siswa berhasil disimpan.")
	return web.Back()
}
