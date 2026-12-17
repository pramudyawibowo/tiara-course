package classes

import (
	"context"
	"net/url"

	"go.laravel.com/auth"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/storage"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

type StudentRosterItem struct {
	EnrollmentID    int64       `json:"enrollment_id"`
	Student         models.User `json:"student"`
	SessionsQuota   int64       `json:"sessions_quota"`
	UsedSessions    int64       `json:"used_sessions"`
	Remaining       int64       `json:"remaining"`
	PresentCount    int64       `json:"present_count"`
	ExcusedCount    int64       `json:"excused_count"`
	AbsentCount     int64       `json:"absent_count"`
	AverageScore    *int64      `json:"average_score"`
	GradedCount     int64       `json:"graded_count"`
	FinalScore      *int64      `json:"final_score"`
	FinalGrade      *string     `json:"final_grade"`
	FinalNotes      *string     `json:"final_notes"`
	NeedsFinalGrade bool        `json:"needs_final_grade"`
}

type UngradedSessionAlert struct {
	SessionID       int64  `json:"session_id"`
	SessionNumber   int64  `json:"session_number"`
	SessionDate     string `json:"session_date"`
	Topic           string `json:"topic"`
	UngradedCount   int    `json:"ungraded_count"`
	PresentCount    int    `json:"present_count"`
	IsLatestSession bool   `json:"is_latest_session"`
}

type MaterialItem struct {
	models.LearningMaterial
	FileURL string `json:"file_url,omitempty"`
}

type UpdateMeetingForm struct {
	MeetingPlatform string  `json:"meeting_platform"`
	MeetingLink     *string `json:"meeting_link"`
	Room            string  `json:"room"`
}

func (f *UpdateMeetingForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.MeetingPlatform, rule.Required, rule.In("Zoom Meeting", "Google Meet", "Lainnya")),
		rule.Field(&f.MeetingLink,
			rule.URL,
			rule.Max(500),
			rule.Func(func(_ context.Context, field validation.Field) error {
				raw := field.String()
				if raw == "" {
					return nil
				}
				parsed, err := url.Parse(raw)
				if err != nil || (parsed.Scheme != "http" && parsed.Scheme != "https") {
					return field.Fail("Link meeting harus diawali dengan http:// atau https://.")
				}
				return nil
			}),
		),
		rule.Field(&f.Room, rule.Max(100)),
	)
}

func Show(r *web.Request) *web.Response {
	class, err := model.FromRoute[models.CourseClass](r, "class")
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.Authorize(r, models.ManageClass(&class)); err != nil {
		return web.Fail(err)
	}

	if err := model.Load(r, &class, "program"); err != nil {
		return web.Fail(err)
	}

	enrollments, err := model.Query[models.Enrollment]().
		WhereEq("course_class_id", class.ID).
		WhereEq("status", models.EnrollmentActive).
		With("student", "attendances").
		OrderBy("id").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	roster := make([]StudentRosterItem, 0, len(enrollments))
	for _, enr := range enrollments {
		if enr.Student == nil {
			continue
		}
		var present, excused, absent, scoreSum, scoreCount int64
		for _, a := range enr.Attendances {
			switch a.Status {
			case models.AttendancePresent:
				present++
			case models.AttendanceExcused:
				excused++
			case models.AttendanceAbsent:
				absent++
			}
			if a.Score != nil {
				scoreSum += *a.Score
				scoreCount++
			}
		}
		used := present + absent
		remaining := max(0, enr.SessionsQuota-used)
		var avgScore *int64
		if scoreCount > 0 {
			avg := (scoreSum + scoreCount/2) / scoreCount
			avgScore = &avg
		}
		needsFinal := enr.SessionsQuota > 0 && used >= enr.SessionsQuota && enr.FinalScore == nil

		roster = append(roster, StudentRosterItem{
			EnrollmentID:    enr.ID,
			Student:         *enr.Student,
			SessionsQuota:   enr.SessionsQuota,
			UsedSessions:    used,
			Remaining:       remaining,
			PresentCount:    present,
			ExcusedCount:    excused,
			AbsentCount:     absent,
			AverageScore:    avgScore,
			GradedCount:     scoreCount,
			FinalScore:      enr.FinalScore,
			FinalGrade:      enr.FinalGrade,
			FinalNotes:      enr.FinalNotes,
			NeedsFinalGrade: needsFinal,
		})
	}

	sessions, err := model.Query[models.ClassSession]().
		WhereEq("course_class_id", class.ID).
		With("attendances.student").
		OrderByDesc("session_number").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	ungradedSessions := make([]UngradedSessionAlert, 0)
	var latestSessionNum int64
	if len(sessions) > 0 {
		latestSessionNum = sessions[0].SessionNumber
	}
	for _, sess := range sessions {
		present := 0
		ungraded := 0
		for _, a := range sess.Attendances {
			if a.Status == models.AttendancePresent {
				present++
				if a.Score == nil {
					ungraded++
				}
			}
		}
		if ungraded > 0 {
			ungradedSessions = append(ungradedSessions, UngradedSessionAlert{
				SessionID:       sess.ID,
				SessionNumber:   sess.SessionNumber,
				SessionDate:     sess.SessionDate,
				Topic:           sess.Topic,
				UngradedCount:   ungraded,
				PresentCount:    present,
				IsLatestSession: sess.SessionNumber == latestSessionNum,
			})
		}
	}

	materials, err := model.Query[models.LearningMaterial]().
		WhereEq("course_class_id", class.ID).
		OrderByDesc("id").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	disk := storage.Use("public")
	materialItems := make([]MaterialItem, 0, len(materials))
	for _, mat := range materials {
		item := MaterialItem{LearningMaterial: mat}
		if mat.FilePath != nil && *mat.FilePath != "" {
			if u, err := disk.URL(r, *mat.FilePath); err == nil {
				item.FileURL = u
			}
		}
		materialItems = append(materialItems, item)
	}

	reports, err := model.Query[models.ProgressReport]().
		WhereEq("course_class_id", class.ID).
		With("student").
		OrderByDesc("id").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Teacher/Classes/Show", inertia.Props{
		"courseClass":      class,
		"roster":           roster,
		"sessions":         sessions,
		"materials":        materialItems,
		"reports":          reports,
		"ungradedSessions": ungradedSessions,
	})
}

func Update(r *web.Request) *web.Response {
	class, err := model.FromRoute[models.CourseClass](r, "class")
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.Authorize(r, models.ManageClass(&class)); err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[UpdateMeetingForm]()
	if err != nil {
		return web.Fail(err)
	}

	room := form.Room
	if room == "" {
		room = "Online"
	}

	class.MeetingPlatform = form.MeetingPlatform
	class.MeetingLink = form.MeetingLink
	class.Room = room

	if err := model.Save(r, &class); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Tautan ruang meeting kelas berhasil diperbarui.")
	return web.Back()
}
