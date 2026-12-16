package classes

import (
	"context"
	"net/url"

	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

type ClassForm struct {
	ProgramID       int64   `json:"program_id"`
	Name            string  `json:"name"`
	InstructorName  string  `json:"instructor_name"`
	ScheduleDays    string  `json:"schedule_days"`
	ScheduleTime    string  `json:"schedule_time"`
	MeetingPlatform string  `json:"meeting_platform"`
	MeetingLink     *string `json:"meeting_link"`
	Room            string  `json:"room"`
	Capacity        int64   `json:"capacity"`
	IsActive        bool    `json:"is_active"`
}

func (f *ClassForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.ProgramID, rule.Required, model.Exists[models.Program]()),
		rule.Field(&f.Name, rule.Required, rule.Max(150)),
		rule.Field(&f.InstructorName, rule.Required, rule.Max(150)),
		rule.Field(&f.ScheduleDays, rule.Required, rule.Max(100)),
		rule.Field(&f.ScheduleTime, rule.Required, rule.Max(100)),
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
		rule.Field(&f.Capacity, rule.Min(1), rule.Max(100)),
	)
}

func Store(r *web.Request) *web.Response {
	form, err := r.Validate[ClassForm]()
	if err != nil {
		return web.Fail(err)
	}

	room := form.Room
	if room == "" {
		room = "Online"
	}

	class := models.CourseClass{
		ProgramID:       form.ProgramID,
		Name:            form.Name,
		InstructorName:  form.InstructorName,
		ScheduleDays:    form.ScheduleDays,
		ScheduleTime:    form.ScheduleTime,
		MeetingPlatform: form.MeetingPlatform,
		MeetingLink:     form.MeetingLink,
		Room:            room,
		Capacity:        form.Capacity,
		IsActive:        form.IsActive,
	}
	if err := model.Create(r, &class); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Jadwal kelas online berhasil ditambahkan.")
	return web.Back()
}

func Update(r *web.Request) *web.Response {
	class, err := model.FromRoute[models.CourseClass](r, "class")
	if err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[ClassForm]()
	if err != nil {
		return web.Fail(err)
	}

	room := form.Room
	if room == "" {
		room = "Online"
	}

	class.ProgramID = form.ProgramID
	class.Name = form.Name
	class.InstructorName = form.InstructorName
	class.ScheduleDays = form.ScheduleDays
	class.ScheduleTime = form.ScheduleTime
	class.MeetingPlatform = form.MeetingPlatform
	class.MeetingLink = form.MeetingLink
	class.Room = room
	class.Capacity = form.Capacity
	class.IsActive = form.IsActive

	if err := model.Save(r, &class); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Jadwal kelas online berhasil diperbarui.")
	return web.Back()
}

func Destroy(r *web.Request) *web.Response {
	class, err := model.FromRoute[models.CourseClass](r, "class")
	if err != nil {
		return web.Fail(err)
	}

	if err := model.Delete(r, &class); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Jadwal kelas berhasil dihapus.")
	return web.Back()
}
