package mcp

import (
	"context"
	"encoding/json/jsontext"
	"encoding/json/v2"
	"errors"
	"fmt"
	"regexp"
	"slices"
	"strings"

	"go.laravel.com/db"
	"go.laravel.com/model"

	"app/models"
)

var registrationCodePattern = regexp.MustCompile(`^TC-\d{4}-[A-Z0-9]{4,12}$`)

func (s *Server) registerDefaultTools() {
	s.registerTool(Tool{
		Name:        "get_institution_info",
		Title:       "Profil & Kontak Tiara Course",
		Description: "Mengambil profil resmi Tiara Course, metode belajar, platform kelas online, aturan nomor WhatsApp (wajib untuk akun, opsional jika murid memiliki Wali Murid), kontak WhatsApp/email admin, dan tautan pendaftaran serta placement test.",
		SourceLabel: "Profil Tiara Course",
		InputSchema: map[string]any{
			"type":       "object",
			"properties": map[string]any{},
		},
		Handler: s.toolGetInstitutionInfo,
	})

	s.registerTool(Tool{
		Name:        "list_programs",
		Title:       "Daftar Program & Biaya",
		Description: "Mengambil daftar program kursus bahasa Inggris aktif beserta level, deskripsi, biaya dalam Rupiah, jumlah pertemuan paket, tautan daftar, dan ringkasan jadwal kelas aktif (tanpa tautan meeting privat).",
		SourceLabel: "Program & Biaya",
		InputSchema: map[string]any{
			"type": "object",
			"properties": map[string]any{
				"level": map[string]any{
					"type":        "string",
					"description": "Filter opsional berdasarkan level atau usia (misal: Kids, Beginner, Elementary, Intermediate, TOEFL, IELTS).",
				},
				"max_fee": map[string]any{
					"type":        "integer",
					"description": "Filter opsional batas biaya maksimal dalam Rupiah (contoh: 500000).",
				},
				"keyword": map[string]any{
					"type":        "string",
					"description": "Kata kunci opsional untuk mencari nama atau deskripsi program.",
				},
			},
		},
		Handler: s.toolListPrograms,
	})

	s.registerTool(Tool{
		Name:        "list_schedules",
		Title:       "Jadwal Kelas & Sisa Kursi",
		Description: "Mengambil jadwal kelas online aktif (hari, jam, platform Zoom/Google Meet, pengajar, kapasitas, dan sisa kursi tersedia). Tidak pernah menampilkan tautan atau passcode meeting privat.",
		SourceLabel: "Jadwal Kelas",
		InputSchema: map[string]any{
			"type": "object",
			"properties": map[string]any{
				"program_id": map[string]any{
					"type":        "integer",
					"description": "Filter opsional ID program.",
				},
				"day": map[string]any{
					"type":        "string",
					"description": "Filter opsional hari belajar (misal: Senin, Selasa, Rabu, Kamis, Jumat, Sabtu, Minggu).",
				},
				"platform": map[string]any{
					"type":        "string",
					"description": "Filter opsional platform (Zoom atau Google Meet).",
				},
			},
		},
		Handler: s.toolListSchedules,
	})

	s.registerTool(Tool{
		Name:        "search_faqs",
		Title:       "Pencarian FAQ Resmi",
		Description: "Mencari pertanyaan yang sering diajukan (FAQ) seputar sistem paket pertemuan, portal wali murid, placement test, dan teknis kelas online di Tiara Course.",
		SourceLabel: "FAQ Resmi",
		InputSchema: map[string]any{
			"type": "object",
			"properties": map[string]any{
				"query": map[string]any{
					"type":        "string",
					"description": "Kata kunci pencarian opsional. Kosongkan untuk mengambil seluruh FAQ aktif.",
				},
			},
		},
		Handler: s.toolSearchFAQs,
	})

	s.registerTool(Tool{
		Name:        "list_payment_methods",
		Title:       "Metode Pembayaran Resmi",
		Description: "Mengambil metode pembayaran resmi Tiara Course (rekening bank & ketersediaan QRIS) serta alur konfirmasi pembayaran di portal.",
		SourceLabel: "Metode Pembayaran",
		InputSchema: map[string]any{
			"type":       "object",
			"properties": map[string]any{},
		},
		Handler: s.toolListPaymentMethods,
	})

	s.registerTool(Tool{
		Name:        "list_testimonials",
		Title:       "Testimoni Murid & Wali",
		Description: "Mengambil testimoni aktif dan rating kepuasan dari murid maupun wali murid Tiara Course.",
		SourceLabel: "Testimoni",
		InputSchema: map[string]any{
			"type":       "object",
			"properties": map[string]any{},
		},
		Handler: s.toolListTestimonials,
	})

	s.registerTool(Tool{
		Name:        "check_registration_status",
		Title:       "Cek Status Pendaftaran",
		Description: "Mengecek status persetujuan pendaftaran menggunakan kode pendaftaran resmi (format TC-YYYY-XXXX). Nama murid disamarkan dan tidak ada data pribadi (email/nomor telepon) yang dikembalikan.",
		SourceLabel: "Status Pendaftaran",
		InputSchema: map[string]any{
			"type":     "object",
			"required": []string{"registration_code"},
			"properties": map[string]any{
				"registration_code": map[string]any{
					"type":        "string",
					"description": "Kode pendaftaran resmi (contoh: TC-2026-AB12).",
				},
			},
		},
		Handler: s.toolCheckRegistrationStatus,
	})

	s.registerTool(Tool{
		Name:        "recommend_program",
		Title:       "Rekomendasi Program Belajar",
		Description: "Memberikan rekomendasi program Tiara Course terbaik berdasarkan kategori peserta (anak, remaja, dewasa, persiapan TOEFL/IELTS), level, tujuan belajar, atau estimasi anggaran.",
		SourceLabel: "Rekomendasi Program",
		InputSchema: map[string]any{
			"type": "object",
			"properties": map[string]any{
				"audience": map[string]any{
					"type":        "string",
					"description": "Kategori peserta: kids, teen, adult, toefl_ielts, atau general.",
				},
				"level": map[string]any{
					"type":        "string",
					"description": "Level bahasa Inggris saat ini (misal: beginner, elementary, intermediate, advanced).",
				},
				"budget": map[string]any{
					"type":        "integer",
					"description": "Estimasi anggaran maksimal dalam Rupiah (opsional).",
				},
				"goal": map[string]any{
					"type":        "string",
					"description": "Tujuan belajar utama (misal: speaking, ujian sekolah, kerja, IELTS, TOEFL, uji coba).",
				},
			},
		},
		Handler: s.toolRecommendProgram,
	})
}

