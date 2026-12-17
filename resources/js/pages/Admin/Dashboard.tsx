import { Link } from '@inertiajs/react';
import {
    AlertCircle,
    AlertTriangle,
    ArrowRight,
    BookMarked,
    ClipboardList,
    Download,
    FileImage,
    GraduationCap,
    KeyRound,
    Layers,
    LayoutTemplate,
    Receipt,
    TrendingUp,
    UserCog,
    Users,
} from 'lucide-react';
import AdminGuide from '../../components/AdminGuide';
import AppLayout from '../../components/AppLayout';
import type { Invoice, Registration } from '../../types/course';
import { formatRupiah } from '../../types/course';

interface LowQuotaStudent {
    enrollment_id: number;
    student_id: number;
    student_name: string;
    class_name: string;
    used_sessions: number;
    sessions_quota: number;
    remaining: number;
}

interface AdminDashboardProps {
    stats: {
        pendingRegistrations: number;
        activeStudents: number;
        activeTeachers?: number;
        activeClasses: number;
        activePrograms?: number;
        pendingInvoices: number;
        unpaidInvoices?: number;
        monthlyRevenue?: number;
        totalRevenue?: number;
        pendingGradeSessions?: number;
        pendingFinalGrades?: number;
    };
    pendingRegistrations: Registration[];
    pendingInvoices: Invoice[];
    lowQuotaStudents?: LowQuotaStudent[];
}

