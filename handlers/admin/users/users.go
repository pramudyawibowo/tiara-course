package users

import (
	"context"
	"strings"

	"go.laravel.com/auth"
	"go.laravel.com/date"
	"go.laravel.com/hash"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
	"app/whatsapp"
)

type StoreUserForm struct {
	Name       string  `json:"name"`
	Email      string  `json:"email" transform:"lowercase"`
	Role       string  `json:"role"`
	Phone      *string `json:"phone"`
	GuardianID *int64  `json:"guardian_id"`
	Password   string  `json:"password"`
}

func (f *StoreUserForm) Rules() validation.Rules {
	phoneRules := whatsappPhoneRules(f.Role == models.RoleStudent && f.GuardianID != nil)
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(150)),
		rule.Field(&f.Email, rule.Required, rule.Email, rule.Max(150), model.Unique[models.User]()),
		rule.Field(&f.Role, rule.Required, rule.In(models.RoleAdmin, models.RoleTeacher, models.RoleStudent, models.RoleGuardian)),
		rule.Field(&f.GuardianID,
			rule.Func(func(ctx context.Context, field validation.Field) error {
				if f.GuardianID == nil || f.Role != models.RoleStudent {
					return nil
				}
				exists, err := model.Query[models.User]().
					WhereEq("id", *f.GuardianID).
					WhereEq("role", models.RoleGuardian).
					Exists(ctx)
				if err != nil {
					return err
				}
				if !exists {
					return field.Fail("Wali murid yang dipilih tidak ditemukan.")
				}
				return nil
			}),
		),
		rule.Field(&f.Phone, phoneRules...),
		rule.Field(&f.Password, rule.Required, rule.Min(8), hash.Password),
	)
}

type UpdateUserForm struct {
	Name       string  `json:"name"`
	Email      string  `json:"email" transform:"lowercase"`
	Role       string  `json:"role"`
	Phone      *string `json:"phone"`
	GuardianID *int64  `json:"guardian_id"`
	Password   *string `json:"password"`
}

func (f *UpdateUserForm) Rules() validation.Rules {
	phoneRules := whatsappPhoneRules(f.Role == models.RoleStudent && f.GuardianID != nil)
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(150)),
		rule.Field(&f.Email, rule.Required, rule.Email, rule.Max(150)),
		rule.Field(&f.Role, rule.Required, rule.In(models.RoleAdmin, models.RoleTeacher, models.RoleStudent, models.RoleGuardian)),
		rule.Field(&f.GuardianID,
			rule.Func(func(ctx context.Context, field validation.Field) error {
				if f.GuardianID == nil || f.Role != models.RoleStudent {
					return nil
				}
				exists, err := model.Query[models.User]().
					WhereEq("id", *f.GuardianID).
					WhereEq("role", models.RoleGuardian).
					Exists(ctx)
				if err != nil {
					return err
				}
				if !exists {
					return field.Fail("Wali murid yang dipilih tidak ditemukan.")
				}
				return nil
			}),
		),
		rule.Field(&f.Phone, phoneRules...),
		rule.Field(&f.Password, rule.Min(8), hash.Password),
	)
}

func whatsappPhoneRules(optional bool) []validation.Rule {
	rules := []validation.Rule{
		rule.Max(30),
		rule.Func(func(_ context.Context, field validation.Field) error {
			if raw := strings.TrimSpace(field.String()); raw != "" && !whatsapp.IsValidPhone(raw) {
				return field.Fail("Format nomor WhatsApp tidak valid (contoh: 081234567890).")
			}
			return nil
		}),
	}
	if !optional {
		rules = append([]validation.Rule{rule.Required}, rules...)
	}
	return rules
}

type UserRow struct {
	models.User
	ClassesCount int    `json:"classes_count"`
	GuardianName string `json:"guardian_name,omitempty"`
}

type GuardianOption struct {
	ID    int64   `json:"id"`
	Name  string  `json:"name"`
	Email string  `json:"email"`
	Phone *string `json:"phone"`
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

	guardianNameByID := make(map[int64]string)
	guardians := make([]GuardianOption, 0)
	for _, u := range users {
		if u.IsGuardian() {
			guardianNameByID[u.ID] = u.Name
			guardians = append(guardians, GuardianOption{
				ID:    u.ID,
				Name:  u.Name,
				Email: u.Email,
				Phone: u.Phone,
			})
		}
	}

	rows := make([]UserRow, 0, len(users))
	for _, u := range users {
		gName := ""
		if u.GuardianID != nil {
			gName = guardianNameByID[*u.GuardianID]
		}
		rows = append(rows, UserRow{
			User:         u,
			ClassesCount: classCounts[u.ID],
			GuardianName: gName,
		})
	}

	return inertia.Render("Admin/Users/Index", inertia.Props{
		"users":     rows,
		"guardians": guardians,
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

	var guardianID *int64
	if form.Role == models.RoleStudent && form.GuardianID != nil {
		guardianID = form.GuardianID
	}

	now := date.Now(r)
	user := models.User{
		Name:            form.Name,
		Email:           form.Email,
		Role:            form.Role,
		Phone:           trimOptionalPhone(form.Phone),
		GuardianID:      guardianID,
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
	if err := auth.Authorize(r, models.RequireAdmin()); err != nil {
		return web.Fail(err)
	}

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

	emailTaken, err := model.Query[models.User]().
		WhereEq("email", form.Email).
		WhereNe("id", target.ID).
		Exists(r)
	if err != nil {
		return web.Fail(err)
	}
	if emailTaken {
		return web.Invalid("email", "Email ini sudah digunakan oleh akun lain.")
	}

	target.Name = form.Name
	target.Email = form.Email
	target.Role = form.Role
	target.Phone = trimOptionalPhone(form.Phone)
	if form.Role == models.RoleStudent {
		target.GuardianID = form.GuardianID
	} else {
		target.GuardianID = nil
	}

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

func trimOptionalPhone(phone *string) *string {
	if phone == nil {
		return nil
	}
	trimmed := strings.TrimSpace(*phone)
	if trimmed == "" {
		return nil
	}
	return &trimmed
}
