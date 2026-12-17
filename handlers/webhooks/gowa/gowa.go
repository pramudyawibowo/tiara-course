package gowa

import (
	"context"
	"encoding/json/v2"
	"errors"
	"fmt"
	"io"
	"net/http"
	"strings"

	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/urls"
	"go.laravel.com/web"

	"app/jobs"
	"app/models"
	"app/services"
	"app/whatsapp"
)

type inboundEvent struct {
	Event    string `json:"event"`
	DeviceID string `json:"device_id"`
	From     string `json:"from"`
	PushName string `json:"pushname"`
	Message  *struct {
		ID   string `json:"id"`
		Text string `json:"text"`
	} `json:"message"`
	Payload *struct {
		ID       string `json:"id"`
		ChatID   string `json:"chat_id"`
		From     string `json:"from"`
		FromName string `json:"from_name"`
		IsFromMe bool   `json:"is_from_me"`
		Body     string `json:"body"`
	} `json:"payload"`
	Data *struct {
		Info struct {
			ID        string `json:"id"`
			RemoteJID string `json:"remote_jid"`
			FromMe    bool   `json:"from_me"`
			PushName  string `json:"push_name"`
		} `json:"info"`
		Message struct {
			Conversation        string `json:"conversation"`
			ExtendedTextMessage *struct {
				Text string `json:"text"`
			} `json:"extendedTextMessage"`
		} `json:"message"`
	} `json:"data"`
}

type parsedMessage struct {
	ID         string
	SenderJID  string
	SenderName string
	Text       string
	FromMe     bool
	Event      string
}

func Store(r *web.Request) *web.Response {
	rawBody, err := io.ReadAll(r.Body)
	if err != nil {
		return web.Abort(http.StatusBadRequest)
	}

	client := services.From(r).WhatsApp
	signature := r.Header.Get("X-Hub-Signature-256")
	if !client.VerifyWebhookSignature(rawBody, signature) {
		return web.JSON(map[string]string{"error": "invalid webhook signature"}).WithStatus(http.StatusUnauthorized)
	}

	var evt inboundEvent
	if err := json.Unmarshal(rawBody, &evt); err != nil {
		return web.JSON(map[string]string{"error": "invalid json payload"}).WithStatus(http.StatusBadRequest)
	}

	msg := extractMessage(evt)
	if msg.Event != "" && msg.Event != "message" {
		return web.JSON(map[string]any{"status": "ignored", "reason": "non-message event"})
	}
	if msg.FromMe {
		return web.JSON(map[string]any{"status": "ignored", "reason": "self message"})
	}
	if strings.Contains(msg.SenderJID, "@g.us") || strings.Contains(msg.SenderJID, "status@broadcast") {
		return web.JSON(map[string]any{"status": "ignored", "reason": "group or broadcast"})
	}

	senderPhone, ok := whatsapp.ExtractPhoneFromJID(msg.SenderJID)
	text := strings.TrimSpace(msg.Text)
	if !ok || text == "" {
		return web.JSON(map[string]any{"status": "ignored", "reason": "empty sender or body"})
	}

	var namePtr *string
	if msg.SenderName != "" {
		namePtr = &msg.SenderName
	}
	var providerIDPtr *string
	if msg.ID != "" {
		providerIDPtr = &msg.ID
	}

	inboundLog := models.WhatsappLog{
		Direction:         models.WhatsAppDirectionInbound,
		Phone:             senderPhone,
		RecipientName:     namePtr,
		EventType:         "bot_inbound",
		Message:           text,
		Status:            models.WhatsAppStatusReceived,
		ProviderMessageID: providerIDPtr,
	}
	_ = model.Create(r, &inboundLog)

	user := findUserByPhone(r, senderPhone)
	reply := buildBotReply(r, user, msg.SenderName, text)
	if reply == "" {
		return web.JSON(map[string]any{"status": "ok", "replied": false})
	}

	recipientName := msg.SenderName
	if user != nil {
		recipientName = user.Name
	}
	if err := jobs.QueueWhatsApp(r, senderPhone, recipientName, "bot_reply", reply, msg.ID); err != nil {
		return web.Fail(err)
	}

	return web.JSON(map[string]any{
		"status":  "ok",
		"replied": true,
	})
}

