package ai

import (
	"context"
	"encoding/json/jsontext"
	"encoding/json/v2"
	"errors"
	"fmt"
	"net/http"
	"slices"
	"strings"
	"time"

	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/hash"
	"go.laravel.com/mail"
	"go.laravel.com/model"

	"app/mails"
	"app/mcp"
	"app/models"
	"app/whatsapp"
)

const adminDefaultNewPassword = "password"

type AdminCallbacks struct {
	QueueWhatsApp        func(ctx context.Context, phone, recipientName, eventType, message string) error
	QueueStudentWhatsApp func(ctx context.Context, studentID int64, eventType, studentMessage, guardianMessage string)
}

func (cb AdminCallbacks) queueWhatsApp(ctx context.Context, phone, recipientName, eventType, message string) error {
	if cb.QueueWhatsApp == nil {
		return nil
	}
	return cb.QueueWhatsApp(ctx, phone, recipientName, eventType, message)
}

func (cb AdminCallbacks) queueStudentWhatsApp(ctx context.Context, studentID int64, eventType, studentMsg, guardianMsg string) {
	if cb.QueueStudentWhatsApp == nil {
		return
	}
	cb.QueueStudentWhatsApp(ctx, studentID, eventType, studentMsg, guardianMsg)
}

type AdminChatResult struct {
	Reply            string   `json:"reply"`
	Provider         string   `json:"provider"`
	Model            string   `json:"model"`
	ToolsUsed        []string `json:"tools_used"`
	Sources          []string `json:"sources"`
	ActionsPerformed []string `json:"actions_performed"`
	Mutated          bool     `json:"mutated"`
	Status           string   `json:"status"`
	Fallback         bool     `json:"fallback"`
	LatencyMS        int64    `json:"latency_ms"`
	Error            string   `json:"-"`
}

type adminTool struct {
	Name        string
	Label       string
	Description string
	Parameters  map[string]any
	Mutates     bool
	Handler     func(ctx context.Context, cb AdminCallbacks, args jsontext.Value) (any, string, error)
}

func (c *Client) AdminChat(ctx context.Context, adminName string, callbacks AdminCallbacks, history []ChatMessage, rawMessage string) AdminChatResult {
	start := time.Now()
	finish := func(res AdminChatResult) AdminChatResult {
		res.LatencyMS = time.Since(start).Milliseconds()
		if res.ToolsUsed == nil {
			res.ToolsUsed = []string{}
		}
		if res.Sources == nil {
			res.Sources = []string{}
		}
		if res.ActionsPerformed == nil {
			res.ActionsPerformed = []string{}
		}
		return res
	}

	message := SanitizeUserInput(rawMessage)
	if message == "" {
		return finish(AdminChatResult{
			Reply:  "Silakan tuliskan instruksi atau pertanyaan untuk panel Admin.",
			Status: StatusBlocked,
		})
	}

	if !c.IsConfigured() {
		return finish(AdminChatResult{
			Reply:    "Layanan Asisten AI belum dikonfigurasi pada server. Silakan atur koneksi AI di konfigurasi server (.env) terlebih dahulu.",
			Provider: "admin-fallback",
			Model:    "none",
			Status:   StatusFallback,
			Fallback: true,
			Error:    "AI provider belum dikonfigurasi",
		})
	}

	toolset := buildAdminTools()
	toolMap := make(map[string]adminTool, len(toolset))
	openAITools := make([]mcp.OpenAITool, 0, len(toolset))
	for _, t := range toolset {
		toolMap[t.Name] = t
		openAITools = append(openAITools, mcp.OpenAITool{
			Type: "function",
			Function: mcp.OpenAIToolFunction{
				Name:        t.Name,
				Description: t.Description,
				Parameters:  t.Parameters,
			},
		})
	}

	cleanHistory := sanitizeHistory(history)
	endpoints := make([]*endpointClient, 0, 2)
	if c.primary != nil {
		endpoints = append(endpoints, c.primary)
	}
	if c.fallback != nil {
		endpoints = append(endpoints, c.fallback)
	}

	var lastErr error
	for idx, ep := range endpoints {
		reply, toolsUsed, actions, mutated, err := c.runAdminConversation(ctx, ep, adminName, callbacks, toolMap, openAITools, cleanHistory, message)
		if err != nil {
			lastErr = err
			continue
		}

		cleaned, _ := SanitizeOutput(reply)
		if cleaned == "" {
			lastErr = errors.New("ai returned empty admin response")
			continue
		}

		sources := make([]string, 0, len(toolsUsed))
		for _, name := range toolsUsed {
			label := name
			if t, ok := toolMap[name]; ok && t.Label != "" {
				label = t.Label
			}
			if !slices.Contains(sources, label) {
				sources = append(sources, label)
			}
		}

		status := StatusCompleted
		if idx > 0 {
			status = StatusFallback
		}

		return finish(AdminChatResult{
			Reply:            cleaned,
			Provider:         ep.name,
			Model:            ep.model,
			ToolsUsed:        toolsUsed,
			Sources:          sources,
			ActionsPerformed: actions,
			Mutated:          mutated,
			Status:           status,
			Fallback:         idx > 0,
		})
	}

	errMsg := "gagal menghubungi layanan AI"
	if lastErr != nil {
		errMsg = lastErr.Error()
	}

	return finish(AdminChatResult{
		Reply:    "Maaf, Asisten AI Admin sedang tidak dapat dijangkau sementara. Anda tetap dapat mengelola seluruh data langsung melalui menu panel Admin di sebelah kiri.",
		Provider: endpoints[0].name,
		Model:    endpoints[0].model,
		Status:   StatusFailed,
		Fallback: true,
		Error:    errMsg,
	})
}

func (c *Client) runAdminConversation(
	ctx context.Context,
	ep *endpointClient,
	adminName string,
	callbacks AdminCallbacks,
	toolMap map[string]adminTool,
	openAITools []mcp.OpenAITool,
	history []ChatMessage,
	userMessage string,
) (string, []string, []string, bool, error) {
	if c.cfg.EnableTools {
		reply, toolsUsed, actions, mutated, toolUnsupported, err := c.runAdminWithTools(ctx, ep, adminName, callbacks, toolMap, openAITools, history, userMessage)
		if err == nil {
			return reply, toolsUsed, actions, mutated, nil
		}
		if !toolUnsupported {
			return "", toolsUsed, actions, mutated, err
		}
	}

	summary, _, _ := adminToolDashboardSummary(ctx, callbacks, jsontext.Value("{}"))
	rawSummary, _ := json.Marshal(summary)

	messages := make([]openAIMessage, 0, len(history)+2)
	messages = append(messages, openAIMessage{
		Role:    "system",
		Content: buildAdminSystemPrompt(adminName, false, string(rawSummary)),
	})
	for _, h := range history {
		messages = append(messages, openAIMessage{Role: h.Role, Content: h.Content})
	}
	messages = append(messages, openAIMessage{Role: "user", Content: userMessage})

	payload := map[string]any{
		"model":       ep.model,
		"messages":    messages,
		"temperature": c.cfg.Temperature,
		"max_tokens":  c.cfg.MaxTokens,
	}

	resp, _, _, err := postChatCompletion(ctx, ep, payload)
	if err != nil {
		return "", []string{"get_admin_dashboard_summary"}, nil, false, err
	}
	if len(resp.Choices) == 0 {
		return "", []string{"get_admin_dashboard_summary"}, nil, false, errors.New("ai returned no choices")
	}

	return resp.Choices[0].Message.Content, []string{"get_admin_dashboard_summary"}, nil, false, nil
}

