import { Form, Link } from '@inertiajs/react';
import {
    AlertTriangle,
    Award,
    BookOpen,
    Building2,
    Calendar,
    Check,
    ChevronDown,
    ChevronUp,
    Copy,
    Download,
    ExternalLink,
    FileImage,
    FileText,
    Plus,
    Printer,
    QrCode,
    Shield,
    Upload,
    Video,
    X,
} from 'lucide-react';
import { useState } from 'react';
import AppLayout from '../../components/AppLayout';
import type { Enrollment, Invoice, LearningMaterial, PaymentMethod, ProgressReport, User } from '../../types/course';
import { formatDateID, formatRupiah } from '../../types/course';

interface StudentOverview {
    student: User;
    enrollments: Enrollment[];
    invoices: Invoice[];
    materials: LearningMaterial[];
    reports: ProgressReport[];
}

interface DashboardProps {
    role: 'student' | 'guardian';
    students: StudentOverview[];
    guardian?: User | null;
    paymentMethods: PaymentMethod[];
}

const invoiceBadges: Record<string, { label: string; classes: string }> = {
    unpaid: {
        label: 'Belum Bayar',
        classes:
            'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-300',
    },
    pending_verification: {
        label: 'Menunggu Verifikasi',
        classes: 'border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-900 dark:bg-sky-950/60 dark:text-sky-300',
    },
    paid: {
        label: 'Lunas',
        classes:
            'border-forest-200 bg-forest-50 text-forest-800 dark:border-forest-800 dark:bg-forest-950/70 dark:text-forest-200',
    },
    rejected: {
        label: 'Ditolak (Unggah Ulang)',
        classes: 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300',
    },
};

const attendanceBadges: Record<'present' | 'excused' | 'absent', { label: string; classes: string }> = {
    present: {
        label: 'Hadir',
        classes: 'bg-forest-50 text-forest-800 dark:bg-forest-950/70 dark:text-forest-300',
    },
    excused: {
        label: 'Izin',
        classes: 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
    },
    absent: {
        label: 'Alpa',
        classes: 'bg-rose-50 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300',
    },
};

const materialCategoryLabels: Record<LearningMaterial['category'], string> = {
    module: 'Modul / Slide',
    assignment: 'Tugas / Latihan',
    recording: 'Rekaman Kelas',
    reference: 'Referensi',
};

function ScorePill({ label, score }: { label: string; score: number }) {
    return (
        <div className="rounded-xl border border-stone-200 bg-paper px-3 py-2 dark:border-stone-700 dark:bg-ink-dark">
            <div className="flex items-center justify-between text-[11px]">
                <span className="font-medium text-stone-500 dark:text-stone-400">{label}</span>
                <span className="font-bold tabular-nums text-ink dark:text-white">{score}/5</span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-stone-200 dark:bg-stone-800">
                <div
                    className="h-full rounded-full bg-forest-700 dark:bg-forest-500"
                    style={{ width: `${Math.min(100, Math.max(0, (score / 5) * 100))}%` }}
                />
            </div>
        </div>
    );
}

