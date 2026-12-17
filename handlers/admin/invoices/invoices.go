package invoices

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"errors"
	"fmt"
	"strings"
	"time"

	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/mail"
	"go.laravel.com/model"
	"go.laravel.com/storage"
	"go.laravel.com/urls"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/jobs"
	"app/mails"
	"app/models"
)

var errInvoiceNotPending = errors.New("invoice is not pending verification")

type InvoiceItem struct {
	models.Invoice
	PaymentProofURL string `json:"payment_proof_url,omitempty"`
}

type PaymentMethodItem struct {
	models.PaymentMethod
	QrisImageURL string `json:"qris_image_url,omitempty"`
}

type StudentOption struct {
	ID          int64               `json:"id"`
	Name        string              `json:"name"`
	Email       string              `json:"email"`
	Enrollments []models.Enrollment `json:"enrollments"`
}

type StoreInvoiceForm struct {
	StudentID     int64   `json:"student_id"`
	EnrollmentID  *int64  `json:"enrollment_id"`
	Title         string  `json:"title"`
	Amount        int64   `json:"amount"`
	DueDate       *string `json:"due_date"`
	SessionsAdded int64   `json:"sessions_added"`
}

func (f *StoreInvoiceForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.StudentID,
			rule.Required,
			rule.Func(func(ctx context.Context, field validation.Field) error {
				exists, err := model.Query[models.User]().
					WhereEq("id", f.StudentID).
					WhereEq("role", models.RoleStudent).
					Exists(ctx)
				if err != nil {
					return err
				}
				if !exists {
					return field.Fail("Murid yang dipilih tidak ditemukan.")
				}
				return nil
			}),
		),
		rule.Field(&f.EnrollmentID,
			rule.Func(func(ctx context.Context, field validation.Field) error {
				if f.EnrollmentID == nil {
					return nil
				}
				exists, err := model.Query[models.Enrollment]().
					WhereEq("id", *f.EnrollmentID).
					WhereEq("student_id", f.StudentID).
					Exists(ctx)
				if err != nil {
					return err
				}
				if !exists {
					return field.Fail("Kelas murid yang dipilih tidak sesuai.")
				}
				return nil
			}),
		),
		rule.Field(&f.Title, rule.Required, rule.Max(200)),
		rule.Field(&f.Amount, rule.Min(1000)),
		rule.Field(&f.SessionsAdded, rule.Min(0), rule.Max(500)),
		rule.Field(&f.DueDate,
			rule.Func(func(_ context.Context, field validation.Field) error {
				raw := field.String()
				if raw == "" {
					return nil
				}
				if _, err := time.Parse(time.DateOnly, raw); err != nil {
					return field.Fail("Format tanggal jatuh tempo harus YYYY-MM-DD.")
				}
				return nil
			}),
		),
	)
}

func Index(r *web.Request) *web.Response {
	invoices, err := model.Query[models.Invoice]().
		With("student", "enrollment.course_class").
		OrderByDesc("id").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	disk := storage.Use("public")
	items := make([]InvoiceItem, 0, len(invoices))
	now := date.Now(r)
	monthStart := date.FirstOfMonth(now)
	var monthlyRevenue int64

	for _, inv := range invoices {
		item := InvoiceItem{Invoice: inv}
		if inv.PaymentProofPath != nil && *inv.PaymentProofPath != "" {
			if u, err := disk.URL(r, *inv.PaymentProofPath); err == nil {
				item.PaymentProofURL = u
			}
		}
		if inv.Status == models.InvoicePaid && inv.VerifiedAt != nil && !inv.VerifiedAt.Before(monthStart) {
			monthlyRevenue += inv.Amount
		}
		items = append(items, item)
	}

	methods, err := model.Query[models.PaymentMethod]().
		OrderBy("sort_order").
		OrderBy("id").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	methodItems := make([]PaymentMethodItem, 0, len(methods))
	for _, m := range methods {
		item := PaymentMethodItem{PaymentMethod: m}
		if m.QrisImagePath != nil && *m.QrisImagePath != "" {
			if u, err := disk.URL(r, *m.QrisImagePath); err == nil {
				item.QrisImageURL = u
			}
		}
		methodItems = append(methodItems, item)
	}

	students, err := model.Query[models.User]().
		WhereEq("role", models.RoleStudent).
		OrderBy("name").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	allEnrollments, err := model.Query[models.Enrollment]().
		WhereEq("status", models.EnrollmentActive).
		With("course_class.program").
		OrderByDesc("id").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	enrByStudent := make(map[int64][]models.Enrollment)
	for _, enr := range allEnrollments {
		enrByStudent[enr.StudentID] = append(enrByStudent[enr.StudentID], enr)
	}

	studentOpts := make([]StudentOption, 0, len(students))
	for _, s := range students {
		studentOpts = append(studentOpts, StudentOption{
			ID:          s.ID,
			Name:        s.Name,
			Email:       s.Email,
			Enrollments: enrByStudent[s.ID],
		})
	}

	return inertia.Render("Admin/Invoices/Index", inertia.Props{
		"invoices":       items,
		"paymentMethods": methodItems,
		"students":       studentOpts,
		"monthlyRevenue": monthlyRevenue,
	})
}

