package sessiongrades

import (
	"context"
	"fmt"

	"go.laravel.com/auth"
	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

type GradeEntry struct {
	AttendanceID int64   `json:"attendance_id"`
	Score        *int64  `json:"score"`
	Notes        *string `json:"notes"`
}

func (g *GradeEntry) Rules() validation.Rules {
	return validation.For(g,
		rule.Field(&g.AttendanceID, rule.Required),
		rule.Field(&g.Score, rule.Min(0), rule.Max(100)),
		rule.Field(&g.Notes, rule.Max(300)),
	)
}

type UpdateGradesForm struct {
	Grades []GradeEntry `json:"grades"`
}

func (f *UpdateGradesForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Grades, rule.Required),
	)
}

func Update(r *web.Request) *web.Response {
	session, err := model.FromRoute[models.ClassSession](r, "session")
	if err != nil {
		return web.Fail(err)
	}

	class, err := model.Query[models.CourseClass]().WhereEq("id", session.CourseClassID).First(r)
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.Authorize(r, models.ManageClass(&class)); err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[UpdateGradesForm]()
	if err != nil {
		return web.Fail(err)
	}

	err = db.Transaction(r, func(ctx context.Context) error {
		attendances, err := model.Query[models.Attendance]().
			WhereEq("class_session_id", session.ID).
			Get(ctx)
		if err != nil {
			return err
		}

		byID := make(map[int64]models.Attendance, len(attendances))
		for _, a := range attendances {
			byID[a.ID] = a
		}

		now := date.Now(ctx)
		for _, entry := range form.Grades {
			att, ok := byID[entry.AttendanceID]
			if !ok {
				continue
			}
			att.Score = entry.Score
			att.Notes = entry.Notes
			if entry.Score != nil {
				att.GradedAt = &now
			} else {
				att.GradedAt = nil
			}
			if err := model.Save(ctx, &att); err != nil {
				return err
			}
		}

		return nil
	})
	if err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", fmt.Sprintf("Nilai siswa untuk Pertemuan #%d berhasil disimpan.", session.SessionNumber))
	return web.Back()
}
