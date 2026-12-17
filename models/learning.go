package models

import "time"

const (
	AttendancePresent = "present"
	AttendanceExcused = "excused"
	AttendanceAbsent  = "absent"

	MaterialModule     = "module"
	MaterialAssignment = "assignment"
	MaterialRecording  = "recording"
	MaterialReference  = "reference"
)

type ClassSession struct {
	ID            int64     `json:"id"`
	CourseClassID int64     `json:"course_class_id"`
	TeacherID     *int64    `json:"teacher_id"`
	SessionNumber int64     `json:"session_number"`
	SessionDate   string    `json:"session_date"`
	Topic         string    `json:"topic"`
	Notes         *string   `json:"notes"`
	CreatedAt     time.Time `json:"created_at"`
	UpdatedAt     time.Time `json:"updated_at"`

	CourseClass *CourseClass `json:"course_class,omitzero" model:"belongs_to"`
	Teacher     *User        `json:"teacher,omitzero" model:"belongs_to,foreign_key=teacher_id"`
	Attendances []Attendance `json:"attendances,omitzero" model:"has_many"`
}

type Attendance struct {
	ID             int64      `json:"id"`
	ClassSessionID int64      `json:"class_session_id"`
	EnrollmentID   int64      `json:"enrollment_id"`
	StudentID      int64      `json:"student_id"`
	Status         string     `json:"status" db:",default"`
	Score          *int64     `json:"score"`
	GradedAt       *time.Time `json:"graded_at"`
	Notes          *string    `json:"notes"`
	CreatedAt      time.Time  `json:"created_at"`
	UpdatedAt      time.Time  `json:"updated_at"`

	ClassSession *ClassSession `json:"class_session,omitzero" model:"belongs_to"`
	Enrollment   *Enrollment   `json:"enrollment,omitzero" model:"belongs_to"`
	Student      *User         `json:"student,omitzero" model:"belongs_to"`
}

func LetterGrade(score int64) string {
	switch {
	case score >= 90:
		return "A"
	case score >= 85:
		return "A-"
	case score >= 80:
		return "B+"
	case score >= 75:
		return "B"
	case score >= 70:
		return "B-"
	case score >= 60:
		return "C"
	default:
		return "D"
	}
}

type LearningMaterial struct {
	ID            int64     `json:"id"`
	CourseClassID int64     `json:"course_class_id"`
	TeacherID     *int64    `json:"teacher_id"`
	Title         string    `json:"title"`
	Category      string    `json:"category" db:",default"`
	Description   *string   `json:"description"`
	ResourceURL   *string   `json:"resource_url"`
	FilePath      *string   `json:"file_path"`
	FileName      *string   `json:"file_name"`
	CreatedAt     time.Time `json:"created_at"`
	UpdatedAt     time.Time `json:"updated_at"`

	CourseClass *CourseClass `json:"course_class,omitzero" model:"belongs_to"`
	Teacher     *User        `json:"teacher,omitzero" model:"belongs_to,foreign_key=teacher_id"`
}

type ProgressReport struct {
	ID              int64     `json:"id"`
	CourseClassID   int64     `json:"course_class_id"`
	EnrollmentID    int64     `json:"enrollment_id"`
	StudentID       int64     `json:"student_id"`
	TeacherID       *int64    `json:"teacher_id"`
	ReportDate      string    `json:"report_date"`
	Title           string    `json:"title"`
	SpeakingScore   int64     `json:"speaking_score"`
	ListeningScore  int64     `json:"listening_score"`
	GrammarScore    int64     `json:"grammar_score"`
	VocabularyScore int64     `json:"vocabulary_score"`
	Summary         string    `json:"summary"`
	Recommendations *string   `json:"recommendations"`
	CreatedAt       time.Time `json:"created_at"`
	UpdatedAt       time.Time `json:"updated_at"`

	CourseClass *CourseClass `json:"course_class,omitzero" model:"belongs_to"`
	Student     *User        `json:"student,omitzero" model:"belongs_to"`
	Teacher     *User        `json:"teacher,omitzero" model:"belongs_to,foreign_key=teacher_id"`
}
