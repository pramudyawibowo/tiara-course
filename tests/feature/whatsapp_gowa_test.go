package feature_test

import (
	"bytes"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json/v2"
	"fmt"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"go.laravel.com/db"
	"go.laravel.com/httpclienttest"
	"go.laravel.com/laraveltest"
	"go.laravel.com/model"

	"app/database/factories"
	"app/models"
	"app/tests"
)

func signGOWAPayload(secret string, body []byte) string {
	mac := hmac.New(sha256.New, []byte(secret))
	mac.Write(body)
	return "sha256=" + hex.EncodeToString(mac.Sum(nil))
}

func TestRegistrationRequiresStudentWhatsAppUnlessGuardianProvided(t *testing.T) {
	client := tests.New(t, laraveltest.Env(map[string]string{
		"GOWA_ENABLED":             "true",
		"GOWA_URL":                 "http://gowa.internal:3000",
		"GOWA_BASIC_AUTH_USER":     "admin",
		"GOWA_BASIC_AUTH_PASSWORD": "secret",
		"GOWA_DEVICE_ID":           "tiara-main",
	}))
	fakeHTTP := httpclienttest.New(client).
		Respond("gowa.internal:3000/send/message", httpclienttest.JSON(map[string]any{
			"code":    "SUCCESS",
			"message": "Message success sent",
			"results": map[string]any{"message_id": "MSG-001"},
		}))

	admin := client.Create(factories.User.State(factories.Admin))
	program := client.Create(factories.Program)
	courseClass := client.Create(factories.CourseClass.For("program", program))

	// Without guardian, missing student_phone is rejected
	client.PostJSON("/register", map[string]any{
		"program_id":    program.ID,
		"student_name":  "Siti Tanpa WA",
		"student_email": "siti@example.com",
		"english_level": "Beginner",
		"has_guardian":  false,
	}).AssertUnprocessable()

	// Without guardian, invalid student_phone format is rejected
	client.PostJSON("/register", map[string]any{
		"program_id":    program.ID,
		"student_name":  "Siti Invalid WA",
		"student_email": "siti2@example.com",
		"student_phone": "abc-123",
		"english_level": "Beginner",
		"has_guardian":  false,
	}).AssertUnprocessable()

	// With guardian, student_phone is optional and WhatsApp goes to guardian
	client.PostJSON("/register", map[string]any{
		"program_id":      program.ID,
		"course_class_id": courseClass.ID,
		"student_name":    "Rafi Anak SD",
		"student_email":   "rafi@example.com",
		"student_phone":   nil,
		"english_level":   "Beginner",
		"has_guardian":    true,
		"guardian_name":   "Ibu Dewi",
		"guardian_email":  "dewi@example.com",
		"guardian_phone":  "0812-9876-5432",
	}).AssertRedirectContains("/register/status?code=")

	reg, err := model.Query[models.Registration]().WhereEq("student_email", "rafi@example.com").First(client.Context())
	if err != nil {
		t.Fatalf("expected registration: %v", err)
	}
	if reg.StudentPhone != nil {
		t.Fatalf("expected nil StudentPhone when guardian provided, got %q", *reg.StudentPhone)
	}

	fakeHTTP.AssertSent(func(req *httpclienttest.Request) bool {
		return req.Method == http.MethodPost &&
			strings.HasSuffix(req.URL, "/send/message") &&
			req.HasHeader("X-Device-Id", "tiara-main") &&
			req.Data()["phone"] == "6281298765432@s.whatsapp.net" &&
			strings.Contains(fmt.Sprint(req.Data()["message"]), reg.RegistrationCode)
	})

	// Approving registration sends WhatsApp credentials & invoice to guardian without failing on nil student phone
	client.ActingAs(&admin).
		From("/admin/registrations").
		PostJSON(fmt.Sprintf("/admin/registrations/%d/approve", reg.ID), map[string]any{
			"course_class_id": courseClass.ID,
		}).
		AssertRedirectBack()

	fakeHTTP.AssertSentCount(2)
	client.AssertDatabaseHas("whatsapp_logs", db.Values{
		"phone":      "6281298765432",
		"event_type": "registration_approved",
		"status":     models.WhatsAppStatusSent,
	})
}

