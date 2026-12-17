<p align="center">
  <img src="public/images/logo.png" width="112" alt="Tiara Course Logo">
</p>

<h1 align="center">Tiara Course</h1>

<p align="center">
  Platform manajemen kursus bahasa Inggris online interaktif berbasis <strong>Laravel for Go</strong>, <strong>Inertia v3</strong>, <strong>React 19</strong>, <strong>TypeScript</strong>, dan <strong>Tailwind CSS v4</strong>.
</p>

---

## Ringkasan

**Tiara Course** adalah aplikasi web full-stack untuk mengelola operasional lembaga kursus bahasa Inggris online (via Zoom & Google Meet) secara menyeluruh—mulai dari halaman publik & placement test gratis, pendaftaran online dengan opsional wali murid, manajemen program/kelas/tagihan oleh Admin, portal akademik & penilaian oleh Guru, hingga pantauan progres belajar dan kuitansi pembayaran oleh Murid serta Wali Murid.

---

## Fitur Utama

### Halaman Publik & SEO
- **Landing Page Dinamis (`/`)**: Konten hero, statistik, profil lembaga, katalog program aktif, jadwal kelas, testimoni alumni, FAQ, serta tombol konsultasi WhatsApp yang dapat diubah langsung dari CMS Admin.
- **Placement Test Gratis (`/placement-test`)**: Tes penentuan level bahasa Inggris interaktif (Beginner, Elementary, Intermediate, Advanced) yang langsung terhubung ke formulir pendaftaran.
- **Pendaftaran Online (`/register`) & Cek Status (`/register/status`)**: Pendaftaran mandiri atau dengan Wali Murid menggunakan kode registrasi unik (`TC-YYYY-XXXX`).
- **Server-Side SEO**: Metadata `<head>`, Open Graph, Twitter Card, canonical URL, JSON-LD (`EducationalOrganization`, `Course`, `FAQPage`, `WebPage`, `BreadcrumbList`), `robots.txt` dinamis, `sitemap.xml` dinamis, `noindex` otomatis pada halaman privat/auth, serta PWA `site.webmanifest`.

### Sistem 4 Peran (Role-Based Access Control)

| Role | Panel Utama | Kewenangan Utama |
| :--- | :--- | :--- |
| **Admin** *(Role Tertinggi)* | `/admin` | Manajemen pengguna (Admin, Guru, Murid, Wali Murid), program & kelas, persetujuan pendaftaran, penerbitan & verifikasi tagihan (termasuk tagihan perpanjangan kuota), rekening Bank/QRIS, CMS Landing/Testimoni/FAQ, ekspor CSV, serta **Supervisi Akademik** penuh di `/teacher`. |
| **Guru** | `/teacher` | Mengelola kelas yang diampu, memperbarui link meeting Zoom/GMeet, mencatat pertemuan & presensi (`Hadir`/`Izin`/`Alpa`), menginput **nilai per pertemuan** (`0–100`) & **nilai akhir paket**, menerima **alert otomatis** jika ada sesi/paket yang belum dinilai, mengunggah materi ajar, dan menulis rapor perkembangan (Speaking, Listening, Reading, Writing). |
| **Murid** | `/dashboard` | Melihat jadwal kelas & link meeting, sisa kuota pertemuan, riwayat presensi & nilai sesi, nilai akhir paket, materi pembelajaran, rapor guru, unggah bukti transfer, dan cetak kuitansi pembayaran (`/invoices/{id}`). |
| **Wali Murid** | `/dashboard` | Memantau seluruh data belajar, kehadiran, nilai, rapor perkembangan, materi, serta tagihan & bukti pembayaran milik anak-anak yang terhubung. |