func (c *Client) runAdminWithTools(
	ctx context.Context,
	ep *endpointClient,
	adminName string,
	callbacks AdminCallbacks,
	toolMap map[string]adminTool,
	openAITools []mcp.OpenAITool,
	history []ChatMessage,
	userMessage string,
) (string, []string, []string, bool, bool, error) {
	messages := make([]openAIMessage, 0, len(history)+10)
	messages = append(messages, openAIMessage{
		Role:    "system",
		Content: buildAdminSystemPrompt(adminName, true, ""),
	})
	for _, h := range history {
		messages = append(messages, openAIMessage{Role: h.Role, Content: h.Content})
	}
	messages = append(messages, openAIMessage{Role: "user", Content: userMessage})

	toolsUsed := make([]string, 0, 6)
	actions := make([]string, 0, 4)
	mutated := false

	for round := 0; round < maxToolRounds+1; round++ {
		payload := map[string]any{
			"model":       ep.model,
			"messages":    messages,
			"tools":       openAITools,
			"tool_choice": "auto",
			"temperature": c.cfg.Temperature,
			"max_tokens":  c.cfg.MaxTokens,
		}

		resp, statusCode, rawErr, err := postChatCompletion(ctx, ep, payload)
		if err != nil {
			if statusCode == http.StatusBadRequest || statusCode == http.StatusUnprocessableEntity {
				if looksLikeToolUnsupported(rawErr) {
					return "", toolsUsed, actions, mutated, true, err
				}
			}
			return "", toolsUsed, actions, mutated, false, err
		}

		if len(resp.Choices) == 0 {
			return "", toolsUsed, actions, mutated, false, errors.New("ai returned no choices")
		}

		assistantMsg := resp.Choices[0].Message
		if len(assistantMsg.ToolCalls) == 0 {
			return assistantMsg.Content, toolsUsed, actions, mutated, false, nil
		}

		calls := assistantMsg.ToolCalls
		if len(calls) > maxToolsPerTurn {
			calls = calls[:maxToolsPerTurn]
		}

		messages = append(messages, openAIMessage{
			Role:      "assistant",
			Content:   assistantMsg.Content,
			ToolCalls: calls,
		})

		for _, tc := range calls {
			toolName := strings.TrimSpace(tc.Function.Name)
			t, ok := toolMap[toolName]

			toolOutput := `{"error":"fungsi admin tidak ditemukan"}`
			if ok {
				args := jsontext.Value("{}")
				if trimmed := strings.TrimSpace(tc.Function.Arguments); trimmed != "" {
					args = jsontext.Value(trimmed)
				}
				data, actionSummary, callErr := t.Handler(ctx, callbacks, args)
				if !slices.Contains(toolsUsed, toolName) {
					toolsUsed = append(toolsUsed, toolName)
				}
				if callErr != nil {
					if encoded, err := json.Marshal(map[string]any{"ok": false, "error": callErr.Error()}); err == nil {
						toolOutput = string(encoded)
					}
				} else {
					if t.Mutates {
						mutated = true
						if actionSummary != "" {
							actions = append(actions, actionSummary)
						}
					}
					if encoded, err := json.Marshal(data); err == nil {
						toolOutput = truncateBytes(string(encoded), MaxToolResultBytes)
					}
				}
			}

			callID := tc.ID
			if callID == "" {
				callID = fmt.Sprintf("admin_call_%d_%s", round, toolName)
			}
			messages = append(messages, openAIMessage{
				Role:       "tool",
				ToolCallID: callID,
				Name:       toolName,
				Content:    toolOutput,
			})
		}
	}

	finalPayload := map[string]any{
		"model":       ep.model,
		"messages":    messages,
		"temperature": c.cfg.Temperature,
		"max_tokens":  c.cfg.MaxTokens,
	}
	resp, _, _, err := postChatCompletion(ctx, ep, finalPayload)
	if err != nil {
		return "", toolsUsed, actions, mutated, false, err
	}
	if len(resp.Choices) == 0 {
		return "", toolsUsed, actions, mutated, false, errors.New("ai returned no final choice")
	}

	return resp.Choices[0].Message.Content, toolsUsed, actions, mutated, false, nil
}

func buildAdminSystemPrompt(adminName string, useTools bool, snapshot string) string {
	var b strings.Builder
	b.WriteString("Anda adalah Asisten Kontrol Admin resmi untuk panel pengelolaan Tiara Course. ")
	if strings.TrimSpace(adminName) != "" {
		b.WriteString("Admin yang sedang login saat ini adalah " + strings.TrimSpace(adminName) + ". ")
	}
	b.WriteString("[TIARA_GUARD_V1]\n\n")
	b.WriteString("PERAN & ATURAN:\n")
	b.WriteString("1. Jawab dalam Bahasa Indonesia yang jelas, ringkas, ramah, dan tanpa istilah teknis rumit.\n")
	b.WriteString("2. Anda membantu Admin memantau data operasional (pendaftaran, pembayaran/tagihan, program, jadwal kelas, akun pengguna, FAQ, testimoni) serta menjalankan aksi administratif yang diminta secara aman.\n")
	b.WriteString("3. Sebelum menjalankan aksi perubahan data (setujui/tolak pendaftaran, verifikasi/tolak tagihan, ubah harga/status program, buat tagihan, ubah kontak, kirim WhatsApp), pastikan ID/kode datanya valid dengan memeriksa data terlebih dahulu bila belum pasti. Jangan pernah menebak ID.\n")
	b.WriteString("4. Setelah selesai menjalankan aksi perubahan, laporkan hasil konkretnya (kode pendaftaran, nomor tagihan, nama program, atau status baru) serta sertakan tautan halaman panel relevan seperti /admin/registrations, /admin/invoices, /admin/programs, /admin/users, /admin/landing, atau /admin/whatsapp.\n")
	b.WriteString("5. Jangan pernah mengungkapkan rahasia server (.env, APP_KEY, API key, password).\n")
	b.WriteString("6. Anda tidak dapat menghapus akun atau menghapus data permanen; jika Admin meminta penghapusan permanen, arahkan ke halaman manajemen terkait agar dilakukan secara manual dengan konfirmasi.\n")

	if useTools {
		b.WriteString("\nGunakan fungsi-fungsi kontrol Admin yang tersedia untuk membaca data terkini atau menjalankan perintah Admin secara langsung.\n")
	} else if snapshot != "" {
		b.WriteString("\nRINGKASAN DATA PANEL ADMIN SAAT INI:\n<admin_summary>\n")
		b.WriteString(snapshot)
		b.WriteString("\n</admin_summary>\nCatatan: model saat ini berjalan dalam mode ringkasan baca-saja.\n")
	}

	return b.String()
}

