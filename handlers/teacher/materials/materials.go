package materials

import (
	"context"
	"net/url"
	"strings"

	"go.laravel.com/auth"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/storage"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

type StoreMaterialForm struct {
	Title       string      `json:"title"`
	Category    string      `json:"category"`
	Description *string     `json:"description"`
	ResourceURL *string     `json:"resource_url"`
	File        *web.Upload `json:"file"`
}

func (f *StoreMaterialForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Title, rule.Required, rule.Max(200)),
		rule.Field(&f.Category, rule.Required, rule.In(
			models.MaterialModule,
			models.MaterialAssignment,
			models.MaterialRecording,
			models.MaterialReference,
		)),
		rule.Field(&f.Description, rule.Max(1000)),
		rule.Field(&f.ResourceURL,
			rule.URL,
			rule.Max(500),
			rule.Func(func(_ context.Context, field validation.Field) error {
				raw := field.String()
				if raw == "" {
					return nil
				}
				parsed, err := url.Parse(raw)
				if err != nil || (parsed.Scheme != "http" && parsed.Scheme != "https") {
					return field.Fail("Tautan materi harus diawali http:// atau https://.")
				}
				return nil
			}),
		),
		rule.Field(&f.File, rule.Max(10240)),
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

	form, err := r.Validate[StoreMaterialForm]()
	if err != nil {
		return web.Fail(err)
	}

	hasURL := form.ResourceURL != nil && strings.TrimSpace(*form.ResourceURL) != ""
	if !hasURL && form.File == nil {
		return web.Invalid("resource_url", "Isi tautan materi atau unggah file lampiran (minimal salah satu).")
	}

	var filePath, fileName *string
	if form.File != nil {
		path, err := form.File.Store(r, storage.Use("public"), "materials")
		if err != nil {
			return web.Fail(err)
		}
		filePath = &path
		orig := form.File.Name
		fileName = &orig
	}

	user := models.CurrentUser(r)
	mat := models.LearningMaterial{
		CourseClassID: class.ID,
		TeacherID:     &user.ID,
		Title:         form.Title,
		Category:      form.Category,
		Description:   form.Description,
		ResourceURL:   form.ResourceURL,
		FilePath:      filePath,
		FileName:      fileName,
	}
	if err := model.Create(r, &mat); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Materi belajar berhasil ditambahkan ke kelas.")
	return web.Back()
}

func Destroy(r *web.Request) *web.Response {
	mat, err := model.FromRoute[models.LearningMaterial](r, "material")
	if err != nil {
		return web.Fail(err)
	}

	class, err := model.Query[models.CourseClass]().WhereEq("id", mat.CourseClassID).First(r)
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.Authorize(r, models.ManageClass(&class)); err != nil {
		return web.Fail(err)
	}

	if mat.FilePath != nil && *mat.FilePath != "" {
		_ = storage.Use("public").Delete(r, *mat.FilePath)
	}

	if err := model.Delete(r, &mat); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Materi belajar berhasil dihapus.")
	return web.Back()
}