func Store(r *web.Request) *web.Response {
	form, err := r.Validate[StoreInvoiceForm]()
	if err != nil {
		return web.Fail(err)
	}

	now := date.Now(r)
	invNumber, err := generateManualInvoiceNumber(r, now)
	if err != nil {
		return web.Fail(err)
	}

	dueDate := form.DueDate
	if dueDate == nil || *dueDate == "" {
		d := now.AddDate(0, 0, 7).Format(time.DateOnly)
		dueDate = &d
	}

	invoice := models.Invoice{
		InvoiceNumber: invNumber,
		StudentID:     form.StudentID,
		EnrollmentID:  form.EnrollmentID,
		SessionsAdded: form.SessionsAdded,
		Title:         form.Title,
		Amount:        form.Amount,
		DueDate:       dueDate,
		Status:        models.InvoiceUnpaid,
	}
	if err := model.Create(r, &invoice); err != nil {
		return web.Fail(err)
	}

	dueText := "Segera"
	if invoice.DueDate != nil && *invoice.DueDate != "" {
		dueText = *invoice.DueDate
	}
	portalURL := urls.To(r, "/dashboard")
	waMsg := fmt.Sprintf(
		"*Tiara Course — Tagihan Baru*\n\n"+
			"Tagihan baru telah diterbitkan:\n"+
			"• No. Tagihan: *%s*\n"+
			"• Keterangan: %s\n"+
			"• Nominal: *%s*\n"+
			"• Jatuh Tempo: %s\n\n"+
			"Silakan lakukan pembayaran dan unggah bukti transfer melalui portal:\n%s",
		invoice.InvoiceNumber, invoice.Title, jobs.FormatIDR(invoice.Amount), dueText, portalURL,
	)
	jobs.QueueStudentWhatsApp(r, invoice.StudentID, "invoice_created", waMsg, waMsg)

	inertia.Flash(r, "toast", "Tagihan "+invoice.InvoiceNumber+" berhasil diterbitkan.")
	return web.Back()
}

func Verify(r *web.Request) *web.Response {
	routeInv, err := model.FromRoute[models.Invoice](r, "invoice")
	if err != nil {
		return web.Fail(err)
	}

	var (
		invNumber     string
		invTitle      string
		invAmount     int64
		sessionsAdded int64
		studentID     int64
	)

	err = db.Transaction(r, func(ctx context.Context) error {
		invoice, err := model.Query[models.Invoice]().
			WhereEq("id", routeInv.ID).
			LockForUpdate().
			First(ctx)
		if err != nil {
			return err
		}

		if invoice.Status != models.InvoicePendingVerification {
			return errInvoiceNotPending
		}

		now := date.Now(ctx)
		invoice.Status = models.InvoicePaid
		invoice.VerifiedAt = &now
		if invoice.PaidAt == nil {
			invoice.PaidAt = &now
		}

		if err := model.Save(ctx, &invoice); err != nil {
			return err
		}

		if invoice.EnrollmentID != nil && invoice.SessionsAdded > 0 {
			enr, err := model.Query[models.Enrollment]().
				WhereEq("id", *invoice.EnrollmentID).
				LockForUpdate().
				First(ctx)
			if err == nil {
				enr.SessionsQuota += invoice.SessionsAdded
				if err := model.Save(ctx, &enr); err != nil {
					return err
				}
			}
		}

		invNumber = invoice.InvoiceNumber
		invTitle = invoice.Title
		invAmount = invoice.Amount
		sessionsAdded = invoice.SessionsAdded
		studentID = invoice.StudentID
		return nil
	})
	if errors.Is(err, errInvoiceNotPending) {
		inertia.Flash(r, "error", "Hanya tagihan berstatus Menunggu Verifikasi yang dapat diverifikasi.")
		return web.Back()
	}
	if err != nil {
		return web.Fail(err)
	}

	notifyPaymentStatus(r, studentID, invNumber, invTitle, invAmount, sessionsAdded, true)

	if sessionsAdded > 0 {
		inertia.Flash(r, "toast", fmt.Sprintf("Pembayaran %s diverifikasi (Lunas) & +%d sesi ditambahkan ke kuota murid.", invNumber, sessionsAdded))
	} else {
		inertia.Flash(r, "toast", "Pembayaran "+invNumber+" berhasil diverifikasi (Lunas).")
	}
	return web.Back()
}

