package sessions

import (
	"context"
	"errors"
	"fmt"
	"time"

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

type AttendanceInput struct {
	EnrollmentID int64   `json:"enrollment_id"`
	Status       string  `json:"status"`
	Score        *int64  `json:"score"`
	Notes        *string `json:"notes"`
}

func (a *AttendanceInput) Rules() validation.Rules {
	return validation.For(a,
		rule.Field(&a.EnrollmentID, rule.Required),
		rule.Field(&a.Status, rule.Required, rule.In(models.AttendancePresent, models.AttendanceExcused, models.AttendanceAbsent)),
		rule.Field(&a.Score, rule.Min(0), rule.Max(100)),
		rule.Field(&a.Notes, rule.Max(300)),
	)
}

type StoreSessionForm struct {
	SessionDate string            `json:"session_date"`
	Topic       string            `json:"topic"`
	Notes       *string           `json:"notes"`
	Attendances []AttendanceInput `json:"attendances"`
}

func (f *StoreSessionForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.SessionDate,
			rule.Required,
			rule.Func(func(_ context.Context, field validation.Field) error {
				if _, err := time.Parse(time.DateOnly, field.String()); err != nil {
					return field.Fail("Format tanggal sesi harus YYYY-MM-DD.")
				}
				return nil
			}),
		),
		rule.Field(&f.Topic, rule.Required, rule.Max(200)),
		rule.Field(&f.Notes, rule.Max(1000)),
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

	form, err := r.Validate[StoreSessionForm]()
	if err != nil {
		return web.Fail(err)
	}

	user := models.CurrentUser(r)
	var sessionNumber int64

	err = db.Transaction(r, func(ctx context.Context) error {
		latest, err := model.Query[models.ClassSession]().
			WhereEq("course_class_id", class.ID).
			OrderByDesc("session_number").
			First(ctx)
		if err == nil {
			sessionNumber = latest.SessionNumber + 1
		} else {
			var notFound *db.NotFoundError
			if !errors.As(err, &notFound) {
				return err
			}
			sessionNumber = 1
		}

		session := models.ClassSession{
			CourseClassID: class.ID,
			TeacherID:     &user.ID,
			SessionNumber: sessionNumber,
			SessionDate:   form.SessionDate,
			Topic:         form.Topic,
			Notes:         form.Notes,
		}
		if err := model.Create(ctx, &session); err != nil {
			return err
		}

		enrollments, err := model.Query[models.Enrollment]().
			WhereEq("course_class_id", class.ID).
			WhereEq("status", models.EnrollmentActive).
			Get(ctx)
		if err != nil {
			return err
		}

		allowed := make(map[int64]models.Enrollment, len(enrollments))
		for _, enr := range enrollments {
			allowed[enr.ID] = enr
		}

		seen := make(map[int64]bool, len(form.Attendances))
		for _, entry := range form.Attendances {
			if seen[entry.EnrollmentID] {
				continue
			}
			enr, ok := allowed[entry.EnrollmentID]
			if !ok {
				continue
			}
			seen[entry.EnrollmentID] = true

			var gradedAt *time.Time
			if entry.Score != nil {
				now := date.Now(ctx)
				gradedAt = &now
			}

			att := models.Attendance{
				ClassSessionID: session.ID,
				EnrollmentID:   enr.ID,
				StudentID:      enr.StudentID,
				Status:         entry.Status,
				Score:          entry.Score,
				GradedAt:       gradedAt,
				Notes:          entry.Notes,
			}
			if err := model.Create(ctx, &att); err != nil {
				return err
			}
		}

		return nil
	})
	if err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", fmt.Sprintf("Pertemuan #%d beserta absensi berhasil dicatat.", sessionNumber))
	return web.Back()
}

func Destroy(r *web.Request) *web.Response {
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

	if err := model.Delete(r, &session); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Catatan sesi pertemuan berhasil dihapus.")
	return web.Back()
}
