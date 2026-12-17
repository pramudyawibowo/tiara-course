package dashboard

import (
	"go.laravel.com/date"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/storage"
	"go.laravel.com/web"

	"app/models"
)

type InvoiceSummary struct {
	models.Invoice
	PaymentProofURL string `json:"payment_proof_url,omitempty"`
}

type LowQuotaStudent struct {
	EnrollmentID  int64  `json:"enrollment_id"`
	StudentID     int64  `json:"student_id"`
	StudentName   string `json:"student_name"`
	ClassName     string `json:"class_name"`
	UsedSessions  int64  `json:"used_sessions"`
	SessionsQuota int64  `json:"sessions_quota"`
	Remaining     int64  `json:"remaining"`
}

func Show(r *web.Request) *web.Response {
	pendingRegistrations, err := model.Query[models.Registration]().
		WhereEq("status", models.RegistrationPending).
		With("program", "course_class").
		OrderByDesc("id").
		Limit(5).
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	pendingInvoices, err := model.Query[models.Invoice]().
		WhereEq("status", models.InvoicePendingVerification).
		With("student").
		OrderByDesc("id").
		Limit(5).
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	disk := storage.Use("public")
	invoiceItems := make([]InvoiceSummary, 0, len(pendingInvoices))
	for _, inv := range pendingInvoices {
		item := InvoiceSummary{Invoice: inv}
		if inv.PaymentProofPath != nil && *inv.PaymentProofPath != "" {
			if url, err := disk.URL(r, *inv.PaymentProofPath); err == nil {
				item.PaymentProofURL = url
			}
		}
		invoiceItems = append(invoiceItems, item)
	}

	pendingRegCount, err := model.Query[models.Registration]().
		WhereEq("status", models.RegistrationPending).
		Count(r)
	if err != nil {
		return web.Fail(err)
	}

	activeStudentCount, err := model.Query[models.User]().
		WhereEq("role", models.RoleStudent).
		Count(r)
	if err != nil {
		return web.Fail(err)
	}

	activeTeacherCount, err := model.Query[models.User]().
		WhereEq("role", models.RoleTeacher).
		Count(r)
	if err != nil {
		return web.Fail(err)
	}

	activeClassCount, err := model.Query[models.CourseClass]().
		WhereEq("is_active", true).
		Count(r)
	if err != nil {
		return web.Fail(err)
	}

	activeProgramCount, err := model.Query[models.Program]().
		WhereEq("is_active", true).
		Count(r)
	if err != nil {
		return web.Fail(err)
	}

	pendingInvoiceCount, err := model.Query[models.Invoice]().
		WhereEq("status", models.InvoicePendingVerification).
		Count(r)
	if err != nil {
		return web.Fail(err)
	}

	unpaidInvoiceCount, err := model.Query[models.Invoice]().
		WhereEq("status", models.InvoiceUnpaid).
		Count(r)
	if err != nil {
		return web.Fail(err)
	}

	paidInvoices, err := model.Query[models.Invoice]().
		WhereEq("status", models.InvoicePaid).
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	monthStart := date.FirstOfMonth(date.Now(r))
	var monthlyRevenue, totalRevenue int64
	for _, inv := range paidInvoices {
		totalRevenue += inv.Amount
		if inv.VerifiedAt != nil && !inv.VerifiedAt.Before(monthStart) {
			monthlyRevenue += inv.Amount
		}
	}

	activeEnrollments, err := model.Query[models.Enrollment]().
		WhereEq("status", models.EnrollmentActive).
		With("student", "course_class", "attendances").
		OrderBy("id").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	lowQuota := make([]LowQuotaStudent, 0)
	pendingFinalGrades := 0
	for _, enr := range activeEnrollments {
		if enr.Student == nil || enr.CourseClass == nil {
			continue
		}
		var used int64
		for _, a := range enr.Attendances {
			if a.Status == models.AttendancePresent || a.Status == models.AttendanceAbsent {
				used++
			}
		}
		remaining := max(0, enr.SessionsQuota-used)
		if remaining <= 2 {
			lowQuota = append(lowQuota, LowQuotaStudent{
				EnrollmentID:  enr.ID,
				StudentID:     enr.Student.ID,
				StudentName:   enr.Student.Name,
				ClassName:     enr.CourseClass.Name,
				UsedSessions:  used,
				SessionsQuota: enr.SessionsQuota,
				Remaining:     remaining,
			})
		}
		if enr.SessionsQuota > 0 && used >= enr.SessionsQuota && enr.FinalScore == nil {
			pendingFinalGrades++
		}
	}

	allSessions, err := model.Query[models.ClassSession]().With("attendances").Get(r)
	if err != nil {
		return web.Fail(err)
	}
	pendingGradeSessions := 0
	for _, sess := range allSessions {
		for _, a := range sess.Attendances {
			if a.Status == models.AttendancePresent && a.Score == nil {
				pendingGradeSessions++
				break
			}
		}
	}

	return inertia.Render("Admin/Dashboard", inertia.Props{
		"stats": map[string]any{
			"pendingRegistrations": pendingRegCount,
			"activeStudents":       activeStudentCount,
			"activeTeachers":       activeTeacherCount,
			"activeClasses":        activeClassCount,
			"activePrograms":       activeProgramCount,
			"pendingInvoices":      pendingInvoiceCount,
			"unpaidInvoices":       unpaidInvoiceCount,
			"monthlyRevenue":       monthlyRevenue,
			"totalRevenue":         totalRevenue,
			"pendingGradeSessions": pendingGradeSessions,
			"pendingFinalGrades":   pendingFinalGrades,
		},
		"pendingRegistrations": pendingRegistrations,
		"pendingInvoices":      invoiceItems,
		"lowQuotaStudents":     lowQuota,
	})
}
