package models

import (
	"context"
	"errors"
	"time"

	"go.laravel.com/db"
	"go.laravel.com/model"
)

type LandingContent struct {
	ID               int64     `json:"id"`
	HeroBadge        string    `json:"hero_badge"`
	HeroTitle        string    `json:"hero_title"`
	HeroSubtitle     string    `json:"hero_subtitle"`
	HeroCtaPrimary   string    `json:"hero_cta_primary"`
	HeroCtaSecondary string    `json:"hero_cta_secondary"`
	HeroImageURL     string    `json:"hero_image_url"`
	Stat1Value       string    `json:"stat_1_value" db:"stat_1_value"`
	Stat1Label       string    `json:"stat_1_label" db:"stat_1_label"`
	Stat2Value       string    `json:"stat_2_value" db:"stat_2_value"`
	Stat2Label       string    `json:"stat_2_label" db:"stat_2_label"`
	Stat3Value       string    `json:"stat_3_value" db:"stat_3_value"`
	Stat3Label       string    `json:"stat_3_label" db:"stat_3_label"`
	AboutTitle       string    `json:"about_title"`
	AboutDescription string    `json:"about_description"`
	AboutImageURL    string    `json:"about_image_url"`
	ProgramsTitle    string    `json:"programs_title"`
	ProgramsSubtitle string    `json:"programs_subtitle"`
	CtaTitle         string    `json:"cta_title"`
	CtaSubtitle      string    `json:"cta_subtitle"`
	CtaButton        string    `json:"cta_button"`
	ContactWhatsapp  string    `json:"contact_whatsapp"`
	ContactEmail     string    `json:"contact_email"`
	FooterTagline    string    `json:"footer_tagline"`
	CreatedAt        time.Time `json:"created_at"`
	UpdatedAt        time.Time `json:"updated_at"`
}

func DefaultLandingContent() LandingContent {
	return LandingContent{
		HeroBadge:        "Kelas Online Interaktif • Zoom Meeting & Google Meet",
		HeroTitle:        "Kuasai Bahasa Inggris Lebih Percaya Diri dari Rumah",
		HeroSubtitle:     "Belajar langsung bersama pengajar berpengalaman untuk anak, remaja, hingga persiapan TOEFL/IELTS. Sistem paket per pertemuan yang fleksibel dengan portal pantau untuk murid dan wali murid.",
		HeroCtaPrimary:   "Daftar Les Sekarang",
		HeroCtaSecondary: "Cek Status Pendaftaran",
		HeroImageURL:     "/images/hero-english.jpg",
		Stat1Value:       "500+",
		Stat1Label:       "Murid Aktif & Alumni",
		Stat2Value:       "100%",
		Stat2Label:       "Live Zoom & Google Meet",
		Stat3Value:       "4.9 / 5",
		Stat3Label:       "Kepuasan Murid & Wali",
		AboutTitle:       "Metode Belajar Aktif, Terarah, dan Nyaman",
		AboutDescription: "Setiap kelas dirancang dengan kelompok kecil agar murid berani berbicara sejak hari pertama. Materi disesuaikan dengan target usia dan level, lengkap dengan jadwal fleksibel dan portal terpadu untuk mengakses link kelas maupun tagihan.",
		AboutImageURL:    "/images/online-class.jpg",
		ProgramsTitle:    "Pilihan Program & Paket Pertemuan",
		ProgramsSubtitle: "Mulai dari kelas uji coba 1x pertemuan hingga paket intensif 20x pertemuan dengan harga khusus.",
		CtaTitle:         "Siap Mulai Belajar Bahasa Inggris?",
		CtaSubtitle:      "Daftarkan diri atau putra-putri Anda dalam hitungan menit dan dapatkan jadwal kelas online yang sesuai.",
		CtaButton:        "Isi Formulir Pendaftaran",
		ContactWhatsapp:  "0812-3456-7890",
		ContactEmail:     "halo@tiaracourse.test",
		FooterTagline:    "Kursus bahasa Inggris online interaktif untuk masa depan yang lebih percaya diri.",
	}
}

func CurrentLandingContent(ctx context.Context) (LandingContent, error) {
	content, err := model.Query[LandingContent]().OrderBy("id").First(ctx)
	if err == nil {
		return content, nil
	}

	var notFound *db.NotFoundError
	if errors.As(err, &notFound) {
		return DefaultLandingContent(), nil
	}

	return LandingContent{}, err
}