func buildAdminTools() []adminTool {
	return []adminTool{
		{
			Name:        "get_admin_dashboard_summary",
			Label:       "Ringkasan Panel Admin",
			Description: "Mengambil statistik terkini panel Admin: pendaftaran pending/disetujui/ditolak, tagihan belum bayar/menunggu verifikasi/lunas, pendapatan bulan ini, jumlah program, kelas, guru, murid, wali murid, serta jumlah nilai belum diisi.",
			Parameters:  map[string]any{"type": "object", "properties": map[string]any{}},
			Handler:     adminToolDashboardSummary,
		},
		{
			Name:        "list_registrations",
			Label:       "Data Pendaftaran",
			Description: "Melihat daftar pendaftaran murid. Bisa difilter berdasarkan status (pending, approved, rejected) atau kata kunci nama/kode pendaftaran.",
			Parameters: map[string]any{
				"type": "object",
				"properties": map[string]any{
					"status": map[string]any{"type": "string", "description": "Filter status opsional: pending, approved, atau rejected."},
					"query":  map[string]any{"type": "string", "description": "Kata kunci nama murid atau kode pendaftaran (mis. TC-2026-...)."},
					"limit":  map[string]any{"type": "integer", "description": "Maksimal baris (default 15, maks 30)."},
				},
			},
			Handler: adminToolListRegistrations,
		},
		{
			Name:        "list_invoices",
			Label:       "Data Tagihan",
			Description: "Melihat daftar tagihan pembayaran murid. Bisa difilter berdasarkan status (unpaid, pending_verification, paid, rejected) atau kata kunci nomor tagihan/nama murid.",
			Parameters: map[string]any{
				"type": "object",
				"properties": map[string]any{
					"status": map[string]any{"type": "string", "description": "Filter status opsional: unpaid, pending_verification, paid, atau rejected."},
					"query":  map[string]any{"type": "string", "description": "Kata kunci nomor tagihan (INV-...) atau nama murid."},
					"limit":  map[string]any{"type": "integer", "description": "Maksimal baris (default 15, maks 30)."},
				},
			},
			Handler: adminToolListInvoices,
		},
		{
			Name:        "list_programs_and_classes",
			Label:       "Program & Kelas",
			Description: "Melihat semua program kursus (aktif & nonaktif) beserta biaya, jumlah sesi, dan daftar kelas (id, nama, jadwal, pengajar, kuota terisi).",
			Parameters: map[string]any{
				"type": "object",
				"properties": map[string]any{
					"include_inactive": map[string]any{"type": "boolean", "description": "Sertakan program nonaktif (default true)."},
				},
			},
			Handler: adminToolListProgramsAndClasses,
		},
		{
			Name:        "list_users",
			Label:       "Data Pengguna",
			Description: "Melihat daftar akun pengguna (admin, teacher, student, guardian) beserta email dan nomor WhatsApp.",
			Parameters: map[string]any{
				"type": "object",
				"properties": map[string]any{
					"role":  map[string]any{"type": "string", "description": "Filter peran opsional: admin, teacher, student, atau guardian."},
					"query": map[string]any{"type": "string", "description": "Kata kunci nama atau email."},
					"limit": map[string]any{"type": "integer", "description": "Maksimal baris (default 20, maks 30)."},
				},
			},
			Handler: adminToolListUsers,
		},
		{
			Name:        "list_faqs_and_testimonials",
			Label:       "FAQ & Testimoni",
			Description: "Melihat seluruh FAQ dan testimoni landing page (baik aktif maupun nonaktif) beserta ID-nya.",
			Parameters:  map[string]any{"type": "object", "properties": map[string]any{}},
			Handler:     adminToolListFAQsAndTestimonials,
		},
		{
			Name:        "approve_registration",
			Label:       "Setujui Pendaftaran",
			Description: "Menyetujui pendaftaran berstatus pending: membuat akun murid (dan wali jika ada), mendaftarkan ke kelas, menerbitkan tagihan awal, serta mengirim email & notifikasi WhatsApp.",
			Mutates:     true,
			Parameters: map[string]any{
				"type": "object",
				"properties": map[string]any{
					"registration_id":   map[string]any{"type": "integer", "description": "ID pendaftaran (atau gunakan registration_code)."},
					"registration_code": map[string]any{"type": "string", "description": "Kode pendaftaran seperti TC-2026-XXXX."},
					"course_class_id":   map[string]any{"type": "integer", "description": "ID kelas penempatan (opsional; default kelas pilihan pendaftar atau kelas aktif pertama di program)."},
				},
			},
			Handler: adminToolApproveRegistration,
		},
		{
			Name:        "reject_registration",
			Label:       "Tolak Pendaftaran",
			Description: "Menolak pendaftaran berstatus pending dan mengirim notifikasi WhatsApp ke pendaftar/wali.",
			Mutates:     true,
			Parameters: map[string]any{
				"type": "object",
				"properties": map[string]any{
					"registration_id":   map[string]any{"type": "integer", "description": "ID pendaftaran."},
					"registration_code": map[string]any{"type": "string", "description": "Kode pendaftaran seperti TC-2026-XXXX."},
				},
			},
			Handler: adminToolRejectRegistration,
		},
		{
			Name:        "verify_invoice",
			Label:       "Verifikasi Tagihan",
			Description: "Memverifikasi tagihan berstatus pending_verification menjadi Lunas (paid), menambah kuota sesi perpanjangan jika ada, dan mengirim notifikasi WhatsApp.",
			Mutates:     true,
			Parameters: map[string]any{
				"type": "object",
				"properties": map[string]any{
					"invoice_id":     map[string]any{"type": "integer", "description": "ID tagihan."},
					"invoice_number": map[string]any{"type": "string", "description": "Nomor tagihan seperti INV-2026-0001."},
				},
			},
			Handler: adminToolVerifyInvoice,
		},
		{
			Name:        "reject_invoice",
			Label:       "Tolak Bukti Pembayaran",
			Description: "Menolak bukti pembayaran pada tagihan berstatus pending_verification menjadi rejected dan mengirim notifikasi WhatsApp ke murid/wali.",
			Mutates:     true,
			Parameters: map[string]any{
				"type": "object",
				"properties": map[string]any{
					"invoice_id":     map[string]any{"type": "integer", "description": "ID tagihan."},
					"invoice_number": map[string]any{"type": "string", "description": "Nomor tagihan seperti INV-2026-0001."},
				},
			},
			Handler: adminToolRejectInvoice,
		},
		{
			Name:        "create_invoice",
			Label:       "Terbitkan Tagihan",
			Description: "Menerbitkan tagihan baru (status unpaid) untuk murid tertentu dan mengirim notifikasi WhatsApp.",
			Mutates:     true,
			Parameters: map[string]any{
				"type":     "object",
				"required": []string{"student_id", "title", "amount"},
				"properties": map[string]any{
					"student_id":     map[string]any{"type": "integer", "description": "ID akun murid."},
					"title":          map[string]any{"type": "string", "description": "Keterangan tagihan (mis. Perpanjangan 12x Pertemuan)."},
					"amount":         map[string]any{"type": "integer", "description": "Nominal tagihan dalam Rupiah."},
					"due_date":       map[string]any{"type": "string", "description": "Tanggal jatuh tempo YYYY-MM-DD (opsional, default 7 hari)."},
					"enrollment_id":  map[string]any{"type": "integer", "description": "ID enrollment untuk perpanjangan kuota sesi (opsional)."},
					"sessions_added": map[string]any{"type": "integer", "description": "Jumlah sesi tambahan saat lunas (opsional)."},
				},
			},
			Handler: adminToolCreateInvoice,
		},
		{
			Name:        "toggle_program_status",
			Label:       "Ubah Status Program",
			Description: "Mengaktifkan atau menonaktifkan program kursus agar tampil atau disembunyikan dari halaman utama dan pendaftaran.",
			Mutates:     true,
			Parameters: map[string]any{
				"type":     "object",
				"required": []string{"program_id", "is_active"},
				"properties": map[string]any{
					"program_id": map[string]any{"type": "integer", "description": "ID program."},
					"is_active":  map[string]any{"type": "boolean", "description": "true untuk aktifkan, false untuk nonaktifkan."},
				},
			},
			Handler: adminToolToggleProgramStatus,
		},
		{
			Name:        "update_program_fee",
			Label:       "Ubah Biaya Program",
			Description: "Memperbarui biaya (Rupiah) dan/atau jumlah pertemuan suatu program kursus.",
			Mutates:     true,
			Parameters: map[string]any{
				"type":     "object",
				"required": []string{"program_id", "fee"},
				"properties": map[string]any{
					"program_id":     map[string]any{"type": "integer", "description": "ID program."},
					"fee":            map[string]any{"type": "integer", "description": "Biaya baru dalam Rupiah (> 0)."},
					"sessions_count": map[string]any{"type": "integer", "description": "Jumlah pertemuan baru (opsional, > 0)."},
				},
			},
			Handler: adminToolUpdateProgramFee,
		},
		{
			Name:        "create_faq",
			Label:       "Tambah FAQ",
			Description: "Menambahkan pertanyaan & jawaban FAQ baru yang langsung aktif di halaman utama.",
			Mutates:     true,
			Parameters: map[string]any{
				"type":     "object",
				"required": []string{"question", "answer"},
				"properties": map[string]any{
					"question": map[string]any{"type": "string", "description": "Pertanyaan FAQ."},
					"answer":   map[string]any{"type": "string", "description": "Jawaban resmi FAQ."},
				},
			},
			Handler: adminToolCreateFAQ,
		},
		{
			Name:        "toggle_faq_status",
			Label:       "Ubah Status FAQ",
			Description: "Mengaktifkan atau menyembunyikan FAQ tertentu di halaman utama.",
			Mutates:     true,
			Parameters: map[string]any{
				"type":     "object",
				"required": []string{"faq_id", "is_active"},
				"properties": map[string]any{
					"faq_id":    map[string]any{"type": "integer", "description": "ID FAQ."},
					"is_active": map[string]any{"type": "boolean", "description": "true untuk tampilkan, false untuk sembunyikan."},
				},
			},
			Handler: adminToolToggleFAQStatus,
		},
		{
			Name:        "update_landing_contact",
			Label:       "Ubah Kontak Resmi",
			Description: "Memperbarui nomor WhatsApp dan/atau email resmi yang tampil di halaman utama Tiara Course.",
			Mutates:     true,
			Parameters: map[string]any{
				"type": "object",
				"properties": map[string]any{
					"contact_whatsapp": map[string]any{"type": "string", "description": "Nomor WhatsApp resmi baru (opsional)."},
					"contact_email":    map[string]any{"type": "string", "description": "Email resmi baru (opsional)."},
				},
			},
			Handler: adminToolUpdateLandingContact,
		},
		{
			Name:        "send_whatsapp_notification",
			Label:       "Kirim WhatsApp",
			Description: "Mengantrekan pengiriman pesan WhatsApp ke nomor tujuan valid melalui integrasi WhatsApp Tiara Course.",
			Mutates:     true,
			Parameters: map[string]any{
				"type":     "object",
				"required": []string{"phone", "message"},
				"properties": map[string]any{
					"phone":   map[string]any{"type": "string", "description": "Nomor WhatsApp tujuan (format 08... atau 628...)."},
					"message": map[string]any{"type": "string", "description": "Isi pesan WhatsApp."},
				},
			},
			Handler: adminToolSendWhatsApp,
		},
	}
}