func (s *Server) registerDefaultResources() {
	s.registerResource(Resource{
		URI:         "tiara://knowledge/overview",
		Name:        "Profil & Informasi Umum Tiara Course",
		Description: "Ringkasan profil Tiara Course, metode belajar, aturan WhatsApp, kontak resmi, dan tautan penting.",
		MimeType:    "application/json",
		Reader: func(ctx context.Context) (string, error) {
			return s.readToolAsJSON(ctx, "get_institution_info")
		},
	})

	s.registerResource(Resource{
		URI:         "tiara://knowledge/programs",
		Name:        "Daftar Program & Jadwal Tiara Course",
		Description: "Daftar program kursus bahasa Inggris aktif, biaya, jumlah pertemuan, dan ketersediaan jadwal kelas.",
		MimeType:    "application/json",
		Reader: func(ctx context.Context) (string, error) {
			return s.readToolAsJSON(ctx, "list_programs")
		},
	})

	s.registerResource(Resource{
		URI:         "tiara://knowledge/faqs",
		Name:        "FAQ Resmi Tiara Course",
		Description: "Daftar lengkap pertanyaan yang sering diajukan beserta jawaban resmi Tiara Course.",
		MimeType:    "application/json",
		Reader: func(ctx context.Context) (string, error) {
			return s.readToolAsJSON(ctx, "search_faqs")
		},
	})

	s.registerResource(Resource{
		URI:         "tiara://knowledge/payment-methods",
		Name:        "Metode Pembayaran Tiara Course",
		Description: "Daftar rekening bank dan QRIS aktif serta panduan pembayaran Tiara Course.",
		MimeType:    "application/json",
		Reader: func(ctx context.Context) (string, error) {
			return s.readToolAsJSON(ctx, "list_payment_methods")
		},
	})

	s.registerResource(Resource{
		URI:         "tiara://knowledge/testimonials",
		Name:        "Testimoni Murid & Wali Murid",
		Description: "Ulasan dan rating kepuasan dari murid serta wali murid Tiara Course.",
		MimeType:    "application/json",
		Reader: func(ctx context.Context) (string, error) {
			return s.readToolAsJSON(ctx, "list_testimonials")
		},
	})
}

