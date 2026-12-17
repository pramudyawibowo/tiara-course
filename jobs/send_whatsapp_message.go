package jobs

import (
	"context"
	"fmt"
	"strings"

	"go.laravel.com/model"
	"go.laravel.com/queue"

	"app/models"
	"app/services"
	"app/whatsapp"
)

type SendWhatsAppMessage struct {
	LogID          int64  `json:"log_id"`
	Phone          string `json:"phone"`
	Message        string `json:"message"`
	ReplyMessageID string `json:"reply_message_id,omitempty"`
}

func (SendWhatsAppMessage) JobName() string {
	return "whatsapp.send_message"
}

func (j SendWhatsAppMessage) Handle(ctx context.Context) error {
	client := services.From(ctx).WhatsApp
	if !client.IsConfigured() {
		updateWhatsAppLog(ctx, j.LogID, models.WhatsAppStatusSkipped, "", "GOWA belum dikonfigurasi.")
		return nil
	}

	result, err := client.SendText(ctx, j.Phone, j.Message, j.ReplyMessageID)
	if err != nil {
		updateWhatsAppLog(ctx, j.LogID, models.WhatsAppStatusFailed, "", err.Error())
		return fmt.Errorf("send whatsapp to %s: %w", j.Phone, err)
	}

	updateWhatsAppLog(ctx, j.LogID, models.WhatsAppStatusSent, result.MessageID, "")
	return nil
}

func QueueWhatsApp(ctx context.Context, rawPhone, recipientName, eventType, message, replyMessageID string) error {
	normalized, ok := whatsapp.NormalizePhone(rawPhone)
	if !ok {
		return nil
	}

	var namePtr *string
	if trimmed := strings.TrimSpace(recipientName); trimmed != "" {
		namePtr = &trimmed
	}

	client := services.From(ctx).WhatsApp
	logEntry := models.WhatsappLog{
		Direction:     models.WhatsAppDirectionOutbound,
		Phone:         normalized,
		RecipientName: namePtr,
		EventType:     eventType,
		Message:       message,
		Status:        models.WhatsAppStatusQueued,
	}

	if !client.IsConfigured() {
		logEntry.Status = models.WhatsAppStatusSkipped
		logEntry.ErrorMessage = new("GOWA belum dikonfigurasi (GOWA_URL kosong).")
		_ = model.Create(ctx, &logEntry)
		return nil
	}

	if err := model.Create(ctx, &logEntry); err != nil {
		return fmt.Errorf("create whatsapp log: %w", err)
	}

	_, err := queue.Dispatch(ctx, SendWhatsAppMessage{
		LogID:          logEntry.ID,
		Phone:          normalized,
		Message:        message,
		ReplyMessageID: replyMessageID,
	})
	return err
}

// QueueStudentWhatsApp sends a WhatsApp notification to the student (if they
// have a WhatsApp number) and/or their linked guardian without duplicating to
// the same number.
func QueueStudentWhatsApp(ctx context.Context, studentID int64, eventType, studentMessage, guardianMessage string) {
	student, err := model.Query[models.User]().WhereEq("id", studentID).First(ctx)
	if err != nil {
		return
	}

	var sentPhone string
	if student.Phone != nil {
		if normalized, ok := whatsapp.NormalizePhone(*student.Phone); ok {
			sentPhone = normalized
			_ = QueueWhatsApp(ctx, normalized, student.Name, eventType, studentMessage, "")
		}
	}

	if student.GuardianID == nil {
		return
	}

	guardian, err := model.Query[models.User]().WhereEq("id", *student.GuardianID).First(ctx)
	if err != nil || guardian.Phone == nil {
		return
	}

	guardianPhone, ok := whatsapp.NormalizePhone(*guardian.Phone)
	if !ok || guardianPhone == sentPhone {
		return
	}

	msg := guardianMessage
	if strings.TrimSpace(msg) == "" {
		msg = studentMessage
	}
	_ = QueueWhatsApp(ctx, guardianPhone, guardian.Name, eventType, msg, "")
}

func updateWhatsAppLog(ctx context.Context, logID int64, status, providerMessageID, errMsg string) {
	if logID <= 0 {
		return
	}
	entry, err := model.Find[models.WhatsappLog](ctx, logID)
	if err != nil {
		return
	}
	entry.Status = status
	if providerMessageID != "" {
		entry.ProviderMessageID = &providerMessageID
	}
	if errMsg != "" {
		entry.ErrorMessage = &errMsg
	} else {
		entry.ErrorMessage = nil
	}
	_ = model.Save(ctx, &entry)
}
