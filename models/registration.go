package models

import "time"

const (
	RegistrationPending  = "pending"
	RegistrationApproved = "approved"
	RegistrationRejected = "rejected"

	EnrollmentActive    = "active"
	EnrollmentCompleted = "completed"
	EnrollmentDropped   = "dropped"
)

type Registration struct {
	ID                 int64      `json:"id"`
	RegistrationCode   string     `json:"registration_code"`
	ProgramID          int64      `json:"program_id"`
	CourseClassID      *int64     `json:"course_class_id"`
	StudentName        string     `json:"student_name"`
	StudentEmail       string     `json:"student_email"`
	StudentPhone       string     `json:"student_phone"`
	StudentBirthDate   *string    `json:"student_birth_date"`
	SchoolOrOccupation *string    `json:"school_or_occupation"`
	EnglishLevel       string     `json:"english_level"`
	PlacementScore     *int64     `json:"placement_score"`
	Notes              *string    `json:"notes"`
	HasGuardian        bool       `json:"has_guardian" db:",default"`
	GuardianName       *string    `json:"guardian_name"`
	GuardianEmail      *string    `json:"guardian_email"`
	GuardianPhone      *string    `json:"guardian_phone"`
	StudentUserID      *int64     `json:"student_user_id"`
	GuardianUserID     *int64     `json:"guardian_user_id"`
	Status             string     `json:"status" db:",default"`
	ReviewedAt         *time.Time `json:"reviewed_at"`
	CreatedAt          time.Time  `json:"created_at"`
	UpdatedAt          time.Time  `json:"updated_at"`

	Program     *Program     `json:"program,omitzero" model:"belongs_to"`
	CourseClass *CourseClass `json:"course_class,omitzero" model:"belongs_to"`
}

type Enrollment struct {
	ID             int64      `json:"id"`
	StudentID      int64      `json:"student_id"`
	CourseClassID  int64      `json:"course_class_id"`
	RegistrationID *int64     `json:"registration_id"`
	SessionsQuota  int64      `json:"sessions_quota" db:",default"`
	Status         string     `json:"status" db:",default"`
	FinalScore     *int64     `json:"final_score"`
	FinalGrade     *string    `json:"final_grade"`
	FinalNotes     *string    `json:"final_notes"`
	FinalGradedAt  *time.Time `json:"final_graded_at"`
	EnrolledAt     time.Time  `json:"enrolled_at"`
	CreatedAt      time.Time  `json:"created_at"`
	UpdatedAt      time.Time  `json:"updated_at"`

	Student     *User        `json:"student,omitzero" model:"belongs_to"`
	CourseClass *CourseClass `json:"course_class,omitzero" model:"belongs_to"`
	Attendances []Attendance `json:"attendances,omitzero" model:"has_many"`
}