func (s *Server) registerDefaultPrompts() {
	s.registerPrompt(Prompt{
		Name:        "tiara_course_advisor",
		Description: "Prompt asisten resmi Tiara Course untuk menjawab pertanyaan calon murid dan wali murid secara aman dan akurat berbasis data live.",
		Arguments: []PromptArgument{
			{
				Name:        "visitor_question",
				Description: "Pertanyaan dari pengunjung atau calon murid (opsional).",
				Required:    false,
			},
		},
		Builder: func(_ context.Context, args map[string]string) ([]PromptMessage, error) {
			question := strings.TrimSpace(args["visitor_question"])
			if question == "" {
				question = "Halo, bisa bantu jelaskan program kursus bahasa Inggris yang tersedia di Tiara Course?"
			}
			return []PromptMessage{
				{
					Role: "user",
					Content: TextContent{
						Type: "text",
						Text: "Anda adalah Asisten Resmi Tiara Course. Gunakan tools MCP Tiara Course (get_institution_info, list_programs, list_schedules, search_faqs, list_payment_methods, recommend_program, check_registration_status) untuk menjawab pertanyaan berikut dalam Bahasa Indonesia yang ramah, ringkas, dan akurat tanpa mengarang harga/jadwal:\n\n" + question,
					},
				},
			}, nil
		},
	})
}

// BuildKnowledgeSnapshot assembles a compact, strictly public live knowledge snapshot
// from the MCP tools for fallback when an LLM does not support native tool calling.
func (s *Server) BuildKnowledgeSnapshot(ctx context.Context) string {
	var b strings.Builder

	if info, err := s.toolGetInstitutionInfo(ctx, jsontext.Value("{}")); err == nil {
		if raw, err := json.Marshal(info); err == nil {
			b.WriteString("PROFIL_DAN_ATURAN:\n")
			b.Write(raw)
			b.WriteString("\n\n")
		}
	}

	if programs, err := s.toolListPrograms(ctx, jsontext.Value("{}")); err == nil {
		if raw, err := json.Marshal(programs); err == nil {
			b.WriteString("PROGRAM_DAN_JADWAL_AKTIF:\n")
			b.Write(raw)
			b.WriteString("\n\n")
		}
	}

	if faqs, err := s.toolSearchFAQs(ctx, jsontext.Value("{}")); err == nil {
		if raw, err := json.Marshal(faqs); err == nil {
			b.WriteString("FAQ_RESMI:\n")
			b.Write(raw)
			b.WriteString("\n\n")
		}
	}

	if methods, err := s.toolListPaymentMethods(ctx, jsontext.Value("{}")); err == nil {
		if raw, err := json.Marshal(methods); err == nil {
			b.WriteString("METODE_PEMBAYARAN:\n")
			b.Write(raw)
			b.WriteString("\n")
		}
	}

	return b.String()
}

func (s *Server) readToolAsJSON(ctx context.Context, toolName string) (string, error) {
	res, err := s.CallTool(ctx, toolName, jsontext.Value("{}"))
	if err != nil {
		return "", err
	}
	if len(res.Content) == 0 {
		return "{}", nil
	}
	return res.Content[0].Text, nil
}