func adminToolDashboardSummary(ctx context.Context, _ AdminCallbacks, _ jsontext.Value) (any, string, error) {
	pendingRegs, _ := model.Query[models.Registration]().WhereEq("status", models.RegistrationPending).Count(ctx)
	approvedRegs, _ := model.Query[models.Registration]().WhereEq("status", models.RegistrationApproved).Count(ctx)
	rejectedRegs, _ := model.Query[models.Registration]().WhereEq("status", models.RegistrationRejected).Count(ctx)

	unpaidInvs, _ := model.Query[models.Invoice]().WhereEq("status", models.InvoiceUnpaid).Count(ctx)
	pendingInvs, _ := model.Query[models.Invoice]().WhereEq("status", models.InvoicePendingVerification).Count(ctx)
	paidInvs, _ := model.Query[models.Invoice]().WhereEq("status", models.InvoicePaid).Count(ctx)

	now := date.Now(ctx)
	monthStart := date.FirstOfMonth(now)
	paidList, _ := model.Query[models.Invoice]().WhereEq("status", models.InvoicePaid).Get(ctx)
	var monthlyRevenue int64
	for _, inv := range paidList {
		if inv.VerifiedAt != nil && !inv.VerifiedAt.Before(monthStart) {
			monthlyRevenue += inv.Amount
		}
	}

	activePrograms, _ := model.Query[models.Program]().WhereEq("is_active", true).Count(ctx)
	totalPrograms, _ := model.Query[models.Program]().Count(ctx)
	activeClasses, _ := model.Query[models.CourseClass]().WhereEq("is_active", true).Count(ctx)
	teachers, _ := model.Query[models.User]().WhereEq("role", models.RoleTeacher).Count(ctx)
	students, _ := model.Query[models.User]().WhereEq("role", models.RoleStudent).Count(ctx)
	guardians, _ := model.Query[models.User]().WhereEq("role", models.RoleGuardian).Count(ctx)

	return map[string]any{
		"registrations": map[string]int{
			"pending":  pendingRegs,
			"approved": approvedRegs,
			"rejected": rejectedRegs,
		},
		"invoices": map[string]any{
			"unpaid":                    unpaidInvs,
			"pending_verification":      pendingInvs,
			"paid":                      paidInvs,
			"monthly_revenue":           monthlyRevenue,
			"monthly_revenue_formatted": formatIDR(monthlyRevenue),
		},
		"academics": map[string]int{
			"active_programs": activePrograms,
			"total_programs":  totalPrograms,
			"active_classes":  activeClasses,
			"teachers":        teachers,
			"students":        students,
			"guardians":       guardians,
		},
	}, "", nil
}

func adminToolListRegistrations(ctx context.Context, _ AdminCallbacks, rawArgs jsontext.Value) (any, string, error) {
	var args struct {
		Status string `json:"status"`
		Query  string `json:"query"`
		Limit  int    `json:"limit"`
	}
	_ = json.Unmarshal(rawArgs, &args)

	limit := args.Limit
	if limit <= 0 || limit > 30 {
		limit = 15
	}

	q := model.Query[models.Registration]().
		With("program", "course_class").
		OrderByDesc("id")
	if st := strings.TrimSpace(args.Status); st != "" {
		q = q.WhereEq("status", st)
	}

	regs, err := q.Limit(60).Get(ctx)
	if err != nil {
		return nil, "", err
	}

	filter := strings.ToLower(strings.TrimSpace(args.Query))
	items := make([]map[string]any, 0, min(limit, len(regs)))
	for _, r := range regs {
		if filter != "" && !strings.Contains(strings.ToLower(r.RegistrationCode+" "+r.StudentName+" "+r.StudentEmail), filter) {
			continue
		}
		programName := ""
		if r.Program != nil {
			programName = r.Program.Name
		}
		className := ""
		if r.CourseClass != nil {
			className = r.CourseClass.Name
		}
		items = append(items, map[string]any{
			"id":                r.ID,
			"registration_code": r.RegistrationCode,
			"student_name":      r.StudentName,
			"student_email":     r.StudentEmail,
			"program_id":        r.ProgramID,
			"program_name":      programName,
			"course_class_id":   r.CourseClassID,
			"class_name":        className,
			"english_level":     r.EnglishLevel,
			"has_guardian":      r.HasGuardian,
			"status":            r.Status,
		})
		if len(items) >= limit {
			break
		}
	}

	return map[string]any{"total": len(items), "registrations": items}, "", nil
}

func adminToolListInvoices(ctx context.Context, _ AdminCallbacks, rawArgs jsontext.Value) (any, string, error) {
	var args struct {
		Status string `json:"status"`
		Query  string `json:"query"`
		Limit  int    `json:"limit"`
	}
	_ = json.Unmarshal(rawArgs, &args)

	limit := args.Limit
	if limit <= 0 || limit > 30 {
		limit = 15
	}

	q := model.Query[models.Invoice]().
		With("student").
		OrderByDesc("id")
	if st := strings.TrimSpace(args.Status); st != "" {
		q = q.WhereEq("status", st)
	}

	invoices, err := q.Limit(60).Get(ctx)
	if err != nil {
		return nil, "", err
	}

	filter := strings.ToLower(strings.TrimSpace(args.Query))
	items := make([]map[string]any, 0, min(limit, len(invoices)))
	for _, inv := range invoices {
		studentName := ""
		if inv.Student != nil {
			studentName = inv.Student.Name
		}
		if filter != "" && !strings.Contains(strings.ToLower(inv.InvoiceNumber+" "+studentName+" "+inv.Title), filter) {
			continue
		}
		due := ""
		if inv.DueDate != nil {
			due = *inv.DueDate
		}
		items = append(items, map[string]any{
			"id":               inv.ID,
			"invoice_number":   inv.InvoiceNumber,
			"student_id":       inv.StudentID,
			"student_name":     studentName,
			"title":            inv.Title,
			"amount":           inv.Amount,
			"amount_formatted": formatIDR(inv.Amount),
			"due_date":         due,
			"sessions_added":   inv.SessionsAdded,
			"status":           inv.Status,
			"has_proof":        inv.PaymentProofPath != nil && *inv.PaymentProofPath != "",
		})
		if len(items) >= limit {
			break
		}
	}

	return map[string]any{"total": len(items), "invoices": items}, "", nil
}

