import { Link } from '@inertiajs/react';
import {
    AlertCircle,
    AlertTriangle,
    ArrowRight,
    Award,
    BookOpen,
    Calendar,
    Clock,
    ExternalLink,
    FileText,
    GraduationCap,
    ShieldCheck,
    Users,
    Video,
} from 'lucide-react';
import AdminGuide from '../../components/AdminGuide';
import AppLayout from '../../components/AppLayout';
import { formatDateID } from '../../types/course';

interface ClassSummary {
    id: number;
    name: string;
    program_name: string;
    instructor_name: string;
    schedule_days: string;
    schedule_time: string;
    meeting_platform: string;
    meeting_link: string | null;
    room: string;
    capacity: number;
    is_active: boolean;
    students_count: number;
    sessions_count: number;
    materials_count: number;
    ungraded_sessions_count: number;
    ungraded_finals_count: number;
}

interface LowQuotaAlert {
    student_name: string;
    student_email: string;
    class_id: number;
    class_name: string;
    used_sessions: number;
    sessions_quota: number;
    remaining: number;
}

interface UngradedSessionAlert {
    class_id: number;
    class_name: string;
    instructor_name: string;
    session_id: number;
    session_number: number;
    session_date: string;
    topic: string;
    ungraded_count: number;
    present_count: number;
    is_latest_session: boolean;
}

interface UngradedFinalAlert {
    enrollment_id: number;
    student_name: string;
    student_email: string;
    class_id: number;
    class_name: string;
    used_sessions: number;
    sessions_quota: number;
    average_score: number | null;
}

interface TeacherDashboardProps {
    isAdminView?: boolean;
    stats: {
        activeClasses: number;
        totalStudents: number;
        totalSessions: number;
        totalMaterials: number;
        ungradedSessions?: number;
        ungradedFinals?: number;
    };
    classes: ClassSummary[];
    lowQuota: LowQuotaAlert[];
    ungradedSessions?: UngradedSessionAlert[];
    ungradedFinals?: UngradedFinalAlert[];
}

