package models

import (
	"context"
	"time"

	"go.laravel.com/auth"
	"go.laravel.com/mail"
)

const (
	RoleAdmin    = "admin"
	RoleTeacher  = "teacher"
	RoleStudent  = "student"
	RoleGuardian = "guardian"
)

type User struct {
	ID              int64      `json:"id"`
	Name            string     `json:"name"`
	Email           string     `json:"email"`
	Role            string     `json:"role" db:",default"`
	Phone           *string    `json:"phone"`
	GuardianID      *int64     `json:"guardian_id"`
	EmailVerifiedAt *time.Time `json:"email_verified_at"`
	Password        string     `json:"-"`
	RememberToken   *string    `json:"-"`
	CreatedAt       time.Time  `json:"created_at"`
	UpdatedAt       time.Time  `json:"updated_at"`
}

func (u User) MailAddress() mail.Address {
	return mail.Address{Name: u.Name, Email: u.Email}
}

func (u *User) IsAdmin() bool {
	return u != nil && u.Role == RoleAdmin
}

func (u *User) IsTeacher() bool {
	return u != nil && u.Role == RoleTeacher
}

func (u *User) IsStudent() bool {
	return u != nil && u.Role == RoleStudent
}

func (u *User) IsGuardian() bool {
	return u != nil && u.Role == RoleGuardian
}

func CurrentUser(ctx context.Context) *User {
	return auth.User[User](ctx)
}

func RequireAdmin() auth.Ability[User] {
	return func(_ context.Context, user *User) error {
		return auth.Allow(user.IsAdmin())
	}
}

func RequireTeacher() auth.Ability[User] {
	return func(_ context.Context, user *User) error {
		return auth.Allow(user.IsTeacher() || user.IsAdmin())
	}
}

func RequireRole(roles ...string) auth.Ability[User] {
	return func(_ context.Context, user *User) error {
		for _, role := range roles {
			if user.Role == role {
				return auth.Allow(true)
			}
		}
		return auth.Allow(false)
	}
}
