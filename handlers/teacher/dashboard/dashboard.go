package dashboard

import (
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

type ClassSummary struct {
	ID                    int64   `json:"id"`
	Name                  string  `json:"name"`
	ProgramName           string  `json:"program_name"`
	InstructorName        string  `json:"instructor_name"`
	ScheduleDays          string  `json:"schedule_days"`
	ScheduleTime          string  `json:"schedule_time"`
	MeetingPlatform       string  `json:"meeting_platform"`
	MeetingLink           *string `json:"meeting_link"`
	Room                  string  `json:"room"`
	Capacity              int64   `json:"capacity"`
	IsActive              bool    `json:"is_active"`
	StudentsCount         int     `json:"students_count"`
	SessionsCount         int     `json:"sessions_count"`
	MaterialsCount        int     `json:"materials_count"`
	UngradedSessionsCount int     `json:"ungraded_sessions_count"`
	UngradedFinalsCount   int     `json:"ungraded_finals_count"`
}

type LowQuotaAlert struct {
	StudentName   string `json:"student_name"`
	StudentEmail  string `json:"student_email"`
	ClassID       int64  `json:"class_id"`
	ClassName     string `json:"class_name"`
	UsedSessions  int64  `json:"used_sessions"`
	SessionsQuota int64  `json:"sessions_quota"`
	Remaining     int64  `json:"remaining"`
}

type UngradedSessionAlert struct {
	ClassID         int64  `json:"class_id"`
	ClassName       string `json:"class_name"`
	InstructorName  string `json:"instructor_name"`
	SessionID       int64  `json:"session_id"`
	SessionNumber   int64  `json:"session_number"`
	SessionDate     string `json:"session_date"`
	Topic           string `json:"topic"`
	UngradedCount   int    `json:"ungraded_count"`
	PresentCount    int    `json:"present_count"`
	IsLatestSession bool   `json:"is_latest_session"`
}

type UngradedFinalAlert struct {
	EnrollmentID  int64  `json:"enrollment_id"`
	StudentName   string `json:"student_name"`
	StudentEmail  string `json:"student_email"`
	ClassID       int64  `json:"class_id"`
	ClassName     string `json:"class_name"`
	UsedSessions  int64  `json:"used_sessions"`
	SessionsQuota int64  `json:"sessions_quota"`
	AverageScore  *int64 `json:"average_score"`
}

func Show(r *web.Request) *web.Response {
	user := models.CurrentUser(r)

	query := model.Query[models.CourseClass]().
		With("program", "learning_materials").
		WithQuery("class_sessions", func(q *model.Builder[models.ClassSession]) *model.Builder[models.ClassSession] {
			return q.With("attendances").OrderByDesc("session_number")
		}).
		WithQuery("enrollments", func(q *model.Builder[models.Enrollment]) *model.Builder[models.Enrollment] {
			return q.WhereEq("status", models.EnrollmentActive).With("student", "attendances")
		}).
		OrderBy("id")

	// Admin (role tertinggi) melihat seluruh kelas untuk supervisi akademik; Guru hanya kelas yang diampu.
	if !user.IsAdmin() {
		query = query.WhereEq("teacher_id", user.ID)
	}

	classes, err := query.Get(r)
	if err != nil {
		return web.Fail(err)
	}

	summaries := make([]ClassSummary, 0, len(classes))
	lowQuota := make([]LowQuotaAlert, 0)
	ungradedSessions := make([]UngradedSessionAlert, 0)
	ungradedFinals := make([]UngradedFinalAlert, 0)
	totalStudents := 0
	totalSessions := 0
	totalMaterials := 0
	activeClasses := 0

	for _, cls := range classes {
		if cls.IsActive {
			activeClasses++
		}
		programName := "—"
		if cls.Program != nil {
			programName = cls.Program.Name
		}

		totalStudents += len(cls.Enrollments)
		totalSessions += len(cls.ClassSessions)
		totalMaterials += len(cls.LearningMaterials)

		var maxSessionNum int64
		for _, sess := range cls.ClassSessions {
			if sess.SessionNumber > maxSessionNum {
				maxSessionNum = sess.SessionNumber
			}
		}

		clsUngradedSessions := 0
		for _, sess := range cls.ClassSessions {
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
				clsUngradedSessions++
				ungradedSessions = append(ungradedSessions, UngradedSessionAlert{
					ClassID:         cls.ID,
					ClassName:       cls.Name,
					InstructorName:  cls.InstructorName,
					SessionID:       sess.ID,
					SessionNumber:   sess.SessionNumber,
					SessionDate:     sess.SessionDate,
					Topic:           sess.Topic,
					UngradedCount:   ungraded,
					PresentCount:    present,
					IsLatestSession: sess.SessionNumber == maxSessionNum,
				})
			}
		}

		clsUngradedFinals := 0
		for _, enr := range cls.Enrollments {
			used, avgScore := summarizeAttendance(enr.Attendances)
			remaining := max(0, enr.SessionsQuota-used)
			if remaining <= 2 && enr.Student != nil {
				lowQuota = append(lowQuota, LowQuotaAlert{
					StudentName:   enr.Student.Name,
					StudentEmail:  enr.Student.Email,
					ClassID:       cls.ID,
					ClassName:     cls.Name,
					UsedSessions:  used,
					SessionsQuota: enr.SessionsQuota,
					Remaining:     remaining,
				})
			}
			if enr.SessionsQuota > 0 && used >= enr.SessionsQuota && enr.FinalScore == nil && enr.Student != nil {
				clsUngradedFinals++
				ungradedFinals = append(ungradedFinals, UngradedFinalAlert{
					EnrollmentID:  enr.ID,
					StudentName:   enr.Student.Name,
					StudentEmail:  enr.Student.Email,
					ClassID:       cls.ID,
					ClassName:     cls.Name,
					UsedSessions:  used,
					SessionsQuota: enr.SessionsQuota,
					AverageScore:  avgScore,
				})
			}
		}

		summaries = append(summaries, ClassSummary{
			ID:                    cls.ID,
			Name:                  cls.Name,
			ProgramName:           programName,
			InstructorName:        cls.InstructorName,
			ScheduleDays:          cls.ScheduleDays,
			ScheduleTime:          cls.ScheduleTime,
			MeetingPlatform:       cls.MeetingPlatform,
			MeetingLink:           cls.MeetingLink,
			Room:                  cls.Room,
			Capacity:              cls.Capacity,
			IsActive:              cls.IsActive,
			StudentsCount:         len(cls.Enrollments),
			SessionsCount:         len(cls.ClassSessions),
			MaterialsCount:        len(cls.LearningMaterials),
			UngradedSessionsCount: clsUngradedSessions,
			UngradedFinalsCount:   clsUngradedFinals,
		})
	}

	return inertia.Render("Teacher/Dashboard", inertia.Props{
		"isAdminView": user.IsAdmin(),
		"stats": map[string]int{
			"activeClasses":    activeClasses,
			"totalStudents":    totalStudents,
			"totalSessions":    totalSessions,
			"totalMaterials":   totalMaterials,
			"ungradedSessions": len(ungradedSessions),
			"ungradedFinals":   len(ungradedFinals),
		},
		"classes":          summaries,
		"lowQuota":         lowQuota,
		"ungradedSessions": ungradedSessions,
		"ungradedFinals":   ungradedFinals,
	})
}

func summarizeAttendance(attendances []models.Attendance) (used int64, avgScore *int64) {
	var scoreSum, scoreCount int64
	for _, a := range attendances {
		if a.Status == models.AttendancePresent || a.Status == models.AttendanceAbsent {
			used++
		}
		if a.Score != nil {
			scoreSum += *a.Score
			scoreCount++
		}
	}
	if scoreCount > 0 {
		avg := (scoreSum + scoreCount/2) / scoreCount
		avgScore = &avg
	}
	return used, avgScore
}
