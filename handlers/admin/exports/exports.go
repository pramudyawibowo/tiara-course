package exports

import (
	"encoding/csv"
	"fmt"
	"strconv"
	"strings"

	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

func Registrations(r *web.Request) *web.Response {
	items, err := model.Query[models.Registration]().
		With("program", "course_class").
		OrderByDesc("id").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	var buf strings.Builder
	w := csv.NewWriter(&buf)
	_ = w.Write([]string{
		"Kode", "Tanggal", "Nama Murid", "Email", "No WA Murid", "Level",
		"Skor Placement", "Program", "Kelas", "Wali", "Email Wali", "No WA Wali", "Status",
	})

	for _, reg := range items {
		programName := ""
		if reg.Program != nil {
			programName = reg.Program.Name
		}
		className := ""
		if reg.CourseClass != nil {
			className = reg.CourseClass.Name
		}
		score := ""
		if reg.PlacementScore != nil {
			score = strconv.FormatInt(*reg.PlacementScore, 10)
		}
		studentPhone := ""
		if reg.StudentPhone != nil {
			studentPhone = *reg.StudentPhone
		}
		guardianName := ""
		if reg.GuardianName != nil {
			guardianName = *reg.GuardianName
		}
		guardianEmail := ""
		if reg.GuardianEmail != nil {
			guardianEmail = *reg.GuardianEmail
		}
		guardianPhone := ""
		if reg.GuardianPhone != nil {
			guardianPhone = *reg.GuardianPhone
		}

		_ = w.Write([]string{
			reg.RegistrationCode,
			reg.CreatedAt.Format("2006-01-02"),
			reg.StudentName,
			reg.StudentEmail,
			studentPhone,
			reg.EnglishLevel,
			score,
			programName,
			className,
			guardianName,
			guardianEmail,
			guardianPhone,
			reg.Status,
		})
	}
	w.Flush()

	return web.Attachment("pendaftaran-tiara-course.csv", strings.NewReader(buf.String()))
}

func Invoices(r *web.Request) *web.Response {
	items, err := model.Query[models.Invoice]().
		With("student").
		OrderByDesc("id").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	var buf strings.Builder
	w := csv.NewWriter(&buf)
	_ = w.Write([]string{
		"No Tagihan", "Tanggal Terbit", "Murid", "Email", "Keterangan",
		"Nominal", "Tambahan Sesi", "Jatuh Tempo", "Status", "Catatan Bayar",
	})

	for _, inv := range items {
		studentName := ""
		studentEmail := ""
		if inv.Student != nil {
			studentName = inv.Student.Name
			studentEmail = inv.Student.Email
		}
		dueDate := ""
		if inv.DueDate != nil {
			dueDate = *inv.DueDate
		}
		notes := ""
		if inv.PaymentNotes != nil {
			notes = *inv.PaymentNotes
		}

		_ = w.Write([]string{
			inv.InvoiceNumber,
			inv.CreatedAt.Format("2006-01-02"),
			studentName,
			studentEmail,
			inv.Title,
			strconv.FormatInt(inv.Amount, 10),
			fmt.Sprintf("%d", inv.SessionsAdded),
			dueDate,
			inv.Status,
			notes,
		})
	}
	w.Flush()

	return web.Attachment("tagihan-tiara-course.csv", strings.NewReader(buf.String()))
}

func Students(r *web.Request) *web.Response {
	enrollments, err := model.Query[models.Enrollment]().
		WhereEq("status", models.EnrollmentActive).
		With("student", "course_class.program", "attendances").
		OrderByDesc("id").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	var buf strings.Builder
	w := csv.NewWriter(&buf)
	_ = w.Write([]string{
		"Nama Murid", "Email", "No HP", "Program", "Kelas",
		"Pengajar", "Sesi Terpakai", "Kuota Sesi", "Sisa Sesi", "Tanggal Masuk",
	})

	for _, enr := range enrollments {
		name, email, phone := "", "", ""
		if enr.Student != nil {
			name = enr.Student.Name
			email = enr.Student.Email
			if enr.Student.Phone != nil {
				phone = *enr.Student.Phone
			}
		}
		programName, className, teacherName := "", "", ""
		if enr.CourseClass != nil {
			className = enr.CourseClass.Name
			teacherName = enr.CourseClass.InstructorName
			if enr.CourseClass.Program != nil {
				programName = enr.CourseClass.Program.Name
			}
		}
		var used int64
		for _, a := range enr.Attendances {
			if a.Status == models.AttendancePresent || a.Status == models.AttendanceAbsent {
				used++
			}
		}
		remaining := max(0, enr.SessionsQuota-used)

		_ = w.Write([]string{
			name,
			email,
			phone,
			programName,
			className,
			teacherName,
			strconv.FormatInt(used, 10),
			strconv.FormatInt(enr.SessionsQuota, 10),
			strconv.FormatInt(remaining, 10),
			enr.EnrolledAt.Format("2006-01-02"),
		})
	}
	w.Flush()

	return web.Attachment("murid-aktif-tiara-course.csv", strings.NewReader(buf.String()))
}
