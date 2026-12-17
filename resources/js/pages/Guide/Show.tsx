import { Link } from '@inertiajs/react';
import {
    AlertCircle,
    ArrowRight,
    BookMarked,
    CheckCircle2,
    GraduationCap,
    HelpCircle,
    Printer,
    Search,
    ShieldCheck,
    UserCheck,
    Users,
    X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import AppLayout from '../../components/AppLayout';
import type { User } from '../../types/course';

type RoleKey = User['role'];

interface GuideProps {
    role: RoleKey;
    canViewAllRoles: boolean;
}

interface GuideSection {
    id: string;
    menu: string;
    path?: string;
    summary: string;
    steps: string[];
    notes?: string[];
}

interface GuideFAQ {
    q: string;
    a: string;
}

interface RoleManual {
    key: RoleKey;
    title: string;
    badge: string;
    tagline: string;
    overview: string;
    authority: string[];
    quickStart: string[];
    sections: GuideSection[];
    rules: { title: string; detail: string }[];
    troubleshooting: GuideFAQ[];
}

const ROLE_MANUALS: Record<RoleKey, RoleManual> = {
    admin: {
        key: 'admin',
        title: 'Buku Pedoman Admin',
        badge: 'Role Tertinggi • Administrasi & Supervisi Penuh',
        tagline: 'Panduan lengkap pengelolaan operasional, keuangan, akun pengguna, CMS, dan supervisi akademik Guru.',
        overview:
            'Admin merupakan peran dengan wewenang tertinggi pada Tiara Course. Admin bertanggung jawab atas seluruh administrasi kursus (program, jadwal, pendaftaran, keuangan, akun, dan halaman utama publik) sekaligus memiliki akses penuh ke mode Supervisi Akademik (/teacher) untuk memantau seluruh kelas, alert penilaian Guru, serta membantu mengisi nilai atau materi jika Guru berhalangan.',
        authority: [
            'Akses penuh ke seluruh menu Admin Tools (/admin/*) dan Supervisi Akademik seluruh kelas (/teacher/*).',
            'Membuat, mengubah, mereset password, dan menghapus akun Guru, Admin lain, Murid, maupun Wali Murid.',
            'Menyetujui atau menolak pendaftaran murid baru, menerbitkan tagihan perpanjangan, dan memverifikasi transfer.',
            'Mengunduh laporan CSV (Murid Aktif, Pendaftaran, Keuangan) serta mengatur konten Landing Page, Testimoni, dan FAQ.',
            'Satu-satunya peran yang dapat membaca dan mencetak buku pedoman untuk keempat peran di halaman ini.',
        ],
        quickStart: [
            'Buka menu Guru & Akun (/admin/users) untuk memastikan akun Guru pengajar sudah dibuat.',
            'Buka Program & Kelas (/admin/programs) untuk membuat paket kursus, jadwal kelas, link Zoom/Meet, dan menautkan akun Guru pengampu.',
            'Buka Pembayaran (/admin/invoices) bagian bawah untuk mengisi Rekening Bank & QRIS resmi agar tampil di Portal Murid/Wali.',
            'Proses pendaftar masuk di menu Pendaftaran (/admin/registrations), lalu verifikasi bukti transfer di menu Pembayaran.',
            'Pantau Supervisi Akademik (/teacher) secara berkala untuk memastikan Guru rutin mencatat absensi dan nilai siswa.',
        ],
        sections: [
            {
                id: 'admin-dashboard',
                menu: '1. Ringkasan Operasional',
                path: '/admin',
                summary:
                    'Pusat pantauan harian berisi KPI pendaftar menunggu, bukti bayar tertunda, pendapatan bulan ini, murid kuota menipis, alert penilaian Guru, dan pintasan ekspor CSV.',
                steps: [
                    'Perhatikan badge angka berwarna terakota di sidebar kiri: menandakan antrean pendaftaran, verifikasi bayar, atau alert penilaian Guru yang butuh tindakan.',
                    'Jika muncul banner "Supervisi Akademik: Nilai Siswa Belum Lengkap", klik Buka Supervisi Guru untuk melihat sesi mana yang belum dinilai.',
                    'Jika muncul banner "Murid dengan Sisa Kuota Pertemuan Menipis", klik Buat Tagihan Perpanjangan untuk menawarkan perpanjangan paket.',
                    'Gunakan tombol Data Murid, Pendaftaran, atau Keuangan / Tagihan pada panel Unduh Laporan CSV untuk mengunduh rekap Excel/Spreadsheet.',
                ],
            },
            {
                id: 'admin-users',
                menu: '2. Kelola Guru & Akun',
                path: '/admin/users',
                summary: 'Mendaftarkan akun Guru baru, mengelola peran pengguna, dan membantu reset password akun.',
                steps: [
                    'Untuk menambah pengajar baru, isi formulir Tambah Akun Baru di bagian atas (default peran sudah diarahkan ke Guru), lalu klik Buat Akun.',
                    'Gunakan tab filter (Semua, Guru, Admin, Murid, Wali Murid) dan kotak pencarian untuk menemukan akun tertentu.',
                    'Untuk mereset password pengguna yang lupa kata sandi, klik Edit pada baris akun tersebut lalu isi kolom Reset Password (minimal 8 karakter).',
                ],
                notes: [
                    'Sistem melarang Admin menurunkan peran atau menghapus akun Admin yang sedang digunakan demi mencegah terkunci dari panel.',
                ],
            },
            {
                id: 'admin-programs',
                menu: '3. Program & Jadwal Kelas',
                path: '/admin/programs',
                summary:
                    'Mengatur paket pertemuan, biaya kursus, slot jadwal kelas online, dan penugasan Guru pengampu.',
                steps: [
                    'Buat Program terlebih dahulu (nama, level, jumlah pertemuan, biaya paket). Biaya otomatis dihitung Rp 50.000 × pertemuan, tetapi bebas diubah untuk harga promo.',
                    'Tambahkan Jadwal Kelas Online: pilih Program Induk, pilih Akun Guru Pengampu agar kelas muncul di Portal Guru yang bersangkutan, isi hari/jam, kuota, dan link Zoom/Google Meet.',
                    'Gunakan tombol Edit untuk menonaktifkan program/kelas lama agar tidak muncul di formulir pendaftaran baru tanpa menghapus riwayat murid.',
                ],
            },
            {
                id: 'admin-registrations',
                menu: '4. Pendaftaran Murid',
                path: '/admin/registrations',
                summary: 'Meninjau data calon murid, skor Placement Test, memilihkan kelas, dan mengaktifkan akun.',
                steps: [
                    'Periksa level bahasa Inggris, badge Skor Placement (jika calon murid mengikuti tes level), catatan, serta data wali murid.',
                    'Pilih kelas tujuan pada dropdown Penempatan Kelas (kelas yang sesuai program berada paling atas bersama indikator kuota terisi).',
                    'Klik Setujui. Sistem otomatis membuat akun murid (dan wali jika diisi) dengan password awal "password", mendaftarkan kuota pertemuan, menerbitkan tagihan awal, serta mengirim email konfirmasi terantre.',
                    'Klik Salin Info Login pada pendaftar yang sudah disetujui untuk langsung mengirim detail akun ke WhatsApp murid/wali.',
                ],
            },
            {
                id: 'admin-invoices',
                menu: '5. Tagihan, Perpanjangan & Bank/QRIS',
                path: '/admin/invoices',
                summary:
                    'Verifikasi bukti transfer, menerbitkan tagihan perpanjangan kuota sesi, mencetak kuitansi, dan mengatur rekening resmi.',
                steps: [
                    'Klik Lihat Bukti untuk memeriksa foto transfer langsung di modal pratinjau. Klik Verifikasi Lunas jika mutasi cocok, atau Tolak jika bukti buram/salah agar murid bisa unggah ulang.',
                    'Untuk perpanjangan paket murid, klik Buat Tagihan / Perpanjangan, pilih Murid dan Kelas Aktif, lalu isi jumlah Tambahan Kuota Sesi (mis. 20). Saat tagihan ini diverifikasi Lunas, kuota sesi murid bertambah otomatis.',
                    'Pada tagihan berstatus Lunas, klik Kuitansi untuk membuka dan mencetak bukti bayar resmi.',
                    'Di bagian Rekening Bank & QRIS Resmi (bawah halaman), tambahkan rekening bank dan unggah gambar QRIS yang akan tampil otomatis di Portal Murid & Wali.',
                ],
            },
            {
                id: 'admin-supervision',
                menu: '6. Supervisi Akademik & Guru',
                path: '/teacher',
                summary:
                    'Hak akses tertinggi Admin untuk memantau seluruh kelas, keterlambatan penilaian Guru, dan membantu operasional mengajar.',
                steps: [
                    'Buka menu Supervisi Akademik di sidebar. Admin dapat melihat seluruh kelas lintas Guru beserta nama pengajarnya.',
                    'Panel merah di bagian atas menampilkan semua pertemuan yang sudah selesai namun belum diisi nilai siswanya, serta siswa yang sudah menuntaskan paket tanpa nilai akhir.',
                    'Admin dapat mengklik Kelola Kelas & Nilai pada kelas mana pun untuk memeriksa absensi, nilai, materi, rapor, atau membantu menginput data apabila Guru sedang berhalangan.',
                ],
            },
            {
                id: 'admin-landing',
                menu: '7. Konten Landing, Testimoni & FAQ',
                path: '/admin/landing',
                summary:
                    'CMS mandiri untuk memperbarui teks, gambar, kontak WhatsApp/email, testimoni, dan FAQ di halaman depan publik.',
                steps: [
                    'Ubah teks atau unggah gambar baru (rasio ideal 4:3, maks. 4 MB) pada bagian Hero, Statistik, Metode, atau CTA, lalu klik Simpan Konten Landing Page.',
                    'Di bagian bawah halaman, tambah/edit/nonaktifkan Testimoni Murid & Wali dan FAQ (Tanya Jawab) yang langsung tampil di halaman utama (/).',
                ],
            },
            {
                id: 'admin-whatsapp',
                menu: '8. Bot & Notifikasi WhatsApp (GOWA)',
                path: '/admin/whatsapp',
                summary:
                    'Mengelola koneksi gateway GOWA, mengirim pesan uji coba, menyalin endpoint webhook, dan memantau riwayat pesan bot.',
                steps: [
                    'Buka menu Bot WhatsApp (/admin/whatsapp) untuk memeriksa status koneksi perangkat WhatsApp di server GOWA.',
                    'Salin Endpoint Webhook (/api/webhooks/gowa) dan pasang pada konfigurasi GOWA agar murid, wali murid, maupun calon pendaftar dapat memakai perintah bot (menu, program, status, jadwal, tagihan, nilai).',
                    'Gunakan formulir Uji Kirim Pesan untuk memastikan pesan keluar terkirim lancar, lalu pantau log keluar/masuk pada tabel riwayat di bagian bawah.',
                ],
                notes: [
                    'Nomor WhatsApp wajib bagi setiap pengguna, namun opsional bagi murid yang terhubung ke akun Wali Murid—seluruh notifikasi WA otomatis dikirim ke nomor Wali Murid.',
                ],
            },
            {
                id: 'admin-ai-assistant',
                menu: '9. Asisten AI, Live Chat & Kontrol Panel',
                path: '/admin/ai',
                summary:
                    'Memantau layanan Live Chat AI untuk pengunjung beranda, mengontrol panel Admin secara langsung lewat chat Asisten Admin AI, serta meninjau riwayat percakapan.',
                steps: [
                    'Buka menu Asisten AI (/admin/ai) untuk memastikan layanan AI aktif dan siap melayani pertanyaan pengunjung di halaman utama.',
                    'Gunakan tombol "Asisten Admin AI" di pojok kanan bawah halaman Admin mana pun untuk menanyakan ringkasan harian, menyetujui/menolak pendaftaran, memverifikasi/membuat tagihan, mengubah biaya program, menambah FAQ, atau mengirim pesan WhatsApp.',
                    'Gunakan fitur Uji Asisten AI untuk memastikan jawaban terkait program, jadwal, dan privasi selalu tepat sebelum dipublikasikan.',
                    'Pantau tabel Riwayat Percakapan AI untuk meninjau pertanyaan pengunjung maupun aktivitas kontrol yang dijalankan melalui Asisten Admin AI.',
                ],
                notes: [
                    'Asisten di halaman utama hanya membaca informasi publik kursus dan tidak pernah menampilkan email, nomor WhatsApp murid, kata sandi, maupun tautan kelas online.',
                ],
            },
        ],
        rules: [
            {
                title: 'Pengingat Tagihan Otomatis (H-2)',
                detail: 'Setiap hari pukul 08:00, sistem menjadwalkan job pengiriman email pengingat untuk tagihan berstatus Belum Bayar yang jatuh tempo dalam 2 hari ke depan.',
            },
            {
                title: 'Kunci Status Transaksi',
                detail: 'Pendaftaran yang sudah Disetujui/Ditolak serta tagihan yang sudah Lunas terkunci secara otomatis agar tidak terjadi duplikasi akun, kuota, maupun pembukuan.',
            },
            {
                title: 'Keamanan Password Awal',
                detail: 'Akun otomatis dari pendaftaran menggunakan password awal "password". Ingatkan murid/wali untuk segera mengubahnya di menu Pengaturan Akun.',
            },
        ],
        troubleshooting: [
            {
                q: 'Kenapa Guru belum melihat kelasnya di Dashboard Guru?',
                a: 'Pastikan di menu Program & Kelas, kolom "Akun Guru Pengampu" pada jadwal kelas tersebut sudah dipilih akun Guru yang sesuai (bukan hanya mengisi nama teks manual).',
            },
            {
                q: 'Kenapa kuota murid tidak bertambah setelah tagihan manual diverifikasi?',
                a: 'Pastikan saat membuat tagihan manual, Anda memilih "Kelas untuk Perpanjangan" dan mengisi angka > 0 pada kolom Tambahan Kuota Sesi.',
            },
            {
                q: 'Calon murid mengeluh lupa password, apa yang harus dilakukan Admin?',
                a: 'Murid bisa memakai menu "Lupa password?" di halaman Login, atau Admin bisa langsung mengatur password sementara baru melalui menu Guru & Akun → Edit.',
            },
        ],
    },

    teacher: {
        key: 'teacher',
        title: 'Buku Pedoman Guru',
        badge: 'Portal Pengajar • Akademik & Penilaian',
        tagline:
            'Panduan lengkap mengelola kelas live, mencatat absensi & nilai akhir pertemuan, materi belajar, nilai akhir paket, dan rapor siswa.',
        overview:
            'Portal Guru (/teacher) dirancang agar pengajar fokus sepenuhnya pada kualitas pembelajaran tanpa terbebani administrasi pembayaran atau pendaftaran. Guru hanya melihat dan mengelola kelas yang ditugaskan oleh Admin.',
        authority: [
            'Melihat daftar kelas yang diampu, daftar murid aktif, dan sisa kuota pertemuan tiap siswa.',
            'Memperbarui tautan & passcode Zoom Meeting / Google Meet untuk kelasnya sendiri kapan saja.',
            'Mencatat pertemuan baru, status kehadiran (Hadir/Izin/Alpa), dan menginput nilai siswa (0–100) di akhir pertemuan.',
            'Menginput Nilai Akhir Paket & Predikat saat siswa menyelesaikan seluruh kuota pertemuannya.',
            'Mengunggah materi (PDF/slide/tugas hingga 10 MB atau tautan rekaman) dan menulis Laporan Perkembangan 4 skill (Speaking, Listening, Grammar, Vocabulary).',
        ],
        quickStart: [
            'Masuk ke Portal Guru (/teacher) dan cek panel merah di bagian atas jika ada pengingat nilai pertemuan atau nilai akhir yang belum dilengkapi.',
            'Klik Buka Meeting untuk memulai kelas Zoom/Google Meet sesuai jadwal.',
            'Setelah kelas selesai, klik Kelola Kelas & Nilai → tab Absensi & Sesi → catat topik, absensi, dan nilai (0–100) untuk tiap siswa yang hadir.',
            'Jika belum sempat mengisi nilai saat itu juga, lengkapi nanti melalui tombol Input Nilai pada kartu riwayat pertemuan.',
            'Unggah slide/rekaman di tab Materi Kelas dan tulis evaluasi berkala di tab Laporan Progres.',
        ],
        sections: [
            {
                id: 'teacher-alerts',
                menu: '1. Dashboard Guru & Alert Pengisian Nilai',
                path: '/teacher',
                summary:
                    'Ringkasan kelas yang diampu, peringatan otomatis nilai belum diisi, dan daftar murid yang kuotanya hampir habis.',
                steps: [
                    'Setiap kali suatu pertemuan sudah dicatat (khususnya pertemuan terakhir yang selesai dilaksanakan) namun masih ada siswa berstatus Hadir yang nilainya kosong, sistem memunculkan banner peringatan merah di Dashboard Guru, halaman Kelas, dan angka notifikasi di sidebar.',
                    'Klik tombol Input Nilai pada banner peringatan untuk langsung diarahkan ke modal pengisian nilai sesi tersebut.',
                    'Jika ada siswa yang telah mencapai pertemuan terakhir paketnya (mis. 20/20 sesi) dan belum diberi Nilai Akhir, klik tombol Nilai Akhir untuk segera melengkapi predikat kelulusan.',
                    'Pantau pula kotak kuning "Sisa Pertemuan Menipis (≤ 2 Sesi)" untuk mengingatkan siswa atau berkoordinasi dengan Admin soal perpanjangan paket.',
                ],
            },
            {
                id: 'teacher-sessions-grades',
                menu: '2. Mencatat Pertemuan, Absensi & Nilai Siswa',
                path: '/teacher',
                summary: 'Merekam jalannya pertemuan beserta absensi dan skor performa masing-masing siswa (0–100).',
                steps: [
                    'Buka kelas → tab Absensi & Sesi → isi Tanggal Pertemuan, Topik yang dibahas, dan Catatan Sesi.',
                    'Untuk setiap murid aktif, pilih status kehadiran: Hadir, Izin, atau Alpa.',
                    'Untuk murid yang Hadir, masukkan Nilai (0–100) di kolom nilai serta catatan feedback singkat. Anda juga dapat mengosongkannya terlebih dahulu lalu melengkapinya di akhir pertemuan melalui tombol Input Nilai pada kartu Riwayat Pertemuan.',
                    'Klik Simpan Pertemuan & Absensi. Nomor sesi bertambah otomatis dan kuota siswa langsung terhitung.',
                ],
                notes: [
                    'Aturan kuota: Hadir dan Alpa memotong 1 sesi dari kuota paket murid. Izin TIDAK memotong kuota sesi.',
                    'Begitu seluruh siswa hadir pada sesi tersebut diberi nilai, alert peringatan nilai pada sesi itu otomatis hilang.',
                ],
            },
            {
                id: 'teacher-final-grade',
                menu: '3. Daftar Murid, Kuota & Nilai Akhir Paket',
                path: '/teacher',
                summary:
                    'Memantau progres kuota pertemuan, rata-rata nilai sesi, dan menetapkan Nilai Akhir paket siswa.',
                steps: [
                    'Buka tab Murid & Kuota pada halaman detail kelas untuk melihat rasio pertemuan terpakai, rekap Hadir/Izin/Alpa, dan Rata-rata Nilai Sesi.',
                    'Klik tombol Nilai Akhir (berwarna terakota jika kuota siswa sudah selesai) untuk membuka modal Nilai Akhir Paket.',
                    'Masukkan Nilai Akhir (0–100). Sistem otomatis menyarankan rata-rata nilai sesi sebagai acuan dan menghitung Predikat huruf secara otomatis (A: ≥90, A-: ≥85, B+: ≥80, B: ≥75, B-: ≥70, C: ≥60, D: <60), atau Anda dapat menyesuaikannya manual.',
                    'Tambahkan Catatan Kelulusan / rekomendasi naik level lalu klik Simpan Nilai Akhir.',
                ],
            },
            {
                id: 'teacher-materials',
                menu: '4. Materi, Tugas & Rekaman Kelas',
                path: '/teacher',
                summary: 'Membagikan bahan ajar dan rekaman sesi kepada seluruh murid di kelas.',
                steps: [
                    'Buka tab Materi Kelas → isi Judul, pilih Kategori (Modul/Slide, Tugas/Latihan, Rekaman Kelas, atau Referensi).',
                    'Unggah berkas (PDF/PPT/DOC/gambar hingga 10 MB) dan/atau tempelkan Tautan Eksternal (Google Drive, YouTube, rekaman Zoom).',
                    'Klik Bagikan Materi. Materi langsung muncul dan bisa diunduh oleh seluruh murid & wali murid di kelas tersebut.',
                ],
            },
            {
                id: 'teacher-reports',
                menu: '5. Laporan Perkembangan (Rapor Berkala)',
                path: '/teacher',
                summary: 'Memberikan evaluasi terstruktur 4 aspek kemampuan bahasa Inggris untuk murid dan orang tua.',
                steps: [
                    'Buka tab Laporan Progres → pilih Murid, Tanggal Evaluasi, dan Judul (mis. Evaluasi Tengah Paket).',
                    'Berikan skor 1–5 untuk Speaking, Listening, Grammar, dan Vocabulary.',
                    'Tulis Ringkasan Pencapaian dan Saran Latihan di rumah, lalu klik Simpan Laporan.',
                ],
            },
            {
                id: 'teacher-meeting',
                menu: '6. Memperbarui Link Zoom / Google Meet & Profil',
                path: '/settings/profile',
                summary: 'Mengganti link kelas live secara mandiri dan menjaga keamanan akun Guru.',
                steps: [
                    'Di pojok kanan atas halaman detail kelas, klik Ubah Link Meeting jika link Zoom/Google Meet atau passcode berubah, lalu simpan.',
                    'Untuk mengubah nama, nomor WhatsApp, atau password login, buka menu Pengaturan Akun (/settings/profile) di sidebar.',
                ],
            },
        ],
        rules: [
            {
                title: 'Isolasi Data Kelas',
                detail: 'Guru hanya dapat mengakses kelas yang ditugaskan kepadanya dan tidak dapat melihat data keuangan atau kelas milik Guru lain.',
            },
            {
                title: 'Kewajiban Nilai Setelah Pertemuan Selesai',
                detail: 'Setiap siswa yang tercatat Hadir dianjurkan segera diberi nilai (0–100). Alert akan terus tampil selama masih ada siswa hadir yang nilainya kosong.',
            },
            {
                title: 'Konversi Predikat Nilai Akhir',
                detail: '90–100 = A • 85–89 = A- • 80–84 = B+ • 75–79 = B • 70–74 = B- • 60–69 = C • <60 = D.',
            },
        ],
        troubleshooting: [
            {
                q: 'Kenapa alert nilai belum hilang padahal saya sudah mengisi nilai?',
                a: 'Pastikan seluruh siswa berstatus Hadir pada pertemuan tersebut (dan pertemuan sebelumnya yang belum dinilai) sudah terisi nilainya. Siswa berstatus Izin/Alpa tidak wajib dinilai.',
            },
            {
                q: 'Saya salah mencatat absensi pada pertemuan yang baru dibuat, bagaimana memperbaikinya?',
                a: 'Anda dapat menghapus sesi yang keliru melalui tombol Hapus di kartu Riwayat Pertemuan (kuota murid akan dikembalikan otomatis), lalu catat ulang sesi yang benar.',
            },
            {
                q: 'Kelas baru saya belum muncul di Dashboard Guru.',
                a: 'Hubungi Admin agar akun Guru Anda ditautkan pada kolom "Akun Guru Pengampu" di menu Program & Kelas.',
            },
        ],
    },

    student: {
        key: 'student',
        title: 'Buku Pedoman Murid',
        badge: 'Portal Belajar • Akses Kelas, Nilai & Pembayaran',
        tagline:
            'Panduan lengkap mengikuti kelas live, memantau kuota pertemuan, melihat nilai & materi, hingga mencetak kuitansi resmi.',
        overview:
            'Portal Murid (/dashboard) adalah ruang belajar pribadi Anda di Tiara Course. Dari satu halaman, Anda dapat bergabung ke kelas Zoom/Google Meet, memantau sisa kuota sesi, membaca nilai pertemuan & rapor dari Guru, mengunduh materi/rekaman, serta mengelola pembayaran kursus.',
        authority: [
            'Melihat jadwal kelas aktif dan mengakses tombol Gabung Kelas (Zoom / Google Meet) beserta passcode.',
            'Memantau sisa kuota sesi, riwayat kehadiran, nilai setiap pertemuan, rata-rata nilai, dan Nilai Akhir paket.',
            'Mengunduh modul/slide, tugas, dan membuka tautan rekaman kelas dari Guru.',
            'Membaca Laporan Perkembangan (Rapor Guru) lengkap dengan saran latihan.',
            'Melihat rekening resmi / QRIS, mengunggah bukti transfer pembayaran, dan mencetak Kuitansi resmi untuk tagihan Lunas.',
        ],
        quickStart: [
            'Masuk menggunakan email pendaftaran dan password awal ("password"), lalu segera ubah password di menu Pengaturan Akun (/settings/profile).',
            'Cek bagian Jadwal Kelas pada Portal Belajar dan klik Gabung Kelas saat waktu belajar tiba.',
            'Buka bagian Materi & Rekaman Kelas untuk mengunduh modul sebelum atau sesudah sesi.',
            'Lakukan pembayaran ke Rekening Bank atau QRIS yang tampil di bagian atas Portal, lalu unggah foto bukti transfer pada tabel Tagihan.',
        ],
        sections: [
            {
                id: 'student-classes',
                menu: '1. Jadwal Kelas Live, Kuota Sesi & Nilai Pertemuan',
                path: '/dashboard',
                summary: 'Akses tautan Zoom/GMeet serta pantauan sisa kuota dan nilai tiap pertemuan.',
                steps: [
                    'Pada bagian Jadwal Kelas, Kuota Sesi & Absensi, lihat jadwal hari, jam, nama pengajar, dan passcode ruang meeting.',
                    'Klik tombol Gabung Kelas untuk langsung membuka Zoom Meeting atau Google Meet.',
                    'Perhatikan progress bar Kuota Pertemuan (mis. 2 / 20 sesi terpakai) beserta badge Rata-rata Nilai Anda.',
                    'Klik "Lihat Pertemuan Terakhir" untuk membuka rincian topik, status kehadiran (Hadir/Izin/Alpa), nilai per pertemuan, dan catatan dari Guru.',
                    'Setelah paket selesai dan dinilai Guru, kotak hijau Nilai Akhir Paket & Predikat akan tampil otomatis di kartu kelas Anda.',
                ],
            },
            {
                id: 'student-materials-reports',
                menu: '2. Materi, Rekaman & Rapor Perkembangan Guru',
                path: '/dashboard',
                summary: 'Mengunduh bahan ajar dan mengevaluasi perkembangan belajar dari laporan Guru.',
                steps: [
                    'Di kotak Materi & Rekaman Kelas, klik tombol Unduh Berkas untuk menyimpan file PDF/slide, atau klik Buka Tautan untuk mengakses rekaman/latihan online.',
                    'Di kotak Laporan Perkembangan (Rapor Guru), lihat grafik skor 1–5 untuk Speaking, Listening, Grammar, dan Vocabulary beserta ringkasan dan Saran Latihan dari Guru.',
                ],
            },
            {
                id: 'student-payment',
                menu: '3. Cara Pembayaran, Unggah Bukti & Cetak Kuitansi',
                path: '/dashboard',
                summary: 'Melunasi tagihan pendaftaran maupun perpanjangan paket dengan transparan.',
                steps: [
                    'Lihat kotak Rekening Resmi & Pembayaran QRIS di bagian atas Portal. Gunakan tombol Salin untuk menyalin nomor rekening, atau klik Lihat QRIS untuk memindai kode QR.',
                    'Setelah transfer sesuai nominal tagihan, gulir ke tabel Tagihan & Pembayaran.',
                    'Pada tagihan berstatus Belum Bayar atau Ditolak, pilih foto struk transfer (JPG/PNG/WebP maks. 4 MB), isi catatan singkat (mis. "Transfer BCA a.n. Budi"), lalu klik Kirim Bukti.',
                    'Status berubah menjadi Menunggu Verifikasi. Setelah diverifikasi Admin, status menjadi Lunas dan Anda dapat mengklik tombol Kuitansi untuk mencetak atau menyimpan PDF bukti pembayaran resmi.',
                ],
            },
            {
                id: 'student-security',
                menu: '4. Pengaturan Profil & Ganti Password',
                path: '/settings/profile',
                summary: 'Menjaga keamanan akun belajar Anda.',
                steps: [
                    'Klik menu Pengaturan Akun di sidebar kiri.',
                    'Perbarui nama lengkap atau nomor WhatsApp aktif bila diperlukan.',
                    'Pada kartu Ubah Password, masukkan password saat ini dan password baru (minimal 8 karakter), lalu simpan.',
                ],
            },
        ],
        rules: [
            {
                title: 'Aturan Pemotongan Kuota Pertemuan',
                detail: 'Kehadiran Hadir dan Alpa mengurangi kuota 1 sesi. Jika berhalangan hadir, informasikan Guru sebelumnya agar dicatat sebagai Izin (tidak memotong kuota).',
            },
            {
                title: 'Tagihan Perpanjangan Paket',
                detail: 'Jika sisa kuota ≤ 2 sesi, hubungi Admin untuk penerbitan tagihan perpanjangan. Begitu pembayaran diverifikasi Lunas, kuota sesi otomatis bertambah.',
            },
        ],
        troubleshooting: [
            {
                q: 'Kenapa tombol "Gabung Kelas" tertulis "Menunggu link"?',
                a: 'Guru atau Admin belum memasukkan link Zoom/Google Meet untuk jadwal tersebut. Tautan akan aktif otomatis begitu diperbarui.',
            },
            {
                q: 'Bukti pembayaran saya berstatus "Ditolak (Unggah Ulang)", apa artinya?',
                a: 'Biasanya karena foto struk buram atau nominal transfer belum sesuai. Anda dapat langsung mengunggah ulang foto bukti yang jelas pada baris tagihan yang sama.',
            },
            {
                q: 'Saya lupa password login, bagaimana masuk kembali?',
                a: 'Klik "Lupa password?" di halaman Login (/login), masukkan email terdaftar untuk menerima tautan reset password, atau hubungi Admin melalui WhatsApp resmi.',
            },
        ],
    },

    guardian: {
        key: 'guardian',
        title: 'Buku Pedoman Wali Murid',
        badge: 'Portal Orang Tua / Wali • Pemantauan & Pembayaran',
        tagline:
            'Panduan lengkap memantau jadwal belajar, kehadiran, nilai, rapor perkembangan, dan pembayaran putra-putri Anda.',
        overview:
            'Portal Wali Murid (/dashboard) memungkinkan orang tua/wali memantau perkembangan belajar satu atau beberapa anak sekaligus dari satu akun terpadu — mulai dari kehadiran harian, nilai pertemuan, rapor Guru, hingga pengelolaan tagihan dan cetak kuitansi.',
        authority: [
            'Memantau jadwal kelas live, kehadiran, sisa kuota sesi, nilai per pertemuan, dan Nilai Akhir untuk seluruh anak yang tertaut.',
            'Mengakses materi belajar dan membaca Laporan Perkembangan (Rapor Guru) secara langsung.',
            'Mengunggah bukti pembayaran dan mencetak Kuitansi resmi atas nama putra-putri Anda.',
            'Mendaftarkan anak tambahan langsung dari tombol "Daftarkan Anak Lain" (data wali otomatis terisi).',
        ],
        quickStart: [
            'Masuk dengan email wali yang didaftarkan dan password awal ("password"), lalu ubah password di menu Pengaturan Akun (/settings/profile).',
            'Pantau ringkasan kelas, kehadiran, nilai, dan rapor tiap anak pada halaman Portal Wali Murid (/dashboard).',
            'Lakukan transfer ke Rekening Bank / QRIS resmi di bagian atas Portal, lalu unggah bukti bayar di tabel tagihan anak.',
            'Unduh atau cetak Kuitansi resmi begitu pembayaran terverifikasi Lunas oleh Admin.',
        ],
        sections: [
            {
                id: 'guardian-monitor',
                menu: '1. Memantau Jadwal, Kuota, Kehadiran & Nilai Anak',
                path: '/dashboard',
                summary: 'Melihat aktivitas belajar aktual anak tanpa harus menanyakan manual satu per satu.',
                steps: [
                    'Setiap anak yang tertaut tampil dalam bagian terpisah lengkap dengan jumlah kelas aktif, materi, rapor, dan tagihan.',
                    'Pada kotak Jadwal Kelas, lihat sisa kuota pertemuan (Hadir / Izin / Alpa) dan badge Rata-rata Nilai.',
                    'Klik "Lihat Pertemuan Terakhir" untuk melihat topik kelas, status kehadiran anak, nilai per pertemuan, dan catatan khusus dari Guru.',
                    'Jika paket anak sudah selesai dan dinilai Guru, kartu hijau Nilai Akhir Paket & Predikat tampil otomatis.',
                ],
            },
            {
                id: 'guardian-reports',
                menu: '2. Membaca Materi & Rapor Perkembangan dari Guru',
                path: '/dashboard',
                summary: 'Mengetahui kekuatan dan aspek bahasa Inggris anak yang perlu dilatih di rumah.',
                steps: [
                    'Pada kotak Laporan Perkembangan (Rapor Guru), periksa skor Speaking, Listening, Grammar, dan Vocabulary (skala 1–5) beserta ringkasan dan Saran Latihan dari pengajar.',
                    'Anda juga dapat membantu anak mengunduh modul atau membuka rekaman kelas pada kotak Materi & Rekaman Kelas.',
                ],
            },
            {
                id: 'guardian-payment',
                menu: '3. Pembayaran, Bukti Transfer & Kuitansi Resmi',
                path: '/dashboard',
                summary: 'Mengelola tagihan awal maupun perpanjangan paket secara aman dan tercatat.',
                steps: [
                    'Salin nomor rekening atau buka QRIS pada bagian Rekening Resmi & Pembayaran QRIS.',
                    'Unggah foto bukti transfer pada tabel Tagihan anak (JPG/PNG/WebP maks. 4 MB) disertai catatan nama pengirim.',
                    'Email notifikasi otomatis dikirim ke akun Murid dan Wali Murid begitu Admin memverifikasi pembayaran (serta pengingat otomatis H-2 sebelum jatuh tempo).',
                    'Klik tombol Kuitansi pada tagihan Lunas lalu klik Cetak / Simpan PDF untuk arsip bukti bayar.',
                ],
            },
            {
                id: 'guardian-add-child',
                menu: '4. Mendaftarkan Anak Lain & Keamanan Akun',
                path: '/register',
                summary: 'Menambahkan pendaftaran anak kedua/berikutnya agar otomatis tertaut ke akun Wali yang sama.',
                steps: [
                    'Klik tombol Daftarkan Anak Lain di kanan atas Portal Wali Murid.',
                    'Data Wali Murid (nama, email, dan nomor HP Anda) otomatis terisi sehingga setelah disetujui Admin, data anak baru langsung muncul di dashboard Anda.',
                    'Perbarui data kontak atau ubah password secara berkala melalui menu Pengaturan Akun (/settings/profile).',
                ],
            },
        ],
        rules: [
            {
                title: 'Notifikasi Ganda Murid & Wali',
                detail: 'Email persetujuan pendaftaran, status verifikasi pembayaran, dan pengingat jatuh tempo H-2 dikirim ke email Murid maupun Wali Murid.',
            },
            {
                title: 'Perhitungan Kuota Pertemuan',
                detail: 'Sesi berstatus Izin tidak mengurangi kuota pertemuan anak. Hanya status Hadir dan Alpa yang dihitung sebagai sesi terpakai.',
            },
        ],
        troubleshooting: [
            {
                q: 'Saya mendaftarkan 2 anak, kenapa anak kedua belum muncul di Portal?',
                a: 'Anak kedua akan otomatis muncul di Portal Wali begitu pendaftaran anak tersebut disetujui oleh Admin dan menggunakan email wali yang sama.',
            },
            {
                q: 'Apakah saya dan anak bisa login bersamaan dengan akun masing-masing?',
                a: 'Ya, Murid dan Wali Murid memiliki akun email dan password terpisah. Keduanya dapat masuk bersamaan kapan saja.',
            },
        ],
    },
};

const ROLE_ORDER: { key: RoleKey; label: string; icon: typeof ShieldCheck }[] = [
    { key: 'admin', label: 'Admin (Tertinggi)', icon: ShieldCheck },
    { key: 'teacher', label: 'Guru', icon: GraduationCap },
    { key: 'student', label: 'Murid', icon: UserCheck },
    { key: 'guardian', label: 'Wali Murid', icon: Users },
];

const ROLE_MATRIX = [
    {
        feature: 'Kelola Program, Harga, Jadwal & Pendaftaran',
        admin: 'Penuh',
        teacher: '—',
        student: '—',
        guardian: '—',
    },
    {
        feature: 'Kelola Akun Pengguna, Reset Password & Ekspor CSV',
        admin: 'Penuh',
        teacher: '—',
        student: '—',
        guardian: '—',
    },
    {
        feature: 'Tagihan, Perpanjangan Kuota, Bank/QRIS & Verifikasi',
        admin: 'Penuh',
        teacher: '—',
        student: 'Bayar & Cetak',
        guardian: 'Bayar & Cetak',
    },
    {
        feature: 'CMS Landing Page, Testimoni & FAQ',
        admin: 'Penuh',
        teacher: '—',
        student: 'Lihat',
        guardian: 'Lihat',
    },
    {
        feature: 'Absensi, Input Nilai Akhir Pertemuan & Nilai Akhir Paket',
        admin: 'Supervisi Semua',
        teacher: 'Kelas Diampu',
        student: 'Lihat Nilai',
        guardian: 'Pantau Anak',
    },
    {
        feature: 'Materi Kelas, Link Zoom/GMeet & Rapor Progres',
        admin: 'Supervisi Semua',
        teacher: 'Kelas Diampu',
        student: 'Akses Kelas',
        guardian: 'Pantau Anak',
    },
    {
        feature: 'Buku Pedoman Penggunaan Aplikasi',
        admin: 'Semua 4 Peran',
        teacher: 'Pedoman Guru',
        student: 'Pedoman Murid',
        guardian: 'Pedoman Wali',
    },
];

export default function GuideShow({ role, canViewAllRoles }: GuideProps) {
    const [selectedRole, setSelectedRole] = useState<RoleKey>(role);
    const [searchQuery, setSearchQuery] = useState('');

    const activeKey: RoleKey = canViewAllRoles ? selectedRole : role;
    const manual = ROLE_MANUALS[activeKey];

    const filteredSections = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return manual.sections;
        return manual.sections.filter(
            (s) =>
                s.menu.toLowerCase().includes(q) ||
                s.summary.toLowerCase().includes(q) ||
                s.steps.some((st) => st.toLowerCase().includes(q)) ||
                (s.notes?.some((n) => n.toLowerCase().includes(q)) ?? false),
        );
    }, [manual, searchQuery]);

    const filteredFaq = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return manual.troubleshooting;
        return manual.troubleshooting.filter(
            (item) => item.q.toLowerCase().includes(q) || item.a.toLowerCase().includes(q),
        );
    }, [manual, searchQuery]);

    return (
        <AppLayout title={`Buku Pedoman — ${manual.title}`}>
            <div className="space-y-7">
                {/* Header */}
                <div className="flex flex-wrap items-end justify-between gap-4 border-b border-stone-200 pb-6 dark:border-stone-800">
                    <div>
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-forest-700 dark:text-forest-400">
                            <BookMarked className="h-3.5 w-3.5" />
                            Dokumentasi Resmi Tiara Course
                        </span>
                        <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl dark:text-white">
                            Buku Pedoman Penggunaan Aplikasi
                        </h1>
                        <p className="mt-1 max-w-2xl text-sm text-stone-600 dark:text-stone-400">
                            {canViewAllRoles
                                ? 'Sebagai Admin (role tertinggi), Anda dapat membaca dan mencetak buku pedoman untuk keempat peran (Admin, Guru, Murid, dan Wali Murid).'
                                : 'Panduan langkah-demi-langkah seluruh fitur, aturan sistem, dan pemecahan masalah sesuai peran akun Anda.'}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => window.print()}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-forest-700 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-forest-800 print:hidden dark:bg-forest-600 dark:hover:bg-forest-500"
                    >
                        <Printer className="h-3.5 w-3.5" />
                        Cetak / Simpan PDF
                    </button>
                </div>

                {/* Role Switcher (Admin Only — Highest Role) */}
                {canViewAllRoles && (
                    <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
                        <div
                            role="tablist"
                            aria-label="Pilih buku pedoman berdasarkan peran"
                            className="inline-flex flex-wrap gap-1 rounded-xl border border-stone-200 bg-white p-1 dark:border-stone-800 dark:bg-surface-dark"
                        >
                            {ROLE_ORDER.map((item) => {
                                const Icon = item.icon;
                                const active = activeKey === item.key;
                                return (
                                    <button
                                        key={item.key}
                                        type="button"
                                        role="tab"
                                        aria-selected={active}
                                        onClick={() => {
                                            setSelectedRole(item.key);
                                            setSearchQuery('');
                                        }}
                                        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                                            active
                                                ? 'bg-forest-700 text-white dark:bg-forest-600'
                                                : 'text-stone-600 hover:bg-paper-muted hover:text-ink dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-100'
                                        }`}
                                    >
                                        <Icon className="h-3.5 w-3.5" />
                                        {item.label}
                                    </button>
                                );
                            })}
                        </div>

                        <div className="relative w-full sm:w-72">
                            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Cari panduan atau topik..."
                                className="w-full rounded-xl border border-stone-200 bg-white py-2 pr-8 pl-9 text-xs text-ink placeholder:text-stone-400 focus:border-forest-600 focus:ring-2 focus:ring-forest-600/15 focus:outline-none dark:border-stone-800 dark:bg-surface-dark dark:text-stone-100"
                            />
                            {searchQuery && (
                                <button
                                    type="button"
                                    onClick={() => setSearchQuery('')}
                                    aria-label="Hapus pencarian"
                                    className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-stone-400 hover:text-stone-600"
                                >
                                    <X className="h-3.5 w-3.5" />
                                </button>
                            )}
                        </div>
                    </div>
                )}

                {!canViewAllRoles && (
                    <div className="relative max-w-sm print:hidden">
                        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Cari topik di buku pedoman..."
                            className="w-full rounded-xl border border-stone-200 bg-white py-2 pr-8 pl-9 text-xs text-ink placeholder:text-stone-400 focus:border-forest-600 focus:ring-2 focus:ring-forest-600/15 focus:outline-none dark:border-stone-800 dark:bg-surface-dark dark:text-stone-100"
                        />
                        {searchQuery && (
                            <button
                                type="button"
                                onClick={() => setSearchQuery('')}
                                aria-label="Hapus pencarian"
                                className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-stone-400 hover:text-stone-600"
                            >
                                <X className="h-3.5 w-3.5" />
                            </button>
                        )}
                    </div>
                )}

                {/* Main Two-Column Content */}
                <div className="grid gap-6 lg:grid-cols-12">
                    {/* Sticky Table of Contents */}
                    <aside className="lg:col-span-3 print:hidden">
                        <div className="sticky top-6 space-y-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-xs dark:border-stone-800 dark:bg-surface-dark">
                            <div>
                                <p className="text-[11px] font-bold uppercase tracking-wider text-stone-400">
                                    Daftar Isi
                                </p>
                                <nav className="mt-2.5 space-y-1 text-xs">
                                    <a
                                        href="#ringkasan-peran"
                                        className="block rounded-lg px-2.5 py-1.5 font-medium text-stone-600 hover:bg-paper-muted hover:text-ink dark:text-stone-300 dark:hover:bg-stone-800 dark:hover:text-white"
                                    >
                                        Ringkasan &amp; Alur Cepat
                                    </a>
                                    {filteredSections.map((sec) => (
                                        <a
                                            key={sec.id}
                                            href={`#${sec.id}`}
                                            className="block rounded-lg px-2.5 py-1.5 font-medium text-stone-600 hover:bg-paper-muted hover:text-ink dark:text-stone-300 dark:hover:bg-stone-800 dark:hover:text-white"
                                        >
                                            {sec.menu}
                                        </a>
                                    ))}
                                    <a
                                        href="#aturan-sistem"
                                        className="block rounded-lg px-2.5 py-1.5 font-medium text-stone-600 hover:bg-paper-muted hover:text-ink dark:text-stone-300 dark:hover:bg-stone-800 dark:hover:text-white"
                                    >
                                        Aturan Penting Sistem
                                    </a>
                                    <a
                                        href="#matriks-peran"
                                        className="block rounded-lg px-2.5 py-1.5 font-medium text-stone-600 hover:bg-paper-muted hover:text-ink dark:text-stone-300 dark:hover:bg-stone-800 dark:hover:text-white"
                                    >
                                        Matriks Hak Akses
                                    </a>
                                    <a
                                        href="#troubleshooting"
                                        className="block rounded-lg px-2.5 py-1.5 font-medium text-stone-600 hover:bg-paper-muted hover:text-ink dark:text-stone-300 dark:hover:bg-stone-800 dark:hover:text-white"
                                    >
                                        Kendala &amp; Solusi
                                    </a>
                                </nav>
                            </div>
                        </div>
                    </aside>

                    {/* Manual Body */}
                    <div className="space-y-6 lg:col-span-9">
                        {/* Role Cover & Quick Start */}
                        <section
                            id="ringkasan-peran"
                            className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs dark:border-stone-800 dark:bg-surface-dark"
                        >
                            <span className="inline-flex rounded-full border border-forest-200 bg-forest-50 px-3 py-1 text-[11px] font-bold text-forest-800 dark:border-forest-800 dark:bg-forest-950/70 dark:text-forest-200">
                                {manual.badge}
                            </span>
                            <h2 className="mt-3 text-xl font-bold tracking-tight text-ink sm:text-2xl dark:text-white">
                                {manual.title}
                            </h2>
                            <p className="mt-1 text-sm font-medium text-stone-600 dark:text-stone-300">
                                {manual.tagline}
                            </p>
                            <p className="mt-3 text-sm leading-relaxed text-stone-600 dark:text-stone-400">
                                {manual.overview}
                            </p>

                            <div className="mt-6 grid gap-5 md:grid-cols-2">
                                <div className="rounded-xl border border-stone-200 bg-paper p-4 dark:border-stone-800 dark:bg-ink-dark">
                                    <h3 className="text-xs font-bold uppercase tracking-wider text-forest-700 dark:text-forest-400">
                                        Wewenang &amp; Tanggung Jawab
                                    </h3>
                                    <ul className="mt-3 space-y-2 text-xs leading-relaxed text-stone-700 dark:text-stone-300">
                                        {manual.authority.map((item) => (
                                            <li key={item} className="flex items-start gap-2">
                                                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-forest-700 dark:text-forest-400" />
                                                <span>{item}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>

                                <div className="rounded-xl border border-stone-200 bg-paper p-4 dark:border-stone-800 dark:bg-ink-dark">
                                    <h3 className="text-xs font-bold uppercase tracking-wider text-terracotta-600 dark:text-terracotta-200">
                                        Langkah Cepat Memulai (Quick Start)
                                    </h3>
                                    <ol className="mt-3 space-y-2 text-xs leading-relaxed text-stone-700 dark:text-stone-300">
                                        {manual.quickStart.map((step, idx) => (
                                            <li key={step} className="flex items-start gap-2.5">
                                                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-forest-700 text-[10px] font-bold text-white dark:bg-forest-600">
                                                    {idx + 1}
                                                </span>
                                                <span>{step}</span>
                                            </li>
                                        ))}
                                    </ol>
                                </div>
                            </div>
                        </section>

                        {/* Detailed Menu Guides */}
                        <div className="space-y-4">
                            {filteredSections.length === 0 ? (
                                <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-500 dark:border-stone-800 dark:bg-surface-dark">
                                    Tidak ditemukan bagian panduan yang cocok dengan kata kunci &ldquo;{searchQuery}
                                    &rdquo;.
                                </div>
                            ) : (
                                filteredSections.map((sec) => (
                                    <section
                                        key={sec.id}
                                        id={sec.id}
                                        className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs dark:border-stone-800 dark:bg-surface-dark"
                                    >
                                        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-100 pb-3.5 dark:border-stone-800">
                                            <div>
                                                <h3 className="text-base font-bold text-ink dark:text-white">
                                                    {sec.menu}
                                                </h3>
                                                <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
                                                    {sec.summary}
                                                </p>
                                            </div>
                                            {sec.path && activeKey === role && (
                                                <Link
                                                    href={sec.path}
                                                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-stone-200 bg-paper px-3 py-1.5 text-xs font-semibold text-forest-700 transition hover:bg-paper-muted print:hidden dark:border-stone-700 dark:bg-ink-dark dark:text-forest-300 dark:hover:bg-stone-800"
                                                >
                                                    Buka Menu
                                                    <ArrowRight className="h-3 w-3" />
                                                </Link>
                                            )}
                                        </div>

                                        <ol className="mt-4 space-y-2.5 text-sm leading-relaxed text-stone-700 dark:text-stone-300">
                                            {sec.steps.map((step, idx) => (
                                                <li key={step} className="flex items-start gap-3">
                                                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-paper-muted text-[11px] font-bold tabular-nums text-forest-800 dark:bg-stone-800 dark:text-forest-300">
                                                        {idx + 1}
                                                    </span>
                                                    <span>{step}</span>
                                                </li>
                                            ))}
                                        </ol>

                                        {sec.notes && sec.notes.length > 0 && (
                                            <div className="mt-4 space-y-1.5 rounded-xl border border-amber-200/80 bg-amber-50/60 p-3.5 text-xs text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
                                                {sec.notes.map((note) => (
                                                    <div key={note} className="flex items-start gap-2">
                                                        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700 dark:text-amber-400" />
                                                        <span>{note}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </section>
                                ))
                            )}
                        </div>

                        {/* System Rules */}
                        <section
                            id="aturan-sistem"
                            className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs dark:border-stone-800 dark:bg-surface-dark"
                        >
                            <h3 className="text-base font-bold text-ink dark:text-white">Aturan Penting Sistem</h3>
                            <div className="mt-4 grid gap-3 sm:grid-cols-2">
                                {manual.rules.map((rule) => (
                                    <div
                                        key={rule.title}
                                        className="rounded-xl border border-stone-200 bg-paper p-4 dark:border-stone-800 dark:bg-ink-dark"
                                    >
                                        <h4 className="text-xs font-bold text-forest-800 dark:text-forest-300">
                                            {rule.title}
                                        </h4>
                                        <p className="mt-1.5 text-xs leading-relaxed text-stone-600 dark:text-stone-400">
                                            {rule.detail}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </section>

                        {/* Role Access Matrix */}
                        <section
                            id="matriks-peran"
                            className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xs dark:border-stone-800 dark:bg-surface-dark"
                        >
                            <div className="border-b border-stone-100 px-6 py-4 dark:border-stone-800">
                                <h3 className="text-base font-bold text-ink dark:text-white">
                                    Hirarki &amp; Matriks Hak Akses Antar Peran
                                </h3>
                                <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
                                    Admin adalah peran tertinggi dengan akses administratif penuh serta supervisi
                                    akademik seluruh kelas.
                                </p>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-xs">
                                    <thead className="bg-paper-muted/70 text-[11px] font-semibold uppercase tracking-wider text-stone-500 dark:bg-ink-dark/70 dark:text-stone-400">
                                        <tr>
                                            <th className="px-4 py-3">Modul / Fitur</th>
                                            <th className="px-4 py-3 text-center">Admin (Tertinggi)</th>
                                            <th className="px-4 py-3 text-center">Guru</th>
                                            <th className="px-4 py-3 text-center">Murid</th>
                                            <th className="px-4 py-3 text-center">Wali Murid</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                                        {ROLE_MATRIX.map((row) => (
                                            <tr key={row.feature}>
                                                <td className="px-4 py-3 font-medium text-ink dark:text-stone-200">
                                                    {row.feature}
                                                </td>
                                                <td className="px-4 py-3 text-center font-semibold text-forest-700 dark:text-forest-300">
                                                    {row.admin}
                                                </td>
                                                <td className="px-4 py-3 text-center text-stone-600 dark:text-stone-300">
                                                    {row.teacher}
                                                </td>
                                                <td className="px-4 py-3 text-center text-stone-600 dark:text-stone-300">
                                                    {row.student}
                                                </td>
                                                <td className="px-4 py-3 text-center text-stone-600 dark:text-stone-300">
                                                    {row.guardian}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </section>

                        {/* Troubleshooting */}
                        <section
                            id="troubleshooting"
                            className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs dark:border-stone-800 dark:bg-surface-dark"
                        >
                            <div className="flex items-center gap-2">
                                <HelpCircle className="h-4 w-4 text-forest-700 dark:text-forest-400" />
                                <h3 className="text-base font-bold text-ink dark:text-white">
                                    Kendala Umum &amp; Solusi
                                </h3>
                            </div>
                            <div className="mt-4 divide-y divide-stone-100 dark:divide-stone-800">
                                {filteredFaq.map((item) => (
                                    <div key={item.q} className="py-3.5 first:pt-0 last:pb-0">
                                        <h4 className="text-sm font-bold text-ink dark:text-white">{item.q}</h4>
                                        <p className="mt-1 text-xs leading-relaxed text-stone-600 dark:text-stone-400">
                                            {item.a}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </section>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
