package dashboard

import (
	"errors"

	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/storage"
	"go.laravel.com/web"

	"app/models"
)

type InvoiceItem struct {
	models.Invoice
	PaymentProofURL string `json:"payment_proof_url,omitempty"`
}

type PaymentMethodItem struct {
	models.PaymentMethod
	QrisImageURL string `json:"qris_image_url,omitempty"`
}

type MaterialItem struct {
	models.LearningMaterial
	ClassName string `json:"class_name"`
	FileURL   string `json:"file_url,omitempty"`
}

type AttendanceHistoryItem struct {
	ID            int64   `json:"id"`
	SessionNumber int64   `json:"session_number"`
	SessionDate   string  `json:"session_date"`
	Topic         string  `json:"topic"`
	Status        string  `json:"status"`
	Score         *int64  `json:"score"`
	Notes         *string `json:"notes"`
}

type EnrollmentItem struct {
	models.Enrollment
	UsedSessions      int64                   `json:"used_sessions"`
	RemainingSessions int64                   `json:"remaining_sessions"`
	PresentCount      int64                   `json:"present_count"`
	ExcusedCount      int64                   `json:"excused_count"`
	AbsentCount       int64                   `json:"absent_count"`
	AverageScore      *int64                  `json:"average_score"`
	GradedCount       int64                   `json:"graded_count"`
	RecentAttendances []AttendanceHistoryItem `json:"recent_attendances"`
}

type StudentOverview struct {
	Student     models.User             `json:"student"`
	Enrollments []EnrollmentItem        `json:"enrollments"`
	Invoices    []InvoiceItem           `json:"invoices"`
	Materials   []MaterialItem          `json:"materials"`
	Reports     []models.ProgressReport `json:"reports"`
}

func Show(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	if user.IsAdmin() {
		return web.Redirect("/admin")
	}
	if user.IsTeacher() {
		return web.Redirect("/teacher")
	}

	paymentMethods, err := loadActivePaymentMethods(r)
	if err != nil {
		return web.Fail(err)
	}

	if user.IsGuardian() {
		children, err := model.Query[models.User]().
			WhereEq("guardian_id", user.ID).
			OrderBy("id").
			Get(r)
		if err != nil {
			return web.Fail(err)
		}

		overviews := make([]StudentOverview, 0, len(children))
		for _, child := range children {
			overview, err := buildStudentOverview(r, child)
			if err != nil {
				return web.Fail(err)
			}
			overviews = append(overviews, overview)
		}

		return inertia.Render("Dashboard/Index", inertia.Props{
			"role":           user.Role,
			"students":       overviews,
			"paymentMethods": paymentMethods,
		})
	}

	overview, err := buildStudentOverview(r, *user)
	if err != nil {
		return web.Fail(err)
	}

	var guardian *models.User
	if user.GuardianID != nil {
		found, err := model.Query[models.User]().WhereEq("id", *user.GuardianID).First(r)
		var notFound *db.NotFoundError
		if err != nil && !errors.As(err, &notFound) {
			return web.Fail(err)
		}
		if err == nil {
			guardian = &found
		}
	}

	return inertia.Render("Dashboard/Index", inertia.Props{
		"role":           user.Role,
		"students":       []StudentOverview{overview},
		"guardian":       guardian,
		"paymentMethods": paymentMethods,
	})
}

func loadActivePaymentMethods(r *web.Request) ([]PaymentMethodItem, error) {
	methods, err := model.Query[models.PaymentMethod]().
		WhereEq("is_active", true).
		OrderBy("sort_order").
		OrderBy("id").
		Get(r)
	if err != nil {
		return nil, err
	}

	disk := storage.Use("public")
	items := make([]PaymentMethodItem, 0, len(methods))
	for _, m := range methods {
		item := PaymentMethodItem{PaymentMethod: m}
		if m.QrisImagePath != nil && *m.QrisImagePath != "" {
			if u, err := disk.URL(r, *m.QrisImagePath); err == nil {
				item.QrisImageURL = u
			}
		}
		items = append(items, item)
	}
	return items, nil
}

