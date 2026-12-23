import { router, useForm } from '@inertiajs/react';
import { AnimatePresence, motion } from 'framer-motion';
import { BookOpen, ExternalLink, GraduationCap, Pencil, Plus, Trash2, Users, Video, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { NumericFormat } from 'react-number-format';
import AdminGuide from '../../../components/AdminGuide';
import AppLayout from '../../../components/AppLayout';
import ConfirmModal from '../../../components/ConfirmModal';
import ScheduleGridPicker from '../../../components/ScheduleGridPicker';
import Select from '../../../components/Select';
import type { SelectOption } from '../../../components/Select';
import type { CourseClass, Program, User } from '../../../types/course';
import { formatRupiah } from '../../../types/course';

const BASE_SESSION_RATE = 50000;

const fieldClass =
    'mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm text-ink placeholder:text-stone-400 transition focus:border-forest-600 focus:ring-2 focus:ring-forest-600/15 focus:outline-none dark:border-stone-700 dark:bg-ink-dark dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:border-forest-400';
const labelClass = 'block text-xs font-semibold text-stone-700 dark:text-stone-300';

const platformOptions: SelectOption<string>[] = [
    {
        value: 'Zoom Meeting',
        label: 'Zoom Meeting',
        description: 'Cocok untuk kelas interaktif dengan breakout room & papan tulis.',
        icon: <Video className="h-3.5 w-3.5" />,
    },
    {
        value: 'Google Meet',
        label: 'Google Meet',
        description: 'Praktis dibuka langsung dari browser tanpa aplikasi tambahan.',
        icon: <Video className="h-3.5 w-3.5" />,
    },
    {
        value: 'Lainnya',
        label: 'Lainnya',
        description: 'Platform meeting alternatif (Discord, Teams, dll).',
        icon: <Video className="h-3.5 w-3.5" />,
    },
];

interface ProgramsIndexProps {
    programs: Program[];
    teachers: User[];
}

export default function ProgramsIndex({ programs, teachers }: ProgramsIndexProps) {
    const [showCreateProgram, setShowCreateProgram] = useState(programs.length === 0);
    const [showCreateClass, setShowCreateClass] = useState(false);

    const [feeOverridden, setFeeOverridden] = useState(false);
    const [classProgramFilter, setClassProgramFilter] = useState<string>('all');

    const [editingProgram, setEditingProgram] = useState<Program | null>(null);
    const [editingClass, setEditingClass] = useState<CourseClass | null>(null);

    const [deleteTarget, setDeleteTarget] = useState<{
        url: string;
        title: string;
        description: string;
    } | null>(null);
    const [deleting, setDeleting] = useState(false);

    const programForm = useForm({
        name: '',
        level: '',
        description: '',
        fee: 20 * BASE_SESSION_RATE,
        sessions_count: 20,
        is_active: true,
    });

    const classForm = useForm({
        program_id: programs[0]?.id ?? 0,
        teacher_id: '' as string,
        name: '',
        instructor_name: '',
        schedule_days: '',
        schedule_time: '',
        meeting_platform: 'Zoom Meeting',
        meeting_link: '',
        room: '',
        capacity: 15,
        is_active: true,
    });

    const editProgramForm = useForm({
        name: '',
        level: '',
        description: '',
        fee: 0,
        sessions_count: 1,
        is_active: true,
    });

    const editClassForm = useForm({
        program_id: 0,
        teacher_id: '' as string,
        name: '',
        instructor_name: '',
        schedule_days: '',
        schedule_time: '',
        meeting_platform: 'Zoom Meeting',
        meeting_link: '',
        room: '',
        capacity: 15,
        is_active: true,
    });

    // Keep classForm.program_id synced when programs are added/deleted
    useEffect(() => {
        if (programs.length === 0) {
            if (classForm.data.program_id !== 0) {
                classForm.setData('program_id', 0);
            }
            return;
        }
        const exists = programs.some((p) => p.id === classForm.data.program_id);
        if (!exists) {
            classForm.setData('program_id', programs[0].id);
        }
    }, [programs]);

    useEffect(() => {
        const hasModal = editingProgram !== null || editingClass !== null;
        if (!hasModal) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                if (!editProgramForm.processing) setEditingProgram(null);
                if (!editClassForm.processing) setEditingClass(null);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [editingProgram, editingClass, editProgramForm.processing, editClassForm.processing]);

    const programOptions = useMemo<SelectOption<number>[]>(
        () =>
            programs.map((p) => ({
                value: p.id,
                label: p.name,
                description: `${p.level} • ${p.sessions_count}x pertemuan`,
                badge: p.is_active ? formatRupiah(p.fee) : 'Nonaktif',
                icon: <BookOpen className="h-3.5 w-3.5" />,
            })),
        [programs],
    );

    const teacherOptions = useMemo<SelectOption<string>[]>(
        () => [
            {
                value: '',
                label: 'Belum ditautkan ke akun Guru',
                description: 'Nama pengajar diisi manual; belum muncul di Portal Guru.',
                icon: <GraduationCap className="h-3.5 w-3.5" />,
            },
            ...teachers.map((t) => ({
                value: String(t.id),
                label: t.name,
                description: t.email,
                badge: 'Guru',
                icon: <GraduationCap className="h-3.5 w-3.5" />,
            })),
        ],
        [teachers],
    );

    const filterProgramOptions = useMemo<SelectOption<string>[]>(
        () => [
            { value: 'all', label: 'Semua Program' },
            ...programs.map((p) => ({
                value: String(p.id),
                label: p.name,
                badge: `${p.course_classes?.length ?? 0} kelas`,
            })),
        ],
        [programs],
    );

    const allClasses = useMemo(
        () =>
            programs.flatMap((program) =>
                (program.course_classes ?? []).map((cls) => ({
                    ...cls,
                    programName: program.name,
                })),
            ),
        [programs],
    );

    const filteredClasses = useMemo(() => {
        if (classProgramFilter === 'all') return allClasses;
        return allClasses.filter((cls) => String(cls.program_id) === classProgramFilter);
    }, [allClasses, classProgramFilter]);

    function openEditProgram(program: Program) {
        editProgramForm.clearErrors();
        editProgramForm.setData({
            name: program.name,
            level: program.level,
            description: program.description,
            fee: program.fee,
            sessions_count: program.sessions_count,
            is_active: program.is_active,
        });
        setEditingProgram(program);
    }

    function openEditClass(cls: CourseClass) {
        editClassForm.clearErrors();
        editClassForm.setData({
            program_id: cls.program_id,
            teacher_id: cls.teacher_id ? String(cls.teacher_id) : '',
            name: cls.name,
            instructor_name: cls.instructor_name,
            schedule_days: cls.schedule_days,
            schedule_time: cls.schedule_time,
            meeting_platform: cls.meeting_platform,
            meeting_link: cls.meeting_link ?? '',
            room: cls.room,
            capacity: cls.capacity,
            is_active: cls.is_active,
        });
        setEditingClass(cls);
    }

    function handleCreateProgram(e: React.FormEvent) {
        e.preventDefault();
        programForm.post('/admin/programs', {
            preserveScroll: true,
            onSuccess: () => {
                programForm.reset();
                setFeeOverridden(false);
                setShowCreateProgram(false);
            },
        });
    }

    function handleUpdateProgram(e: React.FormEvent) {
        e.preventDefault();
        if (!editingProgram) return;
        editProgramForm.put(`/admin/programs/${editingProgram.id}`, {
            preserveScroll: true,
            onSuccess: () => setEditingProgram(null),
        });
    }

    function handleCreateClass(e: React.FormEvent) {
        e.preventDefault();
        if (classForm.data.program_id <= 0) return;
        if (!classForm.data.schedule_days.trim() || !classForm.data.schedule_time.trim()) {
            classForm.setError('schedule_days', 'Pilih minimal satu hari dan jam belajar pada jadwal.');
            return;
        }
        classForm.transform((data) => ({
            ...data,
            program_id: Number(data.program_id),
            teacher_id: data.teacher_id ? Number(data.teacher_id) : null,
            capacity: Number(data.capacity),
            meeting_link: data.meeting_link.trim() || null,
        }));
        classForm.post('/admin/classes', {
            preserveScroll: true,
            onSuccess: () => {
                classForm.reset(
                    'teacher_id',
                    'name',
                    'instructor_name',
                    'schedule_days',
                    'schedule_time',
                    'meeting_link',
                    'room',
                );
                setShowCreateClass(false);
            },
        });
    }

    function handleUpdateClass(e: React.FormEvent) {
        e.preventDefault();
        if (!editingClass) return;
        if (!editClassForm.data.schedule_days.trim() || !editClassForm.data.schedule_time.trim()) {
            editClassForm.setError('schedule_days', 'Pilih minimal satu hari dan jam belajar pada jadwal.');
            return;
        }
        editClassForm.transform((data) => ({
            ...data,
            program_id: Number(data.program_id),
            teacher_id: data.teacher_id ? Number(data.teacher_id) : null,
            capacity: Number(data.capacity),
            meeting_link: data.meeting_link.trim() || null,
        }));
        editClassForm.put(`/admin/classes/${editingClass.id}`, {
            preserveScroll: true,
            onSuccess: () => setEditingClass(null),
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

    const previewPerSession = Math.round(programForm.data.fee / Math.max(1, programForm.data.sessions_count));
    const isProgramFormOpen = showCreateProgram || Object.keys(programForm.errors).length > 0;
    const isClassFormOpen = showCreateClass || Object.keys(classForm.errors).length > 0;

    return (
        <AppLayout title="Kelola Program & Kelas">
            <div className="space-y-7">
                <div className="flex flex-wrap items-end justify-between gap-4 border-b border-stone-200 pb-6 dark:border-stone-800">
                    <div>
                        <span className="text-xs font-semibold uppercase tracking-widest text-forest-700 dark:text-forest-400">
                            Admin Tools &bull; Kurikulum &amp; Jadwal
                        </span>
                        <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl dark:text-white">
                            Kelola Program &amp; Jadwal Kelas
                        </h1>
                        <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
                            Atur paket kursus, biaya per pertemuan, jadwal kelas live, kuota murid, serta tautan Zoom /
                            Google Meet.
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setShowCreateProgram((prev) => !prev)}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-forest-700 px-4 py-2 text-xs font-semibold text-white transition hover:bg-forest-800 dark:bg-forest-600 dark:hover:bg-forest-500"
                        >
                            {isProgramFormOpen ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                            {isProgramFormOpen ? 'Tutup Form Program' : 'Tambah Program'}
                        </button>
                        <button
                            type="button"
                            disabled={programs.length === 0}
                            onClick={() => setShowCreateClass((prev) => !prev)}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-4 py-2 text-xs font-semibold text-stone-700 transition hover:bg-paper-muted disabled:cursor-not-allowed disabled:opacity-50 dark:border-stone-700 dark:bg-surface-dark dark:text-stone-200 dark:hover:bg-stone-800"
                        >
                            {isClassFormOpen ? (
                                <X className="h-3.5 w-3.5" />
                            ) : (
                                <Video className="h-3.5 w-3.5 text-forest-700 dark:text-forest-400" />
                            )}
                            {isClassFormOpen ? 'Tutup Form Kelas' : 'Tambah Jadwal Kelas'}
                        </button>
                    </div>
                </div>

                <AdminGuide
                    storageKey="programs"
                    title="Panduan Mengatur Program & Jadwal Kelas"
                    summary="Pahami struktur Program vs Kelas, perhitungan biaya otomatis, dan opsi Nonaktifkan."
                    steps={[
                        {
                            title: 'Buat Program (Paket Belajar)',
                            detail: 'Isi nama program, target level, jumlah pertemuan, dan biaya paket. Biaya otomatis terisi Rp 50.000 × pertemuan, namun bebas diubah untuk harga promo.',
                        },
                        {
                            title: 'Tambahkan Jadwal Kelas Online',
                            detail: 'Pilih program induknya, tentukan pengajar, hari/jam, kuota, platform, dan tautan Zoom/Google Meet. Tautan hanya tampil di Portal Murid setelah disetujui.',
                        },
                        {
                            title: 'Ubah atau Nonaktifkan Kapan Saja',
                            detail: 'Gunakan tombol Edit untuk mengubah harga, link meeting, atau menonaktifkan program/kelas agar tidak tampil di formulir baru tanpa menghapus data lama.',
                        },
                    ]}
                    tips={[
                        'Sebaiknya gunakan status "Nonaktif" pada Edit jika program atau kelas sudah memiliki murid aktif, karena menghapus program/kelas akan menghapus data pendaftaran/penempatan terkait.',
                        'Link meeting wajib diawali https:// (mis. https://zoom.us/j/... atau https://meet.google.com/...).',
                    ]}
                />

                {/* Creation Forms (Collapsible) */}
                <AnimatePresence initial={false}>
                    {(isProgramFormOpen || isClassFormOpen) && (
                        <motion.div
                            initial={{ opacity: 0, y: -6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -6 }}
                            transition={{ duration: 0.16 }}
                            className="space-y-6"
                        >
                            {/* Add Program Card */}
                            {isProgramFormOpen && (
                                <form
                                    onSubmit={handleCreateProgram}
                                    className="min-w-0 space-y-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-xs sm:p-6 dark:border-stone-800 dark:bg-surface-dark"
                                >
                        <div className="flex items-center justify-between gap-2 border-b border-stone-100 pb-3.5 dark:border-stone-800">
                            <div>
                                <h2 className="text-sm font-bold text-ink dark:text-white">Tambah Program Baru</h2>
                                <p className="text-xs text-stone-500 dark:text-stone-400">
                                    Paket kursus yang tampil di halaman depan &amp; formulir daftar
                                </p>
                            </div>
                            <Plus className="h-4 w-4 text-forest-700 dark:text-forest-400" />
                        </div>

                        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                            <div>
                                <label htmlFor="new_program_name" className={labelClass}>
                                    Nama Program *
                                </label>
                                <input
                                    id="new_program_name"
                                    type="text"
                                    required
                                    placeholder="Mis. Speaking Intensive"
                                    value={programForm.data.name}
                                    onChange={(e) => programForm.setData('name', e.target.value)}
                                    className={fieldClass}
                                />
                                {programForm.errors.name && (
                                    <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                                        {programForm.errors.name}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label htmlFor="new_program_level" className={labelClass}>
                                    Target Usia / Level *
                                </label>
                                <input
                                    id="new_program_level"
                                    type="text"
                                    required
                                    placeholder="Mis. Beginner (SD 7–12 th)"
                                    value={programForm.data.level}
                                    onChange={(e) => programForm.setData('level', e.target.value)}
                                    className={fieldClass}
                                />
                                {programForm.errors.level && (
                                    <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                                        {programForm.errors.level}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label htmlFor="new_program_sessions" className={labelClass}>
                                    Jumlah Pertemuan *
                                </label>
                                <NumericFormat
                                    id="new_program_sessions"
                                    required
                                    thousandSeparator="."
                                    decimalSeparator=","
                                    allowNegative={false}
                                    decimalScale={0}
                                    suffix="x pertemuan"
                                    placeholder="20x pertemuan"
                                    value={programForm.data.sessions_count}
                                    onValueChange={(values) => {
                                        const count = Math.max(1, Math.round(values.floatValue ?? 1));
                                        programForm.setData((prev) => ({
                                            ...prev,
                                            sessions_count: count,
                                            fee: feeOverridden ? prev.fee : count * BASE_SESSION_RATE,
                                        }));
                                    }}
                                    className={fieldClass}
                                />
                                {programForm.errors.sessions_count && (
                                    <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                                        {programForm.errors.sessions_count}
                                    </p>
                                )}
                            </div>

                            <div>
                                <div className="flex items-center justify-between gap-2">
                                    <label htmlFor="new_program_fee" className={labelClass}>
                                        Biaya Paket *
                                    </label>
                                    {feeOverridden && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setFeeOverridden(false);
                                                programForm.setData(
                                                    'fee',
                                                    programForm.data.sessions_count * BASE_SESSION_RATE,
                                                );
                                            }}
                                            className="cursor-pointer text-[11px] font-semibold text-forest-700 hover:underline dark:text-forest-400"
                                        >
                                            Reset 50rb/sesi
                                        </button>
                                    )}
                                </div>
                                <NumericFormat
                                    id="new_program_fee"
                                    required
                                    thousandSeparator="."
                                    decimalSeparator=","
                                    allowNegative={false}
                                    decimalScale={0}
                                    prefix="Rp "
                                    placeholder="Rp 1.000.000"
                                    value={programForm.data.fee}
                                    onValueChange={(values, sourceInfo) => {
                                        if (sourceInfo.source === 'event') {
                                            setFeeOverridden(true);
                                        }
                                        programForm.setData('fee', Math.round(values.floatValue ?? 0));
                                    }}
                                    className={fieldClass}
                                />
                                <p className="mt-1 text-[11px] tabular-nums text-stone-500 dark:text-stone-400">
                                    Estimasi: {formatRupiah(previewPerSession)} / pertemuan
                                </p>
                                {programForm.errors.fee && (
                                    <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                                        {programForm.errors.fee}
                                    </p>
                                )}
                            </div>
                        </div>

                        <div>
                            <label htmlFor="new_program_desc" className={labelClass}>
                                Deskripsi Singkat *
                            </label>
                            <textarea
                                id="new_program_desc"
                                rows={2}
                                required
                                placeholder="Jelaskan materi utama dan target hasil belajar program ini..."
                                value={programForm.data.description}
                                onChange={(e) => programForm.setData('description', e.target.value)}
                                className={fieldClass}
                            />
                            {programForm.errors.description && (
                                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                                    {programForm.errors.description}
                                </p>
                            )}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-stone-700 dark:text-stone-300">
                                <input
                                    type="checkbox"
                                    checked={programForm.data.is_active}
                                    onChange={(e) => programForm.setData('is_active', e.target.checked)}
                                    className="h-4 w-4 rounded border-stone-300 accent-forest-700"
                                />
                                Aktifkan langsung di halaman publik
                            </label>
                            <button
                                type="submit"
                                disabled={programForm.processing}
                                className="cursor-pointer rounded-xl bg-forest-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-forest-800 disabled:opacity-50 dark:bg-forest-600 dark:hover:bg-forest-500"
                            >
                                {programForm.processing ? 'Menyimpan...' : 'Simpan Program'}
                            </button>
                        </div>
                    </form>
                            )}

                            {/* Add Class Card */}
                            {isClassFormOpen && (
                                <form
                                    onSubmit={handleCreateClass}
                                    className="min-w-0 space-y-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-xs sm:p-6 dark:border-stone-800 dark:bg-surface-dark"
                                >
                        <div className="flex items-center justify-between gap-2 border-b border-stone-100 pb-3.5 dark:border-stone-800">
                            <div>
                                <h2 className="text-sm font-bold text-ink dark:text-white">
                                    Tambah Jadwal Kelas Online
                                </h2>
                                <p className="text-xs text-stone-500 dark:text-stone-400">
                                    Slot kelas live yang bisa dipilih pendaftar &amp; ditempati murid
                                </p>
                            </div>
                            <Video className="h-4 w-4 text-forest-700 dark:text-forest-400" />
                        </div>

                        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                            <div>
                                <label htmlFor="new_class_program" className={labelClass}>
                                    Program Induk *
                                </label>
                                <Select
                                    id="new_class_program"
                                    className="mt-1"
                                    value={classForm.data.program_id || ''}
                                    options={programOptions}
                                    disabled={programs.length === 0}
                                    invalid={Boolean(classForm.errors.program_id)}
                                    placeholder={
                                        programs.length === 0 ? 'Buat program terlebih dahulu' : 'Pilih program...'
                                    }
                                    onChange={(programId) => classForm.setData('program_id', programId)}
                                />
                                {classForm.errors.program_id && (
                                    <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                                        {classForm.errors.program_id}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label htmlFor="new_class_name" className={labelClass}>
                                    Nama Kelas *
                                </label>
                                <input
                                    id="new_class_name"
                                    type="text"
                                    required
                                    placeholder="Mis. Kids B – Sore"
                                    value={classForm.data.name}
                                    onChange={(e) => classForm.setData('name', e.target.value)}
                                    className={fieldClass}
                                />
                                {classForm.errors.name && (
                                    <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                                        {classForm.errors.name}
                                    </p>
                                )}
                            </div>

                            <div className="sm:col-span-2 lg:col-span-2">
                                <label htmlFor="new_class_teacher" className={labelClass}>
                                    Akun Guru Pengampu (Portal Guru)
                                </label>
                                <Select
                                    id="new_class_teacher"
                                    className="mt-1"
                                    value={classForm.data.teacher_id}
                                    options={teacherOptions}
                                    invalid={Boolean(classForm.errors.teacher_id)}
                                    onChange={(val) => {
                                        const selected = teachers.find((t) => String(t.id) === val);
                                        classForm.setData((prev) => ({
                                            ...prev,
                                            teacher_id: val,
                                            instructor_name: selected ? selected.name : prev.instructor_name,
                                        }));
                                    }}
                                />
                                {classForm.errors.teacher_id && (
                                    <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                                        {classForm.errors.teacher_id}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label htmlFor="new_class_instructor" className={labelClass}>
                                    Nama Tampilan Pengajar *
                                </label>
                                <input
                                    id="new_class_instructor"
                                    type="text"
                                    required
                                    placeholder="Mis. Miss Nadia"
                                    value={classForm.data.instructor_name}
                                    onChange={(e) => classForm.setData('instructor_name', e.target.value)}
                                    className={fieldClass}
                                />
                                {classForm.errors.instructor_name && (
                                    <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                                        {classForm.errors.instructor_name}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label htmlFor="new_class_capacity" className={labelClass}>
                                    Kuota Murid (1–100) *
                                </label>
                                <input
                                    id="new_class_capacity"
                                    type="number"
                                    min={1}
                                    max={100}
                                    required
                                    value={classForm.data.capacity}
                                    onChange={(e) => classForm.setData('capacity', Number(e.target.value))}
                                    className={fieldClass}
                                />
                                {classForm.errors.capacity && (
                                    <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                                        {classForm.errors.capacity}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label htmlFor="new_class_platform" className={labelClass}>
                                    Platform Meeting *
                                </label>
                                <Select
                                    id="new_class_platform"
                                    className="mt-1"
                                    value={classForm.data.meeting_platform}
                                    options={platformOptions}
                                    invalid={Boolean(classForm.errors.meeting_platform)}
                                    onChange={(platform) => classForm.setData('meeting_platform', platform)}
                                />
                                {classForm.errors.meeting_platform && (
                                    <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                                        {classForm.errors.meeting_platform}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label htmlFor="new_class_room" className={labelClass}>
                                    Passcode / Catatan Ruang
                                </label>
                                <input
                                    id="new_class_room"
                                    type="text"
                                    placeholder="Mis. Passcode: tiara123"
                                    value={classForm.data.room}
                                    onChange={(e) => classForm.setData('room', e.target.value)}
                                    className={fieldClass}
                                />
                                {classForm.errors.room && (
                                    <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                                        {classForm.errors.room}
                                    </p>
                                )}
                            </div>

                            <div className="sm:col-span-2 lg:col-span-4">
                                <label htmlFor="new_class_link" className={labelClass}>
                                    Link Zoom / Google Meet (Opsional)
                                </label>
                                <input
                                    id="new_class_link"
                                    type="url"
                                    placeholder="https://zoom.us/j/... atau https://meet.google.com/..."
                                    value={classForm.data.meeting_link}
                                    onChange={(e) => classForm.setData('meeting_link', e.target.value)}
                                    className={fieldClass}
                                />
                                {classForm.errors.meeting_link && (
                                    <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                                        {classForm.errors.meeting_link}
                                    </p>
                                )}
                            </div>

                            <div className="min-w-0 sm:col-span-2 lg:col-span-4">
                                <span className={labelClass}>Hari &amp; Jam Belajar *</span>
                                <div className="mt-1.5">
                                    <ScheduleGridPicker
                                        scheduleDays={classForm.data.schedule_days}
                                        scheduleTime={classForm.data.schedule_time}
                                        onChange={(days, time) => {
                                            classForm.clearErrors('schedule_days', 'schedule_time');
                                            classForm.setData((prev) => ({
                                                ...prev,
                                                schedule_days: days,
                                                schedule_time: time,
                                            }));
                                        }}
                                        error={classForm.errors.schedule_days || classForm.errors.schedule_time}
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-stone-700 dark:text-stone-300">
                                <input
                                    type="checkbox"
                                    checked={classForm.data.is_active}
                                    onChange={(e) => classForm.setData('is_active', e.target.checked)}
                                    className="h-4 w-4 rounded border-stone-300 accent-forest-700"
                                />
                                Kelas aktif &amp; menerima murid
                            </label>
                            <button
                                type="submit"
                                disabled={classForm.processing || programs.length === 0}
                                className="cursor-pointer rounded-xl bg-ink px-4 py-2 text-sm font-semibold text-white transition hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-stone-100 dark:text-ink dark:hover:bg-white"
                            >
                                {classForm.processing ? 'Menyimpan...' : 'Simpan Kelas'}
                            </button>
                        </div>
                    </form>
                            )}
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Tables */}
                <div className="space-y-8">
                    {/* Programs List */}
                    <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xs dark:border-stone-800 dark:bg-surface-dark">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 px-5 py-4 dark:border-stone-800">
                            <div>
                                <h2 className="text-sm font-bold text-ink dark:text-white">Daftar Program Kursus</h2>
                                <p className="text-xs text-stone-500 dark:text-stone-400">
                                    Total {programs.length} program terdaftar
                                </p>
                            </div>
                        </div>
                        {/* Mobile Card List */}
                        <div className="divide-y divide-stone-100 md:hidden dark:divide-stone-800">
                            {programs.length === 0 ? (
                                <div className="px-4 py-8 text-center text-sm text-stone-500 dark:text-stone-400">
                                    Belum ada program kursus. Tambahkan program pertama melalui tombol Tambah Program di
                                    atas.
                                </div>
                            ) : (
                                programs.map((program) => {
                                    const perSession = Math.round(program.fee / Math.max(1, program.sessions_count));
                                    const classCount = program.course_classes?.length ?? 0;
                                    const regCount = program.registrations_count ?? 0;
                                    return (
                                        <div key={program.id} className="space-y-3 p-4">
                                            <div className="flex items-start justify-between gap-2">
                                                <div className="min-w-0">
                                                    <div className="font-semibold text-ink dark:text-white">
                                                        {program.name}
                                                    </div>
                                                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                                        <span className="rounded-md bg-paper-muted px-2 py-0.5 text-[11px] font-medium text-stone-700 dark:bg-stone-800 dark:text-stone-300">
                                                            {program.level}
                                                        </span>
                                                        <span className="text-[11px] tabular-nums text-stone-500 dark:text-stone-400">
                                                            {program.sessions_count}x sesi
                                                        </span>
                                                    </div>
                                                </div>
                                                <span
                                                    className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                                                        program.is_active
                                                            ? 'border-forest-200 bg-forest-50 text-forest-800 dark:border-forest-800 dark:bg-forest-950/70 dark:text-forest-200'
                                                            : 'border-stone-200 bg-stone-100 text-stone-600 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-400'
                                                    }`}
                                                >
                                                    {program.is_active ? 'Aktif' : 'Nonaktif'}
                                                </span>
                                            </div>
                                            <p className="line-clamp-2 text-xs text-stone-500 dark:text-stone-400">
                                                {program.description}
                                            </p>
                                            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-paper px-3 py-2 text-xs dark:bg-ink-dark">
                                                <div>
                                                    <span className="font-bold tabular-nums text-ink dark:text-white">
                                                        {formatRupiah(program.fee)}
                                                    </span>
                                                    <span className="ml-1.5 text-[11px] tabular-nums text-stone-500 dark:text-stone-400">
                                                        ({formatRupiah(perSession)}/sesi)
                                                    </span>
                                                </div>
                                                <span className="text-[11px] text-stone-500 dark:text-stone-400">
                                                    {classCount} kelas &bull; {regCount} pendaftar
                                                </span>
                                            </div>
                                            <div className="flex items-center justify-end gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => openEditProgram(program)}
                                                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-paper-muted dark:border-stone-700 dark:bg-ink-dark dark:text-stone-200"
                                                >
                                                    <Pencil className="h-3 w-3" />
                                                    Edit
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setDeleteTarget({
                                                            url: `/admin/programs/${program.id}`,
                                                            title: `Hapus program "${program.name}"?`,
                                                            description: `Program ini memiliki ${classCount} jadwal kelas dan ${regCount} data pendaftaran yang akan ikut terhapus permanen. Jika hanya ingin menyembunyikannya, gunakan Edit lalu nonaktifkan statusnya.`,
                                                        })
                                                    }
                                                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400"
                                                >
                                                    <Trash2 className="h-3 w-3" />
                                                    Hapus
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>

                        <div className="hidden overflow-x-auto md:block">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-paper-muted/70 text-[11px] font-semibold uppercase tracking-wider text-stone-500 dark:bg-ink-dark/70 dark:text-stone-400">
                                    <tr>
                                        <th className="px-4 py-3">Program</th>
                                        <th className="px-4 py-3">Level</th>
                                        <th className="px-4 py-3">Pertemuan</th>
                                        <th className="px-4 py-3 text-right">Harga / Sesi</th>
                                        <th className="px-4 py-3 text-right">Biaya Paket</th>
                                        <th className="px-4 py-3">Status</th>
                                        <th className="px-4 py-3 text-right">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                                    {programs.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={7}
                                                className="px-4 py-8 text-center text-sm text-stone-500 dark:text-stone-400"
                                            >
                                                Belum ada program kursus. Tambahkan program pertama melalui formulir di
                                                atas.
                                            </td>
                                        </tr>
                                    ) : (
                                        programs.map((program) => {
                                            const perSession = Math.round(
                                                program.fee / Math.max(1, program.sessions_count),
                                            );
                                            const classCount = program.course_classes?.length ?? 0;
                                            const regCount = program.registrations_count ?? 0;
                                            return (
                                                <tr
                                                    key={program.id}
                                                    className="hover:bg-paper/70 dark:hover:bg-stone-800/30"
                                                >
                                                    <td className="px-4 py-3.5">
                                                        <div className="font-semibold text-ink dark:text-white">
                                                            {program.name}
                                                        </div>
                                                        <div className="line-clamp-1 max-w-md text-xs text-stone-500 dark:text-stone-400">
                                                            {program.description}
                                                        </div>
                                                        <div className="mt-1 text-[11px] text-stone-500 dark:text-stone-400">
                                                            {classCount} kelas &bull; {regCount} pendaftar
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-3.5">
                                                        <span className="rounded-md bg-paper-muted px-2 py-0.5 text-xs font-medium text-stone-700 dark:bg-stone-800 dark:text-stone-300">
                                                            {program.level}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-3.5 text-xs font-medium whitespace-nowrap tabular-nums text-stone-700 dark:text-stone-300">
                                                        {program.sessions_count}x sesi
                                                    </td>
                                                    <td className="px-4 py-3.5 text-right text-xs whitespace-nowrap tabular-nums text-stone-600 dark:text-stone-400">
                                                        {formatRupiah(perSession)}
                                                        {program.fee < program.sessions_count * BASE_SESSION_RATE && (
                                                            <span className="ml-1.5 rounded-md bg-terracotta-50 px-1.5 py-0.5 text-[10px] font-semibold text-terracotta-700 dark:bg-terracotta-700/20 dark:text-terracotta-200">
                                                                Khusus
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-3.5 text-right font-semibold whitespace-nowrap tabular-nums text-ink dark:text-white">
                                                        {formatRupiah(program.fee)}
                                                    </td>
                                                    <td className="px-4 py-3.5 whitespace-nowrap">
                                                        <span
                                                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                                                                program.is_active
                                                                    ? 'border-forest-200 bg-forest-50 text-forest-800 dark:border-forest-800 dark:bg-forest-950/70 dark:text-forest-200'
                                                                    : 'border-stone-200 bg-stone-100 text-stone-600 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-400'
                                                            }`}
                                                        >
                                                            {program.is_active ? 'Aktif' : 'Nonaktif'}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                                                        <div className="inline-flex items-center gap-1.5">
                                                            <button
                                                                type="button"
                                                                onClick={() => openEditProgram(program)}
                                                                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs font-semibold text-stone-700 transition hover:bg-paper-muted dark:border-stone-700 dark:bg-ink-dark dark:text-stone-200 dark:hover:bg-stone-800"
                                                            >
                                                                <Pencil className="h-3 w-3" />
                                                                Edit
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    setDeleteTarget({
                                                                        url: `/admin/programs/${program.id}`,
                                                                        title: `Hapus program "${program.name}"?`,
                                                                        description: `Program ini memiliki ${classCount} jadwal kelas dan ${regCount} data pendaftaran yang akan ikut terhapus permanen. Jika hanya ingin menyembunyikannya, gunakan Edit lalu nonaktifkan statusnya.`,
                                                                    })
                                                                }
                                                                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400 dark:hover:bg-rose-950/60"
                                                            >
                                                                <Trash2 className="h-3 w-3" />
                                                                Hapus
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </section>

                    {/* Class Schedules List */}
                    <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xs dark:border-stone-800 dark:bg-surface-dark">
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 px-5 py-4 dark:border-stone-800">
                            <div>
                                <h2 className="text-sm font-bold text-ink dark:text-white">
                                    Daftar Jadwal Kelas Online
                                </h2>
                                <p className="text-xs text-stone-500 dark:text-stone-400">
                                    Menampilkan {filteredClasses.length} dari {allClasses.length} kelas
                                </p>
                            </div>
                            <Select
                                size="sm"
                                className="w-full sm:w-56"
                                ariaLabel="Filter jadwal berdasarkan program"
                                value={classProgramFilter}
                                options={filterProgramOptions}
                                onChange={(val) => setClassProgramFilter(val)}
                            />
                        </div>
                        {/* Mobile Card List */}
                        <div className="divide-y divide-stone-100 md:hidden dark:divide-stone-800">
                            {filteredClasses.length === 0 ? (
                                <div className="px-4 py-8 text-center text-sm text-stone-500 dark:text-stone-400">
                                    Belum ada jadwal kelas untuk pilihan ini.
                                </div>
                            ) : (
                                filteredClasses.map((cls) => {
                                    const enrolled = cls.enrollments_count ?? 0;
                                    const isFull = enrolled >= cls.capacity;
                                    return (
                                        <div key={cls.id} className="space-y-3 p-4">
                                            <div className="flex items-start justify-between gap-2">
                                                <div className="min-w-0">
                                                    <div className="font-semibold text-ink dark:text-white">
                                                        {cls.name}
                                                    </div>
                                                    <div className="text-xs text-stone-500 dark:text-stone-400">
                                                        {cls.programName}
                                                    </div>
                                                </div>
                                                <span
                                                    className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                                                        cls.is_active
                                                            ? 'border-forest-200 bg-forest-50 text-forest-800 dark:border-forest-800 dark:bg-forest-950/70 dark:text-forest-200'
                                                            : 'border-stone-200 bg-stone-100 text-stone-600 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-400'
                                                    }`}
                                                >
                                                    {cls.is_active ? 'Aktif' : 'Nonaktif'}
                                                </span>
                                            </div>
                                            <div className="space-y-1.5 rounded-xl bg-paper px-3 py-2.5 text-xs dark:bg-ink-dark">
                                                <div className="font-medium text-ink dark:text-stone-200">
                                                    {cls.schedule_days} &bull; {cls.schedule_time}
                                                </div>
                                                <div className="flex flex-wrap items-center justify-between gap-2 text-stone-600 dark:text-stone-400">
                                                    <span>Pengajar: {cls.instructor_name}</span>
                                                    <span
                                                        className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                                                            isFull
                                                                ? 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                                                                : 'bg-white text-stone-700 dark:bg-surface-dark dark:text-stone-300'
                                                        }`}
                                                    >
                                                        <Users className="h-3 w-3" />
                                                        {enrolled}/{cls.capacity}
                                                    </span>
                                                </div>
                                                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                                                    <span className="text-stone-500 dark:text-stone-400">
                                                        {cls.meeting_platform}
                                                        {cls.room ? ` (${cls.room})` : ''}
                                                    </span>
                                                    {cls.meeting_link && (
                                                        <a
                                                            href={cls.meeting_link}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            className="inline-flex items-center gap-1 font-medium text-forest-700 hover:underline dark:text-forest-400"
                                                        >
                                                            <ExternalLink className="h-3 w-3" />
                                                            Buka Link
                                                        </a>
                                                    )}
                                                </div>
                                            </div>
                                            <div className="flex items-center justify-end gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => openEditClass(cls)}
                                                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-paper-muted dark:border-stone-700 dark:bg-ink-dark dark:text-stone-200"
                                                >
                                                    <Pencil className="h-3 w-3" />
                                                    Edit
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setDeleteTarget({
                                                            url: `/admin/classes/${cls.id}`,
                                                            title: `Hapus kelas "${cls.name}"?`,
                                                            description: `Jadwal kelas ${cls.programName} (${cls.schedule_days}) memiliki ${enrolled} murid aktif yang data penempatannya akan ikut terhapus permanen.`,
                                                        })
                                                    }
                                                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400"
                                                >
                                                    <Trash2 className="h-3 w-3" />
                                                    Hapus
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>

                        <div className="hidden overflow-x-auto md:block">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-paper-muted/70 text-[11px] font-semibold uppercase tracking-wider text-stone-500 dark:bg-ink-dark/70 dark:text-stone-400">
                                    <tr>
                                        <th className="px-4 py-3">Kelas &amp; Program</th>
                                        <th className="px-4 py-3">Pengajar</th>
                                        <th className="px-4 py-3">Hari &amp; Jam</th>
                                        <th className="px-4 py-3">Kuota</th>
                                        <th className="px-4 py-3">Platform &amp; Link</th>
                                        <th className="px-4 py-3">Status</th>
                                        <th className="px-4 py-3 text-right">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                                    {filteredClasses.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={7}
                                                className="px-4 py-8 text-center text-sm text-stone-500 dark:text-stone-400"
                                            >
                                                Belum ada jadwal kelas untuk pilihan ini.
                                            </td>
                                        </tr>
                                    ) : (
                                        filteredClasses.map((cls) => {
                                            const enrolled = cls.enrollments_count ?? 0;
                                            const isFull = enrolled >= cls.capacity;
                                            return (
                                                <tr
                                                    key={cls.id}
                                                    className="hover:bg-paper/70 dark:hover:bg-stone-800/30"
                                                >
                                                    <td className="px-4 py-3.5">
                                                        <div className="font-semibold text-ink dark:text-white">
                                                            {cls.name}
                                                        </div>
                                                        <div className="text-xs text-stone-500 dark:text-stone-400">
                                                            {cls.programName}
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-3.5 text-xs font-medium text-stone-700 dark:text-stone-300">
                                                        <div>{cls.instructor_name}</div>
                                                        {cls.teacher ? (
                                                            <span className="mt-0.5 inline-flex items-center gap-1 rounded-md bg-forest-50 px-1.5 py-0.5 text-[10px] font-semibold text-forest-800 dark:bg-forest-950/70 dark:text-forest-300">
                                                                <GraduationCap className="h-3 w-3" />
                                                                {cls.teacher.email}
                                                            </span>
                                                        ) : (
                                                            <span className="text-[10px] text-stone-400">
                                                                Belum tertaut akun Guru
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-3.5 text-xs text-stone-600 dark:text-stone-400">
                                                        <div className="font-medium text-ink dark:text-stone-200">
                                                            {cls.schedule_days}
                                                        </div>
                                                        <div>{cls.schedule_time}</div>
                                                    </td>
                                                    <td className="px-4 py-3.5 whitespace-nowrap">
                                                        <span
                                                            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold tabular-nums ${
                                                                isFull
                                                                    ? 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                                                                    : 'bg-paper-muted text-stone-700 dark:bg-stone-800 dark:text-stone-300'
                                                            }`}
                                                        >
                                                            <Users className="h-3 w-3" />
                                                            {enrolled}/{cls.capacity}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-3.5 text-xs">
                                                        <div className="font-medium text-ink dark:text-stone-200">
                                                            {cls.meeting_platform}
                                                            {cls.room ? ` (${cls.room})` : ''}
                                                        </div>
                                                        {cls.meeting_link ? (
                                                            <a
                                                                href={cls.meeting_link}
                                                                target="_blank"
                                                                rel="noreferrer"
                                                                className="mt-0.5 inline-flex items-center gap-1 font-medium text-forest-700 hover:underline dark:text-forest-400"
                                                            >
                                                                <ExternalLink className="h-3 w-3" />
                                                                Buka Link
                                                            </a>
                                                        ) : (
                                                            <span className="text-stone-400">Link belum diisi</span>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-3.5 whitespace-nowrap">
                                                        <span
                                                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                                                                cls.is_active
                                                                    ? 'border-forest-200 bg-forest-50 text-forest-800 dark:border-forest-800 dark:bg-forest-950/70 dark:text-forest-200'
                                                                    : 'border-stone-200 bg-stone-100 text-stone-600 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-400'
                                                            }`}
                                                        >
                                                            {cls.is_active ? 'Aktif' : 'Nonaktif'}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                                                        <div className="inline-flex items-center gap-1.5">
                                                            <button
                                                                type="button"
                                                                onClick={() => openEditClass(cls)}
                                                                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs font-semibold text-stone-700 transition hover:bg-paper-muted dark:border-stone-700 dark:bg-ink-dark dark:text-stone-200 dark:hover:bg-stone-800"
                                                            >
                                                                <Pencil className="h-3 w-3" />
                                                                Edit
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    setDeleteTarget({
                                                                        url: `/admin/classes/${cls.id}`,
                                                                        title: `Hapus kelas "${cls.name}"?`,
                                                                        description: `Jadwal kelas ${cls.programName} (${cls.schedule_days}) memiliki ${enrolled} murid aktif yang data penempatannya akan ikut terhapus permanen.`,
                                                                    })
                                                                }
                                                                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400 dark:hover:bg-rose-950/60"
                                                            >
                                                                <Trash2 className="h-3 w-3" />
                                                                Hapus
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </section>
                </div>
            </div>

            {/* Edit Program Modal */}
            <AnimatePresence>
                {editingProgram && (
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-label="Edit Program"
                        className="fixed inset-0 z-50 flex items-center justify-center p-4"
                    >
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => {
                                if (!editProgramForm.processing) setEditingProgram(null);
                            }}
                            className="fixed inset-0 bg-stone-950/50 backdrop-blur-[2px]"
                        />
                        <motion.form
                            onSubmit={handleUpdateProgram}
                            initial={{ opacity: 0, scale: 0.96, y: 8 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.96, y: 8 }}
                            transition={{ duration: 0.16 }}
                            className="relative z-10 w-full max-w-lg rounded-2xl border border-stone-200 bg-white p-6 shadow-2xl dark:border-stone-800 dark:bg-surface-dark"
                        >
                            <div className="flex items-center justify-between border-b border-stone-100 pb-3.5 dark:border-stone-800">
                                <h3 className="text-base font-bold text-ink dark:text-white">Edit Program</h3>
                                <button
                                    type="button"
                                    onClick={() => setEditingProgram(null)}
                                    aria-label="Tutup modal edit program"
                                    className="cursor-pointer rounded-lg p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-600 dark:hover:bg-stone-800"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>

                            <div className="mt-4 space-y-3.5">
                                <div className="grid gap-3.5 sm:grid-cols-2">
                                    <div>
                                        <label className={labelClass}>Nama Program *</label>
                                        <input
                                            type="text"
                                            required
                                            value={editProgramForm.data.name}
                                            onChange={(e) => editProgramForm.setData('name', e.target.value)}
                                            className={fieldClass}
                                        />
                                        {editProgramForm.errors.name && (
                                            <p className="mt-1 text-xs text-rose-600">{editProgramForm.errors.name}</p>
                                        )}
                                    </div>
                                    <div>
                                        <label className={labelClass}>Target Level *</label>
                                        <input
                                            type="text"
                                            required
                                            value={editProgramForm.data.level}
                                            onChange={(e) => editProgramForm.setData('level', e.target.value)}
                                            className={fieldClass}
                                        />
                                        {editProgramForm.errors.level && (
                                            <p className="mt-1 text-xs text-rose-600">{editProgramForm.errors.level}</p>
                                        )}
                                    </div>
                                    <div>
                                        <label className={labelClass}>Jumlah Pertemuan *</label>
                                        <NumericFormat
                                            required
                                            thousandSeparator="."
                                            decimalSeparator=","
                                            allowNegative={false}
                                            decimalScale={0}
                                            suffix="x pertemuan"
                                            value={editProgramForm.data.sessions_count}
                                            onValueChange={(v) =>
                                                editProgramForm.setData(
                                                    'sessions_count',
                                                    Math.max(1, Math.round(v.floatValue ?? 1)),
                                                )
                                            }
                                            className={fieldClass}
                                        />
                                        {editProgramForm.errors.sessions_count && (
                                            <p className="mt-1 text-xs text-rose-600">
                                                {editProgramForm.errors.sessions_count}
                                            </p>
                                        )}
                                    </div>
                                    <div>
                                        <label className={labelClass}>Biaya Paket *</label>
                                        <NumericFormat
                                            required
                                            thousandSeparator="."
                                            decimalSeparator=","
                                            allowNegative={false}
                                            decimalScale={0}
                                            prefix="Rp "
                                            value={editProgramForm.data.fee}
                                            onValueChange={(v) =>
                                                editProgramForm.setData('fee', Math.round(v.floatValue ?? 0))
                                            }
                                            className={fieldClass}
                                        />
                                        {editProgramForm.errors.fee && (
                                            <p className="mt-1 text-xs text-rose-600">{editProgramForm.errors.fee}</p>
                                        )}
                                    </div>
                                </div>

                                <div>
                                    <label className={labelClass}>Deskripsi *</label>
                                    <textarea
                                        rows={3}
                                        required
                                        value={editProgramForm.data.description}
                                        onChange={(e) => editProgramForm.setData('description', e.target.value)}
                                        className={fieldClass}
                                    />
                                    {editProgramForm.errors.description && (
                                        <p className="mt-1 text-xs text-rose-600">
                                            {editProgramForm.errors.description}
                                        </p>
                                    )}
                                </div>

                                <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-stone-700 dark:text-stone-300">
                                    <input
                                        type="checkbox"
                                        checked={editProgramForm.data.is_active}
                                        onChange={(e) => editProgramForm.setData('is_active', e.target.checked)}
                                        className="h-4 w-4 rounded border-stone-300 accent-forest-700"
                                    />
                                    Program aktif (ditampilkan di halaman depan &amp; pendaftaran baru)
                                </label>
                            </div>

                            <div className="mt-6 flex justify-end gap-2.5">
                                <button
                                    type="button"
                                    disabled={editProgramForm.processing}
                                    onClick={() => setEditingProgram(null)}
                                    className="cursor-pointer rounded-xl border border-stone-200 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-paper-muted dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={editProgramForm.processing}
                                    className="cursor-pointer rounded-xl bg-forest-700 px-4 py-2 text-sm font-semibold text-white hover:bg-forest-800 disabled:opacity-50 dark:bg-forest-600"
                                >
                                    {editProgramForm.processing ? 'Menyimpan...' : 'Simpan Perubahan'}
                                </button>
                            </div>
                        </motion.form>
                    </div>
                )}
            </AnimatePresence>

            {/* Edit Class Modal */}
            <AnimatePresence>
                {editingClass && (
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-label="Edit Jadwal Kelas"
                        className="fixed inset-0 z-50 flex items-center justify-center p-4"
                    >
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => {
                                if (!editClassForm.processing) setEditingClass(null);
                            }}
                            className="fixed inset-0 bg-stone-950/50 backdrop-blur-[2px]"
                        />
                        <motion.form
                            onSubmit={handleUpdateClass}
                            initial={{ opacity: 0, scale: 0.96, y: 8 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.96, y: 8 }}
                            transition={{ duration: 0.16 }}
                            className="relative z-10 max-h-[90vh] w-full max-w-5xl overflow-y-auto rounded-2xl border border-stone-200 bg-white p-5 shadow-2xl sm:p-6 dark:border-stone-800 dark:bg-surface-dark"
                        >
                            <div className="flex items-center justify-between border-b border-stone-100 pb-3.5 dark:border-stone-800">
                                <h3 className="text-base font-bold text-ink dark:text-white">Edit Jadwal Kelas</h3>
                                <button
                                    type="button"
                                    onClick={() => setEditingClass(null)}
                                    aria-label="Tutup modal edit kelas"
                                    className="cursor-pointer rounded-lg p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-600 dark:hover:bg-stone-800"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>

                            <div className="mt-4 grid gap-3.5 sm:grid-cols-2">
                                <div>
                                    <label className={labelClass}>Program Induk *</label>
                                    <Select
                                        className="mt-1"
                                        value={editClassForm.data.program_id}
                                        options={programOptions}
                                        onChange={(pid) => editClassForm.setData('program_id', pid)}
                                    />
                                    {editClassForm.errors.program_id && (
                                        <p className="mt-1 text-xs text-rose-600">{editClassForm.errors.program_id}</p>
                                    )}
                                </div>
                                <div>
                                    <label className={labelClass}>Nama Kelas *</label>
                                    <input
                                        type="text"
                                        required
                                        value={editClassForm.data.name}
                                        onChange={(e) => editClassForm.setData('name', e.target.value)}
                                        className={fieldClass}
                                    />
                                    {editClassForm.errors.name && (
                                        <p className="mt-1 text-xs text-rose-600">{editClassForm.errors.name}</p>
                                    )}
                                </div>
                                <div className="sm:col-span-2">
                                    <label className={labelClass}>Akun Guru Pengampu</label>
                                    <Select
                                        className="mt-1"
                                        value={editClassForm.data.teacher_id}
                                        options={teacherOptions}
                                        onChange={(val) => {
                                            const selected = teachers.find((t) => String(t.id) === val);
                                            editClassForm.setData((prev) => ({
                                                ...prev,
                                                teacher_id: val,
                                                instructor_name: selected ? selected.name : prev.instructor_name,
                                            }));
                                        }}
                                    />
                                    {editClassForm.errors.teacher_id && (
                                        <p className="mt-1 text-xs text-rose-600">{editClassForm.errors.teacher_id}</p>
                                    )}
                                </div>
                                <div>
                                    <label className={labelClass}>Nama Tampilan Pengajar *</label>
                                    <input
                                        type="text"
                                        required
                                        value={editClassForm.data.instructor_name}
                                        onChange={(e) => editClassForm.setData('instructor_name', e.target.value)}
                                        className={fieldClass}
                                    />
                                    {editClassForm.errors.instructor_name && (
                                        <p className="mt-1 text-xs text-rose-600">
                                            {editClassForm.errors.instructor_name}
                                        </p>
                                    )}
                                </div>
                                <div>
                                    <label className={labelClass}>Kuota Murid *</label>
                                    <input
                                        type="number"
                                        min={1}
                                        max={100}
                                        required
                                        value={editClassForm.data.capacity}
                                        onChange={(e) => editClassForm.setData('capacity', Number(e.target.value))}
                                        className={fieldClass}
                                    />
                                    {editClassForm.errors.capacity && (
                                        <p className="mt-1 text-xs text-rose-600">{editClassForm.errors.capacity}</p>
                                    )}
                                </div>
                                <div className="min-w-0 sm:col-span-2">
                                    <span className={labelClass}>Hari &amp; Jam Belajar *</span>
                                    <div className="mt-1.5">
                                        <ScheduleGridPicker
                                            scheduleDays={editClassForm.data.schedule_days}
                                            scheduleTime={editClassForm.data.schedule_time}
                                            onChange={(days, time) => {
                                                editClassForm.clearErrors('schedule_days', 'schedule_time');
                                                editClassForm.setData((prev) => ({
                                                    ...prev,
                                                    schedule_days: days,
                                                    schedule_time: time,
                                                }));
                                            }}
                                            error={
                                                editClassForm.errors.schedule_days || editClassForm.errors.schedule_time
                                            }
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className={labelClass}>Platform Meeting *</label>
                                    <Select
                                        className="mt-1"
                                        value={editClassForm.data.meeting_platform}
                                        options={platformOptions}
                                        onChange={(p) => editClassForm.setData('meeting_platform', p)}
                                    />
                                </div>
                                <div>
                                    <label className={labelClass}>Passcode / Catatan Ruang</label>
                                    <input
                                        type="text"
                                        value={editClassForm.data.room}
                                        onChange={(e) => editClassForm.setData('room', e.target.value)}
                                        className={fieldClass}
                                    />
                                </div>
                                <div className="sm:col-span-2">
                                    <label className={labelClass}>Link Zoom / Google Meet</label>
                                    <input
                                        type="url"
                                        placeholder="https://..."
                                        value={editClassForm.data.meeting_link}
                                        onChange={(e) => editClassForm.setData('meeting_link', e.target.value)}
                                        className={fieldClass}
                                    />
                                    {editClassForm.errors.meeting_link && (
                                        <p className="mt-1 text-xs text-rose-600">
                                            {editClassForm.errors.meeting_link}
                                        </p>
                                    )}
                                </div>
                                <div className="sm:col-span-2">
                                    <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-stone-700 dark:text-stone-300">
                                        <input
                                            type="checkbox"
                                            checked={editClassForm.data.is_active}
                                            onChange={(e) => editClassForm.setData('is_active', e.target.checked)}
                                            className="h-4 w-4 rounded border-stone-300 accent-forest-700"
                                        />
                                        Kelas aktif &amp; ditampilkan pada formulir pendaftaran
                                    </label>
                                </div>
                            </div>

                            <div className="mt-6 flex justify-end gap-2.5">
                                <button
                                    type="button"
                                    disabled={editClassForm.processing}
                                    onClick={() => setEditingClass(null)}
                                    className="cursor-pointer rounded-xl border border-stone-200 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-paper-muted dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={editClassForm.processing}
                                    className="cursor-pointer rounded-xl bg-forest-700 px-4 py-2 text-sm font-semibold text-white hover:bg-forest-800 disabled:opacity-50 dark:bg-forest-600"
                                >
                                    {editClassForm.processing ? 'Menyimpan...' : 'Simpan Perubahan'}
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
                confirmLabel="Ya, Hapus Permanen"
                processingLabel="Menghapus..."
                processing={deleting}
                onConfirm={handleConfirmDelete}
                onCancel={() => setDeleteTarget(null)}
            />
        </AppLayout>
    );
}