func Reject(r *web.Request) *web.Response {
	routeInv, err := model.FromRoute[models.Invoice](r, "invoice")
	if err != nil {
		return web.Fail(err)
	}

	var (
		invNumber string
		invTitle  string
		invAmount int64
		studentID int64
	)

	err = db.Transaction(r, func(ctx context.Context) error {
		invoice, err := model.Query[models.Invoice]().
			WhereEq("id", routeInv.ID).
			LockForUpdate().
			First(ctx)
		if err != nil {
			return err
		}

		if invoice.Status != models.InvoicePendingVerification {
			return errInvoiceNotPending
		}

		invoice.Status = models.InvoiceRejected
		invoice.VerifiedAt = nil

		if err := model.Save(ctx, &invoice); err != nil {
			return err
		}

		invNumber = invoice.InvoiceNumber
		invTitle = invoice.Title
		invAmount = invoice.Amount
		studentID = invoice.StudentID
		return nil
	})
	if errors.Is(err, errInvoiceNotPending) {
		inertia.Flash(r, "error", "Hanya tagihan berstatus Menunggu Verifikasi yang dapat ditolak.")
		return web.Back()
	}
	if err != nil {
		return web.Fail(err)
	}

	notifyPaymentStatus(r, studentID, invNumber, invTitle, invAmount, 0, false)

	inertia.Flash(r, "toast", "Bukti pembayaran "+invNumber+" ditolak. Murid/wali dapat mengunggah ulang bukti baru.")
	return web.Back()
}

func notifyPaymentStatus(r *web.Request, studentID int64, invNumber, title string, amount, sessionsAdded int64, approved bool) {
	student, err := model.Query[models.User]().WhereEq("id", studentID).First(r)
	if err != nil {
		return
	}

	amountFmt := jobs.FormatIDR(amount)
	msg := mails.PaymentStatusMail{
		RecipientName:   student.Name,
		InvoiceNumber:   invNumber,
		InvoiceTitle:    title,
		AmountFormatted: amountFmt,
		Approved:        approved,
	}
	_ = mail.To(student.MailAddress()).Queue(r, msg)

	if student.GuardianID != nil {
		guardian, err := model.Query[models.User]().WhereEq("id", *student.GuardianID).First(r)
		if err == nil {
			guardianMsg := msg
			guardianMsg.RecipientName = guardian.Name
			_ = mail.To(guardian.MailAddress()).Queue(r, guardianMsg)
		}
	}

	portalURL := urls.To(r, "/dashboard")
	if approved {
		extra := ""
		if sessionsAdded > 0 {
			extra = fmt.Sprintf("\n• Tambahan Kuota: *+%d sesi* sudah aktif", sessionsAdded)
		}
		waMsg := fmt.Sprintf(
			"*Tiara Course — Pembayaran Lunas*\n\n"+
				"Terima kasih! Pembayaran untuk *%s* telah diverifikasi Admin.\n\n"+
				"• No. Tagihan: *%s*\n"+
				"• Keterangan: %s\n"+
				"• Nominal: *%s*%s\n\n"+
				"Kuitansi digital dapat diunduh melalui portal:\n%s",
			student.Name, invNumber, title, amountFmt, extra, portalURL,
		)
		jobs.QueueStudentWhatsApp(r, studentID, "invoice_verified", waMsg, waMsg)
		return
	}

	waMsg := fmt.Sprintf(
		"*Tiara Course — Bukti Pembayaran Ditolak*\n\n"+
			"Mohon maaf, bukti pembayaran untuk *%s* (*%s* — %s) belum dapat diverifikasi.\n"+
			"Silakan periksa kembali dan unggah ulang bukti transfer yang jelas di portal:\n%s",
		student.Name, invNumber, amountFmt, portalURL,
	)
	jobs.QueueStudentWhatsApp(r, studentID, "invoice_rejected", waMsg, waMsg)
}

func generateManualInvoiceNumber(ctx context.Context, now time.Time) (string, error) {
	for range 5 {
		buf := make([]byte, 3)
		if _, err := rand.Read(buf); err != nil {
			return "", err
		}
		candidate := fmt.Sprintf("INV-%d-%s", now.Year(), strings.ToUpper(hex.EncodeToString(buf)))
		exists, err := model.Query[models.Invoice]().WhereEq("invoice_number", candidate).Exists(ctx)
		if err != nil {
			return "", err
		}
		if !exists {
			return candidate, nil
		}
	}
	return "", errors.New("failed to generate unique invoice number")
}
