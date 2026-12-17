package whatsapp

import (
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json/v2"
	"errors"
	"fmt"
	"net/http"
	"strings"
	"time"

	"go.laravel.com/httpclient"
)

type Config struct {
	Enabled       bool
	BaseURL       string
	Username      string
	Password      string
	DeviceID      string
	WebhookSecret string
}

type ConfigSummary struct {
	Enabled          bool   `json:"enabled"`
	BaseURL          string `json:"base_url"`
	HasBasicAuth     bool   `json:"has_basic_auth"`
	DeviceID         string `json:"device_id"`
	HasWebhookSecret bool   `json:"has_webhook_secret"`
}

type SendResult struct {
	MessageID string
	Status    string
}

type DeviceInfo struct {
	Name   string `json:"name"`
	Device string `json:"device"`
}

type DeviceStatus struct {
	Configured bool         `json:"configured"`
	Connected  bool         `json:"connected"`
	Devices    []DeviceInfo `json:"devices"`
	Message    string       `json:"message"`
}

type Client struct {
	cfg  Config
	http *httpclient.Client
}

func NewClient(cfg Config) *Client {
	cfg.BaseURL = strings.TrimRight(strings.TrimSpace(cfg.BaseURL), "/")
	cfg.Username = strings.TrimSpace(cfg.Username)
	cfg.DeviceID = strings.TrimSpace(cfg.DeviceID)
	cfg.WebhookSecret = strings.TrimSpace(cfg.WebhookSecret)

	var client *httpclient.Client
	if cfg.BaseURL != "" {
		client = httpclient.BaseURL(cfg.BaseURL).
			Timeout(15 * time.Second).
			AcceptJSON()
		if cfg.Username != "" || cfg.Password != "" {
			client = client.BasicAuth(cfg.Username, cfg.Password)
		}
		if cfg.DeviceID != "" {
			client = client.Header("X-Device-Id", cfg.DeviceID)
		}
	}

	return &Client{
		cfg:  cfg,
		http: client,
	}
}

func (c *Client) IsConfigured() bool {
	return c != nil && c.cfg.Enabled && c.cfg.BaseURL != "" && c.http != nil
}

func (c *Client) ConfigSummary() ConfigSummary {
	if c == nil {
		return ConfigSummary{}
	}
	return ConfigSummary{
		Enabled:          c.IsConfigured(),
		BaseURL:          c.cfg.BaseURL,
		HasBasicAuth:     c.cfg.Username != "" || c.cfg.Password != "",
		DeviceID:         c.cfg.DeviceID,
		HasWebhookSecret: c.cfg.WebhookSecret != "",
	}
}

func (c *Client) SendText(ctx context.Context, phone, message string, replyMessageID ...string) (SendResult, error) {
	if !c.IsConfigured() {
		return SendResult{}, errors.New("whatsapp: GOWA is not configured")
	}

	normalized, ok := NormalizePhone(phone)
	if !ok {
		return SendResult{}, fmt.Errorf("whatsapp: invalid phone number %q", phone)
	}

	payload := map[string]any{
		"phone":   ToJID(normalized),
		"message": message,
	}
	if len(replyMessageID) > 0 && strings.TrimSpace(replyMessageID[0]) != "" {
		payload["reply_message_id"] = strings.TrimSpace(replyMessageID[0])
	}

	res, err := c.http.JSON(payload).EnsureSuccessful().Post(ctx, "/send/message")
	if err != nil {
		return SendResult{}, fmt.Errorf("whatsapp: GOWA /send/message failed: %w", err)
	}

	var decoded struct {
		Code    string `json:"code"`
		Message string `json:"message"`
		Results struct {
			MessageID string `json:"message_id"`
			ID        string `json:"id"`
			Status    string `json:"status"`
		} `json:"results"`
	}
	if err := json.Unmarshal(res.Body, &decoded); err == nil {
		msgID := decoded.Results.MessageID
		if msgID == "" {
			msgID = decoded.Results.ID
		}
		return SendResult{
			MessageID: msgID,
			Status:    decoded.Results.Status,
		}, nil
	}

	return SendResult{}, nil
}

// CheckStatus queries GOWA's connected devices endpoint, trying classic
// /app/devices first and falling back to /devices for newer multi-device builds.
func (c *Client) CheckStatus(ctx context.Context) DeviceStatus {
	if !c.IsConfigured() {
		return DeviceStatus{
			Configured: false,
			Connected:  false,
			Devices:    []DeviceInfo{},
			Message:    "GOWA belum dikonfigurasi. Isi variabel GOWA_URL di file .env untuk mengaktifkan bot WhatsApp.",
		}
	}

	res, err := c.http.Timeout(5*time.Second).Get(ctx, "/app/devices")
	if err == nil && res.Status == http.StatusNotFound {
		res, err = c.http.Timeout(5*time.Second).Get(ctx, "/devices")
	}
	if err != nil {
		return DeviceStatus{
			Configured: true,
			Connected:  false,
			Devices:    []DeviceInfo{},
			Message:    "Tidak dapat menjangkau server GOWA: " + err.Error(),
		}
	}
	if res.Failed() {
		return DeviceStatus{
			Configured: true,
			Connected:  false,
			Devices:    []DeviceInfo{},
			Message:    fmt.Sprintf("Server GOWA merespons status HTTP %d.", res.Status),
		}
	}

	var decoded struct {
		Code    string `json:"code"`
		Message string `json:"message"`
		Results []struct {
			Name   string `json:"name"`
			Device string `json:"device"`
			ID     string `json:"id"`
			JID    string `json:"jid"`
			Status string `json:"status"`
		} `json:"results"`
	}
	if err := json.Unmarshal(res.Body, &decoded); err != nil {
		return DeviceStatus{
			Configured: true,
			Connected:  true,
			Devices:    []DeviceInfo{},
			Message:    "Server GOWA aktif dan merespons.",
		}
	}

	devices := make([]DeviceInfo, 0, len(decoded.Results))
	for _, d := range decoded.Results {
		dev := d.Device
		if dev == "" {
			dev = d.JID
		}
		if dev == "" {
			dev = d.ID
		}
		name := d.Name
		if name == "" {
			name = "Tiara Course WhatsApp"
		}
		devices = append(devices, DeviceInfo{
			Name:   name,
			Device: dev,
		})
	}

	if len(devices) == 0 {
		return DeviceStatus{
			Configured: true,
			Connected:  false,
			Devices:    []DeviceInfo{},
			Message:    "Server GOWA aktif, namun belum ada perangkat WhatsApp yang terhubung (scan QR di dashboard GOWA).",
		}
	}

	return DeviceStatus{
		Configured: true,
		Connected:  true,
		Devices:    devices,
		Message:    fmt.Sprintf("Terhubung ke %d perangkat WhatsApp aktif.", len(devices)),
	}
}

func (c *Client) VerifyWebhookSignature(body []byte, signatureHeader string) bool {
	if c == nil || c.cfg.WebhookSecret == "" {
		return true
	}

	sig := strings.TrimSpace(signatureHeader)
	if sig == "" {
		return false
	}
	sig = strings.TrimPrefix(sig, "sha256=")

	mac := hmac.New(sha256.New, []byte(c.cfg.WebhookSecret))
	mac.Write(body)
	expected := hex.EncodeToString(mac.Sum(nil))

	return hmac.Equal([]byte(strings.ToLower(sig)), []byte(expected))
}