func extractMessage(evt inboundEvent) parsedMessage {
	out := parsedMessage{Event: strings.ToLower(strings.TrimSpace(evt.Event))}

	if evt.Payload != nil {
		out.ID = evt.Payload.ID
		out.SenderJID = evt.Payload.From
		if out.SenderJID == "" {
			out.SenderJID = evt.Payload.ChatID
		}
		out.SenderName = strings.TrimSpace(evt.Payload.FromName)
		out.Text = evt.Payload.Body
		out.FromMe = evt.Payload.IsFromMe
		return out
	}

	if evt.Data != nil {
		out.ID = evt.Data.Info.ID
		out.SenderJID = evt.Data.Info.RemoteJID
		out.SenderName = strings.TrimSpace(evt.Data.Info.PushName)
		out.FromMe = evt.Data.Info.FromMe
		out.Text = evt.Data.Message.Conversation
		if out.Text == "" && evt.Data.Message.ExtendedTextMessage != nil {
			out.Text = evt.Data.Message.ExtendedTextMessage.Text
		}
		return out
	}

	out.SenderJID = evt.From
	out.SenderName = strings.TrimSpace(evt.PushName)
	if evt.Message != nil {
		out.ID = evt.Message.ID
		out.Text = evt.Message.Text
	}
	return out
}

func findUserByPhone(ctx context.Context, normalizedPhone string) *models.User {
	users, err := model.Query[models.User]().
		WhereNotNull("phone").
		OrderBy("id").
		Get(ctx)
	if err != nil {
		return nil
	}

	for _, u := range users {
		if u.Phone == nil {
			continue
		}
		if candidate, ok := whatsapp.NormalizePhone(*u.Phone); ok && candidate == normalizedPhone {
			found := u
			return &found
		}
	}
	return nil
}

func buildBotReply(ctx context.Context, user *models.User, pushName, rawText string) string {
	cleaned := strings.TrimSpace(rawText)
	cleaned = strings.TrimLeft(cleaned, "/!")
	fields := strings.Fields(cleaned)
	if len(fields) == 0 {
		return ""
	}

	cmd := strings.ToLower(fields[0])
	arg := ""
	if len(fields) > 1 {
		arg = strings.TrimSpace(strings.Join(fields[1:], " "))
	}

	switch cmd {
	case "menu", "help", "bantuan", "halo", "hai", "hi", "hello", "start", "assalamualaikum", "p":
		return renderMenu(ctx, user, pushName)
	case "program", "paket", "biaya", "harga":
		return renderPrograms(ctx)
	case "daftar", "registrasi", "register":
		return fmt.Sprintf(
			"*Pendaftaran Tiara Course*\n\n"+
				"• Formulir Daftar Online:\n%s\n\n"+
				"• Placement Test Gratis (±3 menit):\n%s\n\n"+
				"Murid yang didaftarkan bersama Wali Murid boleh mengosongkan nomor WA murid—seluruh info akan dikirim ke WA Wali.",
			urls.To(ctx, "/register"),
			urls.To(ctx, "/placement-test"),
		)
	case "status":
		return renderRegistrationStatus(ctx, arg)
	case "jadwal", "kelas", "link":
		return renderSchedule(ctx, user)
	case "tagihan", "bayar", "invoice", "pembayaran":
		return renderInvoices(ctx, user)
	case "nilai", "rapor", "progres", "progress":
		return renderGrades(ctx, user)
	default:
		return fmt.Sprintf(
			"Halo%s! Pesan Anda kami terima di *Bot WhatsApp Tiara Course*.\n\n"+
				"Ketik *menu* untuk melihat daftar perintah otomatis (cek *program*, *status*, *jadwal*, *tagihan*, atau *nilai*).",
			greetingSuffix(user, pushName),
		)
	}
}

func greetingSuffix(user *models.User, pushName string) string {
	if user != nil {
		return " " + user.Name
	}
	if pushName != "" {
		return " " + pushName
	}
	return ""
}