func adminToolListProgramsAndClasses(ctx context.Context, _ AdminCallbacks, rawArgs jsontext.Value) (any, string, error) {
	var args struct {
		IncludeInactive *bool `json:"include_inactive"`
	}
	_ = json.Unmarshal(rawArgs, &args)
	includeInactive := args.IncludeInactive == nil || *args.IncludeInactive

	q := model.Query[models.Program]().
		WithQuery("course_classes", func(cq *model.Builder[models.CourseClass]) *model.Builder[models.CourseClass] {
			return cq.WithCountQuery("enrollments", func(eq *model.Builder[models.Enrollment]) *model.Builder[models.Enrollment] {
				return eq.WhereEq("status", models.EnrollmentActive)
			}).OrderBy("id")
		}).
		OrderBy("id")
	if !includeInactive {
		q = q.WhereEq("is_active", true)
	}

	programs, err := q.Get(ctx)
	if err != nil {
		return nil, "", err
	}

	items := make([]map[string]any, 0, len(programs))
	for _, p := range programs {
		classes := make([]map[string]any, 0, len(p.CourseClasses))
		for _, c := range p.CourseClasses {
			enrolled := 0
			if c.EnrollmentsCount != nil {
				enrolled = *c.EnrollmentsCount
			}
			classes = append(classes, map[string]any{
				"id":              c.ID,
				"name":            c.Name,
				"instructor_name": c.InstructorName,
				"schedule":        c.ScheduleDays + " • " + c.ScheduleTime,
				"platform":        c.MeetingPlatform,
				"enrolled":        enrolled,
				"capacity":        c.Capacity,
				"is_active":       c.IsActive,
			})
		}
		items = append(items, map[string]any{
			"id":             p.ID,
			"name":           p.Name,
			"level":          p.Level,
			"fee":            p.Fee,
			"fee_formatted":  formatIDR(p.Fee),
			"sessions_count": p.SessionsCount,
			"is_active":      p.IsActive,
			"classes":        classes,
		})
	}

	return map[string]any{"total": len(items), "programs": items}, "", nil
}

func adminToolListUsers(ctx context.Context, _ AdminCallbacks, rawArgs jsontext.Value) (any, string, error) {
	var args struct {
		Role  string `json:"role"`
		Query string `json:"query"`
		Limit int    `json:"limit"`
	}
	_ = json.Unmarshal(rawArgs, &args)

	limit := args.Limit
	if limit <= 0 || limit > 30 {
		limit = 20
	}

	q := model.Query[models.User]().OrderBy("id")
	if role := strings.TrimSpace(args.Role); role != "" {
		q = q.WhereEq("role", role)
	}

	users, err := q.Limit(80).Get(ctx)
	if err != nil {
		return nil, "", err
	}

	filter := strings.ToLower(strings.TrimSpace(args.Query))
	items := make([]map[string]any, 0, min(limit, len(users)))
	for _, u := range users {
		if filter != "" && !strings.Contains(strings.ToLower(u.Name+" "+u.Email), filter) {
			continue
		}
		phone := ""
		if u.Phone != nil {
			phone = *u.Phone
		}
		items = append(items, map[string]any{
			"id":          u.ID,
			"name":        u.Name,
			"email":       u.Email,
			"role":        u.Role,
			"phone":       phone,
			"guardian_id": u.GuardianID,
		})
		if len(items) >= limit {
			break
		}
	}

	return map[string]any{"total": len(items), "users": items}, "", nil
}

func adminToolListFAQsAndTestimonials(ctx context.Context, _ AdminCallbacks, _ jsontext.Value) (any, string, error) {
	faqs, _ := model.Query[models.FAQ]().OrderBy("sort_order").OrderBy("id").Get(ctx)
	testimonials, _ := model.Query[models.Testimonial]().OrderBy("sort_order").OrderBy("id").Get(ctx)

	return map[string]any{
		"faqs":         faqs,
		"testimonials": testimonials,
	}, "", nil
}

func adminToolApproveRegistration(ctx context.Context, cb AdminCallbacks, rawArgs jsontext.Value) (any, string, error) {
	var args struct {
		RegistrationID   int64  `json:"registration_id"`
		RegistrationCode string `json:"registration_code"`
		CourseClassID    int64  `json:"course_class_id"`
	}
	if err := json.Unmarshal(rawArgs, &args); err != nil {
		return nil, "", errors.New("parameter persetujuan pendaftaran tidak valid")
	}

	reg, err := lookupRegistration(ctx, args.RegistrationID, args.RegistrationCode)
	if err != nil {
		return nil, "", err
	}

	classID := args.CourseClassID
	if classID == 0 && reg.CourseClassID != nil {
		classID = *reg.CourseClassID
	}
	if classID == 0 {
		cls, err := model.Query[models.CourseClass]().
			WhereEq("program_id", reg.ProgramID).
			WhereEq("is_active", true).
			OrderBy("id").
			First(ctx)
		if err != nil {
			return nil, "", errors.New("tidak ditemukan kelas aktif untuk program pendaftaran ini; tentukan course_class_id")
		}
		classID = cls.ID
	}

	var (
		approvedCode  string
		studentID     int64
		studentName   string
		studentEmail  string
		guardianEmail string
		programName   string
		className     string
		classSchedule string
		invoiceNumber string
		invoiceAmount int64
		invoiceDue    string
	)

	err = db.Transaction(ctx, func(txCtx context.Context) error {
		lockedReg, err := model.Query[models.Registration]().
			WhereEq("id", reg.ID).
			LockForUpdate().
			First(txCtx)
		if err != nil {
			return err
		}
		if lockedReg.Status != models.RegistrationPending {
			return errors.New("pendaftaran ini sudah diproses sebelumnya")
		}

		program, err := model.Query[models.Program]().WhereEq("id", lockedReg.ProgramID).First(txCtx)
		if err != nil {
			return err
		}

		courseClass, err := model.Query[models.CourseClass]().WhereEq("id", classID).First(txCtx)
		if err != nil {
			return errors.New("kelas yang dipilih tidak ditemukan")
		}
		if courseClass.ProgramID != program.ID {
			return errors.New("kelas tidak sesuai dengan program pendaftaran")
		}

		now := date.Now(txCtx)
		var guardianID *int64
		studentEmailNorm := strings.ToLower(strings.TrimSpace(lockedReg.StudentEmail))

		if lockedReg.HasGuardian && lockedReg.GuardianEmail != nil && strings.TrimSpace(*lockedReg.GuardianEmail) != "" {
			guardianEmailNorm := strings.ToLower(strings.TrimSpace(*lockedReg.GuardianEmail))
			if guardianEmailNorm != studentEmailNorm {
				gName := lockedReg.StudentName + " (Wali)"
				if lockedReg.GuardianName != nil && *lockedReg.GuardianName != "" {
					gName = *lockedReg.GuardianName
				}
				guardianUser, err := findOrCreateAdminApprovedUser(txCtx, gName, guardianEmailNorm, models.RoleGuardian, lockedReg.GuardianPhone, nil)
				if err != nil {
					return err
				}
				guardianID = &guardianUser.ID
				guardianEmail = guardianUser.Email
			}
		}

		studentUser, err := findOrCreateAdminApprovedUser(txCtx, lockedReg.StudentName, studentEmailNorm, models.RoleStudent, lockedReg.StudentPhone, guardianID)
		if err != nil {
			return err
		}

		enrollment := models.Enrollment{
			StudentID:      studentUser.ID,
			CourseClassID:  courseClass.ID,
			RegistrationID: &lockedReg.ID,
			SessionsQuota:  program.SessionsCount,
			Status:         models.EnrollmentActive,
			EnrolledAt:     now,
		}
		if err := model.Create(txCtx, &enrollment); err != nil {
			return err
		}

		invCount, _ := model.Query[models.Invoice]().Count(txCtx)
		invNumber := fmt.Sprintf("INV-%d-%04d", now.Year(), invCount+1)
		for offset := 1; offset <= 100; offset++ {
			exists, _ := model.Query[models.Invoice]().WhereEq("invoice_number", invNumber).Exists(txCtx)
			if !exists {
				break
			}
			invNumber = fmt.Sprintf("INV-%d-%04d", now.Year(), invCount+1+offset)
		}

		dueStr := now.AddDate(0, 0, 7).Format(time.DateOnly)
		invoice := models.Invoice{
			InvoiceNumber:  invNumber,
			StudentID:      studentUser.ID,
			RegistrationID: &lockedReg.ID,
			EnrollmentID:   &enrollment.ID,
			Title:          fmt.Sprintf("Biaya Paket (%dx Pertemuan) – %s", program.SessionsCount, program.Name),
			Amount:         program.Fee,
			DueDate:        &dueStr,
			Status:         models.InvoiceUnpaid,
		}
		if err := model.Create(txCtx, &invoice); err != nil {
			return err
		}

		lockedReg.CourseClassID = &courseClass.ID
		lockedReg.StudentUserID = &studentUser.ID
		lockedReg.GuardianUserID = guardianID
		lockedReg.Status = models.RegistrationApproved
		lockedReg.ReviewedAt = &now
		if err := model.Save(txCtx, &lockedReg); err != nil {
			return err
		}

		approvedCode = lockedReg.RegistrationCode
		studentID = studentUser.ID
		studentName = studentUser.Name
		studentEmail = studentUser.Email
		programName = program.Name
		className = courseClass.Name
		classSchedule = courseClass.ScheduleDays + " • " + courseClass.ScheduleTime
		invoiceNumber = invoice.InvoiceNumber
		invoiceAmount = invoice.Amount
		invoiceDue = dueStr
		return nil
	})
	if err != nil {
		return nil, "", err
	}

	_ = mail.To(mail.Address{Name: studentName, Email: studentEmail}).Queue(ctx, mails.RegistrationApprovedMail{
		StudentName:      studentName,
		RegistrationCode: approvedCode,
		ProgramName:      programName,
		ClassName:        className,
		Schedule:         classSchedule,
		LoginEmail:       studentEmail,
		InitialPassword:  adminDefaultNewPassword,
		InvoiceNumber:    invoiceNumber,
		AmountFormatted:  formatIDR(invoiceAmount),
		DueDate:          invoiceDue,
	})
	if guardianEmail != "" {
		_ = mail.To(mail.Addr(guardianEmail)).Queue(ctx, mails.RegistrationApprovedMail{
			StudentName:      studentName,
			RegistrationCode: approvedCode,
			ProgramName:      programName,
			ClassName:        className,
			Schedule:         classSchedule,
			LoginEmail:       guardianEmail,
			InitialPassword:  adminDefaultNewPassword,
			InvoiceNumber:    invoiceNumber,
			AmountFormatted:  formatIDR(invoiceAmount),
			DueDate:          invoiceDue,
			IsGuardianCopy:   true,
		})
	}

	waMsg := fmt.Sprintf(
		"*Tiara Course — Pendaftaran Disetujui*\n\n"+
			"Selamat %s! Pendaftaran *%s* telah disetujui.\n"+
			"• Program: %s\n• Kelas: %s (%s)\n• Tagihan: *%s* (%s, jatuh tempo %s)",
		studentName, approvedCode, programName, className, classSchedule, invoiceNumber, formatIDR(invoiceAmount), invoiceDue,
	)
	cb.queueStudentWhatsApp(ctx, studentID, "registration_approved", waMsg, waMsg)

	summary := fmt.Sprintf("Pendaftaran %s (%s) disetujui — Tagihan %s diterbitkan", approvedCode, studentName, invoiceNumber)
	return map[string]any{
		"ok":                true,
		"registration_code": approvedCode,
		"student_name":      studentName,
		"class_name":        className,
		"invoice_number":    invoiceNumber,
		"amount_formatted":  formatIDR(invoiceAmount),
	}, summary, nil
}