export default function AdminDashboard({
    stats,
    pendingRegistrations,
    pendingInvoices,
    lowQuotaStudents = [],
}: AdminDashboardProps) {
    const kpis = [
        {
            label: 'Pendaftar Menunggu',
            value: String(stats.pendingRegistrations),
            note: stats.pendingRegistrations > 0 ? 'Perlu ditempatkan ke kelas' : 'Semua sudah diproses',
            href: '/admin/registrations',
            highlight: stats.pendingRegistrations > 0,
            icon: ClipboardList,
        },
        {
            label: 'Verifikasi Bayar',
            value: String(stats.pendingInvoices),
            note:
                (stats.unpaidInvoices ?? 0) > 0
                    ? `${stats.unpaidInvoices} tagihan lain belum dibayar`
                    : 'Tidak ada bukti tertunda',
            href: '/admin/invoices',
            highlight: stats.pendingInvoices > 0,
            icon: Receipt,
        },
        {
            label: 'Pendapatan Bulan Ini',
            value: formatRupiah(stats.monthlyRevenue ?? 0),
            note: `Total lunas: ${formatRupiah(stats.totalRevenue ?? 0)}`,
            href: '/admin/invoices',
            highlight: false,
            icon: TrendingUp,
        },
        {
            label: 'Murid & Guru Aktif',
            value: `${stats.activeStudents} / ${stats.activeTeachers ?? 0}`,
            note: `${stats.activeClasses} kelas aktif • ${stats.activePrograms ?? 0} program`,
            href: '/admin/users',
            highlight: false,
            icon: Users,
        },
    ];

    const workflow = [
        {
            step: '01',
            title: 'Kelola Guru & Akun',
            desc: 'Tambahkan akun Guru pengajar baru, atur peran, atau bantu reset password pengguna.',
            href: '/admin/users',
            cta: 'Kelola Pengguna',
            icon: UserCog,
        },
        {
            step: '02',
            title: 'Program & Jadwal Kelas',
            desc: 'Buat paket pertemuan, tetapkan Guru pengampu, jadwal hari/jam, dan link Zoom/GMeet.',
            href: '/admin/programs',
            cta: 'Kelola Program',
            icon: Layers,
        },
        {
            step: '03',
            title: 'Pendaftaran & Tagihan',
            desc: 'Setujui murid baru, terbitkan tagihan perpanjangan kuota sesi, dan verifikasi transfer.',
            href: '/admin/registrations',
            cta: 'Proses Pendaftar',
            badge: stats.pendingRegistrations + stats.pendingInvoices,
            icon: ClipboardList,
        },
        {
            step: '04',
            title: 'Landing, Testimoni & FAQ',
            desc: 'Perbarui teks hero, foto kelas, testimoni murid/wali, FAQ, serta kontak WhatsApp.',
            href: '/admin/landing',
            cta: 'Edit Landing',
            icon: LayoutTemplate,
        },
    ];

    return (
        <AppLayout title="Dashboard Admin">
            <div className="space-y-7">
                <div className="flex flex-wrap items-end justify-between gap-4 border-b border-stone-200 pb-6 dark:border-stone-800">
                    <div>
                        <span className="text-xs font-semibold uppercase tracking-widest text-forest-700 dark:text-forest-400">
                            Panel Pengelola
                        </span>
                        <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl dark:text-white">
                            Ringkasan Operasional
                        </h1>
                        <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
                            Pantau antrean pendaftaran murid, jadwal kelas online, dan verifikasi pembayaran harian.
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <Link
                            href="/guide"
                            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-sm font-semibold text-stone-700 transition hover:bg-paper-muted dark:border-stone-700 dark:bg-surface-dark dark:text-stone-200 dark:hover:bg-stone-800"
                        >
                            <BookMarked className="h-4 w-4 text-forest-700 dark:text-forest-400" />
                            Buku Pedoman
                        </Link>
                        <Link
                            href="/admin/registrations"
                            className="inline-flex items-center gap-1.5 rounded-xl bg-forest-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-forest-800 dark:bg-forest-600 dark:hover:bg-forest-500"
                        >
                            Proses Pendaftaran
                            <ArrowRight className="h-4 w-4" />
                        </Link>
                        <Link
                            href="/teacher"
                            className="rounded-xl border border-stone-200 bg-white px-4 py-2 text-sm font-semibold text-stone-700 transition hover:bg-paper-muted dark:border-stone-700 dark:bg-surface-dark dark:text-stone-200 dark:hover:bg-stone-800"
                        >
                            Supervisi Guru
                        </Link>
                    </div>
                </div>

                <AdminGuide
                    storageKey="dashboard"
                    title="Panduan Singkat Pengelolaan Tiara Course"
                    summary="Alur lengkap dari pembuatan kelas hingga murid aktif belajar dan melunasi biaya."
                    steps={[
                        {
                            title: 'Pastikan Kelas Aktif Tersedia',
                            detail: 'Sebelum menyetujui pendaftaran, pastikan program terkait sudah memiliki minimal satu jadwal kelas aktif di menu Program & Kelas.',
                        },
                        {
                            title: 'Setujui Pendaftaran & Info Akun',
                            detail: 'Saat pendaftaran disetujui, sistem otomatis membuat akun murid (dan wali jika diisi) dengan password awal "password" serta tagihan jatuh tempo 7 hari.',
                        },
                        {
                            title: 'Verifikasi Bukti Transfer',
                            detail: 'Murid atau wali mengunggah bukti transfer melalui Portal. Periksa nominal dan foto bukti di menu Pembayaran sebelum klik Verifikasi.',
                        },
                    ]}
                    tips={[
                        'Angka notifikasi berwarna terakota di sidebar kiri menunjukkan jumlah pendaftaran baru atau bukti bayar yang menunggu tindakan Anda.',
                        'Setiap perubahan di menu Program & Kelas dan Konten Landing langsung tampil di halaman utama publik (/).',
                    ]}
                />

                {/* KPI Strip */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {kpis.map((card) => {
                        const Icon = card.icon;
                        return (
                            <Link
                                key={card.label}
                                href={card.href}
                                className={`group rounded-2xl border p-5 transition-colors ${
                                    card.highlight
                                        ? 'border-terracotta-200 bg-terracotta-50/50 hover:border-terracotta-500/60 dark:border-terracotta-700/60 dark:bg-terracotta-700/10'
                                        : 'border-stone-200 bg-white hover:border-forest-600/40 dark:border-stone-800 dark:bg-surface-dark dark:hover:border-forest-500/50'
                                }`}
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-semibold text-stone-600 dark:text-stone-400">
                                        {card.label}
                                    </span>
                                    <Icon
                                        className={`h-4 w-4 ${
                                            card.highlight
                                                ? 'text-terracotta-600 dark:text-terracotta-200'
                                                : 'text-stone-400 group-hover:text-forest-700 dark:group-hover:text-forest-400'
                                        }`}
                                    />
                                </div>
                                <div className="mt-3 text-3xl font-bold leading-none tracking-tight tabular-nums text-ink dark:text-white">
                                    {card.value}
                                </div>
                                <div className="mt-2 text-xs text-stone-500 dark:text-stone-400">{card.note}</div>
                            </Link>
                        );
                    })}
                </div>

                {/* Operational Workflow Navigation */}
                <section>
                    <h2 className="text-sm font-bold text-ink dark:text-white">Menu Kerja Admin</h2>
                    <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        {workflow.map((item) => {
                            const Icon = item.icon;
                            return (
                                <Link
                                    key={item.step}
                                    href={item.href}
                                    className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-5 transition-colors hover:border-forest-600/50 dark:border-stone-800 dark:bg-surface-dark dark:hover:border-forest-500/50"
                                >
                                    <div>
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-base font-bold tracking-tight tabular-nums text-forest-700 dark:text-forest-400">
                                                {item.step}
                                            </span>
                                            {typeof item.badge === 'number' && item.badge > 0 ? (
                                                <span className="rounded-full bg-terracotta-500 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-white">
                                                    {item.badge} baru
                                                </span>
                                            ) : (
                                                <Icon className="h-4 w-4 text-stone-400" />
                                            )}
                                        </div>
                                        <h3 className="mt-2.5 text-sm font-bold text-ink dark:text-white">
                                            {item.title}
                                        </h3>
                                        <p className="mt-1 text-xs leading-relaxed text-stone-600 dark:text-stone-400">
                                            {item.desc}
                                        </p>
                                    </div>
                                    <div className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-forest-700 dark:text-forest-300">
                                        {item.cta}
                                        <ArrowRight className="h-3.5 w-3.5" />
                                    </div>
                                </Link>
                            );
                        })}
                    </div>
                </section>

                {/* Live Queues */}
                <div className="grid gap-6 lg:grid-cols-2">
                    <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xs dark:border-stone-800 dark:bg-surface-dark">
                        <div className="flex items-center justify-between border-b border-stone-100 px-5 py-4 dark:border-stone-800">
                            <div>
                                <h2 className="text-sm font-bold text-ink dark:text-white">Antrean Pendaftar Baru</h2>
                                <p className="text-xs text-stone-500 dark:text-stone-400">
                                    5 pendaftaran terbaru berstatus menunggu
                                </p>
                            </div>
                            <Link
                                href="/admin/registrations"
                                className="text-xs font-semibold text-forest-700 hover:underline dark:text-forest-300"
                            >
                                Lihat Semua &rarr;
                            </Link>
                        </div>
                        {pendingRegistrations.length === 0 ? (
                            <div className="p-6 text-sm text-stone-500 dark:text-stone-400">
                                Tidak ada pendaftaran menunggu saat ini.
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead className="bg-paper-muted/70 text-[11px] font-semibold uppercase tracking-wider text-stone-500 dark:bg-ink-dark/70 dark:text-stone-400">
                                        <tr>
                                            <th className="px-4 py-2.5">Kode</th>
                                            <th className="px-4 py-2.5">Murid</th>
                                            <th className="px-4 py-2.5">Program</th>
                                            <th className="px-4 py-2.5">Level</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                                        {pendingRegistrations.map((reg) => (
                                            <tr key={reg.id} className="hover:bg-paper/70 dark:hover:bg-stone-800/30">
                                                <td className="px-4 py-3 font-mono text-xs font-semibold text-forest-700 dark:text-forest-300">
                                                    {reg.registration_code}
                                                </td>
                                                <td className="px-4 py-3 font-medium text-ink dark:text-white">
                                                    {reg.student_name}
                                                </td>
                                                <td className="px-4 py-3 text-xs text-stone-600 dark:text-stone-400">
                                                    {reg.program?.name ?? '—'}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <span className="rounded-md bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                                                        {reg.english_level}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>

                    <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xs dark:border-stone-800 dark:bg-surface-dark">
                        <div className="flex items-center justify-between border-b border-stone-100 px-5 py-4 dark:border-stone-800">
                            <div>
                                <h2 className="text-sm font-bold text-ink dark:text-white">
                                    Pembayaran Perlu Verifikasi
                                </h2>
                                <p className="text-xs text-stone-500 dark:text-stone-400">
                                    Bukti transfer yang baru diunggah murid atau wali
                                </p>
                            </div>
                            <Link
                                href="/admin/invoices"
                                className="text-xs font-semibold text-forest-700 hover:underline dark:text-forest-300"
                            >
                                Lihat Semua &rarr;
                            </Link>
                        </div>
                        {pendingInvoices.length === 0 ? (
                            <div className="p-6 text-sm text-stone-500 dark:text-stone-400">
                                Tidak ada bukti pembayaran menunggu verifikasi.
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead className="bg-paper-muted/70 text-[11px] font-semibold uppercase tracking-wider text-stone-500 dark:bg-ink-dark/70 dark:text-stone-400">
                                        <tr>
                                            <th className="px-4 py-2.5">No. Tagihan</th>
                                            <th className="px-4 py-2.5">Murid</th>
                                            <th className="px-4 py-2.5 text-right">Nominal</th>
                                            <th className="px-4 py-2.5 text-right">Bukti</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                                        {pendingInvoices.map((inv) => (
                                            <tr key={inv.id} className="hover:bg-paper/70 dark:hover:bg-stone-800/30">
                                                <td className="px-4 py-3 font-mono text-xs font-semibold text-stone-700 dark:text-stone-300">
                                                    {inv.invoice_number}
                                                </td>
                                                <td className="px-4 py-3 font-medium text-ink dark:text-white">
                                                    {inv.student?.name ?? '—'}
                                                </td>
                                                <td className="px-4 py-3 text-right font-semibold tabular-nums text-ink dark:text-white">
                                                    {formatRupiah(inv.amount)}
                                                </td>
                                                <td className="px-4 py-3 text-right">
                                                    {inv.payment_proof_url ? (
                                                        <a
                                                            href={inv.payment_proof_url}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            className="inline-flex items-center gap-1 text-xs font-semibold text-forest-700 hover:underline dark:text-forest-300"
                                                        >
                                                            <FileImage className="h-3.5 w-3.5" />
                                                            Buka
                                                        </a>
                                                    ) : (
                                                        <span className="text-xs text-stone-400">—</span>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>

                {/* Academic Grading Supervision Alert (Admin as Highest Role) */}
                {((stats.pendingGradeSessions ?? 0) > 0 || (stats.pendingFinalGrades ?? 0) > 0) && (
                    <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-rose-200 bg-rose-50/70 px-5 py-4 dark:border-rose-900/70 dark:bg-rose-950/30">
                        <div className="flex items-start gap-2.5">
                            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
                            <div>
                                <h2 className="text-sm font-bold text-rose-950 dark:text-rose-100">
                                    Supervisi Akademik: Nilai Siswa Belum Lengkap
                                </h2>
                                <p className="mt-0.5 text-xs text-rose-800/90 dark:text-rose-200/90">
                                    Terdapat <strong>{stats.pendingGradeSessions ?? 0} pertemuan</strong> dengan siswa
                                    hadir yang belum dinilai dan <strong>{stats.pendingFinalGrades ?? 0} siswa</strong>{' '}
                                    selesai paket tanpa nilai akhir.
                                </p>
                            </div>
                        </div>
                        <Link
                            href="/teacher"
                            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-rose-700"
                        >
                            Buka Supervisi Guru
                            <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                    </section>
                )}

                {/* Low Quota Students Alert */}
                {lowQuotaStudents.length > 0 && (
                    <section className="rounded-2xl border border-terracotta-200 bg-terracotta-50/40 p-5 dark:border-terracotta-700/60 dark:bg-terracotta-700/10">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-2.5">
                                <AlertTriangle className="h-4 w-4 shrink-0 text-terracotta-600 dark:text-terracotta-200" />
                                <div>
                                    <h2 className="text-sm font-bold text-ink dark:text-white">
                                        Murid dengan Sisa Kuota Pertemuan Menipis ({lowQuotaStudents.length})
                                    </h2>
                                    <p className="text-xs text-stone-600 dark:text-stone-400">
                                        Segera tawarkan perpanjangan paket dan terbitkan tagihan perpanjangan di menu
                                        Pembayaran.
                                    </p>
                                </div>
                            </div>
                            <Link
                                href="/admin/invoices"
                                className="inline-flex items-center gap-1.5 rounded-xl bg-terracotta-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-terracotta-700"
                            >
                                Buat Tagihan Perpanjangan
                                <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                        </div>

                        <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                            {lowQuotaStudents.map((item) => (
                                <div
                                    key={item.enrollment_id}
                                    className="flex items-center justify-between gap-3 rounded-xl border border-terracotta-200/80 bg-white px-3.5 py-2.5 text-xs dark:border-stone-800 dark:bg-surface-dark"
                                >
                                    <div>
                                        <p className="font-semibold text-ink dark:text-white">{item.student_name}</p>
                                        <p className="text-[11px] text-stone-500 dark:text-stone-400">
                                            {item.class_name}
                                        </p>
                                    </div>
                                    <span className="shrink-0 rounded-full bg-terracotta-50 px-2.5 py-1 text-[11px] font-bold tabular-nums text-terracotta-700 dark:bg-terracotta-700/20 dark:text-terracotta-200">
                                        Sisa {item.remaining}/{item.sessions_quota}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </section>
                )}

                {/* CSV Reports Export Bar */}
                <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-stone-200 bg-white px-5 py-4 shadow-xs dark:border-stone-800 dark:bg-surface-dark">
                    <div className="flex items-center gap-2.5">
                        <GraduationCap className="h-4 w-4 text-forest-700 dark:text-forest-400" />
                        <div>
                            <h2 className="text-sm font-bold text-ink dark:text-white">Unduh Laporan CSV</h2>
                            <p className="text-xs text-stone-500 dark:text-stone-400">
                                Ekspor rekap data ke Excel/Spreadsheet untuk pembukuan dan arsip
                            </p>
                        </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <a
                            href="/admin/exports/students"
                            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-paper px-3 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-paper-muted dark:border-stone-700 dark:bg-ink-dark dark:text-stone-200 dark:hover:bg-stone-800"
                        >
                            <Download className="h-3.5 w-3.5 text-forest-700 dark:text-forest-400" />
                            Data Murid
                        </a>
                        <a
                            href="/admin/exports/registrations"
                            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-paper px-3 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-paper-muted dark:border-stone-700 dark:bg-ink-dark dark:text-stone-200 dark:hover:bg-stone-800"
                        >
                            <Download className="h-3.5 w-3.5 text-forest-700 dark:text-forest-400" />
                            Pendaftaran
                        </a>
                        <a
                            href="/admin/exports/invoices"
                            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-paper px-3 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-paper-muted dark:border-stone-700 dark:bg-ink-dark dark:text-stone-200 dark:hover:bg-stone-800"
                        >
                            <Download className="h-3.5 w-3.5 text-forest-700 dark:text-forest-400" />
                            Keuangan / Tagihan
                        </a>
                    </div>
                </section>

                {/* Operational Reference Footer */}
                <div className="flex flex-wrap items-start gap-3 rounded-2xl border border-stone-200/80 bg-white px-5 py-4 text-xs text-stone-600 dark:border-stone-800 dark:bg-surface-dark dark:text-stone-400">
                    <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-forest-700 dark:text-forest-400" />
                    <div className="leading-relaxed">
                        <strong className="font-semibold text-ink dark:text-stone-200">Catatan Akun Otomatis:</strong>{' '}
                        Setiap murid dan wali murid baru yang dibuat dari persetujuan pendaftaran mendapat password awal{' '}
                        <code className="rounded bg-paper-muted px-1.5 py-0.5 font-mono font-semibold text-ink dark:bg-ink-dark dark:text-stone-200">
                            password
                        </code>
                        . Anda dapat menggunakan tombol <em>Salin Info Login</em> di halaman Pendaftaran untuk langsung
                        mengirim panduan masuk ke WhatsApp pendaftar.
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
