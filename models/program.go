package models

import "time"

type Program struct {
	ID            int64     `json:"id"`
	Name          string    `json:"name"`
	Slug          string    `json:"slug"`
	Level         string    `json:"level"`
	Description   string    `json:"description"`
	Fee           int64     `json:"fee"`
	SessionsCount int64     `json:"sessions_count" db:",default"`
	IsActive      bool      `json:"is_active"`
	CreatedAt     time.Time `json:"created_at"`
	UpdatedAt     time.Time `json:"updated_at"`

	CourseClasses      []CourseClass  `json:"course_classes,omitzero" model:"has_many"`
	Registrations      []Registration `json:"registrations,omitzero" model:"has_many"`
	RegistrationsCount *int           `json:"registrations_count,omitzero" model:"count"`
}

type CourseClass struct {
	ID              int64     `json:"id"`
	ProgramID       int64     `json:"program_id"`
	Name            string    `json:"name"`
	InstructorName  string    `json:"instructor_name"`
	ScheduleDays    string    `json:"schedule_days"`
	ScheduleTime    string    `json:"schedule_time"`
	MeetingPlatform string    `json:"meeting_platform" db:",default"`
	MeetingLink     *string   `json:"meeting_link"`
	Room            string    `json:"room"`
	Capacity        int64     `json:"capacity" db:",default"`
	IsActive        bool      `json:"is_active"`
	CreatedAt       time.Time `json:"created_at"`
	UpdatedAt       time.Time `json:"updated_at"`

	Program          *Program     `json:"program,omitzero" model:"belongs_to"`
	Enrollments      []Enrollment `json:"enrollments,omitzero" model:"has_many"`
	EnrollmentsCount *int         `json:"enrollments_count,omitzero" model:"count"`
}