func (s *Server) toolGetInstitutionInfo(ctx context.Context, _ jsontext.Value) (any, error) {
	landing, err := models.CurrentLandingContent(ctx)
	if err != nil {
		return nil, fmt.Errorf("gagal memuat informasi Tiara Course")
	}

	return map[string]any{
		"name":              "Tiara Course",
		"tagline":           landing.FooterTagline,
		"headline":          landing.HeroTitle,
		"summary":           landing.HeroSubtitle,
		"learning_method":   landing.AboutDescription,
		"class_platforms":   []string{"Zoom Meeting", "Google Meet"},
		"highlights":        []string{landing.Stat1Value + " " + landing.Stat1Label, landing.Stat2Value + " " + landing.Stat2Label, landing.Stat3Value + " " + landing.Stat3Label},
		"contact_whatsapp":  landing.ContactWhatsapp,
		"contact_email":     landing.ContactEmail,
		"whatsapp_policy":   "Nomor WhatsApp aktif wajib untuk pendaftaran dan seluruh akun (Admin, Guru, Wali Murid, dan Murid mandiri), namun opsional bagi murid yang memiliki Wali Murid karena notifikasi otomatis dikirim ke nomor WhatsApp Wali Murid.",
		"registration_flow": []string{"Pilih program atau kerjakan Placement Test gratis (/placement-test)", "Isi formulir pendaftaran online (/register) dan simpan kode pendaftaran (TC-YYYY-XXXX)", "Admin memverifikasi pendaftaran, menempatkan murid di kelas, dan mengaktifkan akun Portal Murid/Wali serta tagihan", "Lakukan pembayaran sesuai invoice & unggah bukti transfer di portal untuk mulai belajar"},
		"links": map[string]string{
			"register":            s.publicPath("/register"),
			"placement_test":      s.publicPath("/placement-test"),
			"registration_status": s.publicPath("/register/status"),
			"portal_login":        s.publicPath("/login"),
		},
	}, nil
}

func (s *Server) toolListPrograms(ctx context.Context, rawArgs jsontext.Value) (any, error) {
	var args struct {
		Level   string `json:"level"`
		MaxFee  int64  `json:"max_fee"`
		Keyword string `json:"keyword"`
	}
	_ = json.Unmarshal(rawArgs, &args)

	programs, err := model.Query[models.Program]().
		WhereEq("is_active", true).
		WithQuery("course_classes", func(q *model.Builder[models.CourseClass]) *model.Builder[models.CourseClass] {
			return q.WhereEq("is_active", true).
				WithCountQuery("enrollments", func(eq *model.Builder[models.Enrollment]) *model.Builder[models.Enrollment] {
					return eq.WhereEq("status", models.EnrollmentActive)
				}).
				OrderBy("id")
		}).
		OrderBy("id").
		Get(ctx)
	if err != nil {
		return nil, fmt.Errorf("gagal memuat daftar program")
	}

	levelFilter := strings.ToLower(strings.TrimSpace(args.Level))
	keywordFilter := strings.ToLower(strings.TrimSpace(args.Keyword))

	type classSummary struct {
		ClassName       string `json:"class_name"`
		InstructorName  string `json:"instructor_name"`
		ScheduleDays    string `json:"schedule_days"`
		ScheduleTime    string `json:"schedule_time"`
		MeetingPlatform string `json:"meeting_platform"`
		Capacity        int64  `json:"capacity"`
		RemainingSeats  int64  `json:"remaining_seats"`
	}

	type programSummary struct {
		ID            int64          `json:"id"`
		Name          string         `json:"name"`
		Level         string         `json:"level"`
		Description   string         `json:"description"`
		Fee           int64          `json:"fee"`
		FeeFormatted  string         `json:"fee_formatted"`
		SessionsCount int64          `json:"sessions_count"`
		RegisterURL   string         `json:"register_url"`
		Classes       []classSummary `json:"classes"`
	}

	results := make([]programSummary, 0, len(programs))
	for _, p := range programs {
		if args.MaxFee > 0 && p.Fee > args.MaxFee {
			continue
		}
		if levelFilter != "" && !strings.Contains(strings.ToLower(p.Level+" "+p.Name), levelFilter) {
			continue
		}
		if keywordFilter != "" && !strings.Contains(strings.ToLower(p.Name+" "+p.Level+" "+p.Description), keywordFilter) {
			continue
		}

		classes := make([]classSummary, 0, len(p.CourseClasses))
		for _, cls := range p.CourseClasses {
			enrolled := int64(0)
			if cls.EnrollmentsCount != nil {
				enrolled = int64(*cls.EnrollmentsCount)
			}
			remaining := max(0, cls.Capacity-enrolled)
			classes = append(classes, classSummary{
				ClassName:       cls.Name,
				InstructorName:  cls.InstructorName,
				ScheduleDays:    cls.ScheduleDays,
				ScheduleTime:    cls.ScheduleTime,
				MeetingPlatform: cls.MeetingPlatform,
				Capacity:        cls.Capacity,
				RemainingSeats:  remaining,
			})
		}

		results = append(results, programSummary{
			ID:            p.ID,
			Name:          p.Name,
			Level:         p.Level,
			Description:   p.Description,
			Fee:           p.Fee,
			FeeFormatted:  formatRupiah(p.Fee),
			SessionsCount: p.SessionsCount,
			RegisterURL:   s.publicPath(fmt.Sprintf("/register?program=%d", p.ID)),
			Classes:       classes,
		})
	}

	return map[string]any{
		"total":    len(results),
		"programs": results,
	}, nil
}

