package seeders

import (
	"context"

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
	existingAdmin, err := model.Query[models.User]().WhereEq("email", "admin@tiaracourse.test").First(ctx)
	if err == nil && existingAdmin.ID > 0 {
		return nil
	}

	pw, err := hash.Make(ctx, "password")
	if err != nil {
		return err
	}

	now := date.Now(ctx)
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
			Name:            "Kids A – Sore",
			InstructorName:  "Miss Nadia",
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
			Name:            "General B – Malam",
			InstructorName:  "Mr. Reza",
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
		StudentPhone:       "081300000003",
		StudentBirthDate:   new("2015-05-14"),
		SchoolOrOccupation: new("SDN 01 Menteng"),
		EnglishLevel:       "Beginner",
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
		Status:         models.EnrollmentActive,
		EnrolledAt:     now,
	}
	if err := model.Create(ctx, &enrollment); err != nil {
		return err
	}

	invoice := models.Invoice{
		InvoiceNumber:  "INV-2026-0001",
		StudentID:      student.ID,
		RegistrationID: &reg.ID,
		Title:          "Biaya Paket (20x Pertemuan) – English for Kids (Reguler)",
		Amount:         programs[1].Fee,
		DueDate:        new(now.AddDate(0, 0, 7).Format("2006-01-02")),
		Status:         models.InvoiceUnpaid,
	}
	if err := model.Create(ctx, &invoice); err != nil {
		return err
	}

	landing := models.DefaultLandingContent()
	return model.Create(ctx, &landing)
}