func renderMenu(ctx context.Context, user *models.User, pushName string) string {
	var b strings.Builder
	fmt.Fprintf(&b, "*Bot WhatsApp Tiara Course*\nHalo%s!\n\n", greetingSuffix(user, pushName))

	if user != nil {
		roleLabel := map[string]string{
			models.RoleAdmin:    "Admin",
			models.RoleTeacher:  "Guru",
			models.RoleStudent:  "Murid",
			models.RoleGuardian: "Wali Murid",
		}[user.Role]
		fmt.Fprintf(&b, "Akun terdeteksi: *%s* (%s)\n\n", user.Name, roleLabel)
		b.WriteString("Perintah yang tersedia:\n")
		b.WriteString("• *jadwal* — Lihat jadwal kelas, link Zoom/GMeet & sisa sesi\n")
		if user.IsStudent() || user.IsGuardian() {
			b.WriteString("• *tagihan* — Cek tagihan aktif & info rekening/QRIS\n")
			b.WriteString("• *nilai* — Cek nilai sesi, nilai akhir & rapor terbaru\n")
		}
		b.WriteString("• *program* — Lihat daftar program & biaya paket\n")
		b.WriteString("• *status <KODE>* — Cek status pendaftaran (contoh: status TC-2026-0001)\n")
		fmt.Fprintf(&b, "\nPortal Web: %s", urls.To(ctx, "/login"))
		return b.String()
	}

	b.WriteString("Perintah yang tersedia:\n")
	b.WriteString("• *program* — Daftar program bahasa Inggris & biaya paket\n")
	b.WriteString("• *daftar* — Link pendaftaran online & placement test gratis\n")
	b.WriteString("• *status <KODE>* — Lacak status pendaftaran (contoh: status TC-2026-0001)\n\n")
	b.WriteString("Sudah terdaftar sebagai Murid/Wali/Guru? Pastikan nomor WhatsApp Anda tersimpan di Pengaturan Akun agar perintah *jadwal*, *tagihan*, dan *nilai* aktif otomatis.")
	return b.String()
}

func renderPrograms(ctx context.Context) string {
	programs, err := model.Query[models.Program]().
		WhereEq("is_active", true).
		OrderBy("id").
		Get(ctx)
	if err != nil || len(programs) == 0 {
		return "Saat ini belum ada program aktif yang tersedia. Kunjungi " + urls.To(ctx, "/")
	}

	var b strings.Builder
	b.WriteString("*Program Aktif Tiara Course*\n\n")
	for i, p := range programs {
		fmt.Fprintf(&b, "%d. *%s* (%s)\n   %dx pertemuan • *%s*\n", i+1, p.Name, p.Level, p.SessionsCount, jobs.FormatIDR(p.Fee))
	}
	fmt.Fprintf(&b, "\nDaftar online: %s\nTes level gratis: %s", urls.To(ctx, "/register"), urls.To(ctx, "/placement-test"))
	return b.String()
}

func renderRegistrationStatus(ctx context.Context, rawCode string) string {
	code := strings.ToUpper(strings.TrimSpace(rawCode))
	if code == "" {
		return "Silakan sertakan kode pendaftaran Anda.\nContoh: *status TC-2026-0001*"
	}

	reg, err := model.Query[models.Registration]().
		WhereEq("registration_code", code).
		With("program", "course_class").
		First(ctx)
	var notFound *db.NotFoundError
	if errors.As(err, &notFound) {
		return fmt.Sprintf("Kode pendaftaran *%s* tidak ditemukan. Pastikan kode sudah benar.", code)
	}
	if err != nil {
		return "Maaf, terjadi gangguan saat memeriksa status pendaftaran. Coba lagi sebentar."
	}

	statusLabel := map[string]string{
		models.RegistrationPending:  "Menunggu Verifikasi Admin",
		models.RegistrationApproved: "Disetujui (Akun Portal Aktif)",
		models.RegistrationRejected: "Ditolak",
	}[reg.Status]

	programName := "-"
	if reg.Program != nil {
		programName = reg.Program.Name
	}
	classInfo := "Menunggu penempatan Admin"
	if reg.CourseClass != nil {
		classInfo = fmt.Sprintf("%s (%s • %s)", reg.CourseClass.Name, reg.CourseClass.ScheduleDays, reg.CourseClass.ScheduleTime)
	}

	return fmt.Sprintf(
		"*Status Pendaftaran %s*\n\n"+
			"• Nama Murid: %s\n"+
			"• Program: %s\n"+
			"• Kelas: %s\n"+
			"• Status: *%s*\n\n"+
			"Detail: %s",
		reg.RegistrationCode, reg.StudentName, programName, classInfo, statusLabel,
		urls.To(ctx, "/register/status?code="+reg.RegistrationCode),
	)
}