func TestAdminUsersAndProfileWhatsAppRequirementWithGuardianException(t *testing.T) {
	client := tests.New(t)
	admin := client.Create(factories.User.State(factories.Admin))
	guardian := client.Create(factories.User.State(factories.Guardian), func(u *models.User) {
		u.Phone = new("081277770001")
	})

	// Teacher without WhatsApp is rejected
	client.ActingAs(&admin).
		PostJSON("/admin/users", map[string]any{
			"name":     "Guru Tanpa WA",
			"email":    "gurutw@tiaracourse.test",
			"role":     models.RoleTeacher,
			"password": "password123",
		}).
		AssertUnprocessable()

	// Student without guardian and without WhatsApp is rejected
	client.ActingAs(&admin).
		PostJSON("/admin/users", map[string]any{
			"name":     "Murid Mandiri Tanpa WA",
			"email":    "muridtw@tiaracourse.test",
			"role":     models.RoleStudent,
			"password": "password123",
		}).
		AssertUnprocessable()

	// Student WITH guardian and WITHOUT WhatsApp succeeds
	client.ActingAs(&admin).
		From("/admin/users").
		PostJSON("/admin/users", map[string]any{
			"name":        "Murid Anak SD",
			"email":       "anaksd@tiaracourse.test",
			"role":        models.RoleStudent,
			"guardian_id": guardian.ID,
			"phone":       nil,
			"password":    "password123",
		}).
		AssertRedirectBack()

	child, err := model.Query[models.User]().WhereEq("email", "anaksd@tiaracourse.test").First(client.Context())
	if err != nil {
		t.Fatalf("find child user: %v", err)
	}

	// Child WITH guardian can update profile with empty phone
	client.ActingAs(&child).
		From("/settings/profile").
		PutJSON("/settings/profile", map[string]any{
			"name":  "Murid Anak SD Baru",
			"phone": nil,
		}).
		AssertRedirectBack()

	// Standalone student WITHOUT guardian cannot clear phone
	standalone := client.Create(factories.User, func(u *models.User) {
		u.Phone = new("081233339999")
	})
	client.ActingAs(&standalone).
		PutJSON("/settings/profile", map[string]any{
			"name":  standalone.Name,
			"phone": "",
		}).
		AssertUnprocessable()
}

func TestGOWAWebhookBotRepliesToCommandsAndEnforcesSignature(t *testing.T) {
	const secret = "super-secret-gowa-key"
	client := tests.New(t, laraveltest.Env(map[string]string{
		"GOWA_ENABLED":        "true",
		"GOWA_URL":            "http://gowa.internal:3000",
		"GOWA_WEBHOOK_SECRET": secret,
	}))
	fakeHTTP := httpclienttest.New(client).
		Respond("gowa.internal:3000/send/message", httpclienttest.JSON(map[string]any{
			"code":    "SUCCESS",
			"results": map[string]any{"message_id": "REPLY-1"},
		}))

	program := client.Create(factories.Program)
	courseClass := client.Create(factories.CourseClass.For("program", program), func(c *models.CourseClass) {
		c.Name = "Kids Starters A"
	})
	guardian := client.Create(factories.User.State(factories.Guardian), func(u *models.User) {
		u.Name = "Ibu Sari"
		u.Phone = new("081299990000")
	})
	student := client.Create(factories.User, func(u *models.User) {
		u.Name = "Dina"
		u.Phone = nil
		u.GuardianID = &guardian.ID
	})
	enrollment := models.Enrollment{
		StudentID:     student.ID,
		CourseClassID: courseClass.ID,
		SessionsQuota: 16,
		Status:        models.EnrollmentActive,
		FinalScore:    new(int64(92)),
		FinalGrade:    new("A"),
		EnrolledAt:    client.Now(),
	}
	if err := model.Create(client.Context(), &enrollment); err != nil {
		t.Fatalf("create enrollment: %v", err)
	}
	inv := models.Invoice{
		InvoiceNumber: "INV-2026-WA01",
		StudentID:     student.ID,
		Title:         "Biaya Paket Anak",
		Amount:        800000,
		DueDate:       new("2026-12-30"),
		Status:        models.InvoiceUnpaid,
	}
	if err := model.Create(client.Context(), &inv); err != nil {
		t.Fatalf("create invoice: %v", err)
	}
	reg := client.Create(factories.Registration.For("program", program), func(r *models.Registration) {
		r.RegistrationCode = "TC-2026-BOT1"
	})

	sendWebhook := func(payload map[string]any, sig string) *httptest.ResponseRecorder {
		raw, err := json.Marshal(payload)
		if err != nil {
			t.Fatalf("marshal webhook: %v", err)
		}
		req := httptest.NewRequest(http.MethodPost, "/api/webhooks/gowa", bytes.NewReader(raw))
		req.Header.Set("Content-Type", "application/json")
		if sig == "AUTO" {
			req.Header.Set("X-Hub-Signature-256", signGOWAPayload(secret, raw))
		} else if sig != "" {
			req.Header.Set("X-Hub-Signature-256", sig)
		}
		res := client.Do(req)
		rec := httptest.NewRecorder()
		rec.Code = res.Status
		rec.Body.WriteString(res.Body)
		return rec
	}

	// 1. Invalid signature is rejected with 401
	rec := sendWebhook(map[string]any{
		"event": "message",
		"payload": map[string]any{
			"id":         "IN-1",
			"from":       "6281299990000@s.whatsapp.net",
			"body":       "jadwal",
			"is_from_me": false,
		},
	}, "sha256=invalid")
	if rec.Code != http.StatusUnauthorized {
		t.Fatalf("invalid signature status = %d, want 401", rec.Code)
	}

	// 2. Guardian asks "jadwal" -> bot replies with child's class
	rec = sendWebhook(map[string]any{
		"event": "message",
		"payload": map[string]any{
			"id":         "IN-2",
			"from":       "6281299990000@s.whatsapp.net",
			"from_name":  "Ibu Sari",
			"body":       "jadwal",
			"is_from_me": false,
		},
	}, "AUTO")
	if rec.Code != http.StatusOK {
		t.Fatalf("jadwal webhook status = %d, want 200", rec.Code)
	}
	fakeHTTP.AssertSent(func(req *httpclienttest.Request) bool {
		return req.Data()["phone"] == "6281299990000@s.whatsapp.net" &&
			req.Data()["reply_message_id"] == "IN-2" &&
			strings.Contains(fmt.Sprint(req.Data()["message"]), "Kids Starters A")
	})

	// 3. Guardian asks "tagihan" -> bot replies with unpaid invoice
	rec = sendWebhook(map[string]any{
		"event": "message",
		"payload": map[string]any{
			"id":         "IN-3",
			"from":       "6281299990000@s.whatsapp.net",
			"body":       "tagihan",
			"is_from_me": false,
		},
	}, "AUTO")
	if rec.Code != http.StatusOK {
		t.Fatalf("tagihan webhook status = %d, want 200", rec.Code)
	}
	fakeHTTP.AssertSent(func(req *httpclienttest.Request) bool {
		return req.Data()["reply_message_id"] == "IN-3" &&
			strings.Contains(fmt.Sprint(req.Data()["message"]), "INV-2026-WA01")
	})

	// 4. Guest checks "status TC-2026-BOT1"
	rec = sendWebhook(map[string]any{
		"event": "message",
		"payload": map[string]any{
			"id":         "IN-4",
			"from":       "628111112222@s.whatsapp.net",
			"body":       "status " + reg.RegistrationCode,
			"is_from_me": false,
		},
	}, "AUTO")
	if rec.Code != http.StatusOK {
		t.Fatalf("status webhook status = %d, want 200", rec.Code)
	}
	fakeHTTP.AssertSent(func(req *httpclienttest.Request) bool {
		return req.Data()["phone"] == "628111112222@s.whatsapp.net" &&
			strings.Contains(fmt.Sprint(req.Data()["message"]), "TC-2026-BOT1")
	})

	// 5. Self messages and group messages are ignored (sent count stays 3)
	_ = sendWebhook(map[string]any{
		"event": "message",
		"payload": map[string]any{
			"id":         "IN-5",
			"from":       "6281299990000@s.whatsapp.net",
			"body":       "menu",
			"is_from_me": true,
		},
	}, "AUTO")
	_ = sendWebhook(map[string]any{
		"event": "message",
		"payload": map[string]any{
			"id":         "IN-6",
			"from":       "120363000000000@g.us",
			"body":       "menu",
			"is_from_me": false,
		},
	}, "AUTO")
	fakeHTTP.AssertSentCount(3)
}

