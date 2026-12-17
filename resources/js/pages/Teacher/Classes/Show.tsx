import { Link, router, useForm } from '@inertiajs/react';
import { AnimatePresence, motion } from 'framer-motion';
import {
    AlertCircle,
    ArrowLeft,
    Award,
    BookOpen,
    Calendar,
    CheckCircle2,
    ClipboardCheck,
    ExternalLink,
    FileDown,
    FileText,
    MessageCircle,
    Pencil,
    Plus,
    Star,
    Trash2,
    Users,
    Video,
    X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import AdminGuide from '../../../components/AdminGuide';
import AppLayout from '../../../components/AppLayout';
import ConfirmModal from '../../../components/ConfirmModal';
import Select from '../../../components/Select';
import type { SelectOption } from '../../../components/Select';
import type { ClassSession, CourseClass, LearningMaterial, ProgressReport, User } from '../../../types/course';
import { buildWhatsappHref, formatDateID } from '../../../types/course';

interface StudentRosterItem {
    enrollment_id: number;
    student: User;
    sessions_quota: number;
    used_sessions: number;
    remaining: number;
    present_count: number;
    excused_count: number;
    absent_count: number;
    average_score: number | null;
    graded_count: number;
    final_score: number | null;
    final_grade: string | null;
    final_notes: string | null;
    needs_final_grade: boolean;
}

interface UngradedSessionAlert {
    session_id: number;
    session_number: number;
    session_date: string;
    topic: string;
    ungraded_count: number;
    present_count: number;
    is_latest_session: boolean;
}

interface TeacherClassShowProps {
    courseClass: CourseClass;
    roster: StudentRosterItem[];
    sessions: ClassSession[];
    materials: LearningMaterial[];
    reports: ProgressReport[];
    ungradedSessions?: UngradedSessionAlert[];
}

type TabKey = 'roster' | 'sessions' | 'materials' | 'reports';

const inputClass =
    'mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm text-ink placeholder:text-stone-400 transition focus:border-forest-600 focus:ring-2 focus:ring-forest-600/15 focus:outline-none dark:border-stone-700 dark:bg-ink-dark dark:text-stone-100 dark:focus:border-forest-400';
const labelClass = 'block text-xs font-semibold text-stone-700 dark:text-stone-300';

const platformOptions: SelectOption<string>[] = [
    { value: 'Zoom Meeting', label: 'Zoom Meeting', icon: <Video className="h-3.5 w-3.5" /> },
    { value: 'Google Meet', label: 'Google Meet', icon: <Video className="h-3.5 w-3.5" /> },
    { value: 'Lainnya', label: 'Lainnya', icon: <Video className="h-3.5 w-3.5" /> },
];

const categoryOptions: SelectOption<string>[] = [
    { value: 'module', label: 'Modul / Slide', description: 'Materi presentasi atau panduan belajar utama.' },
    { value: 'assignment', label: 'Tugas / Latihan', description: 'Soal latihan, worksheet, atau prompt speaking.' },
    { value: 'recording', label: 'Rekaman Kelas', description: 'Link rekaman video sesi Zoom/Google Meet.' },
    { value: 'reference', label: 'Referensi Tambahan', description: 'Artikel, video YouTube, atau kartu kosakata.' },
];

const categoryLabels: Record<string, string> = {
    module: 'Modul',
    assignment: 'Tugas',
    recording: 'Rekaman',
    reference: 'Referensi',
};

const attendanceStatusLabels: Record<string, { label: string; classes: string }> = {
    present: {
        label: 'Hadir',
        classes:
            'border-forest-200 bg-forest-50 text-forest-800 dark:border-forest-800 dark:bg-forest-950/70 dark:text-forest-200',
    },
    excused: {
        label: 'Izin',
        classes:
            'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-300',
    },
    absent: {
        label: 'Alpa',
        classes: 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300',
    },
};

function todayISO(): string {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
}

function computeLetterGrade(score: number): string {
    if (score >= 90) return 'A';
    if (score >= 85) return 'A-';
    if (score >= 80) return 'B+';
    if (score >= 75) return 'B';
    if (score >= 70) return 'B-';
    if (score >= 60) return 'C';
    return 'D';
}

export default function TeacherClassShow({
    courseClass,
    roster,
    sessions,
    materials,
    reports,
    ungradedSessions = [],
}: TeacherClassShowProps) {
    const [activeTab, setActiveTab] = useState<TabKey>('sessions');
    const [showMeetingEditor, setShowMeetingEditor] = useState(false);
    const [gradingSession, setGradingSession] = useState<ClassSession | null>(null);
    const [finalGradeTarget, setFinalGradeTarget] = useState<StudentRosterItem | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<{ url: string; title: string; description: string } | null>(null);
    const [deleting, setDeleting] = useState(false);
    const fileInputRef = useRef<HTMLInputElement | null>(null);

    const meetingForm = useForm({
        meeting_platform: courseClass.meeting_platform,
        meeting_link: courseClass.meeting_link ?? '',
        room: courseClass.room,
    });

    const sessionForm = useForm({
        session_date: todayISO(),
        topic: '',
        notes: '',
        attendances: roster.map((item) => ({
            enrollment_id: item.enrollment_id,
            status: 'present' as 'present' | 'excused' | 'absent',
            score: '',
            notes: '',
        })),
    });

    const sessionGradeForm = useForm({
        grades: [] as {
            attendance_id: number;
            student_name: string;
            status: 'present' | 'excused' | 'absent';
            score: string;
            notes: string;
        }[],
    });

    const finalGradeForm = useForm({
        final_score: '',
        final_grade: '',
        final_notes: '',
    });

    const studentsNeedingFinalGrade = useMemo(() => roster.filter((item) => item.needs_final_grade), [roster]);

    function openSessionGrading(sess: ClassSession) {
        sessionGradeForm.clearErrors();
        sessionGradeForm.setData(
            'grades',
            (sess.attendances ?? []).map((att) => ({
                attendance_id: att.id,
                student_name: att.student?.name ?? 'Murid',
                status: att.status,
                score: att.score !== null && att.score !== undefined ? String(att.score) : '',
                notes: att.notes ?? '',
            })),
        );
        setGradingSession(sess);
    }

    function openFinalGrading(item: StudentRosterItem) {
        finalGradeForm.clearErrors();
        const initialScore =
            item.final_score !== null && item.final_score !== undefined
                ? String(item.final_score)
                : item.average_score !== null && item.average_score !== undefined
                  ? String(item.average_score)
                  : '';
        finalGradeForm.setData({
            final_score: initialScore,
            final_grade: item.final_grade ?? '',
            final_notes: item.final_notes ?? '',
        });
        setFinalGradeTarget(item);
    }

    // Open target modal or tab automatically when navigated from Dashboard alert links
    useEffect(() => {
        if (typeof window === 'undefined') return;
        const params = new URLSearchParams(window.location.search);
        const tabParam = params.get('tab');
        if (tabParam === 'roster' || tabParam === 'sessions' || tabParam === 'materials' || tabParam === 'reports') {
            setActiveTab(tabParam);
        }
        const gradeSessionId = Number(params.get('grade_session') ?? 0);
        if (gradeSessionId > 0) {
            const found = sessions.find((s) => s.id === gradeSessionId);
            if (found) {
                openSessionGrading(found);
            }
        }
        const finalEnrollmentId = Number(params.get('final_enrollment') ?? 0);
        if (finalEnrollmentId > 0) {
            const found = roster.find((r) => r.enrollment_id === finalEnrollmentId);
            if (found) {
                setActiveTab('roster');
                openFinalGrading(found);
            }
        }
    }, []);

    const materialForm = useForm({
        title: '',
        category: 'module',
        description: '',
        resource_url: '',
        file: null as File | null,
    });

    const reportForm = useForm({
        enrollment_id: roster[0]?.enrollment_id ?? 0,
        report_date: todayISO(),
        title: '',
        speaking_score: 4,
        listening_score: 4,
        grammar_score: 4,
        vocabulary_score: 4,
        summary: '',
        recommendations: '',
    });

    const studentOptions = useMemo<SelectOption<number>[]>(
        () =>
            roster.map((item) => ({
                value: item.enrollment_id,
                label: item.student.name,
                description: item.student.email,
                badge: `${item.used_sessions}/${item.sessions_quota} sesi`,
            })),
        [roster],
    );

    function handleUpdateMeeting(e: React.FormEvent) {
        e.preventDefault();
        meetingForm.transform((d) => ({
            ...d,
            meeting_link: d.meeting_link.trim() || null,
        }));
        meetingForm.put(`/teacher/classes/${courseClass.id}`, {
            preserveScroll: true,
            onSuccess: () => setShowMeetingEditor(false),
        });
    }

    function setStudentAttendance(enrollmentId: number, field: 'status' | 'score' | 'notes', value: string) {
        sessionForm.setData(
            'attendances',
            sessionForm.data.attendances.map((a) => (a.enrollment_id === enrollmentId ? { ...a, [field]: value } : a)),
        );
    }

    function handleCreateSession(e: React.FormEvent) {
        e.preventDefault();
        sessionForm.transform((d) => ({
            ...d,
            notes: d.notes.trim() || null,
            attendances: d.attendances.map((a) => ({
                enrollment_id: a.enrollment_id,
                status: a.status,
                score: a.score.trim() !== '' ? Number(a.score) : null,
                notes: a.notes.trim() || null,
            })),
        }));
        sessionForm.post(`/teacher/classes/${courseClass.id}/sessions`, {
            preserveScroll: true,
            onSuccess: () => {
                sessionForm.setData((prev) => ({
                    ...prev,
                    topic: '',
                    notes: '',
                    attendances: roster.map((item) => ({
                        enrollment_id: item.enrollment_id,
                        status: 'present',
                        score: '',
                        notes: '',
                    })),
                }));
            },
        });
    }

    function handleSaveSessionGrades(e: React.FormEvent) {
        e.preventDefault();
        if (!gradingSession) return;
        sessionGradeForm.transform((d) => ({
            grades: d.grades.map((g) => ({
                attendance_id: g.attendance_id,
                score: g.score.trim() !== '' ? Number(g.score) : null,
                notes: g.notes.trim() || null,
            })),
        }));
        sessionGradeForm.put(`/teacher/sessions/${gradingSession.id}/grades`, {
            preserveScroll: true,
            onSuccess: () => setGradingSession(null),
        });
    }

    function handleSaveFinalGrade(e: React.FormEvent) {
        e.preventDefault();
        if (!finalGradeTarget || finalGradeForm.data.final_score.trim() === '') return;
        finalGradeForm.transform((d) => ({
            final_score: Number(d.final_score),
            final_grade: d.final_grade.trim() || null,
            final_notes: d.final_notes.trim() || null,
        }));
        finalGradeForm.put(`/teacher/enrollments/${finalGradeTarget.enrollment_id}/final-grade`, {
            preserveScroll: true,
            onSuccess: () => setFinalGradeTarget(null),
        });
    }

    function handleCreateMaterial(e: React.FormEvent) {
        e.preventDefault();
        materialForm.transform((d) => ({
            ...d,
            description: d.description.trim() || null,
            resource_url: d.resource_url.trim() || null,
        }));
        materialForm.post(`/teacher/classes/${courseClass.id}/materials`, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                materialForm.reset();
                if (fileInputRef.current) fileInputRef.current.value = '';
            },
        });
    }

    function handleCreateReport(e: React.FormEvent) {
        e.preventDefault();
        if (reportForm.data.enrollment_id <= 0) return;
        reportForm.transform((d) => ({
            ...d,
            recommendations: d.recommendations.trim() || null,
        }));
        reportForm.post(`/teacher/classes/${courseClass.id}/reports`, {
            preserveScroll: true,
            onSuccess: () => {
                reportForm.setData((prev) => ({
                    ...prev,
                    title: '',
                    summary: '',
                    recommendations: '',
                }));
            },
        });
    }

    function handleConfirmDelete() {
        if (!deleteTarget) return;
        router.delete(deleteTarget.url, {
            preserveScroll: true,
            onStart: () => setDeleting(true),
            onFinish: () => {
                setDeleting(false);
                setDeleteTarget(null);
            },
        });
    }

    const tabs: { id: TabKey; label: string; count: number; icon: typeof Users }[] = [
        { id: 'sessions', label: 'Absensi & Sesi', count: sessions.length, icon: ClipboardCheck },
        { id: 'roster', label: 'Murid & Kuota', count: roster.length, icon: Users },
        { id: 'materials', label: 'Materi Kelas', count: materials.length, icon: FileText },
        { id: 'reports', label: 'Laporan Progres', count: reports.length, icon: Star },
    ];

    return (
        <AppLayout title={`Kelas ${courseClass.name}`}>
            <div className="space-y-6">
                <div>
                    <Link
                        href="/teacher"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-500 transition hover:text-forest-700 dark:text-stone-400 dark:hover:text-forest-300"
                    >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        Kembali ke Dashboard Guru
                    </Link>

                    <div className="mt-3 flex flex-wrap items-end justify-between gap-4 border-b border-stone-200 pb-6 dark:border-stone-800">
                        <div>
                            <div className="text-xs font-semibold uppercase tracking-widest text-forest-700 dark:text-forest-400">
                                {courseClass.program?.name ?? 'Program Kursus'}
                            </div>
                            <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl dark:text-white">
                                {courseClass.name}
                            </h1>
                            <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
                                {courseClass.schedule_days} • {courseClass.schedule_time} •{' '}
                                {courseClass.meeting_platform}
                                {courseClass.room ? ` (${courseClass.room})` : ''}
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <button
                                type="button"
                                onClick={() => setShowMeetingEditor((v) => !v)}
                                className="cursor-pointer rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 transition hover:bg-paper-muted dark:border-stone-700 dark:bg-surface-dark dark:text-stone-200 dark:hover:bg-stone-800"
                            >
                                {showMeetingEditor ? 'Tutup Edit Link' : 'Ubah Link Meeting'}
                            </button>
                            {courseClass.meeting_link && (
                                <a
                                    href={courseClass.meeting_link}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1.5 rounded-xl bg-forest-700 px-4 py-2 text-xs font-semibold text-white transition hover:bg-forest-800 dark:bg-forest-600 dark:hover:bg-forest-500"
                                >
                                    <ExternalLink className="h-3.5 w-3.5" />
                                    Buka Ruang Kelas
                                </a>
                            )}
                        </div>
                    </div>
                </div>

                {showMeetingEditor && (
                    <form
                        onSubmit={handleUpdateMeeting}
                        className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs dark:border-stone-800 dark:bg-surface-dark"
                    >
                        <h2 className="text-sm font-bold text-ink dark:text-white">Perbarui Link Meeting Kelas</h2>
                        <div className="mt-3.5 grid gap-3.5 sm:grid-cols-3">
                            <div>
                                <label className={labelClass}>Platform</label>
                                <Select
                                    className="mt-1"
                                    value={meetingForm.data.meeting_platform}
                                    options={platformOptions}
                                    onChange={(val) => meetingForm.setData('meeting_platform', val)}
                                />
                            </div>
                            <div>
                                <label className={labelClass}>Link Zoom / Google Meet</label>
                                <input
                                    type="url"
                                    placeholder="https://..."
                                    value={meetingForm.data.meeting_link}
                                    onChange={(e) => meetingForm.setData('meeting_link', e.target.value)}
                                    className={inputClass}
                                />
                                {meetingForm.errors.meeting_link && (
                                    <p className="mt-1 text-xs text-rose-600">{meetingForm.errors.meeting_link}</p>
                                )}
                            </div>
                            <div>
                                <label className={labelClass}>Passcode / Catatan Ruang</label>
                                <input
                                    type="text"
                                    placeholder="Passcode: ..."
                                    value={meetingForm.data.room}
                                    onChange={(e) => meetingForm.setData('room', e.target.value)}
                                    className={inputClass}
                                />
                            </div>
                        </div>
                        <div className="mt-4 flex justify-end">
                            <button
                                type="submit"
                                disabled={meetingForm.processing}
                                className="cursor-pointer rounded-xl bg-forest-700 px-4 py-2 text-xs font-semibold text-white hover:bg-forest-800 disabled:opacity-50 dark:bg-forest-600"
                            >
                                {meetingForm.processing ? 'Menyimpan...' : 'Simpan Tautan Meeting'}
                            </button>
                        </div>
                    </form>
                )}

                {/* GRADING ALERTS BANNER */}
                {(ungradedSessions.length > 0 || studentsNeedingFinalGrade.length > 0) && (
                    <section
                        role="alert"
                        className="space-y-3 rounded-2xl border border-rose-200 bg-rose-50/70 p-5 dark:border-rose-900/70 dark:bg-rose-950/30"
                    >
                        <div className="flex items-start gap-2.5">
                            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
                            <div>
                                <h2 className="text-sm font-bold text-rose-950 dark:text-rose-100">
                                    Peringatan: Pengisian Nilai Siswa Belum Lengkap
                                </h2>
                                <p className="mt-0.5 text-xs text-rose-800/90 dark:text-rose-200/90">
                                    Silakan lengkapi nilai setiap siswa hadir pada pertemuan yang sudah selesai agar
                                    hasil belajar segera tampil di Portal Murid &amp; Wali Murid.
                                </p>
                            </div>
                        </div>

                        <div className="flex flex-wrap gap-2">
                            {ungradedSessions.map((alert) => {
                                const targetSess = sessions.find((s) => s.id === alert.session_id);
                                return (
                                    <button
                                        key={alert.session_id}
                                        type="button"
                                        onClick={() => {
                                            if (targetSess) {
                                                setActiveTab('sessions');
                                                openSessionGrading(targetSess);
                                            }
                                        }}
                                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-rose-700"
                                    >
                                        <Pencil className="h-3.5 w-3.5" />
                                        Input Nilai Sesi #{alert.session_number}
                                        {alert.is_latest_session ? ' (Terakhir)' : ''} — {alert.ungraded_count} belum
                                        dinilai
                                    </button>
                                );
                            })}

                            {studentsNeedingFinalGrade.map((stu) => (
                                <button
                                    key={stu.enrollment_id}
                                    type="button"
                                    onClick={() => {
                                        setActiveTab('roster');
                                        openFinalGrading(stu);
                                    }}
                                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-terracotta-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-terracotta-700"
                                >
                                    <Award className="h-3.5 w-3.5" />
                                    Nilai Akhir: {stu.student.name} ({stu.used_sessions}/{stu.sessions_quota})
                                </button>
                            ))}
                        </div>
                    </section>
                )}

                <AdminGuide
                    storageKey="teacher-class"
                    title="Alur Mengelola Kelas Ini"
                    summary="Catat absensi & nilai di akhir pertemuan, unggah materi, lalu tulis evaluasi akhir."
                    steps={[
                        {
                            title: 'Absensi & Nilai Akhir Pertemuan',
                            detail: 'Isi status kehadiran dan nilai 0–100 tiap siswa hadir saat selesai mengajar, atau lengkapi belakangan lewat tombol "Input / Edit Nilai" pada riwayat pertemuan.',
                        },
                        {
                            title: 'Nilai Akhir Paket Belajar',
                            detail: 'Jika kuota pertemuan siswa sudah penuh (mis. 20/20 sesi), lengkapi Nilai Akhir & Predikat di tab Murid & Kuota.',
                        },
                        {
                            title: 'Materi, Rekaman & Laporan Progres',
                            detail: 'Bagikan file PDF/slide (maks. 10 MB) atau link rekaman, serta tulis laporan 4 skill berkala (Speaking, Listening, Grammar, Vocabulary).',
                        },
                    ]}
                />

                {/* Tabs */}
                <div
                    role="tablist"
                    className="inline-flex flex-wrap gap-1 rounded-xl border border-stone-200 bg-white p-1 dark:border-stone-800 dark:bg-surface-dark"
                >
                    {tabs.map((tab) => {
                        const Icon = tab.icon;
                        const active = activeTab === tab.id;
                        return (
                            <button
                                key={tab.id}
                                type="button"
                                role="tab"
                                aria-selected={active}
                                onClick={() => setActiveTab(tab.id)}
                                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                                    active
                                        ? 'bg-forest-700 text-white dark:bg-forest-600'
                                        : 'text-stone-600 hover:bg-paper-muted hover:text-ink dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-100'
                                }`}
                            >
                                <Icon className="h-3.5 w-3.5" />
                                <span>{tab.label}</span>
                                <span
                                    className={`rounded-md px-1.5 py-0.5 text-[10px] tabular-nums ${
                                        active
                                            ? 'bg-white/20 text-white'
                                            : 'bg-paper-muted text-stone-600 dark:bg-ink-dark dark:text-stone-400'
                                    }`}
                                >
                                    {tab.count}
                                </span>
                            </button>
                        );
                    })}
                </div>

                {/* TAB: SESSIONS & ATTENDANCE */}
                {activeTab === 'sessions' && (
                    <div className="space-y-6">
                        <form
                            onSubmit={handleCreateSession}
                            className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs dark:border-stone-800 dark:bg-surface-dark"
                        >
                            <div className="flex items-center gap-2 border-b border-stone-100 pb-3.5 dark:border-stone-800">
                                <Plus className="h-4 w-4 text-forest-700 dark:text-forest-400" />
                                <h2 className="text-sm font-bold text-ink dark:text-white">
                                    Catat Pertemuan Baru &amp; Absensi
                                </h2>
                            </div>

                            <div className="mt-4 grid gap-4 sm:grid-cols-3">
                                <div>
                                    <label className={labelClass}>Tanggal Pertemuan *</label>
                                    <input
                                        type="date"
                                        required
                                        value={sessionForm.data.session_date}
                                        onChange={(e) => sessionForm.setData('session_date', e.target.value)}
                                        className={inputClass}
                                    />
                                    {sessionForm.errors.session_date && (
                                        <p className="mt-1 text-xs text-rose-600">{sessionForm.errors.session_date}</p>
                                    )}
                                </div>
                                <div className="sm:col-span-2">
                                    <label className={labelClass}>Topik / Materi yang Dibahas *</label>
                                    <input
                                        type="text"
                                        required
                                        placeholder="Mis. Unit 3: Asking for Directions & Roleplay"
                                        value={sessionForm.data.topic}
                                        onChange={(e) => sessionForm.setData('topic', e.target.value)}
                                        className={inputClass}
                                    />
                                    {sessionForm.errors.topic && (
                                        <p className="mt-1 text-xs text-rose-600">{sessionForm.errors.topic}</p>
                                    )}
                                </div>
                                <div className="sm:col-span-3">
                                    <label className={labelClass}>Catatan Sesi (Opsional)</label>
                                    <textarea
                                        rows={2}
                                        placeholder="Ringkasan jalannya kelas atau PR untuk pertemuan berikutnya..."
                                        value={sessionForm.data.notes}
                                        onChange={(e) => sessionForm.setData('notes', e.target.value)}
                                        className={inputClass}
                                    />
                                </div>
                            </div>

                            <div className="mt-5">
                                <div className="text-xs font-semibold text-stone-700 dark:text-stone-300">
                                    Absensi Murid ({roster.length} murid aktif)
                                </div>
                                {roster.length === 0 ? (
                                    <p className="mt-2 text-xs text-stone-500">
                                        Belum ada murid terdaftar di kelas ini.
                                    </p>
                                ) : (
                                    <div className="mt-2.5 divide-y divide-stone-100 rounded-xl border border-stone-200 dark:divide-stone-800 dark:border-stone-800">
                                        {roster.map((item) => {
                                            const entry = sessionForm.data.attendances.find(
                                                (a) => a.enrollment_id === item.enrollment_id,
                                            );
                                            const currentStatus = entry?.status ?? 'present';
                                            return (
                                                <div
                                                    key={item.enrollment_id}
                                                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                                                >
                                                    <div className="min-w-0">
                                                        <div className="text-sm font-semibold text-ink dark:text-white">
                                                            {item.student.name}
                                                        </div>
                                                        <div className="text-[11px] tabular-nums text-stone-500">
                                                            Terpakai {item.used_sessions}/{item.sessions_quota} sesi
                                                            (Sisa {item.remaining})
                                                        </div>
                                                    </div>

                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <div className="inline-flex rounded-lg border border-stone-200 bg-paper p-0.5 dark:border-stone-700 dark:bg-ink-dark">
                                                            {(['present', 'excused', 'absent'] as const).map((st) => {
                                                                const active = currentStatus === st;
                                                                return (
                                                                    <button
                                                                        key={st}
                                                                        type="button"
                                                                        onClick={() =>
                                                                            setStudentAttendance(
                                                                                item.enrollment_id,
                                                                                'status',
                                                                                st,
                                                                            )
                                                                        }
                                                                        className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                                                                            active
                                                                                ? st === 'present'
                                                                                    ? 'bg-forest-700 text-white'
                                                                                    : st === 'excused'
                                                                                      ? 'bg-amber-600 text-white'
                                                                                      : 'bg-rose-600 text-white'
                                                                                : 'text-stone-600 hover:text-ink dark:text-stone-400 dark:hover:text-stone-100'
                                                                        }`}
                                                                    >
                                                                        {attendanceStatusLabels[st].label}
                                                                    </button>
                                                                );
                                                            })}
                                                        </div>
                                                        <input
                                                            type="number"
                                                            min={0}
                                                            max={100}
                                                            placeholder="Nilai (0-100)"
                                                            aria-label={`Nilai ${item.student.name}`}
                                                            disabled={currentStatus !== 'present'}
                                                            value={
                                                                currentStatus === 'present' ? (entry?.score ?? '') : ''
                                                            }
                                                            onChange={(e) =>
                                                                setStudentAttendance(
                                                                    item.enrollment_id,
                                                                    'score',
                                                                    e.target.value,
                                                                )
                                                            }
                                                            className="w-28 rounded-lg border border-stone-300 bg-white px-2.5 py-1 text-xs tabular-nums text-ink focus:border-forest-600 focus:outline-none disabled:bg-stone-100 disabled:text-stone-400 dark:border-stone-700 dark:bg-ink-dark dark:text-stone-100 dark:disabled:bg-stone-900"
                                                        />
                                                        <input
                                                            type="text"
                                                            placeholder="Catatan murid..."
                                                            value={entry?.notes ?? ''}
                                                            onChange={(e) =>
                                                                setStudentAttendance(
                                                                    item.enrollment_id,
                                                                    'notes',
                                                                    e.target.value,
                                                                )
                                                            }
                                                            className="w-40 rounded-lg border border-stone-300 bg-white px-2.5 py-1 text-xs text-ink focus:border-forest-600 focus:outline-none dark:border-stone-700 dark:bg-ink-dark dark:text-stone-100"
                                                        />
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>

                            <div className="mt-5 flex justify-end">
                                <button
                                    type="submit"
                                    disabled={sessionForm.processing}
                                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-forest-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-forest-800 disabled:opacity-50 dark:bg-forest-600"
                                >
                                    <CheckCircle2 className="h-4 w-4" />
                                    {sessionForm.processing ? 'Menyimpan...' : 'Simpan Pertemuan & Absensi'}
                                </button>
                            </div>
                        </form>

                        {/* Session History */}
                        <div className="space-y-3">
                            <h3 className="text-sm font-bold text-ink dark:text-white">Riwayat Pertemuan</h3>
                            {sessions.length === 0 ? (
                                <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-500 dark:border-stone-800 dark:bg-surface-dark">
                                    Belum ada pertemuan yang dicatat pada kelas ini.
                                </div>
                            ) : (
                                sessions.map((sess) => {
                                    const ungradedInSession = (sess.attendances ?? []).filter(
                                        (a) => a.status === 'present' && (a.score === null || a.score === undefined),
                                    ).length;
                                    return (
                                        <div
                                            key={sess.id}
                                            className={`rounded-2xl border bg-white p-5 dark:bg-surface-dark ${
                                                ungradedInSession > 0
                                                    ? 'border-rose-200 dark:border-rose-900/70'
                                                    : 'border-stone-200 dark:border-stone-800'
                                            }`}
                                        >
                                            <div className="flex flex-wrap items-start justify-between gap-3">
                                                <div>
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <span className="rounded-md bg-forest-50 px-2 py-0.5 text-xs font-bold tabular-nums text-forest-800 dark:bg-forest-950 dark:text-forest-200">
                                                            Sesi #{sess.session_number}
                                                        </span>
                                                        <span className="inline-flex items-center gap-1 text-xs text-stone-500 dark:text-stone-400">
                                                            <Calendar className="h-3 w-3" />
                                                            {formatDateID(sess.session_date)}
                                                        </span>
                                                        {ungradedInSession > 0 && (
                                                            <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-800 dark:bg-rose-950 dark:text-rose-200">
                                                                <AlertCircle className="h-3 w-3" />
                                                                {ungradedInSession} siswa belum dinilai
                                                            </span>
                                                        )}
                                                    </div>
                                                    <h4 className="mt-1.5 text-base font-bold text-ink dark:text-white">
                                                        {sess.topic}
                                                    </h4>
                                                    {sess.notes && (
                                                        <p className="mt-1 text-xs leading-relaxed text-stone-600 dark:text-stone-400">
                                                            {sess.notes}
                                                        </p>
                                                    )}
                                                </div>
                                                <div className="flex items-center gap-1.5">
                                                    {sess.attendances && sess.attendances.length > 0 && (
                                                        <button
                                                            type="button"
                                                            onClick={() => openSessionGrading(sess)}
                                                            className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                                                                ungradedInSession > 0
                                                                    ? 'bg-rose-600 text-white hover:bg-rose-700'
                                                                    : 'border border-stone-200 bg-paper text-forest-700 hover:bg-paper-muted dark:border-stone-700 dark:bg-ink-dark dark:text-forest-300 dark:hover:bg-stone-800'
                                                            }`}
                                                        >
                                                            <Pencil className="h-3 w-3" />
                                                            {ungradedInSession > 0 ? 'Input Nilai' : 'Edit Nilai'}
                                                        </button>
                                                    )}
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setDeleteTarget({
                                                                url: `/teacher/sessions/${sess.id}`,
                                                                title: `Hapus Sesi #${sess.session_number}?`,
                                                                description:
                                                                    'Data absensi & nilai murid pada pertemuan ini juga akan dihapus dan kuota sesi dikembalikan.',
                                                            })
                                                        }
                                                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400 dark:hover:bg-rose-950/60"
                                                    >
                                                        <Trash2 className="h-3 w-3" />
                                                        Hapus
                                                    </button>
                                                </div>
                                            </div>

                                            {sess.attendances && sess.attendances.length > 0 && (
                                                <div className="mt-4 flex flex-wrap gap-2 border-t border-stone-100 pt-3.5 dark:border-stone-800">
                                                    {sess.attendances.map((att) => {
                                                        const badge =
                                                            attendanceStatusLabels[att.status] ??
                                                            attendanceStatusLabels.present;
                                                        const hasScore = att.score !== null && att.score !== undefined;
                                                        return (
                                                            <span
                                                                key={att.id}
                                                                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium ${badge.classes}`}
                                                            >
                                                                <span>{att.student?.name ?? 'Murid'}</span>
                                                                <span className="font-bold">• {badge.label}</span>
                                                                {hasScore ? (
                                                                    <span className="rounded bg-white/80 px-1.5 py-0.5 text-[11px] font-bold tabular-nums text-ink dark:bg-ink-dark dark:text-white">
                                                                        Nilai {att.score}
                                                                    </span>
                                                                ) : att.status === 'present' ? (
                                                                    <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-800 dark:bg-rose-950 dark:text-rose-200">
                                                                        Belum dinilai
                                                                    </span>
                                                                ) : null}
                                                            </span>
                                                        );
                                                    })}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>
                )}

                {/* TAB: ROSTER & QUOTA */}
                {activeTab === 'roster' && (
                    <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xs dark:border-stone-800 dark:bg-surface-dark">
                        {roster.length === 0 ? (
                            <div className="p-8 text-center text-sm text-stone-500">
                                Belum ada murid aktif di kelas ini.
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead className="bg-paper-muted/70 text-[11px] font-semibold uppercase tracking-wider text-stone-500 dark:bg-ink-dark/70 dark:text-stone-400">
                                        <tr>
                                            <th className="px-4 py-3">Murid</th>
                                            <th className="px-4 py-3">Progres Kuota Sesi</th>
                                            <th className="px-4 py-3">Kehadiran</th>
                                            <th className="px-4 py-3">Rata-rata &amp; Nilai Akhir</th>
                                            <th className="px-4 py-3 text-right">Aksi Cepat</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                                        {roster.map((item) => {
                                            const pct = Math.min(
                                                100,
                                                Math.round(
                                                    (item.used_sessions / Math.max(1, item.sessions_quota)) * 100,
                                                ),
                                            );
                                            const low = item.remaining <= 2;
                                            return (
                                                <tr key={item.enrollment_id}>
                                                    <td className="px-4 py-4">
                                                        <div className="font-semibold text-ink dark:text-white">
                                                            {item.student.name}
                                                        </div>
                                                        <div className="text-xs text-stone-500">
                                                            {item.student.email}
                                                        </div>
                                                        {item.student.phone && (
                                                            <a
                                                                href={buildWhatsappHref(item.student.phone)}
                                                                target="_blank"
                                                                rel="noreferrer"
                                                                className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-forest-700 hover:underline dark:text-forest-400"
                                                            >
                                                                <MessageCircle className="h-3 w-3" />
                                                                {item.student.phone}
                                                            </a>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-4">
                                                        <div className="flex items-center justify-between text-xs">
                                                            <span className="font-semibold tabular-nums text-ink dark:text-stone-200">
                                                                {item.used_sessions} / {item.sessions_quota} sesi
                                                            </span>
                                                            <span
                                                                className={`font-semibold tabular-nums ${
                                                                    low
                                                                        ? 'text-terracotta-600 dark:text-terracotta-200'
                                                                        : 'text-forest-700 dark:text-forest-400'
                                                                }`}
                                                            >
                                                                Sisa {item.remaining}
                                                            </span>
                                                        </div>
                                                        <div className="mt-1.5 h-2 w-48 overflow-hidden rounded-full bg-paper-muted dark:bg-stone-800">
                                                            <div
                                                                style={{ width: `${pct}%` }}
                                                                className={`h-full rounded-full ${
                                                                    low ? 'bg-terracotta-500' : 'bg-forest-600'
                                                                }`}
                                                            />
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-4 text-xs tabular-nums text-stone-600 dark:text-stone-400">
                                                        Hadir: <strong>{item.present_count}</strong> &bull; Izin:{' '}
                                                        <strong>{item.excused_count}</strong> &bull; Alpa:{' '}
                                                        <strong>{item.absent_count}</strong>
                                                    </td>
                                                    <td className="px-4 py-4 text-xs">
                                                        <div className="tabular-nums text-stone-600 dark:text-stone-300">
                                                            Rata-rata Sesi:{' '}
                                                            <strong className="text-ink dark:text-white">
                                                                {item.average_score !== null
                                                                    ? `${item.average_score}/100`
                                                                    : '—'}
                                                            </strong>
                                                        </div>
                                                        {item.final_score !== null ? (
                                                            <div className="mt-1 inline-flex items-center gap-1 rounded-md bg-forest-50 px-2 py-0.5 text-[11px] font-bold text-forest-800 dark:bg-forest-950/70 dark:text-forest-200">
                                                                <Award className="h-3 w-3" />
                                                                Akhir: {item.final_score} ({item.final_grade})
                                                            </div>
                                                        ) : item.needs_final_grade ? (
                                                            <div className="mt-1 inline-flex items-center gap-1 rounded-md bg-rose-100 px-2 py-0.5 text-[11px] font-bold text-rose-800 dark:bg-rose-950 dark:text-rose-200">
                                                                <AlertCircle className="h-3 w-3" />
                                                                Wajib Isi Nilai Akhir
                                                            </div>
                                                        ) : (
                                                            <div className="mt-0.5 text-[11px] text-stone-400">
                                                                Nilai akhir belum diisi
                                                            </div>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-4 text-right whitespace-nowrap">
                                                        <div className="inline-flex items-center gap-1.5">
                                                            <button
                                                                type="button"
                                                                onClick={() => openFinalGrading(item)}
                                                                className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                                                                    item.needs_final_grade
                                                                        ? 'bg-terracotta-600 text-white hover:bg-terracotta-700'
                                                                        : 'border border-stone-200 bg-white text-ink hover:bg-paper-muted dark:border-stone-700 dark:bg-ink-dark dark:text-stone-200 dark:hover:bg-stone-800'
                                                                }`}
                                                            >
                                                                {item.final_score !== null
                                                                    ? 'Edit Nilai Akhir'
                                                                    : 'Nilai Akhir'}
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    reportForm.setData(
                                                                        'enrollment_id',
                                                                        item.enrollment_id,
                                                                    );
                                                                    setActiveTab('reports');
                                                                }}
                                                                className="cursor-pointer rounded-lg border border-stone-200 bg-paper px-3 py-1.5 text-xs font-semibold text-forest-700 hover:bg-paper-muted dark:border-stone-700 dark:bg-ink-dark dark:text-forest-300 dark:hover:bg-stone-800"
                                                            >
                                                                Tulis Evaluasi
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                )}

                {/* TAB: MATERIALS */}
                {activeTab === 'materials' && (
                    <div className="space-y-6">
                        <form
                            onSubmit={handleCreateMaterial}
                            className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs dark:border-stone-800 dark:bg-surface-dark"
                        >
                            <div className="flex items-center gap-2 border-b border-stone-100 pb-3.5 dark:border-stone-800">
                                <BookOpen className="h-4 w-4 text-forest-700 dark:text-forest-400" />
                                <h2 className="text-sm font-bold text-ink dark:text-white">
                                    Bagikan Materi / Rekaman Baru
                                </h2>
                            </div>

                            <div className="mt-4 grid gap-4 sm:grid-cols-2">
                                <div>
                                    <label className={labelClass}>Judul Materi *</label>
                                    <input
                                        type="text"
                                        required
                                        placeholder="Mis. Modul Unit 3: Simple Past Tense"
                                        value={materialForm.data.title}
                                        onChange={(e) => materialForm.setData('title', e.target.value)}
                                        className={inputClass}
                                    />
                                    {materialForm.errors.title && (
                                        <p className="mt-1 text-xs text-rose-600">{materialForm.errors.title}</p>
                                    )}
                                </div>
                                <div>
                                    <label className={labelClass}>Kategori *</label>
                                    <Select
                                        className="mt-1"
                                        value={materialForm.data.category}
                                        options={categoryOptions}
                                        onChange={(val) => materialForm.setData('category', val)}
                                    />
                                </div>
                                <div>
                                    <label className={labelClass}>
                                        Tautan Eksternal (Google Drive / YouTube / Zoom)
                                    </label>
                                    <input
                                        type="url"
                                        placeholder="https://..."
                                        value={materialForm.data.resource_url}
                                        onChange={(e) => materialForm.setData('resource_url', e.target.value)}
                                        className={inputClass}
                                    />
                                    {materialForm.errors.resource_url && (
                                        <p className="mt-1 text-xs text-rose-600">{materialForm.errors.resource_url}</p>
                                    )}
                                </div>
                                <div>
                                    <label className={labelClass}>
                                        Atau Unggah File (PDF / Slide / Gambar, maks 10MB)
                                    </label>
                                    <input
                                        ref={fileInputRef}
                                        type="file"
                                        onChange={(e) => materialForm.setData('file', e.target.files?.[0] ?? null)}
                                        className="mt-2 block w-full text-xs text-stone-600 file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-forest-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-forest-800 hover:file:bg-forest-100 dark:text-stone-300 dark:file:bg-forest-950 dark:file:text-forest-200"
                                    />
                                    {materialForm.errors.file && (
                                        <p className="mt-1 text-xs text-rose-600">{materialForm.errors.file}</p>
                                    )}
                                </div>
                                <div className="sm:col-span-2">
                                    <label className={labelClass}>Deskripsi / Instruksi (Opsional)</label>
                                    <textarea
                                        rows={2}
                                        placeholder="Arahan singkat cara mempelajari atau mengerjakan materi ini..."
                                        value={materialForm.data.description}
                                        onChange={(e) => materialForm.setData('description', e.target.value)}
                                        className={inputClass}
                                    />
                                </div>
                            </div>

                            <div className="mt-5 flex justify-end">
                                <button
                                    type="submit"
                                    disabled={materialForm.processing}
                                    className="cursor-pointer rounded-xl bg-forest-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-forest-800 disabled:opacity-50 dark:bg-forest-600"
                                >
                                    {materialForm.processing ? 'Mengunggah...' : 'Simpan Materi'}
                                </button>
                            </div>
                        </form>

                        <div className="grid gap-4 md:grid-cols-2">
                            {materials.length === 0 ? (
                                <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-500 md:col-span-2 dark:border-stone-800 dark:bg-surface-dark">
                                    Belum ada materi yang dibagikan pada kelas ini.
                                </div>
                            ) : (
                                materials.map((mat) => (
                                    <div
                                        key={mat.id}
                                        className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-surface-dark"
                                    >
                                        <div>
                                            <div className="flex items-start justify-between gap-2">
                                                <span className="rounded-md bg-paper-muted px-2 py-0.5 text-[11px] font-semibold text-stone-700 dark:bg-stone-800 dark:text-stone-300">
                                                    {categoryLabels[mat.category] ?? mat.category}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setDeleteTarget({
                                                            url: `/teacher/materials/${mat.id}`,
                                                            title: `Hapus materi "${mat.title}"?`,
                                                            description:
                                                                'Materi ini tidak lagi tampil di Portal Murid & Wali Murid.',
                                                        })
                                                    }
                                                    className="cursor-pointer rounded-lg p-1 text-stone-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/60"
                                                    aria-label="Hapus materi"
                                                >
                                                    <Trash2 className="h-3.5 w-3.5" />
                                                </button>
                                            </div>
                                            <h4 className="mt-2.5 text-sm font-bold text-ink dark:text-white">
                                                {mat.title}
                                            </h4>
                                            {mat.description && (
                                                <p className="mt-1 text-xs leading-relaxed text-stone-600 dark:text-stone-400">
                                                    {mat.description}
                                                </p>
                                            )}
                                        </div>

                                        <div className="mt-4 flex flex-wrap gap-2 border-t border-stone-100 pt-3.5 dark:border-stone-800">
                                            {mat.file_url && (
                                                <a
                                                    href={mat.file_url}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="inline-flex items-center gap-1.5 rounded-lg bg-forest-50 px-3 py-1.5 text-xs font-semibold text-forest-800 hover:bg-forest-100 dark:bg-forest-950 dark:text-forest-200 dark:hover:bg-forest-900"
                                                >
                                                    <FileDown className="h-3.5 w-3.5" />
                                                    {mat.file_name ?? 'Unduh File'}
                                                </a>
                                            )}
                                            {mat.resource_url && (
                                                <a
                                                    href={mat.resource_url}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-paper-muted dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800"
                                                >
                                                    <ExternalLink className="h-3.5 w-3.5" />
                                                    Buka Tautan
                                                </a>
                                            )}
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                )}

                {/* TAB: PROGRESS REPORTS */}
                {activeTab === 'reports' && (
                    <div className="space-y-6">
                        <form
                            onSubmit={handleCreateReport}
                            className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs dark:border-stone-800 dark:bg-surface-dark"
                        >
                            <div className="flex items-center gap-2 border-b border-stone-100 pb-3.5 dark:border-stone-800">
                                <Star className="h-4 w-4 text-forest-700 dark:text-forest-400" />
                                <h2 className="text-sm font-bold text-ink dark:text-white">
                                    Tulis Laporan Perkembangan Murid
                                </h2>
                            </div>

                            <div className="mt-4 grid gap-4 sm:grid-cols-3">
                                <div>
                                    <label className={labelClass}>Pilih Murid *</label>
                                    <Select
                                        className="mt-1"
                                        value={reportForm.data.enrollment_id || ''}
                                        options={studentOptions}
                                        disabled={roster.length === 0}
                                        placeholder="Pilih murid..."
                                        onChange={(val) => reportForm.setData('enrollment_id', val)}
                                    />
                                    {reportForm.errors.enrollment_id && (
                                        <p className="mt-1 text-xs text-rose-600">{reportForm.errors.enrollment_id}</p>
                                    )}
                                </div>
                                <div>
                                    <label className={labelClass}>Tanggal Evaluasi *</label>
                                    <input
                                        type="date"
                                        required
                                        value={reportForm.data.report_date}
                                        onChange={(e) => reportForm.setData('report_date', e.target.value)}
                                        className={inputClass}
                                    />
                                </div>
                                <div>
                                    <label className={labelClass}>Judul Evaluasi *</label>
                                    <input
                                        type="text"
                                        required
                                        placeholder="Mis. Evaluasi Pertemuan 1–5"
                                        value={reportForm.data.title}
                                        onChange={(e) => reportForm.setData('title', e.target.value)}
                                        className={inputClass}
                                    />
                                </div>
                            </div>

                            <div className="mt-4 grid gap-3 sm:grid-cols-4">
                                {(
                                    [
                                        { key: 'speaking_score', label: 'Speaking' },
                                        { key: 'listening_score', label: 'Listening' },
                                        { key: 'grammar_score', label: 'Grammar' },
                                        { key: 'vocabulary_score', label: 'Vocabulary' },
                                    ] as const
                                ).map(({ key, label }) => (
                                    <div
                                        key={key}
                                        className="rounded-xl border border-stone-200 bg-paper p-3 dark:border-stone-800 dark:bg-ink-dark"
                                    >
                                        <div className="flex items-center justify-between text-xs font-semibold text-ink dark:text-stone-200">
                                            <span>{label}</span>
                                            <span className="tabular-nums text-forest-700 dark:text-forest-300">
                                                {reportForm.data[key]}/5
                                            </span>
                                        </div>
                                        <div className="mt-2 flex gap-1">
                                            {[1, 2, 3, 4, 5].map((n) => (
                                                <button
                                                    key={n}
                                                    type="button"
                                                    onClick={() => reportForm.setData(key, n)}
                                                    className={`flex-1 cursor-pointer rounded-md py-1 text-xs font-bold transition ${
                                                        reportForm.data[key] >= n
                                                            ? 'bg-forest-700 text-white'
                                                            : 'bg-white text-stone-400 hover:bg-stone-100 dark:bg-surface-dark dark:text-stone-500 dark:hover:bg-stone-800 dark:hover:text-stone-200'
                                                    }`}
                                                >
                                                    {n}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <div className="mt-4 grid gap-4 sm:grid-cols-2">
                                <div>
                                    <label className={labelClass}>Ringkasan Perkembangan *</label>
                                    <textarea
                                        rows={3}
                                        required
                                        placeholder="Jelaskan kekuatan murid dan kemajuan yang terlihat di kelas..."
                                        value={reportForm.data.summary}
                                        onChange={(e) => reportForm.setData('summary', e.target.value)}
                                        className={inputClass}
                                    />
                                    {reportForm.errors.summary && (
                                        <p className="mt-1 text-xs text-rose-600">{reportForm.errors.summary}</p>
                                    )}
                                </div>
                                <div>
                                    <label className={labelClass}>Rekomendasi Latihan di Rumah (Opsional)</label>
                                    <textarea
                                        rows={3}
                                        placeholder="Saran latihan mandiri atau hal yang bisa dibantu orang tua di rumah..."
                                        value={reportForm.data.recommendations}
                                        onChange={(e) => reportForm.setData('recommendations', e.target.value)}
                                        className={inputClass}
                                    />
                                </div>
                            </div>

                            <div className="mt-5 flex justify-end">
                                <button
                                    type="submit"
                                    disabled={reportForm.processing || roster.length === 0}
                                    className="cursor-pointer rounded-xl bg-forest-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-forest-800 disabled:opacity-50 dark:bg-forest-600"
                                >
                                    {reportForm.processing ? 'Menyimpan...' : 'Terbitkan Laporan'}
                                </button>
                            </div>
                        </form>

                        <div className="space-y-4">
                            {reports.length === 0 ? (
                                <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-500 dark:border-stone-800 dark:bg-surface-dark">
                                    Belum ada laporan perkembangan yang diterbitkan untuk kelas ini.
                                </div>
                            ) : (
                                reports.map((rep) => (
                                    <article
                                        key={rep.id}
                                        className="rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-surface-dark"
                                    >
                                        <div className="flex flex-wrap items-start justify-between gap-2">
                                            <div>
                                                <div className="text-xs font-semibold text-forest-700 dark:text-forest-400">
                                                    {rep.student?.name ?? 'Murid'} • {formatDateID(rep.report_date)}
                                                </div>
                                                <h4 className="mt-1 text-base font-bold text-ink dark:text-white">
                                                    {rep.title}
                                                </h4>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setDeleteTarget({
                                                        url: `/teacher/reports/${rep.id}`,
                                                        title: `Hapus laporan "${rep.title}"?`,
                                                        description:
                                                            'Laporan evaluasi ini akan dihapus dari portal murid dan wali murid.',
                                                    })
                                                }
                                                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400 dark:hover:bg-rose-950/60"
                                            >
                                                <Trash2 className="h-3 w-3" />
                                                Hapus
                                            </button>
                                        </div>

                                        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                                            {[
                                                { label: 'Speaking', val: rep.speaking_score },
                                                { label: 'Listening', val: rep.listening_score },
                                                { label: 'Grammar', val: rep.grammar_score },
                                                { label: 'Vocabulary', val: rep.vocabulary_score },
                                            ].map((s) => (
                                                <div
                                                    key={s.label}
                                                    className="rounded-lg bg-paper px-3 py-2 text-xs dark:bg-ink-dark"
                                                >
                                                    <span className="text-stone-500">{s.label}:</span>{' '}
                                                    <strong className="tabular-nums text-ink dark:text-white">
                                                        {s.val}/5
                                                    </strong>
                                                </div>
                                            ))}
                                        </div>

                                        <p className="mt-3 text-sm leading-relaxed text-stone-700 dark:text-stone-300">
                                            {rep.summary}
                                        </p>
                                        {rep.recommendations && (
                                            <div className="mt-2.5 rounded-xl bg-paper-muted/70 px-3.5 py-2.5 text-xs text-stone-700 dark:bg-ink-dark dark:text-stone-300">
                                                <strong>Saran Latihan:</strong> {rep.recommendations}
                                            </div>
                                        )}
                                    </article>
                                ))
                            )}
                        </div>
                    </div>
                )}
            </div>

            {/* Session Grading Modal */}
            <AnimatePresence>
                {gradingSession && (
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-label={`Input Nilai Sesi #${gradingSession.session_number}`}
                        className="fixed inset-0 z-50 flex items-center justify-center p-4"
                    >
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => {
                                if (!sessionGradeForm.processing) setGradingSession(null);
                            }}
                            className="fixed inset-0 bg-stone-950/50 backdrop-blur-[2px]"
                        />
                        <motion.form
                            onSubmit={handleSaveSessionGrades}
                            initial={{ opacity: 0, scale: 0.96, y: 8 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.96, y: 8 }}
                            className="relative z-10 max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-stone-200 bg-white p-6 shadow-2xl dark:border-stone-800 dark:bg-surface-dark"
                        >
                            <div className="flex items-start justify-between gap-3 border-b border-stone-100 pb-3.5 dark:border-stone-800">
                                <div>
                                    <span className="text-[11px] font-bold uppercase tracking-wider text-forest-700 dark:text-forest-400">
                                        Penilaian Akhir Pertemuan • Sesi #{gradingSession.session_number}
                                    </span>
                                    <h3 className="mt-0.5 text-base font-bold text-ink dark:text-white">
                                        {gradingSession.topic}
                                    </h3>
                                    <p className="text-xs text-stone-500">
                                        {formatDateID(gradingSession.session_date)}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setGradingSession(null)}
                                    className="cursor-pointer rounded-lg p-1 text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>

                            <div className="mt-4 divide-y divide-stone-100 dark:divide-stone-800">
                                {sessionGradeForm.data.grades.map((entry, idx) => {
                                    const badge =
                                        attendanceStatusLabels[entry.status] ?? attendanceStatusLabels.present;
                                    return (
                                        <div key={entry.attendance_id} className="space-y-2 py-3.5">
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="text-sm font-semibold text-ink dark:text-white">
                                                    {entry.student_name}
                                                </span>
                                                <span
                                                    className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${badge.classes}`}
                                                >
                                                    {badge.label}
                                                </span>
                                            </div>
                                            <div className="grid gap-2.5 sm:grid-cols-3">
                                                <div>
                                                    <label className="block text-[11px] font-medium text-stone-500">
                                                        Nilai (0–100)
                                                    </label>
                                                    <input
                                                        type="number"
                                                        min={0}
                                                        max={100}
                                                        placeholder={
                                                            entry.status === 'present' ? 'Mis. 85' : 'Opsional'
                                                        }
                                                        value={entry.score}
                                                        onChange={(e) => {
                                                            const next = [...sessionGradeForm.data.grades];
                                                            next[idx] = { ...next[idx], score: e.target.value };
                                                            sessionGradeForm.setData('grades', next);
                                                        }}
                                                        className={inputClass}
                                                    />
                                                </div>
                                                <div className="sm:col-span-2">
                                                    <label className="block text-[11px] font-medium text-stone-500">
                                                        Catatan Penilaian
                                                    </label>
                                                    <input
                                                        type="text"
                                                        placeholder="Feedback singkat untuk murid & wali..."
                                                        value={entry.notes}
                                                        onChange={(e) => {
                                                            const next = [...sessionGradeForm.data.grades];
                                                            next[idx] = { ...next[idx], notes: e.target.value };
                                                            sessionGradeForm.setData('grades', next);
                                                        }}
                                                        className={inputClass}
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>

                            <div className="mt-5 flex justify-end gap-2">
                                <button
                                    type="button"
                                    disabled={sessionGradeForm.processing}
                                    onClick={() => setGradingSession(null)}
                                    className="cursor-pointer rounded-xl border border-stone-200 px-4 py-2 text-xs font-semibold text-stone-600 dark:border-stone-700 dark:text-stone-300"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={sessionGradeForm.processing}
                                    className="cursor-pointer rounded-xl bg-forest-700 px-5 py-2 text-xs font-semibold text-white hover:bg-forest-800 disabled:opacity-50 dark:bg-forest-600"
                                >
                                    {sessionGradeForm.processing ? 'Menyimpan...' : 'Simpan Nilai Pertemuan'}
                                </button>
                            </div>
                        </motion.form>
                    </div>
                )}
            </AnimatePresence>

            {/* Final Package Grade Modal */}
            <AnimatePresence>
                {finalGradeTarget && (
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-label={`Nilai Akhir ${finalGradeTarget.student.name}`}
                        className="fixed inset-0 z-50 flex items-center justify-center p-4"
                    >
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => {
                                if (!finalGradeForm.processing) setFinalGradeTarget(null);
                            }}
                            className="fixed inset-0 bg-stone-950/50 backdrop-blur-[2px]"
                        />
                        <motion.form
                            onSubmit={handleSaveFinalGrade}
                            initial={{ opacity: 0, scale: 0.96, y: 8 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.96, y: 8 }}
                            className="relative z-10 w-full max-w-md rounded-2xl border border-stone-200 bg-white p-6 shadow-2xl dark:border-stone-800 dark:bg-surface-dark"
                        >
                            <div className="flex items-start justify-between gap-3 border-b border-stone-100 pb-3.5 dark:border-stone-800">
                                <div>
                                    <span className="text-[11px] font-bold uppercase tracking-wider text-forest-700 dark:text-forest-400">
                                        Nilai Akhir Paket Belajar
                                    </span>
                                    <h3 className="mt-0.5 text-base font-bold text-ink dark:text-white">
                                        {finalGradeTarget.student.name}
                                    </h3>
                                    <p className="text-xs text-stone-500">
                                        Pertemuan: {finalGradeTarget.used_sessions}/{finalGradeTarget.sessions_quota}{' '}
                                        sesi
                                        {finalGradeTarget.average_score !== null
                                            ? ` • Rata-rata sesi: ${finalGradeTarget.average_score}/100`
                                            : ''}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setFinalGradeTarget(null)}
                                    className="cursor-pointer rounded-lg p-1 text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>

                            <div className="mt-4 space-y-3.5">
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className={labelClass}>Nilai Akhir (0–100) *</label>
                                        <input
                                            type="number"
                                            min={0}
                                            max={100}
                                            required
                                            placeholder="Mis. 90"
                                            value={finalGradeForm.data.final_score}
                                            onChange={(e) => finalGradeForm.setData('final_score', e.target.value)}
                                            className={inputClass}
                                        />
                                        {finalGradeForm.errors.final_score && (
                                            <p className="mt-1 text-xs text-rose-600">
                                                {finalGradeForm.errors.final_score}
                                            </p>
                                        )}
                                    </div>
                                    <div>
                                        <label className={labelClass}>Predikat (Otomatis jika kosong)</label>
                                        <input
                                            type="text"
                                            placeholder={
                                                finalGradeForm.data.final_score.trim() !== ''
                                                    ? `Otomatis: ${computeLetterGrade(Number(finalGradeForm.data.final_score))}`
                                                    : 'Mis. A / B+'
                                            }
                                            value={finalGradeForm.data.final_grade}
                                            onChange={(e) => finalGradeForm.setData('final_grade', e.target.value)}
                                            className={inputClass}
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className={labelClass}>Catatan Kelulusan / Evaluasi Akhir</label>
                                    <textarea
                                        rows={3}
                                        placeholder="Rekomendasi naik level berikutnya atau pencapaian utama siswa..."
                                        value={finalGradeForm.data.final_notes}
                                        onChange={(e) => finalGradeForm.setData('final_notes', e.target.value)}
                                        className={inputClass}
                                    />
                                </div>
                            </div>

                            <div className="mt-5 flex justify-end gap-2">
                                <button
                                    type="button"
                                    disabled={finalGradeForm.processing}
                                    onClick={() => setFinalGradeTarget(null)}
                                    className="cursor-pointer rounded-xl border border-stone-200 px-4 py-2 text-xs font-semibold text-stone-600 dark:border-stone-700 dark:text-stone-300"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={finalGradeForm.processing}
                                    className="cursor-pointer rounded-xl bg-forest-700 px-5 py-2 text-xs font-semibold text-white hover:bg-forest-800 disabled:opacity-50 dark:bg-forest-600"
                                >
                                    {finalGradeForm.processing ? 'Menyimpan...' : 'Simpan Nilai Akhir'}
                                </button>
                            </div>
                        </motion.form>
                    </div>
                )}
            </AnimatePresence>

            <ConfirmModal
                open={deleteTarget !== null}
                title={deleteTarget?.title ?? ''}
                description={deleteTarget?.description ?? ''}
                confirmLabel="Ya, Hapus"
                processingLabel="Menghapus..."
                processing={deleting}
                onConfirm={handleConfirmDelete}
                onCancel={() => setDeleteTarget(null)}
            />
        </AppLayout>
    );
}