export default function TeacherDashboard({
    isAdminView = false,
    stats,
    classes,
    lowQuota,
    ungradedSessions = [],
    ungradedFinals = [],
}: TeacherDashboardProps) {
    const kpis = [
        { label: isAdminView ? 'Total Kelas Aktif' : 'Kelas Aktif Diampu', value: stats.activeClasses, icon: BookOpen },
        { label: 'Total Murid Aktif', value: stats.totalStudents, icon: Users },
        { label: 'Pertemuan Tercatat', value: stats.totalSessions, icon: Calendar },
        { label: 'Materi Dibagikan', value: stats.totalMaterials, icon: FileText },
    ];

    const totalGradingAlerts = ungradedSessions.length + ungradedFinals.length;

    return (
        <AppLayout title={isAdminView ? 'Supervisi Akademik & Guru' : 'Dashboard Guru'}>
            <div className="space-y-7">
                <div className="flex flex-wrap items-end justify-between gap-4 border-b border-stone-200 pb-6 dark:border-stone-800">
                    <div>
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-forest-700 dark:text-forest-400">
                            {isAdminView ? (
                                <>
                                    <ShieldCheck className="h-3.5 w-3.5" />
                                    Supervisi Role Tertinggi (Admin)
                                </>
                            ) : (
                                'Portal Pengajar'
                            )}
                        </span>
                        <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl dark:text-white">
                            {isAdminView ? 'Supervisi Kelas & Penilaian Guru' : 'Dashboard Guru'}
                        </h1>
                        <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
                            {isAdminView
                                ? 'Sebagai Admin (role tertinggi), Anda dapat memantau seluruh kelas, alert pengisian nilai Guru, serta membantu mengelola sesi, nilai, materi, dan rapor.'
                                : 'Kelola sesi pertemuan, absensi & nilai siswa per pertemuan, nilai akhir paket, materi kelas, tautan Zoom/Meet, dan laporan perkembangan.'}
                        </p>
                    </div>
                    <Link
                        href="/guide"
                        className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 transition hover:bg-paper-muted dark:border-stone-700 dark:bg-surface-dark dark:text-stone-200 dark:hover:bg-stone-800"
                    >
                        <BookOpen className="h-3.5 w-3.5 text-forest-700 dark:text-forest-400" />
                        Buku Pedoman {isAdminView ? 'Admin & Guru' : 'Guru'}
                    </Link>
                </div>

                {/* URGENT ALERT: Ungraded Sessions (after last meeting) & Ungraded Final Evaluations */}
                {totalGradingAlerts > 0 && (
                    <section
                        role="alert"
                        className="space-y-4 rounded-2xl border border-rose-200 bg-rose-50/70 p-5 dark:border-rose-900/70 dark:bg-rose-950/30"
                    >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="flex items-start gap-2.5">
                                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
                                <div>
                                    <h2 className="text-sm font-bold text-rose-950 dark:text-rose-100">
                                        Pengingat Wajib: Nilai Siswa Belum Lengkap ({totalGradingAlerts})
                                    </h2>
                                    <p className="mt-0.5 text-xs text-rose-800/90 dark:text-rose-200/90">
                                        Mohon segera melengkapi nilai siswa pada pertemuan yang sudah selesai
                                        dilaksanakan maupun nilai akhir paket siswa agar progres belajar langsung tampil
                                        di Portal Murid &amp; Wali Murid.
                                    </p>
                                </div>
                            </div>
                        </div>

                        {ungradedSessions.length > 0 && (
                            <div className="space-y-2">
                                <p className="text-[11px] font-bold uppercase tracking-wider text-rose-800 dark:text-rose-300">
                                    Nilai Pertemuan Belum Diisi ({ungradedSessions.length} sesi)
                                </p>
                                <div className="grid gap-2.5 sm:grid-cols-2">
                                    {ungradedSessions.map((item) => (
                                        <Link
                                            key={item.session_id}
                                            href={`/teacher/classes/${item.class_id}?grade_session=${item.session_id}`}
                                            className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-white px-4 py-3 text-xs transition hover:border-rose-400 dark:border-rose-900/80 dark:bg-surface-dark dark:hover:border-rose-700"
                                        >
                                            <div className="min-w-0">
                                                <div className="flex flex-wrap items-center gap-1.5">
                                                    <span className="font-bold text-ink dark:text-white">
                                                        {item.class_name}
                                                    </span>
                                                    <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-800 dark:bg-rose-950 dark:text-rose-200">
                                                        Sesi #{item.session_number}
                                                        {item.is_latest_session ? ' • Terakhir' : ''}
                                                    </span>
                                                </div>
                                                <p className="mt-0.5 truncate text-stone-600 dark:text-stone-400">
                                                    {item.topic} ({formatDateID(item.session_date)})
                                                </p>
                                                <p className="mt-0.5 text-[11px] text-rose-700 dark:text-rose-300">
                                                    {item.ungraded_count} dari {item.present_count} siswa hadir belum
                                                    dinilai
                                                    {isAdminView ? ` • Pengajar: ${item.instructor_name}` : ''}
                                                </p>
                                            </div>
                                            <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1.5 text-[11px] font-semibold text-white">
                                                Input Nilai
                                                <ArrowRight className="h-3 w-3" />
                                            </span>
                                        </Link>
                                    ))}
                                </div>
                            </div>
                        )}

                        {ungradedFinals.length > 0 && (
                            <div className="space-y-2 border-t border-rose-200/70 pt-3 dark:border-rose-900/60">
                                <p className="text-[11px] font-bold uppercase tracking-wider text-rose-800 dark:text-rose-300">
                                    Pertemuan Terakhir Paket Selesai — Belum Ada Nilai Akhir ({ungradedFinals.length}{' '}
                                    siswa)
                                </p>
                                <div className="grid gap-2.5 sm:grid-cols-2">
                                    {ungradedFinals.map((item) => (
                                        <Link
                                            key={item.enrollment_id}
                                            href={`/teacher/classes/${item.class_id}?tab=roster&final_enrollment=${item.enrollment_id}`}
                                            className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-white px-4 py-3 text-xs transition hover:border-rose-400 dark:border-rose-900/80 dark:bg-surface-dark dark:hover:border-rose-700"
                                        >
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-1.5">
                                                    <Award className="h-3.5 w-3.5 shrink-0 text-terracotta-600" />
                                                    <span className="truncate font-bold text-ink dark:text-white">
                                                        {item.student_name}
                                                    </span>
                                                </div>
                                                <p className="mt-0.5 truncate text-stone-500 dark:text-stone-400">
                                                    {item.class_name} • Selesai {item.used_sessions}/
                                                    {item.sessions_quota} sesi
                                                    {item.average_score !== null
                                                        ? ` • Rata-rata: ${item.average_score}`
                                                        : ''}
                                                </p>
                                            </div>
                                            <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-terracotta-600 px-2.5 py-1.5 text-[11px] font-semibold text-white">
                                                Nilai Akhir
                                                <ArrowRight className="h-3 w-3" />
                                            </span>
                                        </Link>
                                    ))}
                                </div>
                            </div>
                        )}
                    </section>
                )}

                <AdminGuide
                    storageKey="teacher-dashboard"
                    title="Panduan Singkat Portal Guru"
                    summary="Catat absensi, input nilai di akhir pertemuan, bagikan materi, dan lengkapi nilai akhir paket."
                    steps={[
                        {
                            title: 'Catat Pertemuan, Absensi & Nilai Siswa',
                            detail: 'Buka kelas lalu catat topik pertemuan, status kehadiran (Hadir/Izin/Alpa), dan nilai 0–100 untuk tiap siswa hadir di akhir pertemuan.',
                        },
                        {
                            title: 'Tindak Lanjuti Alert Nilai Belum Lengkap',
                            detail: 'Jika nilai belum sempat diisi saat mencatat sesi, sistem menampilkan alert otomatis di atas dashboard hingga seluruh siswa hadir dinilai.',
                        },
                        {
                            title: 'Input Nilai Akhir Paket & Rapor Progres',
                            detail: 'Begitu siswa menyelesaikan pertemuan terakhir kuotanya, masukkan Nilai Akhir & Predikat di tab Murid & Kuota serta tulis Laporan Progres berkala.',
                        },
                    ]}
                    tips={[
                        'Status Izin tidak memotong kuota paket pertemuan murid; hanya Hadir dan Alpa yang dihitung sebagai sesi terpakai.',
                        'Panduan lengkap seluruh menu dapat dibuka kapan saja melalui menu Buku Pedoman di sidebar kiri.',
                    ]}
                />

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {kpis.map((item) => {
                        const Icon = item.icon;
                        return (
                            <div
                                key={item.label}
                                className="rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-surface-dark"
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-semibold text-stone-500 dark:text-stone-400">
                                        {item.label}
                                    </span>
                                    <Icon className="h-4 w-4 text-forest-700 dark:text-forest-400" />
                                </div>
                                <div className="mt-3 text-3xl font-bold leading-none tracking-tight tabular-nums text-ink dark:text-white">
                                    {item.value}
                                </div>
                            </div>
                        );
                    })}
                </div>

                {lowQuota.length > 0 && (
                    <section className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5 dark:border-amber-900/70 dark:bg-amber-950/30">
                        <div className="flex items-center gap-2 text-sm font-bold text-amber-900 dark:text-amber-200">
                            <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                            Murid dengan Sisa Pertemuan Menipis (≤ 2 Sesi)
                        </div>
                        <p className="mt-1 text-xs text-amber-800/90 dark:text-amber-300/90">
                            Ingatkan murid/wali atau informasikan Admin untuk menyiapkan perpanjangan paket belajar.
                        </p>
                        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                            {lowQuota.map((item) => (
                                <Link
                                    key={`${item.class_id}-${item.student_email}`}
                                    href={`/teacher/classes/${item.class_id}`}
                                    className="flex items-center justify-between rounded-xl border border-amber-200 bg-white px-3.5 py-2.5 text-xs transition hover:border-amber-400 dark:border-amber-900 dark:bg-surface-dark"
                                >
                                    <div className="min-w-0">
                                        <div className="truncate font-semibold text-ink dark:text-white">
                                            {item.student_name}
                                        </div>
                                        <div className="truncate text-stone-500 dark:text-stone-400">
                                            {item.class_name}
                                        </div>
                                    </div>
                                    <span className="ml-2 shrink-0 rounded-md bg-amber-100 px-2 py-0.5 font-semibold tabular-nums text-amber-900 dark:bg-amber-950 dark:text-amber-200">
                                        Sisa {item.remaining} / {item.sessions_quota}
                                    </span>
                                </Link>
                            ))}
                        </div>
                    </section>
                )}

                <section>
                    <div className="flex items-center justify-between">
                        <h2 className="text-sm font-bold text-ink dark:text-white">
                            {isAdminView ? 'Seluruh Kelas Kursus' : 'Kelas yang Anda Ampu'}
                        </h2>
                        <span className="text-xs text-stone-500 dark:text-stone-400">{classes.length} kelas</span>
                    </div>

                    {classes.length === 0 ? (
                        <div className="mt-4 rounded-2xl border border-stone-200 bg-white p-10 text-center text-sm text-stone-500 dark:border-stone-800 dark:bg-surface-dark dark:text-stone-400">
                            Belum ada kelas yang ditugaskan ke akun Guru Anda. Hubungi Admin untuk menugaskan jadwal
                            kelas melalui menu <strong>Program &amp; Kelas</strong>.
                        </div>
                    ) : (
                        <div className="mt-4 grid gap-5 md:grid-cols-2">
                            {classes.map((cls) => {
                                const clsAlerts = cls.ungraded_sessions_count + cls.ungraded_finals_count;
                                return (
                                    <article
                                        key={cls.id}
                                        className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-6 shadow-xs transition hover:border-forest-600/50 dark:border-stone-800 dark:bg-surface-dark dark:hover:border-forest-500/50"
                                    >
                                        <div>
                                            <div className="flex items-start justify-between gap-3">
                                                <div>
                                                    <div className="text-xs font-semibold text-forest-700 dark:text-forest-400">
                                                        {cls.program_name}
                                                    </div>
                                                    <h3 className="mt-1 text-lg font-bold text-ink dark:text-white">
                                                        {cls.name}
                                                    </h3>
                                                </div>
                                                <div className="flex flex-col items-end gap-1">
                                                    <span
                                                        className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                                                            cls.is_active
                                                                ? 'border-forest-200 bg-forest-50 text-forest-800 dark:border-forest-800 dark:bg-forest-950/70 dark:text-forest-200'
                                                                : 'border-stone-200 bg-stone-100 text-stone-600 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-400'
                                                        }`}
                                                    >
                                                        {cls.is_active ? 'Aktif' : 'Nonaktif'}
                                                    </span>
                                                    {clsAlerts > 0 && (
                                                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-800 dark:bg-rose-950 dark:text-rose-200">
                                                            <AlertCircle className="h-3 w-3" />
                                                            {clsAlerts} nilai belum diisi
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="mt-4 space-y-2 border-t border-stone-100 pt-4 text-xs text-stone-600 dark:border-stone-800 dark:text-stone-400">
                                                {isAdminView && (
                                                    <div className="flex items-center gap-2">
                                                        <GraduationCap className="h-3.5 w-3.5 text-forest-700 dark:text-forest-400" />
                                                        <span>
                                                            Pengajar:{' '}
                                                            <strong className="text-ink dark:text-stone-200">
                                                                {cls.instructor_name}
                                                            </strong>
                                                        </span>
                                                    </div>
                                                )}
                                                <div className="flex items-center gap-2">
                                                    <Calendar className="h-3.5 w-3.5 text-stone-400" />
                                                    <span>{cls.schedule_days}</span>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <Clock className="h-3.5 w-3.5 text-stone-400" />
                                                    <span>{cls.schedule_time}</span>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <Video className="h-3.5 w-3.5 text-stone-400" />
                                                    <span>
                                                        {cls.meeting_platform}
                                                        {cls.room ? ` • ${cls.room}` : ''}
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-paper p-3 text-center text-xs dark:bg-ink-dark">
                                                <div>
                                                    <div className="font-bold tabular-nums text-ink dark:text-white">
                                                        {cls.students_count}/{cls.capacity}
                                                    </div>
                                                    <div className="text-[11px] text-stone-500">Murid</div>
                                                </div>
                                                <div>
                                                    <div className="font-bold tabular-nums text-ink dark:text-white">
                                                        {cls.sessions_count}
                                                    </div>
                                                    <div className="text-[11px] text-stone-500">Sesi</div>
                                                </div>
                                                <div>
                                                    <div className="font-bold tabular-nums text-ink dark:text-white">
                                                        {cls.materials_count}
                                                    </div>
                                                    <div className="text-[11px] text-stone-500">Materi</div>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-4 dark:border-stone-800">
                                            {cls.meeting_link ? (
                                                <a
                                                    href={cls.meeting_link}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 transition hover:bg-paper-muted dark:border-stone-700 dark:bg-ink-dark dark:text-stone-200 dark:hover:bg-stone-800"
                                                >
                                                    <ExternalLink className="h-3.5 w-3.5" />
                                                    Buka Meeting
                                                </a>
                                            ) : (
                                                <span className="text-xs text-stone-400">Link belum diatur</span>
                                            )}

                                            <Link
                                                href={`/teacher/classes/${cls.id}`}
                                                className="inline-flex items-center gap-1.5 rounded-xl bg-forest-700 px-4 py-2 text-xs font-semibold text-white transition hover:bg-forest-800 dark:bg-forest-600 dark:hover:bg-forest-500"
                                            >
                                                Kelola Kelas &amp; Nilai
                                                <ArrowRight className="h-3.5 w-3.5" />
                                            </Link>
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                    )}
                </section>
            </div>
        </AppLayout>
    );
}