func TestAdminWhatsAppPanelShowsStatusAndSendsTestMessage(t *testing.T) {
	client := tests.New(t, laraveltest.Env(map[string]string{
		"GOWA_ENABLED": "true",
		"GOWA_URL":     "http://gowa.internal:3000",
	}))
	fakeHTTP := httpclienttest.New(client).
		Respond("gowa.internal:3000/app/devices", httpclienttest.JSON(map[string]any{
			"code": "SUCCESS",
			"results": []map[string]any{
				{"name": "Tiara Official", "device": "6281100009999@s.whatsapp.net"},
			},
		})).
		Respond("gowa.internal:3000/send/message", httpclienttest.JSON(map[string]any{
			"code":    "SUCCESS",
			"results": map[string]any{"message_id": "TEST-999"},
		}))

	admin := client.Create(factories.User.State(factories.Admin))
	student := client.Create(factories.User)

	client.ActingAs(&student).Get("/admin/whatsapp").AssertForbidden()

	client.ActingAs(&admin).
		Get("/admin/whatsapp").
		AssertOK().
		AssertInertia("Admin/WhatsApp/Index").
		AssertProp("status.connected", true)

	client.ActingAs(&admin).
		From("/admin/whatsapp").
		PostJSON("/admin/whatsapp/test", map[string]any{
			"phone":   "0812-3456-7890",
			"message": "Tes koneksi GOWA",
		}).
		AssertRedirectBack()

	fakeHTTP.AssertSent(func(req *httpclienttest.Request) bool {
		return req.Method == http.MethodPost &&
			strings.HasSuffix(req.URL, "/send/message") &&
			req.Data()["phone"] == "6281234567890@s.whatsapp.net"
	})

	client.AssertDatabaseHas("whatsapp_logs", db.Values{
		"phone":               "6281234567890",
		"event_type":          "admin_test",
		"status":              models.WhatsAppStatusSent,
		"provider_message_id": "TEST-999",
	})
}
