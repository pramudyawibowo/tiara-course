package programs

import (
	"fmt"
	"regexp"
	"strings"
	"time"

	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

var nonAlnum = regexp.MustCompile(`[^a-z0-9]+`)

type ProgramForm struct {
	Name          string `json:"name"`
	Level         string `json:"level"`
	Description   string `json:"description"`
	Fee           int64  `json:"fee"`
	SessionsCount int64  `json:"sessions_count"`
	IsActive      bool   `json:"is_active"`
}

func (f *ProgramForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(150)),
		rule.Field(&f.Level, rule.Required, rule.Max(100)),
		rule.Field(&f.Description, rule.Required),
		rule.Field(&f.Fee, rule.Min(0)),
		rule.Field(&f.SessionsCount, rule.Min(1), rule.Max(500)),
	)
}

func Index(r *web.Request) *web.Response {
	programs, err := model.Query[models.Program]().
		With("course_classes").
		OrderBy("id").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Admin/Programs/Index", inertia.Props{
		"programs": programs,
	})
}

func Store(r *web.Request) *web.Response {
	form, err := r.Validate[ProgramForm]()
	if err != nil {
		return web.Fail(err)
	}

	program := models.Program{
		Name:          form.Name,
		Slug:          makeSlug(form.Name),
		Level:         form.Level,
		Description:   form.Description,
		Fee:           form.Fee,
		SessionsCount: form.SessionsCount,
		IsActive:      form.IsActive,
	}
	if err := model.Create(r, &program); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Program berhasil ditambahkan.")
	return web.Back()
}

func Update(r *web.Request) *web.Response {
	program, err := model.FromRoute[models.Program](r, "program")
	if err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[ProgramForm]()
	if err != nil {
		return web.Fail(err)
	}

	program.Name = form.Name
	program.Level = form.Level
	program.Description = form.Description
	program.Fee = form.Fee
	program.SessionsCount = form.SessionsCount
	program.IsActive = form.IsActive

	if err := model.Save(r, &program); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Program berhasil diperbarui.")
	return web.Back()
}

func Destroy(r *web.Request) *web.Response {
	program, err := model.FromRoute[models.Program](r, "program")
	if err != nil {
		return web.Fail(err)
	}

	if err := model.Delete(r, &program); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Program berhasil dihapus.")
	return web.Back()
}

func makeSlug(name string) string {
	base := strings.Trim(nonAlnum.ReplaceAllString(strings.ToLower(name), "-"), "-")
	if base == "" {
		base = "program"
	}
	return fmt.Sprintf("%s-%d", base, time.Now().Unix()%10000)
}