func renderSchedule(ctx context.Context, user *models.User) string {
	if user == nil {
		return "Nomor WhatsApp Anda belum terhubung ke akun Tiara Course. Silakan simpan nomor WA di halaman Pengaturan Akun setelah login di " + urls.To(ctx, "/login")
	}

	if user.IsTeacher() || user.IsAdmin() {
		q := model.Query[models.CourseClass]().WhereEq("is_active", true).OrderBy("id")
		if user.IsTeacher() {
			q = q.WhereEq("teacher_id", user.ID)
		}
		classes, err := q.Get(ctx)
		if err != nil || len(classes) == 0 {
			return "Belum ada jadwal kelas aktif yang tercatat."
		}
		var b strings.Builder
		b.WriteString("*Jadwal Kelas Aktif*\n\n")
		for i, cls := range classes {
			link := "-"
			if cls.MeetingLink != nil && *cls.MeetingLink != "" {
				link = *cls.MeetingLink
			}
			fmt.Fprintf(&b, "%d. *%s*\n   %s • %s (%s)\n   Link: %s\n", i+1, cls.Name, cls.ScheduleDays, cls.ScheduleTime, cls.MeetingPlatform, link)
		}
		return b.String()
	}

	students := resolveStudentsForUser(ctx, user)
	if len(students) == 0 {
		return "Belum ada data murid yang terhubung dengan akun ini."
	}

	var b strings.Builder
	b.WriteString("*Jadwal Kelas & Kuota Pertemuan*\n")
	foundAny := false
	for _, s := range students {
		enrollments, err := model.Query[models.Enrollment]().
			WhereEq("student_id", s.ID).
			WhereEq("status", models.EnrollmentActive).
			With("course_class", "attendances").
			OrderByDesc("id").
			Get(ctx)
		if err != nil || len(enrollments) == 0 {
			continue
		}
		foundAny = true
		fmt.Fprintf(&b, "\n*Murid: %s*\n", s.Name)
		for _, enr := range enrollments {
			if enr.CourseClass == nil {
				continue
			}
			var used int64
			for _, a := range enr.Attendances {
				if a.Status == models.AttendancePresent || a.Status == models.AttendanceAbsent {
					used++
				}
			}
			remaining := max(0, enr.SessionsQuota-used)
			link := "Belum tersedia"
			if enr.CourseClass.MeetingLink != nil && *enr.CourseClass.MeetingLink != "" {
				link = *enr.CourseClass.MeetingLink
			}
			fmt.Fprintf(
				&b,
				"• *%s*\n  Jadwal: %s • %s\n  Pengajar: %s (%s)\n  Sisa Kuota: *%d/%d sesi*\n  Link: %s\n",
				enr.CourseClass.Name, enr.CourseClass.ScheduleDays, enr.CourseClass.ScheduleTime,
				enr.CourseClass.InstructorName, enr.CourseClass.MeetingPlatform,
				remaining, enr.SessionsQuota, link,
			)
		}
	}

	if !foundAny {
		return "Belum ada kelas aktif saat ini. Cek portal di " + urls.To(ctx, "/dashboard")
	}
	return b.String()
}

func renderInvoices(ctx context.Context, user *models.User) string {
	if user == nil {
		return "Nomor WhatsApp Anda belum terhubung ke akun Tiara Course. Silakan login di " + urls.To(ctx, "/login")
	}
	if !user.IsStudent() && !user.IsGuardian() {
		return "Untuk mengelola seluruh tagihan, silakan buka panel Admin: " + urls.To(ctx, "/admin/invoices")
	}

	students := resolveStudentsForUser(ctx, user)
	var b strings.Builder
	b.WriteString("*Ringkasan Tagihan Tiara Course*\n")
	hasUnpaid := false
	hasAny := false

	for _, s := range students {
		invoices, err := model.Query[models.Invoice]().
			WhereEq("student_id", s.ID).
			OrderByDesc("id").
			Limit(5).
			Get(ctx)
		if err != nil || len(invoices) == 0 {
			continue
		}
		hasAny = true
		fmt.Fprintf(&b, "\n*Murid: %s*\n", s.Name)
		for _, inv := range invoices {
			statusLabel := map[string]string{
				models.InvoiceUnpaid:              "Belum Bayar",
				models.InvoicePendingVerification: "Menunggu Verifikasi",
				models.InvoicePaid:                "Lunas",
				models.InvoiceRejected:            "Ditolak (Unggah Ulang)",
			}[inv.Status]
			if inv.Status == models.InvoiceUnpaid || inv.Status == models.InvoiceRejected {
				hasUnpaid = true
			}
			due := "-"
			if inv.DueDate != nil && *inv.DueDate != "" {
				due = *inv.DueDate
			}
			fmt.Fprintf(&b, "• *%s* — %s\n  %s | Jatuh tempo: %s | Status: *%s*\n", inv.InvoiceNumber, jobs.FormatIDR(inv.Amount), inv.Title, due, statusLabel)
		}
	}

	if !hasAny {
		return "Belum ada tagihan tercatat untuk akun Anda."
	}

	if hasUnpaid {
		methods, err := model.Query[models.PaymentMethod]().
			WhereEq("is_active", true).
			OrderBy("sort_order").
			OrderBy("id").
			Get(ctx)
		if err == nil && len(methods) > 0 {
			b.WriteString("\n*Metode Pembayaran:*\n")
			for _, m := range methods {
				fmt.Fprintf(&b, "• %s: *%s* a.n. %s\n", m.BankName, m.AccountNumber, m.AccountName)
			}
		}
	}
	fmt.Fprintf(&b, "\nUnggah bukti bayar / cetak kuitansi:\n%s", urls.To(ctx, "/dashboard"))
	return b.String()
}

