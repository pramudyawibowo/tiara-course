package users

import (
	"go.laravel.com/date"
	"go.laravel.com/hash"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

type StoreUserForm struct {
	Name     string  `json:"name"`
	Email    string  `json:"email" transform:"lowercase"`
	Role     string  `json:"role"`
	Phone    *string `json:"phone"`
	Password string  `json:"password"`
}

func (f *StoreUserForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(150)),
		rule.Field(&f.Email, rule.Required, rule.Email, rule.Max(150), model.Unique[models.User]()),
		rule.Field(&f.Role, rule.Required, rule.In(models.RoleAdmin, models.RoleTeacher, models.RoleStudent, models.RoleGuardian)),
		rule.Field(&f.Phone, rule.Max(30)),
		rule.Field(&f.Password, rule.Required, rule.Min(8), hash.Password),
	)
}

type UpdateUserForm struct {
	Name     string  `json:"name"`
	Role     string  `json:"role"`
	Phone    *string `json:"phone"`
	Password *string `json:"password"`
}

func (f *UpdateUserForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(150)),
		rule.Field(&f.Role, rule.Required, rule.In(models.RoleAdmin, models.RoleTeacher, models.RoleStudent, models.RoleGuardian)),
		rule.Field(&f.Phone, rule.Max(30)),
		rule.Field(&f.Password, rule.Min(8), hash.Password),
	)
}

type UserRow struct {
	models.User
	ClassesCount int `json:"classes_count"`
}

func Index(r *web.Request) *web.Response {
	users, err := model.Query[models.User]().OrderByDesc("id").Get(r)
	if err != nil {
		return web.Fail(err)
	}

	classes, err := model.Query[models.CourseClass]().WhereNotNull("teacher_id").Get(r)
	if err != nil {
		return web.Fail(err)
	}

	classCounts := make(map[int64]int)
	for _, cls := range classes {
		if cls.TeacherID != nil {
			classCounts[*cls.TeacherID]++
		}
	}

	rows := make([]UserRow, 0, len(users))
	for _, u := range users {
		rows = append(rows, UserRow{
			User:         u,
			ClassesCount: classCounts[u.ID],
		})
	}

	return inertia.Render("Admin/Users/Index", inertia.Props{
		"users": rows,
	})
}

func Store(r *web.Request) *web.Response {
	form, err := r.Validate[StoreUserForm]()
	if err != nil {
		return web.Fail(err)
	}

	pw, err := hash.Make(r, form.Password)
	if err != nil {
		return web.Fail(err)
	}

	now := date.Now(r)
	user := models.User{
		Name:            form.Name,
		Email:           form.Email,
		Role:            form.Role,
		Phone:           form.Phone,
		EmailVerifiedAt: &now,
		Password:        pw,
	}
	if err := model.Create(r, &user); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Akun "+user.Name+" berhasil ditambahkan.")
	return web.Back()
}

func Update(r *web.Request) *web.Response {
	target, err := model.FromRoute[models.User](r, "user")
	if err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[UpdateUserForm]()
	if err != nil {
		return web.Fail(err)
	}

	current := models.CurrentUser(r)
	if target.ID == current.ID && form.Role != models.RoleAdmin {
		return web.Invalid("role", "Anda tidak dapat menurunkan peran akun Admin yang sedang digunakan.")
	}

	target.Name = form.Name
	target.Role = form.Role
	target.Phone = form.Phone

	if form.Password != nil && *form.Password != "" {
		pw, err := hash.Make(r, *form.Password)
		if err != nil {
			return web.Fail(err)
		}
		target.Password = pw
	}

	if err := model.Save(r, &target); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Data akun "+target.Name+" berhasil diperbarui.")
	return web.Back()
}

func Destroy(r *web.Request) *web.Response {
	target, err := model.FromRoute[models.User](r, "user")
	if err != nil {
		return web.Fail(err)
	}

	current := models.CurrentUser(r)
	if target.ID == current.ID {
		inertia.Flash(r, "error", "Anda tidak dapat menghapus akun yang sedang digunakan.")
		return web.Back()
	}

	if err := model.Delete(r, &target); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Akun "+target.Name+" berhasil dihapus.")
	return web.Back()
}