func (s *Server) toolListSchedules(ctx context.Context, rawArgs jsontext.Value) (any, error) {
	var args struct {
		ProgramID int64  `json:"program_id"`
		Day       string `json:"day"`
		Platform  string `json:"platform"`
	}
	_ = json.Unmarshal(rawArgs, &args)

	query := model.Query[models.CourseClass]().
		WhereEq("is_active", true).
		With("program").
		WithCountQuery("enrollments", func(eq *model.Builder[models.Enrollment]) *model.Builder[models.Enrollment] {
			return eq.WhereEq("status", models.EnrollmentActive)
		}).
		OrderBy("id")

	if args.ProgramID > 0 {
		query = query.WhereEq("program_id", args.ProgramID)
	}

	classes, err := query.Get(ctx)
	if err != nil {
		return nil, fmt.Errorf("gagal memuat jadwal kelas")
	}

	dayFilter := strings.ToLower(strings.TrimSpace(args.Day))
	platformFilter := strings.ToLower(strings.TrimSpace(args.Platform))

	type scheduleItem struct {
		ClassID         int64  `json:"class_id"`
		ProgramID       int64  `json:"program_id"`
		ProgramName     string `json:"program_name"`
		ProgramLevel    string `json:"program_level"`
		ClassName       string `json:"class_name"`
		InstructorName  string `json:"instructor_name"`
		ScheduleDays    string `json:"schedule_days"`
		ScheduleTime    string `json:"schedule_time"`
		MeetingPlatform string `json:"meeting_platform"`
		Capacity        int64  `json:"capacity"`
		RemainingSeats  int64  `json:"remaining_seats"`
		IsFull          bool   `json:"is_full"`
	}

	items := make([]scheduleItem, 0, len(classes))
	for _, cls := range classes {
		if cls.Program != nil && !cls.Program.IsActive {
			continue
		}
		if dayFilter != "" && !strings.Contains(strings.ToLower(cls.ScheduleDays), dayFilter) {
			continue
		}
		if platformFilter != "" && !strings.Contains(strings.ToLower(cls.MeetingPlatform), platformFilter) {
			continue
		}

		enrolled := int64(0)
		if cls.EnrollmentsCount != nil {
			enrolled = int64(*cls.EnrollmentsCount)
		}
		remaining := max(0, cls.Capacity-enrolled)

		programName := ""
		programLevel := ""
		if cls.Program != nil {
			programName = cls.Program.Name
			programLevel = cls.Program.Level
		}

		items = append(items, scheduleItem{
			ClassID:         cls.ID,
			ProgramID:       cls.ProgramID,
			ProgramName:     programName,
			ProgramLevel:    programLevel,
			ClassName:       cls.Name,
			InstructorName:  cls.InstructorName,
			ScheduleDays:    cls.ScheduleDays,
			ScheduleTime:    cls.ScheduleTime,
			MeetingPlatform: cls.MeetingPlatform,
			Capacity:        cls.Capacity,
			RemainingSeats:  remaining,
			IsFull:          remaining == 0,
		})
	}

	return map[string]any{
		"total":     len(items),
		"schedules": items,
	}, nil
}