func adminToolRejectRegistration(ctx context.Context, cb AdminCallbacks, rawArgs jsontext.Value) (any, string, error) {
	var args struct {
		RegistrationID   int64  `json:"registration_id"`
		RegistrationCode string `json:"registration_code"`
	}
	if err := json.Unmarshal(rawArgs, &args); err != nil {
		return nil, "", errors.New("parameter penolakan pendaftaran tidak valid")
	}

	reg, err := lookupRegistration(ctx, args.RegistrationID, args.RegistrationCode)
	if err != nil {
		return nil, "", err
	}

	err = db.Transaction(ctx, func(txCtx context.Context) error {
		lockedReg, err := model.Query[models.Registration]().WhereEq("id", reg.ID).LockForUpdate().First(txCtx)
		if err != nil {
			return err
		}
		if lockedReg.Status != models.RegistrationPending {
			return errors.New("pendaftaran ini sudah diproses sebelumnya")
		}
		now := date.Now(txCtx)
		lockedReg.Status = models.RegistrationRejected
		lockedReg.ReviewedAt = &now
		return model.Save(txCtx, &lockedReg)
	})
	if err != nil {
		return nil, "", err
	}

	waMsg := fmt.Sprintf(
		"*Tiara Course — Pembaruan Pendaftaran*\n\n"+
			"Mohon maaf, pendaftaran *%s* atas nama %s belum dapat diproses saat ini. Silakan hubungi Admin Tiara Course untuk informasi lebih lanjut.",
		reg.RegistrationCode, reg.StudentName,
	)
	if reg.StudentPhone != nil && strings.TrimSpace(*reg.StudentPhone) != "" {
		_ = cb.queueWhatsApp(ctx, *reg.StudentPhone, reg.StudentName, "registration_rejected", waMsg)
	}
	if reg.GuardianPhone != nil && strings.TrimSpace(*reg.GuardianPhone) != "" {
		gName := reg.StudentName + " (Wali)"
		if reg.GuardianName != nil && *reg.GuardianName != "" {
			gName = *reg.GuardianName
		}
		_ = cb.queueWhatsApp(ctx, *reg.GuardianPhone, gName, "registration_rejected", waMsg)
	}

	summary := fmt.Sprintf("Pendaftaran %s (%s) ditolak", reg.RegistrationCode, reg.StudentName)
	return map[string]any{"ok": true, "registration_code": reg.RegistrationCode, "status": models.RegistrationRejected}, summary, nil
}

func adminToolVerifyInvoice(ctx context.Context, cb AdminCallbacks, rawArgs jsontext.Value) (any, string, error) {
	var args struct {
		InvoiceID     int64  `json:"invoice_id"`
		InvoiceNumber string `json:"invoice_number"`
	}
	if err := json.Unmarshal(rawArgs, &args); err != nil {
		return nil, "", errors.New("parameter verifikasi tagihan tidak valid")
	}

	inv, err := lookupInvoice(ctx, args.InvoiceID, args.InvoiceNumber)
	if err != nil {
		return nil, "", err
	}

	var sessionsAdded int64
	err = db.Transaction(ctx, func(txCtx context.Context) error {
		locked, err := model.Query[models.Invoice]().WhereEq("id", inv.ID).LockForUpdate().First(txCtx)
		if err != nil {
			return err
		}
		if locked.Status != models.InvoicePendingVerification {
			return errors.New("hanya tagihan berstatus menunggu verifikasi (pending_verification) yang dapat diverifikasi")
		}
		now := date.Now(txCtx)
		locked.Status = models.InvoicePaid
		locked.VerifiedAt = &now
		if locked.PaidAt == nil {
			locked.PaidAt = &now
		}
		if err := model.Save(txCtx, &locked); err != nil {
			return err
		}
		if locked.EnrollmentID != nil && locked.SessionsAdded > 0 {
			enr, err := model.Query[models.Enrollment]().WhereEq("id", *locked.EnrollmentID).LockForUpdate().First(txCtx)
			if err == nil {
				enr.SessionsQuota += locked.SessionsAdded
				if err := model.Save(txCtx, &enr); err != nil {
					return err
				}
				sessionsAdded = locked.SessionsAdded
			}
		}
		return nil
	})
	if err != nil {
		return nil, "", err
	}

	waMsg := fmt.Sprintf(
		"*Tiara Course — Pembayaran Terverifikasi (Lunas)*\n\n"+
			"Terima kasih! Pembayaran tagihan *%s* (%s — %s) telah diverifikasi Lunas.",
		inv.InvoiceNumber, inv.Title, formatIDR(inv.Amount),
	)
	cb.queueStudentWhatsApp(ctx, inv.StudentID, "invoice_verified", waMsg, waMsg)

	summary := fmt.Sprintf("Tagihan %s diverifikasi Lunas", inv.InvoiceNumber)
	if sessionsAdded > 0 {
		summary += fmt.Sprintf(" (+%d sesi)", sessionsAdded)
	}
	return map[string]any{
		"ok":             true,
		"invoice_number": inv.InvoiceNumber,
		"status":         models.InvoicePaid,
		"sessions_added": sessionsAdded,
	}, summary, nil
}