func buildStudentOverview(r *web.Request, student models.User) (StudentOverview, error) {
	enrollments, err := model.Query[models.Enrollment]().
		WhereEq("student_id", student.ID).
		With("course_class.program", "attendances.class_session").
		OrderByDesc("id").
		Get(r)
	if err != nil {
		return StudentOverview{}, err
	}

	disk := storage.Use("public")
	enrollmentItems := make([]EnrollmentItem, 0, len(enrollments))
	classIDs := make([]any, 0, len(enrollments))
	classNameByID := make(map[int64]string, len(enrollments))

	for _, enr := range enrollments {
		if enr.CourseClass != nil {
			classIDs = append(classIDs, enr.CourseClass.ID)
			classNameByID[enr.CourseClass.ID] = enr.CourseClass.Name
		}

		var present, excused, absent, scoreSum, scoreCount int64
		recent := make([]AttendanceHistoryItem, 0, len(enr.Attendances))
		for _, a := range enr.Attendances {
			switch a.Status {
			case models.AttendancePresent:
				present++
			case models.AttendanceExcused:
				excused++
			case models.AttendanceAbsent:
				absent++
			}
			if a.Score != nil {
				scoreSum += *a.Score
				scoreCount++
			}
			if a.ClassSession != nil {
				recent = append(recent, AttendanceHistoryItem{
					ID:            a.ID,
					SessionNumber: a.ClassSession.SessionNumber,
					SessionDate:   a.ClassSession.SessionDate,
					Topic:         a.ClassSession.Topic,
					Status:        a.Status,
					Score:         a.Score,
					Notes:         a.Notes,
				})
			}
		}

		// Reverse recent so newest session appears first
		for i, j := 0, len(recent)-1; i < j; i, j = i+1, j-1 {
			recent[i], recent[j] = recent[j], recent[i]
		}
		if len(recent) > 6 {
			recent = recent[:6]
		}

		used := present + absent
		remaining := max(0, enr.SessionsQuota-used)
		var avgScore *int64
		if scoreCount > 0 {
			avg := (scoreSum + scoreCount/2) / scoreCount
			avgScore = &avg
		}

		enrollmentItems = append(enrollmentItems, EnrollmentItem{
			Enrollment:        enr,
			UsedSessions:      used,
			RemainingSessions: remaining,
			PresentCount:      present,
			ExcusedCount:      excused,
			AbsentCount:       absent,
			AverageScore:      avgScore,
			GradedCount:       scoreCount,
			RecentAttendances: recent,
		})
	}

	materials := make([]MaterialItem, 0)
	if len(classIDs) > 0 {
		rawMaterials, err := model.Query[models.LearningMaterial]().
			WhereIn("course_class_id", classIDs).
			OrderByDesc("id").
			Get(r)
		if err != nil {
			return StudentOverview{}, err
		}
		for _, mat := range rawMaterials {
			item := MaterialItem{
				LearningMaterial: mat,
				ClassName:        classNameByID[mat.CourseClassID],
			}
			if mat.FilePath != nil && *mat.FilePath != "" {
				if u, err := disk.URL(r, *mat.FilePath); err == nil {
					item.FileURL = u
				}
			}
			materials = append(materials, item)
		}
	}

	reports, err := model.Query[models.ProgressReport]().
		WhereEq("student_id", student.ID).
		With("course_class", "teacher").
		OrderByDesc("id").
		Get(r)
	if err != nil {
		return StudentOverview{}, err
	}

	invoices, err := model.Query[models.Invoice]().
		WhereEq("student_id", student.ID).
		OrderByDesc("id").
		Get(r)
	if err != nil {
		return StudentOverview{}, err
	}

	invoiceItems := make([]InvoiceItem, 0, len(invoices))
	for _, inv := range invoices {
		item := InvoiceItem{Invoice: inv}
		if inv.PaymentProofPath != nil && *inv.PaymentProofPath != "" {
			if url, err := disk.URL(r, *inv.PaymentProofPath); err == nil {
				item.PaymentProofURL = url
			}
		}
		invoiceItems = append(invoiceItems, item)
	}

	return StudentOverview{
		Student:     student,
		Enrollments: enrollmentItems,
		Invoices:    invoiceItems,
		Materials:   materials,
		Reports:     reports,
	}, nil
}