func (s *Server) toolSearchFAQs(ctx context.Context, rawArgs jsontext.Value) (any, error) {
	var args struct {
		Query string `json:"query"`
	}
	_ = json.Unmarshal(rawArgs, &args)

	totalFAQs, err := model.Query[models.FAQ]().Count(ctx)
	if err != nil {
		return nil, fmt.Errorf("gagal memuat FAQ")
	}

	var faqs []models.FAQ
	if totalFAQs == 0 {
		faqs = models.DefaultFAQs()
	} else {
		faqs, err = model.Query[models.FAQ]().
			WhereEq("is_active", true).
			OrderBy("sort_order").
			OrderBy("id").
			Get(ctx)
		if err != nil {
			return nil, fmt.Errorf("gagal memuat FAQ")
		}
	}

	q := strings.ToLower(strings.TrimSpace(args.Query))
	tokens := strings.Fields(q)

	type faqItem struct {
		Question string `json:"question"`
		Answer   string `json:"answer"`
	}

	matched := make([]faqItem, 0, len(faqs))
	for _, f := range faqs {
		if len(tokens) > 0 {
			haystack := strings.ToLower(f.Question + " " + f.Answer)
			hit := false
			for _, tok := range tokens {
				if len(tok) >= 3 && strings.Contains(haystack, tok) {
					hit = true
					break
				}
			}
			if !hit && !strings.Contains(haystack, q) {
				continue
			}
		}
		matched = append(matched, faqItem{
			Question: f.Question,
			Answer:   f.Answer,
		})
	}

	if len(matched) == 0 && len(tokens) > 0 {
		for _, f := range faqs {
			matched = append(matched, faqItem{
				Question: f.Question,
				Answer:   f.Answer,
			})
		}
	}

	return map[string]any{
		"total": len(matched),
		"faqs":  matched,
	}, nil
}

func (s *Server) toolListPaymentMethods(ctx context.Context, _ jsontext.Value) (any, error) {
	methods, err := model.Query[models.PaymentMethod]().
		WhereEq("is_active", true).
		OrderBy("sort_order").
		OrderBy("id").
		Get(ctx)
	if err != nil {
		return nil, fmt.Errorf("gagal memuat metode pembayaran")
	}

	type paymentItem struct {
		BankName      string `json:"bank_name"`
		AccountName   string `json:"account_name"`
		AccountNumber string `json:"account_number"`
		Instructions  string `json:"instructions,omitempty"`
		HasQRIS       bool   `json:"has_qris"`
	}

	items := make([]paymentItem, 0, len(methods))
	for _, m := range methods {
		inst := ""
		if m.Instructions != nil {
			inst = strings.TrimSpace(*m.Instructions)
		}
		items = append(items, paymentItem{
			BankName:      m.BankName,
			AccountName:   m.AccountName,
			AccountNumber: m.AccountNumber,
			Instructions:  inst,
			HasQRIS:       m.QrisImagePath != nil && strings.TrimSpace(*m.QrisImagePath) != "",
		})
	}

	return map[string]any{
		"total":           len(items),
		"payment_methods": items,
		"payment_notes":   "Tagihan diterbitkan setelah pendaftaran disetujui Admin. Bukti transfer atau QRIS diunggah langsung melalui Portal Murid / Wali Murid untuk diverifikasi Admin.",
	}, nil
}

func (s *Server) toolListTestimonials(ctx context.Context, _ jsontext.Value) (any, error) {
	total, err := model.Query[models.Testimonial]().Count(ctx)
	if err != nil {
		return nil, fmt.Errorf("gagal memuat testimoni")
	}

	var testimonials []models.Testimonial
	if total == 0 {
		testimonials = models.DefaultTestimonials()
	} else {
		testimonials, err = model.Query[models.Testimonial]().
			WhereEq("is_active", true).
			OrderBy("sort_order").
			OrderBy("id").
			Get(ctx)
		if err != nil {
			return nil, fmt.Errorf("gagal memuat testimoni")
		}
	}

	type testimonialItem struct {
		AuthorName string `json:"author_name"`
		AuthorRole string `json:"author_role"`
		Quote      string `json:"quote"`
		Rating     int64  `json:"rating"`
	}

	items := make([]testimonialItem, 0, len(testimonials))
	for _, t := range testimonials {
		items = append(items, testimonialItem{
			AuthorName: t.AuthorName,
			AuthorRole: t.AuthorRole,
			Quote:      t.Quote,
			Rating:     t.Rating,
		})
	}

	return map[string]any{
		"total":        len(items),
		"testimonials": items,
	}, nil
}