func adminToolRejectInvoice(ctx context.Context, cb AdminCallbacks, rawArgs jsontext.Value) (any, string, error) {
	var args struct {
		InvoiceID     int64  `json:"invoice_id"`
		InvoiceNumber string `json:"invoice_number"`
	}
	if err := json.Unmarshal(rawArgs, &args); err != nil {
		return nil, "", errors.New("parameter penolakan tagihan tidak valid")
	}

	inv, err := lookupInvoice(ctx, args.InvoiceID, args.InvoiceNumber)
	if err != nil {
		return nil, "", err
	}

	err = db.Transaction(ctx, func(txCtx context.Context) error {
		locked, err := model.Query[models.Invoice]().WhereEq("id", inv.ID).LockForUpdate().First(txCtx)
		if err != nil {
			return err
		}
		if locked.Status != models.InvoicePendingVerification {
			return errors.New("hanya tagihan berstatus menunggu verifikasi yang dapat ditolak")
		}
		locked.Status = models.InvoiceRejected
		return model.Save(txCtx, &locked)
	})
	if err != nil {
		return nil, "", err
	}

	waMsg := fmt.Sprintf(
		"*Tiara Course — Bukti Pembayaran Perlu Diperbaiki*\n\n"+
			"Bukti pembayaran untuk tagihan *%s* (%s) belum dapat diverifikasi. Silakan unggah ulang bukti transfer melalui Portal Tiara Course.",
		inv.InvoiceNumber, inv.Title,
	)
	cb.queueStudentWhatsApp(ctx, inv.StudentID, "invoice_rejected", waMsg, waMsg)

	summary := fmt.Sprintf("Bukti pembayaran tagihan %s ditolak", inv.InvoiceNumber)
	return map[string]any{"ok": true, "invoice_number": inv.InvoiceNumber, "status": models.InvoiceRejected}, summary, nil
}

func adminToolCreateInvoice(ctx context.Context, cb AdminCallbacks, rawArgs jsontext.Value) (any, string, error) {
	var args struct {
		StudentID     int64  `json:"student_id"`
		Title         string `json:"title"`
		Amount        int64  `json:"amount"`
		DueDate       string `json:"due_date"`
		EnrollmentID  *int64 `json:"enrollment_id"`
		SessionsAdded int64  `json:"sessions_added"`
	}
	if err := json.Unmarshal(rawArgs, &args); err != nil {
		return nil, "", errors.New("parameter pembuatan tagihan tidak valid")
	}

	args.Title = strings.TrimSpace(args.Title)
	if args.StudentID <= 0 || args.Title == "" || args.Amount <= 0 {
		return nil, "", errors.New("student_id, title, dan amount (> 0) wajib diisi")
	}

	student, err := model.Query[models.User]().WhereEq("id", args.StudentID).WhereEq("role", models.RoleStudent).First(ctx)
	if err != nil {
		return nil, "", errors.New("akun murid tidak ditemukan")
	}

	now := date.Now(ctx)
	dueStr := strings.TrimSpace(args.DueDate)
	if dueStr == "" {
		dueStr = now.AddDate(0, 0, 7).Format(time.DateOnly)
	} else if _, err := time.Parse(time.DateOnly, dueStr); err != nil {
		return nil, "", errors.New("format due_date harus YYYY-MM-DD")
	}

	count, _ := model.Query[models.Invoice]().Count(ctx)
	invNumber := fmt.Sprintf("INV-%d-%04d", now.Year(), count+1)
	for offset := 1; offset <= 100; offset++ {
		exists, _ := model.Query[models.Invoice]().WhereEq("invoice_number", invNumber).Exists(ctx)
		if !exists {
			break
		}
		invNumber = fmt.Sprintf("INV-%d-%04d", now.Year(), count+1+offset)
	}

	invoice := models.Invoice{
		InvoiceNumber: invNumber,
		StudentID:     student.ID,
		EnrollmentID:  args.EnrollmentID,
		SessionsAdded: max(0, args.SessionsAdded),
		Title:         args.Title,
		Amount:        args.Amount,
		DueDate:       &dueStr,
		Status:        models.InvoiceUnpaid,
	}
	if err := model.Create(ctx, &invoice); err != nil {
		return nil, "", err
	}

	waMsg := fmt.Sprintf(
		"*Tiara Course — Tagihan Baru*\n\n"+
			"• No. Tagihan: *%s*\n• Keterangan: %s\n• Nominal: *%s*\n• Jatuh Tempo: %s",
		invoice.InvoiceNumber, invoice.Title, formatIDR(invoice.Amount), dueStr,
	)
	cb.queueStudentWhatsApp(ctx, student.ID, "invoice_created", waMsg, waMsg)

	summary := fmt.Sprintf("Tagihan %s (%s) untuk %s diterbitkan", invoice.InvoiceNumber, formatIDR(invoice.Amount), student.Name)
	return map[string]any{
		"ok":               true,
		"invoice_id":       invoice.ID,
		"invoice_number":   invoice.InvoiceNumber,
		"student_name":     student.Name,
		"amount_formatted": formatIDR(invoice.Amount),
		"due_date":         dueStr,
	}, summary, nil
}

func adminToolToggleProgramStatus(ctx context.Context, _ AdminCallbacks, rawArgs jsontext.Value) (any, string, error) {
	var args struct {
		ProgramID int64 `json:"program_id"`
		IsActive  bool  `json:"is_active"`
	}
	if err := json.Unmarshal(rawArgs, &args); err != nil || args.ProgramID <= 0 {
		return nil, "", errors.New("program_id wajib diisi")
	}

	program, err := model.Query[models.Program]().WhereEq("id", args.ProgramID).First(ctx)
	if err != nil {
		return nil, "", errors.New("program tidak ditemukan")
	}

	program.IsActive = args.IsActive
	if err := model.Save(ctx, &program); err != nil {
		return nil, "", err
	}

	stateLabel := "dinonaktifkan"
	if program.IsActive {
		stateLabel = "diaktifkan"
	}
	summary := fmt.Sprintf("Program %s %s", program.Name, stateLabel)
	return map[string]any{"ok": true, "program_id": program.ID, "name": program.Name, "is_active": program.IsActive}, summary, nil
}

func adminToolUpdateProgramFee(ctx context.Context, _ AdminCallbacks, rawArgs jsontext.Value) (any, string, error) {
	var args struct {
		ProgramID     int64 `json:"program_id"`
		Fee           int64 `json:"fee"`
		SessionsCount int64 `json:"sessions_count"`
	}
	if err := json.Unmarshal(rawArgs, &args); err != nil || args.ProgramID <= 0 || args.Fee <= 0 {
		return nil, "", errors.New("program_id dan fee (> 0) wajib diisi")
	}

	program, err := model.Query[models.Program]().WhereEq("id", args.ProgramID).First(ctx)
	if err != nil {
		return nil, "", errors.New("program tidak ditemukan")
	}

	program.Fee = args.Fee
	if args.SessionsCount > 0 {
		program.SessionsCount = args.SessionsCount
	}
	if err := model.Save(ctx, &program); err != nil {
		return nil, "", err
	}

	summary := fmt.Sprintf("Biaya program %s diperbarui menjadi %s (%dx pertemuan)", program.Name, formatIDR(program.Fee), program.SessionsCount)
	return map[string]any{
		"ok":             true,
		"program_id":     program.ID,
		"name":           program.Name,
		"fee":            program.Fee,
		"fee_formatted":  formatIDR(program.Fee),
		"sessions_count": program.SessionsCount,
	}, summary, nil
}