export default function Dashboard({ role, students, guardian, paymentMethods }: DashboardProps) {
    const [copiedId, setCopiedId] = useState<number | null>(null);
    const [qrisPreview, setQrisPreview] = useState<PaymentMethod | null>(null);
    const [expandedEnrollment, setExpandedEnrollment] = useState<Record<number, boolean>>({});

    function handleCopyAccount(pm: PaymentMethod) {
        if (!navigator.clipboard) return;
        void navigator.clipboard
            .writeText(pm.account_number)
            .then(() => {
                setCopiedId(pm.id);
                setTimeout(() => setCopiedId((prev) => (prev === pm.id ? null : prev)), 2000);
            })
            .catch(() => {});
    }

    function toggleAttendance(enrollmentId: number) {
        setExpandedEnrollment((prev) => ({ ...prev, [enrollmentId]: !prev[enrollmentId] }));
    }

    return (
        <AppLayout title={role === 'guardian' ? 'Portal Wali Murid' : 'Portal Murid'}>
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-stone-200 pb-6 dark:border-stone-800">
                <div>
                    <span className="text-xs font-semibold uppercase tracking-widest text-forest-700 dark:text-forest-400">
                        {role === 'guardian' ? 'Pemantauan Orang Tua / Wali' : 'Area Belajar'}
                    </span>
                    <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl dark:text-white">
                        {role === 'guardian' ? 'Portal Wali Murid' : 'Portal Murid'}
                    </h1>
                    <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
                        {role === 'guardian'
                            ? 'Pantau jadwal kelas, absensi, materi, rapor perkembangan, dan pembayaran putra-putri Anda.'
                            : 'Akses jadwal kelas live, kuota sesi, materi belajar, rapor Guru, dan pembayaran Anda.'}
                    </p>
                </div>

                {role === 'guardian' && (
                    <Link
                        href="/register"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-forest-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-forest-800 dark:bg-forest-600 dark:hover:bg-forest-500"
                    >
                        <Plus className="h-4 w-4" />
                        Daftarkan Anak Lain
                    </Link>
                )}
            </div>

            {guardian && (
                <div className="mt-6 flex items-center gap-3 rounded-xl border border-stone-200 bg-white px-4 py-3 text-sm text-stone-700 dark:border-stone-800 dark:bg-surface-dark dark:text-stone-300">
                    <Shield className="h-4 w-4 shrink-0 text-forest-700 dark:text-forest-400" />
                    <div>
                        <span className="font-semibold text-ink dark:text-white">Wali Murid Tertaut:</span>{' '}
                        {guardian.name} ({guardian.email})
                    </div>
                </div>
            )}

            {/* Payment Methods Information (Bank & QRIS) */}
            {paymentMethods.length > 0 && (
                <section className="mt-6 rounded-2xl border border-stone-200 bg-white p-5 shadow-xs dark:border-stone-800 dark:bg-surface-dark">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <Building2 className="h-4 w-4 text-forest-700 dark:text-forest-400" />
                            <h2 className="text-sm font-bold text-ink dark:text-white">
                                Rekening Resmi &amp; Pembayaran QRIS
                            </h2>
                        </div>
                        <span className="text-xs text-stone-500 dark:text-stone-400">
                            Transfer sesuai nominal tagihan lalu unggah bukti bayar di tabel bawah
                        </span>
                    </div>

                    <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {paymentMethods.map((pm) => (
                            <div
                                key={pm.id}
                                className="flex flex-col justify-between rounded-xl border border-stone-200 bg-paper p-4 dark:border-stone-800 dark:bg-ink-dark"
                            >
                                <div>
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-xs font-bold uppercase tracking-wider text-forest-700 dark:text-forest-400">
                                            {pm.bank_name}
                                        </span>
                                        {pm.qris_image_url && (
                                            <button
                                                type="button"
                                                onClick={() => setQrisPreview(pm)}
                                                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-stone-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-ink transition hover:border-forest-600 dark:border-stone-700 dark:bg-surface-dark dark:text-stone-200"
                                            >
                                                <QrCode className="h-3 w-3 text-forest-700 dark:text-forest-400" />
                                                Lihat QRIS
                                            </button>
                                        )}
                                    </div>
                                    <div className="mt-2 flex items-center justify-between gap-2">
                                        <p className="font-mono text-base font-bold tracking-tight text-ink dark:text-white">
                                            {pm.account_number}
                                        </p>
                                        <button
                                            type="button"
                                            onClick={() => handleCopyAccount(pm)}
                                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-stone-200 bg-white px-2 py-1 text-[11px] font-semibold text-stone-600 transition hover:bg-paper-muted dark:border-stone-700 dark:bg-surface-dark dark:text-stone-300 dark:hover:bg-stone-800"
                                        >
                                            {copiedId === pm.id ? (
                                                <>
                                                    <Check className="h-3 w-3 text-forest-700 dark:text-forest-400" />
                                                    Disalin
                                                </>
                                            ) : (
                                                <>
                                                    <Copy className="h-3 w-3" />
                                                    Salin
                                                </>
                                            )}
                                        </button>
                                    </div>
                                    <p className="mt-1 text-xs text-stone-600 dark:text-stone-400">
                                        a.n.{' '}
                                        <span className="font-semibold text-ink dark:text-stone-200">
                                            {pm.account_name}
                                        </span>
                                    </p>
                                </div>
                                {pm.instructions && (
                                    <p className="mt-2.5 border-t border-stone-200/80 pt-2 text-[11px] text-stone-500 dark:border-stone-800 dark:text-stone-400">
                                        {pm.instructions}
                                    </p>
                                )}
                            </div>
                        ))}
                    </div>
                </section>
            )}

            {students.length === 0 ? (
                <div className="mt-8 rounded-2xl border border-stone-200 bg-white p-10 text-center text-sm text-stone-500 dark:border-stone-800 dark:bg-surface-dark dark:text-stone-400">
                    Belum ada data murid tertaut pada akun ini.
                </div>
            ) : (
                <div className="mt-8 space-y-10">
                    {students.map(({ student, enrollments, invoices, materials, reports }) => {
                        const unpaidCount = invoices.filter(
                            (inv) => inv.status === 'unpaid' || inv.status === 'rejected',
                        ).length;

                        return (
                            <section key={student.id} className="space-y-6">
                                {/* Student Header Banner */}
                                <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-stone-200 bg-white px-5 py-4 shadow-xs dark:border-stone-800 dark:bg-surface-dark">
                                    <div>
                                        <h2 className="text-lg font-bold text-ink dark:text-white">{student.name}</h2>
                                        <p className="text-xs text-stone-500 dark:text-stone-400">
                                            {student.email} {student.phone ? `• ${student.phone}` : ''}
                                        </p>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2 text-xs">
                                        <span className="rounded-lg border border-stone-200 bg-paper px-3 py-1 font-medium tabular-nums text-stone-700 dark:border-stone-700 dark:bg-ink-dark dark:text-stone-300">
                                            {enrollments.length} Kelas Aktif
                                        </span>
                                        <span className="rounded-lg border border-stone-200 bg-paper px-3 py-1 font-medium tabular-nums text-stone-700 dark:border-stone-700 dark:bg-ink-dark dark:text-stone-300">
                                            {materials.length} Materi
                                        </span>
                                        <span className="rounded-lg border border-stone-200 bg-paper px-3 py-1 font-medium tabular-nums text-stone-700 dark:border-stone-700 dark:bg-ink-dark dark:text-stone-300">
                                            {reports.length} Rapor
                                        </span>
                                        {unpaidCount > 0 && (
                                            <span className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1 font-semibold tabular-nums text-amber-800 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-300">
                                                {unpaidCount} Tagihan Perlu Dibayar
                                            </span>
                                        )}
                                    </div>
                                </div>

                                {/* Active Classes + Session Quota & Attendance */}
                                <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xs dark:border-stone-800 dark:bg-surface-dark">
                                    <div className="flex items-center justify-between border-b border-stone-100 px-5 py-4 dark:border-stone-800">
                                        <div className="flex items-center gap-2">
                                            <Calendar className="h-4 w-4 text-forest-700 dark:text-forest-400" />
                                            <h3 className="text-sm font-bold text-ink dark:text-white">
                                                Jadwal Kelas, Kuota Sesi &amp; Absensi
                                            </h3>
                                        </div>
                                    </div>
                                    {enrollments.length === 0 ? (
                                        <p className="p-6 text-sm text-stone-500 dark:text-stone-400">
                                            Belum ada kelas aktif untuk murid ini.
                                        </p>
                                    ) : (
                                        <div className="divide-y divide-stone-100 dark:divide-stone-800">
                                            {enrollments.map((enr) => {
                                                const quota = Math.max(1, enr.sessions_quota || 1);
                                                const used = enr.used_sessions ?? 0;
                                                const remaining = enr.remaining_sessions ?? Math.max(0, quota - used);
                                                const pct = Math.min(100, Math.round((used / quota) * 100));
                                                const isLowQuota = remaining <= 2;
                                                const recent = enr.recent_attendances ?? [];
                                                const isExpanded = Boolean(expandedEnrollment[enr.id]);

                                                return (
                                                    <div key={enr.id} className="p-5">
                                                        <div className="flex flex-wrap items-start justify-between gap-4">
                                                            <div>
                                                                <span className="text-xs font-semibold text-forest-700 dark:text-forest-300">
                                                                    {enr.course_class?.program?.name ??
                                                                        'Program Kursus'}
                                                                </span>
                                                                <h4 className="mt-0.5 text-base font-bold text-ink dark:text-white">
                                                                    {enr.course_class?.name ?? '—'}
                                                                </h4>
                                                                <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-600 dark:text-stone-400">
                                                                    <span>
                                                                        Pengajar:{' '}
                                                                        <strong className="text-ink dark:text-stone-200">
                                                                            {enr.course_class?.instructor_name ?? '—'}
                                                                        </strong>
                                                                    </span>
                                                                    <span>
                                                                        {enr.course_class?.schedule_days ?? '—'} •{' '}
                                                                        {enr.course_class?.schedule_time ?? ''}
                                                                    </span>
                                                                    <span className="inline-flex items-center gap-1 font-medium text-forest-700 dark:text-forest-300">
                                                                        <Video className="h-3.5 w-3.5" />
                                                                        {enr.course_class?.meeting_platform ?? '—'}
                                                                        {enr.course_class?.room
                                                                            ? ` (${enr.course_class.room})`
                                                                            : ''}
                                                                    </span>
                                                                </div>
                                                            </div>

                                                            <div className="flex items-center gap-2">
                                                                {enr.course_class?.meeting_link ? (
                                                                    <a
                                                                        href={enr.course_class.meeting_link}
                                                                        target="_blank"
                                                                        rel="noreferrer"
                                                                        className="inline-flex items-center gap-1.5 rounded-xl bg-forest-700 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-forest-800 dark:bg-forest-600 dark:hover:bg-forest-500"
                                                                    >
                                                                        <ExternalLink className="h-3.5 w-3.5" />
                                                                        Gabung Kelas
                                                                    </a>
                                                                ) : (
                                                                    <span className="rounded-xl border border-stone-200 px-3 py-1.5 text-xs text-stone-400 dark:border-stone-700">
                                                                        Menunggu link
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </div>

                                                        {/* Session Quota Progress */}
                                                        <div className="mt-4 rounded-xl border border-stone-200 bg-paper p-3.5 dark:border-stone-800 dark:bg-ink-dark">
                                                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                                                <div className="flex items-center gap-2">
                                                                    <span className="font-semibold text-ink dark:text-stone-200">
                                                                        Kuota Pertemuan: {used} / {enr.sessions_quota}{' '}
                                                                        sesi terpakai
                                                                    </span>
                                                                    {isLowQuota && (
                                                                        <span className="inline-flex items-center gap-1 rounded-full border border-terracotta-300 bg-terracotta-50 px-2 py-0.5 text-[11px] font-semibold text-terracotta-700 dark:border-terracotta-700/60 dark:bg-terracotta-700/20 dark:text-terracotta-200">
                                                                            <AlertTriangle className="h-3 w-3" />
                                                                            Sisa {remaining} sesi
                                                                        </span>
                                                                    )}
                                                                </div>
                                                                <div className="flex flex-wrap items-center gap-3 text-[11px] tabular-nums text-stone-600 dark:text-stone-400">
                                                                    <span>Hadir: {enr.present_count ?? 0}</span>
                                                                    <span>Izin: {enr.excused_count ?? 0}</span>
                                                                    <span>Alpa: {enr.absent_count ?? 0}</span>
                                                                    <span className="font-semibold text-forest-700 dark:text-forest-300">
                                                                        Sisa {remaining} sesi
                                                                    </span>
                                                                    {enr.average_score !== null &&
                                                                        enr.average_score !== undefined && (
                                                                            <span className="rounded-md bg-forest-50 px-2 py-0.5 font-bold text-forest-800 dark:bg-forest-950/70 dark:text-forest-200">
                                                                                Rata-rata: {enr.average_score}/100
                                                                            </span>
                                                                        )}
                                                                </div>
                                                            </div>
                                                            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-stone-200 dark:bg-stone-800">
                                                                <div
                                                                    className={`h-full rounded-full transition-all ${
                                                                        isLowQuota
                                                                            ? 'bg-terracotta-600'
                                                                            : 'bg-forest-700 dark:bg-forest-500'
                                                                    }`}
                                                                    style={{ width: `${pct}%` }}
                                                                />
                                                            </div>

                                                            {enr.final_score !== null &&
                                                                enr.final_score !== undefined && (
                                                                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-forest-200 bg-forest-50/70 px-3.5 py-2.5 text-xs dark:border-forest-800 dark:bg-forest-950/60">
                                                                        <div className="flex items-center gap-2">
                                                                            <Award className="h-4 w-4 shrink-0 text-forest-700 dark:text-forest-300" />
                                                                            <div>
                                                                                <span className="font-bold text-forest-900 dark:text-forest-100">
                                                                                    Nilai Akhir Paket: {enr.final_score}
                                                                                    /100 ({enr.final_grade})
                                                                                </span>
                                                                                {enr.final_notes && (
                                                                                    <p className="mt-0.5 text-[11px] text-forest-800/90 dark:text-forest-200/90">
                                                                                        {enr.final_notes}
                                                                                    </p>
                                                                                )}
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                )}

                                                            {recent.length > 0 && (
                                                                <div className="mt-3 border-t border-stone-200/80 pt-2.5 dark:border-stone-800">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => toggleAttendance(enr.id)}
                                                                        className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-forest-700 hover:underline dark:text-forest-400"
                                                                    >
                                                                        {isExpanded ? (
                                                                            <>
                                                                                <ChevronUp className="h-3.5 w-3.5" />
                                                                                Sembunyikan Riwayat Absensi
                                                                            </>
                                                                        ) : (
                                                                            <>
                                                                                <ChevronDown className="h-3.5 w-3.5" />
                                                                                Lihat {recent.length} Pertemuan Terakhir
                                                                            </>
                                                                        )}
                                                                    </button>

                                                                    {isExpanded && (
                                                                        <div className="mt-2.5 space-y-1.5">
                                                                            {recent.map((att) => {
                                                                                const attBadge =
                                                                                    attendanceBadges[att.status] ??
                                                                                    attendanceBadges.present;
                                                                                return (
                                                                                    <div
                                                                                        key={att.id}
                                                                                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 text-xs dark:bg-surface-dark"
                                                                                    >
                                                                                        <div>
                                                                                            <span className="font-semibold text-ink dark:text-stone-100">
                                                                                                Sesi #
                                                                                                {att.session_number}:{' '}
                                                                                                {att.topic}
                                                                                            </span>
                                                                                            <span className="ml-2 text-[11px] text-stone-500 dark:text-stone-400">
                                                                                                {formatDateID(
                                                                                                    att.session_date,
                                                                                                )}
                                                                                            </span>
                                                                                            {att.notes && (
                                                                                                <p className="mt-0.5 text-[11px] text-stone-500 dark:text-stone-400">
                                                                                                    Catatan: {att.notes}
                                                                                                </p>
                                                                                            )}
                                                                                        </div>
                                                                                        <div className="flex items-center gap-2">
                                                                                            {att.score !== null &&
                                                                                                att.score !==
                                                                                                    undefined && (
                                                                                                    <span className="rounded-md bg-forest-50 px-2 py-0.5 text-[11px] font-bold tabular-nums text-forest-800 dark:bg-forest-950/70 dark:text-forest-200">
                                                                                                        Nilai:{' '}
                                                                                                        {att.score}
                                                                                                    </span>
                                                                                                )}
                                                                                            <span
                                                                                                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${attBadge.classes}`}
                                                                                            >
                                                                                                {attBadge.label}
                                                                                            </span>
                                                                                        </div>
                                                                                    </div>
                                                                                );
                                                                            })}
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>

                                {/* Materials & Progress Reports two-column layout */}
                                <div className="grid gap-6 lg:grid-cols-2">
                                    {/* Learning Materials */}
                                    <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xs dark:border-stone-800 dark:bg-surface-dark">
                                        <div className="flex items-center justify-between border-b border-stone-100 px-5 py-4 dark:border-stone-800">
                                            <div className="flex items-center gap-2">
                                                <BookOpen className="h-4 w-4 text-forest-700 dark:text-forest-400" />
                                                <h3 className="text-sm font-bold text-ink dark:text-white">
                                                    Materi &amp; Rekaman Kelas
                                                </h3>
                                            </div>
                                            <span className="text-xs tabular-nums text-stone-500">
                                                {materials.length} item
                                            </span>
                                        </div>

                                        {materials.length === 0 ? (
                                            <p className="p-6 text-sm text-stone-500 dark:text-stone-400">
                                                Belum ada materi yang dibagikan oleh Guru untuk kelas Anda.
                                            </p>
                                        ) : (
                                            <div className="divide-y divide-stone-100 dark:divide-stone-800">
                                                {materials.map((mat) => (
                                                    <div key={mat.id} className="p-4">
                                                        <div className="flex flex-wrap items-start justify-between gap-2">
                                                            <div>
                                                                <div className="flex flex-wrap items-center gap-2">
                                                                    <span className="rounded-md bg-forest-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-forest-800 dark:bg-forest-950/70 dark:text-forest-300">
                                                                        {materialCategoryLabels[mat.category] ??
                                                                            mat.category}
                                                                    </span>
                                                                    {mat.class_name && (
                                                                        <span className="text-[11px] text-stone-500 dark:text-stone-400">
                                                                            {mat.class_name}
                                                                        </span>
                                                                    )}
                                                                </div>
                                                                <h4 className="mt-1.5 text-sm font-bold text-ink dark:text-white">
                                                                    {mat.title}
                                                                </h4>
                                                                {mat.description && (
                                                                    <p className="mt-1 text-xs leading-relaxed text-stone-600 dark:text-stone-400">
                                                                        {mat.description}
                                                                    </p>
                                                                )}
                                                            </div>
                                                        </div>
                                                        <div className="mt-3 flex flex-wrap items-center gap-2">
                                                            {mat.file_url && (
                                                                <a
                                                                    href={mat.file_url}
                                                                    target="_blank"
                                                                    rel="noreferrer"
                                                                    className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-paper px-3 py-1.5 text-xs font-semibold text-forest-700 transition hover:bg-paper-muted dark:border-stone-700 dark:bg-ink-dark dark:text-forest-300 dark:hover:bg-stone-800"
                                                                >
                                                                    <Download className="h-3.5 w-3.5" />
                                                                    {mat.file_name || 'Unduh Berkas'}
                                                                </a>
                                                            )}
                                                            {mat.resource_url && (
                                                                <a
                                                                    href={mat.resource_url}
                                                                    target="_blank"
                                                                    rel="noreferrer"
                                                                    className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-ink transition hover:bg-paper-muted dark:border-stone-700 dark:bg-surface-dark dark:text-stone-200 dark:hover:bg-stone-800"
                                                                >
                                                                    <ExternalLink className="h-3.5 w-3.5" />
                                                                    Buka Tautan
                                                                </a>
                                                            )}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>

                                    {/* Progress Reports */}
                                    <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xs dark:border-stone-800 dark:bg-surface-dark">
                                        <div className="flex items-center justify-between border-b border-stone-100 px-5 py-4 dark:border-stone-800">
                                            <div className="flex items-center gap-2">
                                                <Award className="h-4 w-4 text-forest-700 dark:text-forest-400" />
                                                <h3 className="text-sm font-bold text-ink dark:text-white">
                                                    Laporan Perkembangan (Rapor Guru)
                                                </h3>
                                            </div>
                                            <span className="text-xs tabular-nums text-stone-500">
                                                {reports.length} laporan
                                            </span>
                                        </div>

                                        {reports.length === 0 ? (
                                            <p className="p-6 text-sm text-stone-500 dark:text-stone-400">
                                                Belum ada laporan evaluasi belajar dari Guru.
                                            </p>
                                        ) : (
                                            <div className="divide-y divide-stone-100 dark:divide-stone-800">
                                                {reports.map((rep) => (
                                                    <div key={rep.id} className="p-4">
                                                        <div className="flex flex-wrap items-start justify-between gap-2">
                                                            <div>
                                                                <h4 className="text-sm font-bold text-ink dark:text-white">
                                                                    {rep.title}
                                                                </h4>
                                                                <p className="mt-0.5 text-[11px] text-stone-500 dark:text-stone-400">
                                                                    {rep.course_class?.name ?? 'Kelas'} •{' '}
                                                                    {formatDateID(rep.report_date)}
                                                                    {rep.teacher ? ` • Oleh ${rep.teacher.name}` : ''}
                                                                </p>
                                                            </div>
                                                        </div>

                                                        <div className="mt-3 grid grid-cols-2 gap-2">
                                                            <ScorePill label="Speaking" score={rep.speaking_score} />
                                                            <ScorePill label="Listening" score={rep.listening_score} />
                                                            <ScorePill label="Grammar" score={rep.grammar_score} />
                                                            <ScorePill
                                                                label="Vocabulary"
                                                                score={rep.vocabulary_score}
                                                            />
                                                        </div>

                                                        <p className="mt-3 text-xs leading-relaxed text-stone-700 dark:text-stone-300">
                                                            {rep.summary}
                                                        </p>
                                                        {rep.recommendations && (
                                                            <div className="mt-2.5 flex items-start gap-2 rounded-lg bg-paper px-3 py-2 text-xs text-stone-600 dark:bg-ink-dark dark:text-stone-400">
                                                                <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-forest-700 dark:text-forest-400" />
                                                                <span>
                                                                    <strong className="text-ink dark:text-stone-200">
                                                                        Saran Latihan:
                                                                    </strong>{' '}
                                                                    {rep.recommendations}
                                                                </span>
                                                            </div>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Invoices */}
                                <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xs dark:border-stone-800 dark:bg-surface-dark">
                                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 px-5 py-4 dark:border-stone-800">
                                        <div className="flex items-center gap-2">
                                            <Upload className="h-4 w-4 text-forest-700 dark:text-forest-400" />
                                            <h3 className="text-sm font-bold text-ink dark:text-white">
                                                Tagihan &amp; Pembayaran
                                            </h3>
                                        </div>
                                        <span className="text-[11px] text-stone-500 dark:text-stone-400">
                                            Bukti transfer format JPG/PNG/WebP (maks. 4 MB)
                                        </span>
                                    </div>
                                    {invoices.length === 0 ? (
                                        <p className="p-6 text-sm text-stone-500 dark:text-stone-400">
                                            Belum ada tagihan.
                                        </p>
                                    ) : (
                                        <div className="overflow-x-auto">
                                            <table className="w-full text-left text-sm">
                                                <thead className="bg-paper-muted/70 text-[11px] font-semibold uppercase tracking-wider text-stone-500 dark:bg-ink-dark/70 dark:text-stone-400">
                                                    <tr>
                                                        <th className="px-4 py-3">No. Tagihan</th>
                                                        <th className="px-4 py-3">Keterangan</th>
                                                        <th className="px-4 py-3">Jatuh Tempo</th>
                                                        <th className="px-4 py-3 text-right">Nominal</th>
                                                        <th className="px-4 py-3">Status</th>
                                                        <th className="px-4 py-3">Bukti &amp; Kuitansi</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                                                    {invoices.map((inv) => {
                                                        const badge = invoiceBadges[inv.status] ?? invoiceBadges.unpaid;
                                                        const canUpload =
                                                            inv.status === 'unpaid' || inv.status === 'rejected';
                                                        return (
                                                            <tr
                                                                key={inv.id}
                                                                className="align-top hover:bg-paper/70 dark:hover:bg-stone-800/30"
                                                            >
                                                                <td className="px-4 py-3.5 font-mono text-xs font-semibold whitespace-nowrap text-stone-700 dark:text-stone-300">
                                                                    {inv.invoice_number}
                                                                </td>
                                                                <td className="px-4 py-3.5">
                                                                    <div className="font-medium text-ink dark:text-white">
                                                                        {inv.title}
                                                                    </div>
                                                                    {inv.sessions_added && inv.sessions_added > 0 ? (
                                                                        <span className="mt-1 inline-flex rounded-md bg-forest-50 px-2 py-0.5 text-[11px] font-semibold text-forest-800 dark:bg-forest-950/70 dark:text-forest-300">
                                                                            Perpanjangan +{inv.sessions_added} sesi
                                                                        </span>
                                                                    ) : null}
                                                                    {inv.payment_notes && (
                                                                        <div className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
                                                                            Catatan: {inv.payment_notes}
                                                                        </div>
                                                                    )}
                                                                </td>
                                                                <td className="px-4 py-3.5 text-xs whitespace-nowrap tabular-nums text-stone-600 dark:text-stone-400">
                                                                    {formatDateID(inv.due_date)}
                                                                </td>
                                                                <td className="px-4 py-3.5 text-right font-bold whitespace-nowrap tabular-nums text-ink dark:text-white">
                                                                    {formatRupiah(inv.amount)}
                                                                </td>
                                                                <td className="px-4 py-3.5 whitespace-nowrap">
                                                                    <span
                                                                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badge.classes}`}
                                                                    >
                                                                        {badge.label}
                                                                    </span>
                                                                </td>
                                                                <td className="px-4 py-3.5">
                                                                    {canUpload ? (
                                                                        <Form
                                                                            action={`/invoices/${inv.id}/proof`}
                                                                            method="post"
                                                                            className="flex flex-wrap items-center gap-2"
                                                                        >
                                                                            {({ errors, processing }) => (
                                                                                <>
                                                                                    <input
                                                                                        name="proof"
                                                                                        type="file"
                                                                                        accept="image/*"
                                                                                        required
                                                                                        className="w-48 text-xs text-stone-600 file:mr-2 file:cursor-pointer file:rounded-lg file:border-0 file:bg-forest-50 file:px-2.5 py-1 file:text-xs file:font-semibold file:text-forest-800 hover:file:bg-forest-100 dark:text-stone-300 dark:file:bg-forest-950 dark:file:text-forest-200"
                                                                                    />
                                                                                    <input
                                                                                        name="notes"
                                                                                        type="text"
                                                                                        placeholder="Catatan (mis. BCA a.n Budi)"
                                                                                        className="w-40 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-ink placeholder:text-stone-400 focus:border-forest-600 focus:outline-none dark:border-stone-700 dark:bg-ink-dark dark:text-stone-100"
                                                                                    />
                                                                                    <button
                                                                                        type="submit"
                                                                                        disabled={processing}
                                                                                        className="cursor-pointer rounded-lg bg-forest-700 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-forest-800 disabled:opacity-50 dark:bg-forest-600 dark:hover:bg-forest-500"
                                                                                    >
                                                                                        {processing
                                                                                            ? 'Mengunggah...'
                                                                                            : 'Kirim Bukti'}
                                                                                    </button>
                                                                                    {errors.proof && (
                                                                                        <p className="w-full text-xs text-rose-600 dark:text-rose-400">
                                                                                            {errors.proof}
                                                                                        </p>
                                                                                    )}
                                                                                    {errors.notes && (
                                                                                        <p className="w-full text-xs text-rose-600 dark:text-rose-400">
                                                                                            {errors.notes}
                                                                                        </p>
                                                                                    )}
                                                                                </>
                                                                            )}
                                                                        </Form>
                                                                    ) : (
                                                                        <div className="flex flex-wrap items-center gap-2">
                                                                            {inv.payment_proof_url && (
                                                                                <a
                                                                                    href={inv.payment_proof_url}
                                                                                    target="_blank"
                                                                                    rel="noreferrer"
                                                                                    className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-paper px-2.5 py-1 text-xs font-medium text-forest-700 transition hover:bg-paper-muted dark:border-stone-700 dark:bg-ink-dark dark:text-forest-300 dark:hover:bg-stone-800"
                                                                                >
                                                                                    <FileImage className="h-3.5 w-3.5" />
                                                                                    Bukti
                                                                                </a>
                                                                            )}
                                                                            {inv.status === 'paid' && (
                                                                                <Link
                                                                                    href={`/invoices/${inv.id}`}
                                                                                    className="inline-flex items-center gap-1.5 rounded-lg bg-forest-700 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-forest-800 dark:bg-forest-600 dark:hover:bg-forest-500"
                                                                                >
                                                                                    <Printer className="h-3.5 w-3.5" />
                                                                                    Kuitansi
                                                                                </Link>
                                                                            )}
                                                                        </div>
                                                                    )}
                                                                </td>
                                                            </tr>
                                                        );
                                                    })}
                                                </tbody>
                                            </table>
                                        </div>
                                    )}
                                </div>
                            </section>
                        );
                    })}
                </div>
            )}

            {/* QRIS Lightbox Modal */}
            {qrisPreview && qrisPreview.qris_image_url && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
                    onClick={() => setQrisPreview(null)}
                >
                    <div
                        className="w-full max-w-sm rounded-2xl border border-stone-200 bg-white p-6 text-center shadow-xl dark:border-stone-800 dark:bg-surface-dark"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between">
                            <div className="text-left">
                                <p className="text-xs font-bold uppercase tracking-wider text-forest-700 dark:text-forest-400">
                                    QRIS {qrisPreview.bank_name}
                                </p>
                                <p className="text-xs text-stone-500 dark:text-stone-400">
                                    a.n. {qrisPreview.account_name}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setQrisPreview(null)}
                                aria-label="Tutup"
                                className="cursor-pointer rounded-lg p-1.5 text-stone-400 hover:bg-paper-muted hover:text-ink dark:hover:bg-stone-800 dark:hover:text-stone-100"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>
                        <img
                            src={qrisPreview.qris_image_url}
                            alt={`QRIS ${qrisPreview.bank_name}`}
                            className="mx-auto mt-4 max-h-72 w-auto rounded-xl border border-stone-200 object-contain dark:border-stone-700"
                        />
                        {qrisPreview.instructions && (
                            <p className="mt-3 text-xs text-stone-600 dark:text-stone-400">
                                {qrisPreview.instructions}
                            </p>
                        )}
                    </div>
                </div>
            )}
        </AppLayout>
    );
}
