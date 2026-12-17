package seeders

import (
	"context"
	"time"

	laravel "go.laravel.com"
	"go.laravel.com/date"
	"go.laravel.com/hash"
	"go.laravel.com/model"

	"app/models"
)

var All = []laravel.Seeder{
	{Name: "database", Run: database},
}

func database(ctx context.Context) error {
	pw, err := hash.Make(ctx, "password")
	if err != nil {
		return err
	}
	now := date.Now(ctx)

	existingAdmin, err := model.Query[models.User]().WhereEq("email", "admin@tiaracourse.test").First(ctx)
	if err == nil && existingAdmin.ID > 0 {
		return seedUpgradeDefaults(ctx, pw, now)
	}

	admin := models.User{
		Name:            "Admin Tiara Course",
		Email:           "admin@tiaracourse.test",
		Role:            models.RoleAdmin,
		Phone:           new("081100000001"),
		EmailVerifiedAt: &now,
		Password:        pw,
	}
	if err := model.Create(ctx, &admin); err != nil {
		return err
	}

	teacher := models.User{
		Name:            "Miss Nadia",
		Email:           "guru@tiaracourse.test",
		Role:            models.RoleTeacher,
		Phone:           new("081400000004"),
		EmailVerifiedAt: &now,
		Password:        pw,
	}
	if err := model.Create(ctx, &teacher); err != nil {
		return err
	}

	guardian := models.User{
		Name:            "Ibu Sari (Wali Murid)",
		Email:           "wali@tiaracourse.test",
		Role:            models.RoleGuardian,
		Phone:           new("081200000002"),
		EmailVerifiedAt: &now,
		Password:        pw,
	}
	if err := model.Create(ctx, &guardian); err != nil {
		return err
	}

	student := models.User{
		Name:            "Bima Pratama",
		Email:           "murid@tiaracourse.test",
		Role:            models.RoleStudent,
		Phone:           new("081300000003"),
		GuardianID:      &guardian.ID,
		EmailVerifiedAt: &now,
		Password:        pw,
	}
	if err := model.Create(ctx, &student); err != nil {
		return err
	}

	programs := []models.Program{
		{
			Name:          "Kelas Uji Coba / Satuan",
			Slug:          "kelas-satuan",
			Level:         "Semua Level",
			Description:   "1x pertemuan fleksibel untuk mencoba metode belajar atau konsultasi materi.",
			Fee:           50000,
			SessionsCount: 1,
			IsActive:      true,
		},
		{
			Name:          "English for Kids (Reguler)",
			Slug:          "english-for-kids",
			Level:         "Beginner (SD 7–12 tahun)",
			Description:   "Belajar kosakata, phonics, percakapan dasar, dan storytelling lewat aktivitas seru.",
			Fee:           1000000,
			SessionsCount: 20,
			IsActive:      true,
		},
		{
			Name:          "General English & Speaking (Paket Khusus)",
			Slug:          "general-english-speaking",
			Level:         "Elementary – Intermediate",
			Description:   "Paket hemat 20x pertemuan untuk melatih speaking, grammar praktis, dan listening.",
			Fee:           800000,
			SessionsCount: 20,
			IsActive:      true,
		},
		{
			Name:          "TOEFL / IELTS Preparation",
			Slug:          "toefl-ielts-prep",
			Level:         "Intermediate – Advanced",
			Description:   "Latihan intensif strategi soal, academic writing, reading comprehension, dan simulasi ujian.",
			Fee:           1200000,
			SessionsCount: 20,
			IsActive:      true,
		},
	}

	for i := range programs {
		if err := model.Create(ctx, &programs[i]); err != nil {
			return err
		}
	}

	classes := []models.CourseClass{
		{
			ProgramID:       programs[1].ID,
			TeacherID:       &teacher.ID,
			Name:            "Kids A – Sore",
			InstructorName:  teacher.Name,
			ScheduleDays:    "Senin & Rabu",
			ScheduleTime:    "15:30 - 17:00 WIB",
			MeetingPlatform: "Zoom Meeting",
			MeetingLink:     new("https://zoom.us/j/91234567890"),
			Room:            "Passcode: tiara123",
			Capacity:        12,
			IsActive:        true,
		},
		{
			ProgramID:       programs[2].ID,
			TeacherID:       &teacher.ID,
			Name:            "General B – Malam",
			InstructorName:  teacher.Name,
			ScheduleDays:    "Selasa & Kamis",
			ScheduleTime:    "19:00 - 20:30 WIB",
			MeetingPlatform: "Google Meet",
			MeetingLink:     new("https://meet.google.com/tiara-gen-eng"),
			Room:            "Online Class",
			Capacity:        15,
			IsActive:        true,
		},
		{
			ProgramID:       programs[3].ID,
			Name:            "TOEFL Weekend",
			InstructorName:  "Ms. Clara",
			ScheduleDays:    "Sabtu",
			ScheduleTime:    "09:00 - 12:00 WIB",
			MeetingPlatform: "Zoom Meeting",
			MeetingLink:     new("https://zoom.us/j/99887766554"),
			Room:            "Passcode: toefl2026",
			Capacity:        15,
			IsActive:        true,
		},
	}

	for i := range classes {
		if err := model.Create(ctx, &classes[i]); err != nil {
			return err
		}
	}

	reg := models.Registration{
		RegistrationCode:   "TC-2026-0001",
		ProgramID:          programs[1].ID,
		CourseClassID:      &classes[0].ID,
		StudentName:        student.Name,
		StudentEmail:       student.Email,
		StudentPhone:       new("081300000003"),
		StudentBirthDate:   new("2015-05-14"),
		SchoolOrOccupation: new("SDN 01 Menteng"),
		EnglishLevel:       "Beginner",
		PlacementScore:     new(int64(62)),
		HasGuardian:        true,
		GuardianName:       &guardian.Name,
		GuardianEmail:      &guardian.Email,
		GuardianPhone:      guardian.Phone,
		StudentUserID:      &student.ID,
		GuardianUserID:     &guardian.ID,
		Status:             models.RegistrationApproved,
		ReviewedAt:         &now,
	}
	if err := model.Create(ctx, &reg); err != nil {
		return err
	}

	enrollment := models.Enrollment{
		StudentID:      student.ID,
		CourseClassID:  classes[0].ID,
		RegistrationID: &reg.ID,
		SessionsQuota:  programs[1].SessionsCount,
		Status:         models.EnrollmentActive,
		EnrolledAt:     now,
	}
	if err := model.Create(ctx, &enrollment); err != nil {
		return err
	}

	session1 := models.ClassSession{
		CourseClassID: classes[0].ID,
		TeacherID:     &teacher.ID,
		SessionNumber: 1,
		SessionDate:   now.AddDate(0, 0, -4).Format("2006-01-02"),
		Topic:         "Unit 1: Greetings, Self-Introduction & Phonics A–F",
		Notes:         new("Murid sangat antusias memperkenalkan diri secara bergantian."),
	}
	if err := model.Create(ctx, &session1); err != nil {
		return err
	}

	session2 := models.ClassSession{
		CourseClassID: classes[0].ID,
		TeacherID:     &teacher.ID,
		SessionNumber: 2,
		SessionDate:   now.AddDate(0, 0, -2).Format("2006-01-02"),
		Topic:         "Unit 2: Daily Routines & Simple Present Verbs",
		Notes:         new("Latihan dialog pendek berpasangan dan kuis kosakata."),
	}
	if err := model.Create(ctx, &session2); err != nil {
		return err
	}

	gradedAt := now.AddDate(0, 0, -4)
	attendances := []models.Attendance{
		{
			ClassSessionID: session1.ID,
			EnrollmentID:   enrollment.ID,
			StudentID:      student.ID,
			Status:         models.AttendancePresent,
			Score:          new(int64(88)),
			GradedAt:       &gradedAt,
			Notes:          new("Aktif menjawab dan pelafalan mulai percaya diri."),
		},
		{
			ClassSessionID: session2.ID,
			EnrollmentID:   enrollment.ID,
			StudentID:      student.ID,
			Status:         models.AttendancePresent,
			Notes:          new("Mampu menyusun 5 kalimat rutinitas harian dengan tepat."),
		},
	}
	for i := range attendances {
		if err := model.Create(ctx, &attendances[i]); err != nil {
			return err
		}
	}

	materials := []models.LearningMaterial{
		{
			CourseClassID: classes[0].ID,
			TeacherID:     &teacher.ID,
			Title:         "Modul Unit 1–2: Greetings & Daily Routines",
			Category:      models.MaterialModule,
			Description:   new("Ringkasan kosakata dan lembar latihan percakapan untuk latihan di rumah."),
			ResourceURL:   new("https://drive.google.com/"),
		},
		{
			CourseClassID: classes[0].ID,
			TeacherID:     &teacher.ID,
			Title:         "Latihan Speaking Minggu 1 (Audio & Prompt)",
			Category:      models.MaterialAssignment,
			Description:   new("Latih membaca 5 kalimat perkenalan diri dengan suara lantang sebelum kelas berikutnya."),
			ResourceURL:   new("https://quizlet.com/"),
		},
	}
	for i := range materials {
		if err := model.Create(ctx, &materials[i]); err != nil {
			return err
		}
	}

	report := models.ProgressReport{
		CourseClassID:   classes[0].ID,
		EnrollmentID:    enrollment.ID,
		StudentID:       student.ID,
		TeacherID:       &teacher.ID,
		ReportDate:      now.Format("2006-01-02"),
		Title:           "Evaluasi Awal (Pertemuan 1–2)",
		SpeakingScore:   4,
		ListeningScore:  4,
		GrammarScore:    3,
		VocabularyScore: 4,
		Summary:         "Bima cepat menangkap kosakata baru dan mulai berani berbicara dalam kalimat utuh saat sesi tanya jawab.",
		Recommendations: new("Biasakan mendengarkan cerita pendek berbahasa Inggris 10 menit sehari untuk melatih intonasi."),
	}
	if err := model.Create(ctx, &report); err != nil {
		return err
	}

	invoice := models.Invoice{
		InvoiceNumber:  "INV-2026-0001",
		StudentID:      student.ID,
		RegistrationID: &reg.ID,
		EnrollmentID:   &enrollment.ID,
		Title:          "Biaya Paket (20x Pertemuan) – English for Kids (Reguler)",
		Amount:         programs[1].Fee,
		DueDate:        new(now.AddDate(0, 0, 7).Format("2006-01-02")),
		Status:         models.InvoiceUnpaid,
	}
	if err := model.Create(ctx, &invoice); err != nil {
		return err
	}

	methods := []models.PaymentMethod{
		{
			BankName:      "Bank BCA",
			AccountName:   "Tiara Course English Academy",
			AccountNumber: "1234567890",
			Instructions:  new("Cantumkan nomor tagihan pada berita transfer agar verifikasi lebih cepat."),
			IsActive:      true,
			SortOrder:     1,
		},
		{
			BankName:      "Bank Mandiri",
			AccountName:   "Tiara Course English Academy",
			AccountNumber: "1370009876543",
			Instructions:  new("Transfer via Livin' atau ATM lalu unggah foto bukti di Portal Murid/Wali."),
			IsActive:      true,
			SortOrder:     2,
		},
	}
	for i := range methods {
		if err := model.Create(ctx, &methods[i]); err != nil {
			return err
		}
	}

	for _, item := range models.DefaultTestimonials() {
		if err := model.Create(ctx, &item); err != nil {
			return err
		}
	}

	for _, item := range models.DefaultFAQs() {
		if err := model.Create(ctx, &item); err != nil {
			return err
		}
	}

	landing := models.DefaultLandingContent()
	return model.Create(ctx, &landing)
}