func renderGrades(ctx context.Context, user *models.User) string {
	if user == nil {
		return "Nomor WhatsApp Anda belum terhubung ke akun Tiara Course. Silakan login di " + urls.To(ctx, "/login")
	}
	if !user.IsStudent() && !user.IsGuardian() {
		return "Untuk melihat dan mengisi nilai siswa, buka Portal Guru: " + urls.To(ctx, "/teacher")
	}

	students := resolveStudentsForUser(ctx, user)
	var b strings.Builder
	b.WriteString("*Ringkasan Nilai & Rapor*\n")
	found := false

	for _, s := range students {
		enrollments, err := model.Query[models.Enrollment]().
			WhereEq("student_id", s.ID).
			With("course_class", "attendances").
			OrderByDesc("id").
			Get(ctx)
		if err != nil || len(enrollments) == 0 {
			continue
		}
		found = true
		fmt.Fprintf(&b, "\n*Murid: %s*\n", s.Name)
		for _, enr := range enrollments {
			className := "Kelas"
			if enr.CourseClass != nil {
				className = enr.CourseClass.Name
			}
			var sum, cnt int64
			for _, a := range enr.Attendances {
				if a.Score != nil {
					sum += *a.Score
					cnt++
				}
			}
			avgText := "Belum ada nilai sesi"
			if cnt > 0 {
				avg := (sum + cnt/2) / cnt
				avgText = fmt.Sprintf("Rata-rata sesi: *%d/100* (%d sesi dinilai)", avg, cnt)
			}
			finalText := "Nilai akhir paket: Belum terbit"
			if enr.FinalScore != nil {
				grade := ""
				if enr.FinalGrade != nil && *enr.FinalGrade != "" {
					grade = " (" + *enr.FinalGrade + ")"
				}
				finalText = fmt.Sprintf("Nilai akhir paket: *%d/100*%s", *enr.FinalScore, grade)
			}
			fmt.Fprintf(&b, "• *%s*\n  %s\n  %s\n", className, avgText, finalText)
		}

		latestReport, err := model.Query[models.ProgressReport]().
			WhereEq("student_id", s.ID).
			OrderByDesc("id").
			First(ctx)
		if err == nil {
			fmt.Fprintf(
				&b,
				"  Rapor terbaru (*%s*): Speaking %d/5, Listening %d/5, Grammar %d/5, Vocab %d/5\n",
				latestReport.Title, latestReport.SpeakingScore, latestReport.ListeningScore,
				latestReport.GrammarScore, latestReport.VocabularyScore,
			)
		}
	}

	if !found {
		return "Belum ada data nilai atau rapor yang tercatat."
	}
	fmt.Fprintf(&b, "\nDetail lengkap di portal: %s", urls.To(ctx, "/dashboard"))
	return b.String()
}

func resolveStudentsForUser(ctx context.Context, user *models.User) []models.User {
	if user.IsGuardian() {
		children, err := model.Query[models.User]().
			WhereEq("guardian_id", user.ID).
			OrderBy("id").
			Get(ctx)
		if err != nil {
			return nil
		}
		return children
	}
	return []models.User{*user}
}