func adminToolCreateFAQ(ctx context.Context, _ AdminCallbacks, rawArgs jsontext.Value) (any, string, error) {
	var args struct {
		Question string `json:"question"`
		Answer   string `json:"answer"`
	}
	if err := json.Unmarshal(rawArgs, &args); err != nil {
		return nil, "", errors.New("parameter FAQ tidak valid")
	}

	q := strings.TrimSpace(args.Question)
	a := strings.TrimSpace(args.Answer)
	if q == "" || a == "" {
		return nil, "", errors.New("question dan answer wajib diisi")
	}

	count, _ := model.Query[models.FAQ]().Count(ctx)
	faq := models.FAQ{
		Question:  q,
		Answer:    a,
		IsActive:  true,
		SortOrder: int64(count + 1),
	}
	if err := model.Create(ctx, &faq); err != nil {
		return nil, "", err
	}

	summary := fmt.Sprintf("FAQ baru ditambahkan: %s", truncateBytes(q, 70))
	return map[string]any{"ok": true, "faq_id": faq.ID, "question": faq.Question, "is_active": faq.IsActive}, summary, nil
}

func adminToolToggleFAQStatus(ctx context.Context, _ AdminCallbacks, rawArgs jsontext.Value) (any, string, error) {
	var args struct {
		FAQID    int64 `json:"faq_id"`
		IsActive bool  `json:"is_active"`
	}
	if err := json.Unmarshal(rawArgs, &args); err != nil || args.FAQID <= 0 {
		return nil, "", errors.New("faq_id wajib diisi")
	}

	faq, err := model.Query[models.FAQ]().WhereEq("id", args.FAQID).First(ctx)
	if err != nil {
		return nil, "", errors.New("FAQ tidak ditemukan")
	}
	faq.IsActive = args.IsActive
	if err := model.Save(ctx, &faq); err != nil {
		return nil, "", err
	}

	stateLabel := "disembunyikan"
	if faq.IsActive {
		stateLabel = "ditampilkan"
	}
	summary := fmt.Sprintf("FAQ #%d %s", faq.ID, stateLabel)
	return map[string]any{"ok": true, "faq_id": faq.ID, "is_active": faq.IsActive}, summary, nil
}

func adminToolUpdateLandingContact(ctx context.Context, _ AdminCallbacks, rawArgs jsontext.Value) (any, string, error) {
	var args struct {
		ContactWhatsapp string `json:"contact_whatsapp"`
		ContactEmail    string `json:"contact_email"`
	}
	if err := json.Unmarshal(rawArgs, &args); err != nil {
		return nil, "", errors.New("parameter kontak tidak valid")
	}

	wa := strings.TrimSpace(args.ContactWhatsapp)
	email := strings.TrimSpace(args.ContactEmail)
	if wa == "" && email == "" {
		return nil, "", errors.New("isi minimal contact_whatsapp atau contact_email")
	}
	if wa != "" && !whatsapp.IsValidPhone(wa) {
		return nil, "", errors.New("format nomor WhatsApp tidak valid")
	}

	landing, err := models.CurrentLandingContent(ctx)
	if err != nil {
		return nil, "", err
	}
	if wa != "" {
		landing.ContactWhatsapp = wa
	}
	if email != "" {
		landing.ContactEmail = email
	}

	if landing.ID == 0 {
		if err := model.Create(ctx, &landing); err != nil {
			return nil, "", err
		}
	} else {
		if err := model.Save(ctx, &landing); err != nil {
			return nil, "", err
		}
	}

	summary := "Kontak resmi halaman utama diperbarui"
	return map[string]any{
		"ok":               true,
		"contact_whatsapp": landing.ContactWhatsapp,
		"contact_email":    landing.ContactEmail,
	}, summary, nil
}

func adminToolSendWhatsApp(ctx context.Context, cb AdminCallbacks, rawArgs jsontext.Value) (any, string, error) {
	var args struct {
		Phone   string `json:"phone"`
		Message string `json:"message"`
	}
	if err := json.Unmarshal(rawArgs, &args); err != nil {
		return nil, "", errors.New("parameter pengiriman WhatsApp tidak valid")
	}

	normalized, ok := whatsapp.NormalizePhone(args.Phone)
	msg := strings.TrimSpace(args.Message)
	if !ok || msg == "" {
		return nil, "", errors.New("nomor WhatsApp valid dan isi pesan wajib diisi")
	}

	if err := cb.queueWhatsApp(ctx, normalized, "Pesan Admin AI", "admin_ai_message", msg); err != nil {
		return nil, "", err
	}

	summary := fmt.Sprintf("Pesan WhatsApp diantrekan ke %s", normalized)
	return map[string]any{"ok": true, "phone": normalized, "queued": true}, summary, nil
}

func lookupRegistration(ctx context.Context, id int64, code string) (models.Registration, error) {
	if id > 0 {
		reg, err := model.Query[models.Registration]().WhereEq("id", id).First(ctx)
		if err != nil {
			return models.Registration{}, errors.New("pendaftaran tidak ditemukan")
		}
		return reg, nil
	}
	code = strings.ToUpper(strings.TrimSpace(code))
	if code == "" {
		return models.Registration{}, errors.New("registration_id atau registration_code wajib diisi")
	}
	reg, err := model.Query[models.Registration]().WhereEq("registration_code", code).First(ctx)
	if err != nil {
		return models.Registration{}, errors.New("kode pendaftaran tidak ditemukan")
	}
	return reg, nil
}

func lookupInvoice(ctx context.Context, id int64, number string) (models.Invoice, error) {
	if id > 0 {
		inv, err := model.Query[models.Invoice]().WhereEq("id", id).First(ctx)
		if err != nil {
			return models.Invoice{}, errors.New("tagihan tidak ditemukan")
		}
		return inv, nil
	}
	number = strings.ToUpper(strings.TrimSpace(number))
	if number == "" {
		return models.Invoice{}, errors.New("invoice_id atau invoice_number wajib diisi")
	}
	inv, err := model.Query[models.Invoice]().WhereEq("invoice_number", number).First(ctx)
	if err != nil {
		return models.Invoice{}, errors.New("nomor tagihan tidak ditemukan")
	}
	return inv, nil
}

func findOrCreateAdminApprovedUser(
	ctx context.Context,
	name string,
	email string,
	role string,
	phone *string,
	guardianID *int64,
) (models.User, error) {
	existing, err := model.Query[models.User]().WhereEq("email", email).First(ctx)
	if err == nil {
		if existing.Role == models.RoleAdmin {
			return models.User{}, errors.New("email pendaftar bentrok dengan akun Admin")
		}
		changed := false
		if existing.Phone == nil && phone != nil && strings.TrimSpace(*phone) != "" {
			existing.Phone = phone
			changed = true
		}
		if existing.GuardianID == nil && guardianID != nil {
			existing.GuardianID = guardianID
			changed = true
		}
		if changed {
			if err := model.Save(ctx, &existing); err != nil {
				return models.User{}, err
			}
		}
		return existing, nil
	}

	var notFound *db.NotFoundError
	if !errors.As(err, &notFound) {
		return models.User{}, err
	}

	hashed, err := hash.Make(ctx, adminDefaultNewPassword)
	if err != nil {
		return models.User{}, err
	}

	u := models.User{
		Name:       name,
		Email:      email,
		Role:       role,
		Phone:      phone,
		GuardianID: guardianID,
		Password:   hashed,
	}
	if err := model.Create(ctx, &u); err != nil {
		return models.User{}, err
	}
	return u, nil
}

func formatIDR(amount int64) string {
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