func (s *Server) toolCheckRegistrationStatus(ctx context.Context, rawArgs jsontext.Value) (any, error) {
	var args struct {
		RegistrationCode string `json:"registration_code"`
	}
	if err := json.Unmarshal(rawArgs, &args); err != nil {
		return nil, errors.New("format parameter kode pendaftaran tidak valid")
	}

	code := strings.ToUpper(strings.TrimSpace(args.RegistrationCode))
	if !registrationCodePattern.MatchString(code) {
		return map[string]any{
			"found":   false,
			"message": "Format kode pendaftaran harus seperti TC-2026-XXXX. Anda juga dapat mengeceknya di halaman /register/status.",
		}, nil
	}

	reg, err := model.Query[models.Registration]().
		WhereEq("registration_code", code).
		With("program", "course_class").
		First(ctx)
	if err != nil {
		var notFound *db.NotFoundError
		if errors.As(err, &notFound) {
			return map[string]any{
				"found":             false,
				"registration_code": code,
				"message":           "Kode pendaftaran tidak ditemukan. Pastikan kode sudah benar atau cek di /register/status.",
			}, nil
		}
		return nil, fmt.Errorf("gagal memeriksa status pendaftaran")
	}

	statusLabel := "Menunggu Verifikasi Admin"
	nextStep := "Tim admin sedang meninjau pendaftaran Anda dan akan menghubungi melalui WhatsApp/email resmi."
	switch reg.Status {
	case models.RegistrationApproved:
		statusLabel = "Disetujui"
		nextStep = "Akun Portal Murid/Wali sudah aktif. Silakan masuk di /login untuk melihat tagihan, jadwal kelas, dan tautan Zoom/Google Meet."
	case models.RegistrationRejected:
		statusLabel = "Ditolak / Belum Dapat Diproses"
		nextStep = "Silakan hubungi Admin Tiara Course melalui WhatsApp resmi untuk informasi lebih lanjut atau daftar ulang."
	}

	programName := ""
	if reg.Program != nil {
		programName = reg.Program.Name
	}

	className := ""
	schedule := ""
	platform := ""
	if reg.CourseClass != nil {
		className = reg.CourseClass.Name
		schedule = strings.TrimSpace(reg.CourseClass.ScheduleDays + " • " + reg.CourseClass.ScheduleTime)
		platform = reg.CourseClass.MeetingPlatform
	}

	return map[string]any{
		"found":               true,
		"registration_code":   reg.RegistrationCode,
		"masked_student_name": maskPersonName(reg.StudentName),
		"status":              reg.Status,
		"status_label":        statusLabel,
		"program_name":        programName,
		"class_name":          className,
		"schedule":            schedule,
		"meeting_platform":    platform,
		"has_guardian":        reg.HasGuardian,
		"next_step":           nextStep,
		"status_page_url":     s.publicPath("/register/status"),
	}, nil
}