func seedUpgradeDefaults(ctx context.Context, pw string, now time.Time) error {
	teacher, err := model.Query[models.User]().WhereEq("email", "guru@tiaracourse.test").First(ctx)
	if err != nil {
		teacher = models.User{
			Name:            "Miss Nadia",
			Email:           "guru@tiaracourse.test",
			Role:            models.RoleTeacher,
			Phone:           new("081400000004"),
			EmailVerifiedAt: &now,
			Password:        pw,
		}
		if err := model.Create(ctx, &teacher); err != nil {
			return err
		}

		unassigned, err := model.Query[models.CourseClass]().WhereNull("teacher_id").OrderBy("id").Limit(2).Get(ctx)
		if err == nil {
			for i := range unassigned {
				unassigned[i].TeacherID = &teacher.ID
				_ = model.Save(ctx, &unassigned[i])
			}
		}
	}

	if count, err := model.Query[models.PaymentMethod]().Count(ctx); err == nil && count == 0 {
		methods := []models.PaymentMethod{
			{
				BankName:      "Bank BCA",
				AccountName:   "Tiara Course English Academy",
				AccountNumber: "1234567890",
				Instructions:  new("Cantumkan nomor tagihan pada berita transfer agar verifikasi lebih cepat."),
				IsActive:      true,
				SortOrder:     1,
			},
			{
				BankName:      "Bank Mandiri",
				AccountName:   "Tiara Course English Academy",
				AccountNumber: "1370009876543",
				Instructions:  new("Transfer via Livin' atau ATM lalu unggah foto bukti di Portal Murid/Wali."),
				IsActive:      true,
				SortOrder:     2,
			},
		}
		for i := range methods {
			if err := model.Create(ctx, &methods[i]); err != nil {
				return err
			}
		}
	}

	if count, err := model.Query[models.Testimonial]().Count(ctx); err == nil && count == 0 {
		for _, item := range models.DefaultTestimonials() {
			if err := model.Create(ctx, &item); err != nil {
				return err
			}
		}
	}

	if count, err := model.Query[models.FAQ]().Count(ctx); err == nil && count == 0 {
		for _, item := range models.DefaultFAQs() {
			if err := model.Create(ctx, &item); err != nil {
				return err
			}
		}
	}

	return nil
}
