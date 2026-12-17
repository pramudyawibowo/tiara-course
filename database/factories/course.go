package factories

import (
	"fmt"
	"strings"

	"go.laravel.com/factory"

	"app/models"
)

var Program = factory.New(func(fake *factory.Faker) models.Program {
	name := fake.Words(3)
	slug := strings.ToLower(strings.ReplaceAll(name, " ", "-")) + "-" + fmt.Sprintf("%d", fake.Number(100, 999))
	return models.Program{
		Name:          name,
		Slug:          slug,
		Level:         "Beginner",
		Description:   "Program bahasa Inggris interaktif bersama pengajar berpengalaman.",
		Fee:           1000000,
		SessionsCount: 20,
		IsActive:      true,
	}
})

var CourseClass = factory.New(func(fake *factory.Faker) models.CourseClass {
	return models.CourseClass{
		Name:            "Class " + fake.Word(),
		InstructorName:  fake.Name(),
		ScheduleDays:    "Senin & Rabu",
		ScheduleTime:    "15:30 - 17:00",
		MeetingPlatform: "Zoom Meeting",
		MeetingLink:     new("https://zoom.us/j/91234567890"),
		Room:            "Online",
		Capacity:        15,
		IsActive:        true,
	}
})

var Registration = factory.New(func(fake *factory.Faker) models.Registration {
	return models.Registration{
		RegistrationCode: fmt.Sprintf("TC-%d", fake.Number(100000, 999999)),
		StudentName:      fake.Name(),
		StudentEmail:     fake.Unique().Email(),
		StudentPhone:     new("081234567890"),
		EnglishLevel:     "Beginner",
		Status:           models.RegistrationPending,
	}
})