func (s *Server) toolRecommendProgram(ctx context.Context, rawArgs jsontext.Value) (any, error) {
	var args struct {
		Audience string `json:"audience"`
		Level    string `json:"level"`
		Budget   int64  `json:"budget"`
		Goal     string `json:"goal"`
	}
	_ = json.Unmarshal(rawArgs, &args)

	programs, err := model.Query[models.Program]().
		WhereEq("is_active", true).
		OrderBy("id").
		Get(ctx)
	if err != nil {
		return nil, fmt.Errorf("gagal memuat daftar program untuk rekomendasi")
	}

	audience := strings.ToLower(strings.TrimSpace(args.Audience))
	level := strings.ToLower(strings.TrimSpace(args.Level))
	goal := strings.ToLower(strings.TrimSpace(args.Goal))

	type scoredProgram struct {
		ID            int64  `json:"id"`
		Name          string `json:"name"`
		Level         string `json:"level"`
		Fee           int64  `json:"fee"`
		FeeFormatted  string `json:"fee_formatted"`
		SessionsCount int64  `json:"sessions_count"`
		Description   string `json:"description"`
		RegisterURL   string `json:"register_url"`
		Score         int    `json:"-"`
	}

	candidates := make([]scoredProgram, 0, len(programs))
	for _, p := range programs {
		haystack := strings.ToLower(p.Name + " " + p.Level + " " + p.Description)
		score := 0

		switch audience {
		case "kids", "anak", "sd":
			if containsAny(haystack, "kid", "anak", "sd", "starter", "junior") {
				score += 5
			}
		case "teen", "remaja", "smp", "sma":
			if containsAny(haystack, "teen", "remaja", "smp", "sma", "general", "speaking") {
				score += 4
			}
		case "adult", "dewasa", "mahasiswa", "kerja", "profesional":
			if containsAny(haystack, "general", "speaking", "business", "toefl", "ielts", "dewasa", "profesional") {
				score += 4
			}
		case "toefl_ielts", "toefl", "ielts":
			if containsAny(haystack, "toefl", "ielts", "prep", "akademik") {
				score += 6
			}
		}

		if level != "" && strings.Contains(haystack, level) {
			score += 3
		}
		if goal != "" {
			for _, tok := range strings.Fields(goal) {
				if len(tok) >= 3 && strings.Contains(haystack, tok) {
					score += 2
				}
			}
			if containsAny(goal, "coba", "trial", "uji") && p.SessionsCount <= 2 {
				score += 5
			}
		}
		if args.Budget > 0 {
			if p.Fee <= args.Budget {
				score += 3
			} else {
				score -= 2
			}
		}

		candidates = append(candidates, scoredProgram{
			ID:            p.ID,
			Name:          p.Name,
			Level:         p.Level,
			Fee:           p.Fee,
			FeeFormatted:  formatRupiah(p.Fee),
			SessionsCount: p.SessionsCount,
			Description:   p.Description,
			RegisterURL:   s.publicPath(fmt.Sprintf("/register?program=%d", p.ID)),
			Score:         score,
		})
	}

	slices.SortStableFunc(candidates, func(a, b scoredProgram) int {
		if a.Score != b.Score {
			return b.Score - a.Score
		}
		if a.Fee < b.Fee {
			return -1
		}
		if a.Fee > b.Fee {
			return 1
		}
		return 0
	})

	limit := min(3, len(candidates))
	return map[string]any{
		"recommendations":    candidates[:limit],
		"placement_test_url": s.publicPath("/placement-test"),
		"tip":                "Jika belum yakin dengan level saat ini, calon murid dapat mengerjakan Placement Test gratis (8 soal) di /placement-test sebelum mendaftar.",
	}, nil
}

func maskPersonName(name string) string {
	parts := strings.Fields(strings.TrimSpace(name))
	if len(parts) == 0 {
		return "***"
	}
	masked := make([]string, 0, len(parts))
	for i, part := range parts {
		runes := []rune(part)
		if i == 0 {
			if len(runes) <= 2 {
				masked = append(masked, string(runes[0])+"*")
			} else {
				masked = append(masked, string(runes[:2])+strings.Repeat("*", len(runes)-2))
			}
			continue
		}
		masked = append(masked, string(runes[0])+"***")
	}
	return strings.Join(masked, " ")
}

func formatRupiah(amount int64) string {
	neg := amount < 0
	if neg {
		amount = -amount
	}
	s := fmt.Sprintf("%d", amount)
	if len(s) <= 3 {
		if neg {
			return "-Rp " + s
		}
		return "Rp " + s
	}

	var b strings.Builder
	rem := len(s) % 3
	if rem > 0 {
		b.WriteString(s[:rem])
		if len(s) > rem {
			b.WriteByte('.')
		}
	}
	for i := rem; i < len(s); i += 3 {
		if i > rem {
			b.WriteByte('.')
		}
		b.WriteString(s[i : i+3])
	}
	if neg {
		return "-Rp " + b.String()
	}
	return "Rp " + b.String()
}

func containsAny(s string, subs ...string) bool {
	for _, sub := range subs {
		if strings.Contains(s, sub) {
			return true
		}
	}
	return false
}