### Fitur Pendukung
- **Integrasi Bot & Notifikasi WhatsApp (GOWA)**: Terhubung dengan [Go WhatsApp Web Multidevice (GOWA)](https://github.com/aldinokemal/go-whatsapp-web-multidevice) untuk notifikasi otomatis (pendaftaran, persetujuan, tagihan, verifikasi bayar, pengingat jatuh tempo, nilai akhir, rapor), panel monitoring & uji kirim (`/admin/whatsapp`), serta webhook bot interaktif (`POST /api/webhooks/gowa`) untuk perintah `menu`, `program`, `daftar`, `status <KODE>`, `jadwal`, `tagihan`, dan `nilai`. Nomor WhatsApp wajib diisi untuk seluruh akun, **kecuali murid yang memiliki Wali Murid** (opsional; notifikasi otomatis dikirim ke WA Wali tanpa duplikasi).
- **Buku Pedoman Per Role (`/guide`)**: Panduan penggunaan aplikasi interaktif yang otomatis menyesuaikan peran pengguna (dapat dicetak/PDF).
- **Akun & Keamanan**: Ubah profil & password (`/settings/profile`), lupa & reset password via email (`/forgot-password`), rate limiting pada form login/registrasi/reset password, serta dukungan HTTPS reverse proxy (`TRUSTED_PROXIES`).
- **Antrean Email & Penjadwalan**: Pengiriman email persetujuan pendaftaran, verifikasi pembayaran, dan pengingat tagihan jatuh tempo harian (`08:00`) melalui queue worker & scheduler.

---

## Tech Stack

- **Backend**: Go `1.27`, [Laravel for Go (`go.laravel.com v0.2.0`)](https://laravel.com/go/docs)
- **Frontend**: React `19`, TypeScript `5.9`, Inertia.js v3 (`@inertiajs/react ^3.8`), Tailwind CSS v4, Framer Motion, Lucide React
- **Build Tool**: Vite Plus (`vite-plus`)
- **Database**: PostgreSQL (utama, session, cache, queue)
- **Cache & Queue (Produksi)**: Redis 7
- **Container**: Multi-stage Docker (`linux/amd64`, `linux/arm64`) + GitHub Container Registry (`.github/workflows/ghcr.yml`)

---

## Struktur Proyek

```text
.
├── bootstrap/          # Konfigurasi app, middleware, trusted proxies, shared Inertia props, SEO head
├── commands/           # Console command & schedule (termasuk pengingat tagihan harian)
├── database/
│   ├── factories/      # Factory model untuk pengujian
│   ├── migrations/     # 10 migrasi schema PostgreSQL (forward-only)
│   └── seeders/        # Seeder data demo (akun 4 role, program, kelas, sesi, materi, CMS)
├── handlers/           # Handler HTTP terorganisir per domain (admin, teacher, dashboard, sessions, seo, dll.)
├── jobs/               # Queued job (SendDueInvoiceReminders)
├── mails/              # Template & mailer notifikasi email
├── middleware/         # Middleware otorisasi role (RequireAdmin, RequireTeacher) & UpgradeHTTPSRedirects
├── models/             # Model database & policy otorisasi
├── public/             # Aset statis, logo, favicon, site.webmanifest, dan output build Vite
├── resources/
│   ├── css/            # Konfigurasi Tailwind CSS v4 & tema warna
│   ├── js/             # Halaman Inertia React, komponen UI, dan tipe TypeScript
│   └── views/          # Root template HTML (app.html)
├── routes/             # Definisi route web, API, dan broadcast channels
├── services/           # Application services
└── tests/feature/      # Feature test HTTP, Inertia, auth, proxy, grading, dan SEO
```

---

## Prasyarat Pengembangan Lokal

- **Go** `1.27+`
- **Node.js** `22.18+` / `24+` dan `npm`
- **PostgreSQL** `16+` / `17+`
- **Redis** *(opsional untuk lokal; bisa memakai driver `database` atau `memory`)*

---

## Instalasi & Menjalankan Secara Lokal

### 1. Clone dan Siapkan Environment

```bash
git clone <url-repositori>
cd tiara-course
cp .env.example .env
```

Sesuaikan nilai di `.env`, minimal `DATABASE_URL` dan `APP_URL`:

```ini
APP_NAME="Tiara Course"
APP_ENV=local
APP_DEBUG=true
APP_URL=http://localhost:8000

DATABASE_URL=postgres://postgres:postgres@127.0.0.1:5432/tiara_course?sslmode=disable
SESSION_DRIVER=database
CACHE_STORE=database
QUEUE_CONNECTION=database
MAIL_MAILER=log
```

### 2. Install Dependensi & Generate `APP_KEY`

```bash
go mod download
npm install
go run . key:generate
```

### 3. Migrasi & Seed Database

Pastikan database PostgreSQL (`tiara_course`) sudah dibuat, lalu jalankan:

```bash
go run . migrate
go run . db:seed
```

> Untuk reset total database lokal sekaligus seed ulang:
> ```bash
> go run . migrate:fresh --seed
> ```

### 4. Jalankan Mode Development

```bash
npm run dev
```

Perintah di atas menjalankan tiga proses secara bersamaan:
- **Go web server** (hot-reload via Air) di `http://localhost:8000`
- **Queue worker** (`queue:work`)
- **Vite dev server** (`vp dev`)

Atau jalankan build produksi secara lokal:

```bash
npm run build
go run .
```

---

## Akun Demo (Hasil Seeder)

Setelah menjalankan `go run . db:seed`, akun berikut tersedia untuk pengujian (password semua akun: **`password`**):

| Peran | Email | Panel Tujuan |
| :--- | :--- | :--- |
| **Admin** | `admin@tiaracourse.test` | `/admin` (dan `/teacher` untuk supervisi) |
| **Guru** | `guru@tiaracourse.test` | `/teacher` |
| **Murid** | `murid@tiaracourse.test` | `/dashboard` |
| **Wali Murid** | `wali@tiaracourse.test` | `/dashboard` |

---

## Deployment Produksi (Docker Compose)

Repositori sudah menyediakan [`Dockerfile`](Dockerfile) multi-stage dan [`docker-compose.yml`](docker-compose.yml) berisi service `postgres`, `redis`, `migrate`, `app`, dan `queue`.

### 1. Siapkan `.env` Produksi

```ini
APP_NAME="Tiara Course"
APP_ENV=production
APP_DEBUG=false
APP_KEY=base64:ISI_DENGAN_HASIL_KEY_GENERATE
APP_URL=https://domain-anda.com
APP_PORT=8000

# Opsional: kosongkan untuk default jaringan private/Docker/localhost,
# atau isi "*" / daftar CIDR jika di belakang CDN/load balancer publik.
TRUSTED_PROXIES=

POSTGRES_DB=tiara_course
POSTGRES_USER=postgres
POSTGRES_PASSWORD=ganti-password-kuat

MAIL_MAILER=resend
MAIL_FROM_ADDRESS=no-reply@domain-anda.com
RESEND_API_KEY=re_xxxxxxxxx
```

### 2. Jalankan Container

```bash
# Menarik image terbaru dari GHCR (atau gunakan --build untuk build lokal)
docker compose pull
docker compose up -d
```

Untuk mengisi data awal (opsional, jalankan sekali pada instalasi baru):

```bash
docker compose exec app ./app db:seed --force
```

### 3. Konfigurasi Reverse Proxy (HTTPS)

Aplikasi berjalan di port `8000` (`http://127.0.0.1:8000`). Jika menggunakan Nginx/Caddy/Traefik untuk terminasi TLS:
- Pastikan `APP_URL` di `.env` menggunakan `https://` (misalnya `APP_URL=https://domain-anda.com`).
- Teruskan header standar proxy (`Host`, `X-Real-IP`, `X-Forwarded-For`, `X-Forwarded-Proto`):

```nginx
location / {
    proxy_pass http://127.0.0.1:8000;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
}
```

- Secara bawaan aplikasi sudah memercayai proxy dari jaringan loopback & private (`127.0.0.0/8`, `::1/128`, `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `100.64.0.0/10`, `fc00::/7`). Jika proxy berada di luar rentang tersebut, set `TRUSTED_PROXIES=*` atau CIDR proxy Anda di `.env`.

### 4. Mengaktifkan Bot WhatsApp (GOWA)

`docker-compose.yml` menyertakan profil opsional `whatsapp` menggunakan image resmi `aldinokemal2104/go-whatsapp-web-multidevice:latest`:

```ini
GOWA_ENABLED=true
GOWA_URL=http://gowa:3000
GOWA_BASIC_AUTH_USER=admin
GOWA_BASIC_AUTH_PASSWORD=password-kuat-gowa
GOWA_WEBHOOK_SECRET=secret-webhook-anda
```

Jalankan bersama profil `whatsapp`:

```bash
docker compose --profile whatsapp up -d
```

1. Buka dashboard GOWA di `http://<host-vps>:3000` (login dengan `GOWA_BASIC_AUTH_USER` & `GOWA_BASIC_AUTH_PASSWORD`) lalu scan QR Code menggunakan nomor WhatsApp resmi Tiara Course.
2. Buka panel Admin **`/admin/whatsapp`** untuk memeriksa status koneksi, mengirim pesan uji coba, dan memantau log pesan keluar/masuk.
3. GOWA otomatis meneruskan pesan masuk ke `http://app:8000/api/webhooks/gowa` (atau arahkan `WHATSAPP_WEBHOOK` ke `https://domain-anda.com/api/webhooks/gowa` jika GOWA berjalan di server terpisah).

### 5. Mengaktifkan AI Live Chat (9Router & Local Qwen) dan MCP Server

Tiara Course menyediakan **MCP Server baca-saja** (Streamable HTTP di `POST /api/mcp` dan stdio melalui `./app mcp:serve`) serta **widget Live Chat AI** di landing page yang mengambil data kursus secara langsung dan aman.

Tambahkan variabel berikut di `.env` (dari container Docker di Linux, gunakan `host.docker.internal` untuk mengakses 9Router atau Ollama/vLLM yang berjalan di host):

```ini
# MCP Server (Read-Only)
MCP_ENABLED=true
MCP_AUTH_TOKEN=ganti-dengan-token-rahasia-panjang

# AI Live Chat (Primary: 9Router, Fallback opsional: Local Qwen langsung)
AI_CHAT_ENABLED=true
AI_PROVIDER_NAME="9Router / Local Qwen"
AI_BASE_URL=http://host.docker.internal:20128/v1
AI_API_KEY=api-key-9router-anda
AI_MODEL=ollama/qwen2.5:7b

# Opsional: failover otomatis ke Qwen lokal (Ollama/vLLM) bila 9Router padat/offline
AI_FALLBACK_BASE_URL=http://host.docker.internal:11434/v1
AI_FALLBACK_API_KEY=
AI_FALLBACK_MODEL=qwen2.5:7b
AI_ENABLE_TOOLS=true
AI_TIMEOUT_SECONDS=45
AI_MAX_TOKENS=600
AI_TEMPERATURE=0.2
```

- **Keamanan AI:** Seluruh tool MCP bersifat 100% read-only (tanpa akses tulis/SQL/PII/tautan meeting privat), dilengkapi pre-filter anti prompt-injection, penghapus tag `<think>` Qwen3, output sanitizer, rate limit `/api/chat` (15/menit & 60/jam per IP), dan audit log di **`/admin/ai`**.
- **Koneksi Klien MCP Eksternal (HTTP):** Arahkan klien MCP (Claude Desktop, Cursor, Antigravity, 9Router, n8n) ke `https://domain-anda.com/api/mcp` dengan header `Authorization: Bearer <MCP_AUTH_TOKEN>`.
- **Koneksi Klien MCP Lokal (Stdio):** Jalankan `./app mcp:serve` (atau `go run . mcp:serve`).

### 6. Penjadwalan (Cron Scheduler)

Untuk menjalankan pengingat tagihan jatuh tempo harian (`08:00`), tambahkan cron di host:

```cron
* * * * * docker compose -f /path/ke/tiara-course/docker-compose.yml exec -T app ./app schedule:run >> /dev/null 2>&1
```

Health check aplikasi tersedia di endpoint `GET /up`.

---

## Pengujian & Pemeriksaan Kualitas

### Backend (Go)

```bash
gofmt -w .
go vet ./...
DATABASE_URL="postgres://postgres:postgres@127.0.0.1:5432/tiara_course" go test -v ./...
```

### Frontend (TypeScript, Lint, Format & Build)

```bash
npm run check         # Cek format & lint (Vite Plus)
npm run check:fix     # Perbaiki format & lint otomatis
npm run types:check   # Typecheck TypeScript (tsc --noEmit)
npm run build         # Build aset produksi ke public/build/
```

### Perintah CLI Aplikasi yang Berguna

```bash
go run . list            # Daftar seluruh perintah CLI
go run . route:list      # Daftar seluruh route HTTP
go run . migrate:status  # Status migrasi database
go run . queue:work      # Jalankan worker antrean
go run . schedule:run    # Jalankan tugas terjadwal yang jatuh tempo
go run . mcp:serve       # Jalankan MCP Server Tiara Course via stdio (JSON-RPC 2.0)
```

---

## Lisensi

Proyek ini menggunakan lisensi [MIT](LICENSE.md).
