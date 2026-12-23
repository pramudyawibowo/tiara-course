import { Link, useForm, usePage } from '@inertiajs/react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Award, BookOpen, Calendar, GraduationCap, ShieldCheck, Video } from 'lucide-react';
import { useMemo } from 'react';
import AppLayout from '../../components/AppLayout';
import Select from '../../components/Select';
import type { SelectOption } from '../../components/Select';
import WhatsappPhoneInput from '../../components/WhatsappPhoneInput';
import { validateWhatsappPhone } from '../../lib/whatsapp';
import type { Program, SharedPageProps } from '../../types/course';
import { formatRupiah } from '../../types/course';

interface CreateRegistrationProps {
    programs: Program[];
    selectedProgramId?: number;
    selectedClassId?: number;
    recommendedLevel?: string;
    placementScore?: number | null;
}

const inputClass =
    'mt-1.5 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-stone-400 transition focus:border-forest-600 focus:ring-2 focus:ring-forest-600/15 focus:outline-none dark:border-stone-700 dark:bg-ink-dark dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:border-forest-400 dark:focus:ring-forest-400/20';
const labelClass = 'block text-xs font-semibold text-stone-700 dark:text-stone-300';

const englishLevelOptions: SelectOption<string>[] = [
    {
        value: 'Beginner',
        label: 'Beginner (Pemula)',
        description: 'Baru mulai belajar kosakata dasar dan kalimat sederhana.',
    },
    {
        value: 'Elementary',
        label: 'Elementary (Dasar)',
        description: 'Sudah memahami percakapan singkat sehari-hari.',
    },
    {
        value: 'Intermediate',
        label: 'Intermediate (Menengah)',
        description: 'Mampu berkomunikasi cukup lancar dan ingin memperdalam struktur.',
    },
    {
        value: 'Advanced',
        label: 'Advanced (Lanjutan)',
        description: 'Fokus kelancaran akademik, presentasi, atau persiapan TOEFL/IELTS.',
    },
];

export default function CreateRegistration({
    programs,
    selectedProgramId = 0,
    selectedClassId = 0,
    recommendedLevel = '',
    placementScore = null,
}: CreateRegistrationProps) {
    const page = usePage<SharedPageProps>();
    const currentUser = page.props.auth?.user ?? null;

    const initialProgramId = useMemo(() => {
        if (selectedProgramId > 0 && programs.some((p) => p.id === selectedProgramId)) {
            return selectedProgramId;
        }
        return programs[0]?.id ?? 0;
    }, [programs, selectedProgramId]);

    const initialClassId = useMemo(() => {
        if (selectedClassId <= 0) return '';
        const prog = programs.find((p) => p.id === initialProgramId);
        if (prog?.course_classes?.some((cls) => cls.id === selectedClassId && cls.is_active)) {
            return String(selectedClassId);
        }
        return '';
    }, [programs, initialProgramId, selectedClassId]);

    const form = useForm({
        program_id: initialProgramId,
        course_class_id: initialClassId,
        student_name: '',
        student_email: '',
        student_phone: '',
        student_birth_date: '',
        school_or_occupation: '',
        english_level: recommendedLevel || 'Beginner',
        placement_score: placementScore,
        notes: '',
        has_guardian: currentUser?.role === 'guardian',
        guardian_name: currentUser?.role === 'guardian' ? currentUser.name : '',
        guardian_email: currentUser?.role === 'guardian' ? currentUser.email : '',
        guardian_phone: currentUser?.role === 'guardian' ? (currentUser.phone ?? '') : '',
    });

    const selectedProgram = programs.find((p) => p.id === Number(form.data.program_id));
    const availableClasses = (selectedProgram?.course_classes ?? []).filter((cls) => cls.is_active);
    const selectedClass = availableClasses.find((cls) => String(cls.id) === String(form.data.course_class_id));

    const programOptions = useMemo<SelectOption<number>[]>(
        () =>
            programs.map((p) => ({
                value: p.id,
                label: p.name,
                description: `${p.level} — ${p.description}`,
                badge: `${p.sessions_count}x • ${formatRupiah(p.fee)}`,
                icon: <BookOpen className="h-4 w-4" />,
            })),
        [programs],
    );

    const classOptions = useMemo<SelectOption<string>[]>(() => {
        const list: SelectOption<string>[] = [
            {
                value: '',
                label: 'Biarkan Admin memilihkan jadwal',
                description: 'Admin akan merekomendasikan kelas terbaik sesuai level dan usia murid.',
                icon: <Calendar className="h-4 w-4" />,
            },
        ];
        for (const cls of availableClasses) {
            list.push({
                value: String(cls.id),
                label: cls.name,
                description: `${cls.schedule_days} • ${cls.schedule_time} • Pengajar: ${cls.instructor_name}`,
                badge: cls.meeting_platform,
                icon: <Video className="h-4 w-4" />,
            });
        }
        return list;
    }, [availableClasses]);

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        const studentPhoneErr = validateWhatsappPhone(form.data.student_phone, !form.data.has_guardian);
        const guardianPhoneErr = form.data.has_guardian
            ? validateWhatsappPhone(form.data.guardian_phone, true)
            : null;

        if (studentPhoneErr || guardianPhoneErr) {
            if (studentPhoneErr) form.setError('student_phone', studentPhoneErr);
            if (guardianPhoneErr) form.setError('guardian_phone', guardianPhoneErr);
            return;
        }

        form.transform((data) => ({
            ...data,
            program_id: Number(data.program_id),
            course_class_id: data.course_class_id ? Number(data.course_class_id) : null,
            student_phone: data.student_phone.trim() || null,
            student_birth_date: data.student_birth_date.trim() || null,
            school_or_occupation: data.school_or_occupation.trim() || null,
            notes: data.notes.trim() || null,
            guardian_name: data.has_guardian ? data.guardian_name.trim() : null,
            guardian_email: data.has_guardian ? data.guardian_email.trim() : null,
            guardian_phone: data.has_guardian ? data.guardian_phone.trim() : null,
        }));
        form.post('/register');
    }

    if (programs.length === 0) {
        return (
            <AppLayout title="Daftar Les Bahasa Inggris Online">
                <div className="mx-auto max-w-xl rounded-2xl border border-stone-200 bg-white p-8 text-center dark:border-stone-800 dark:bg-surface-dark">
                    <h1 className="text-xl font-bold tracking-tight text-ink dark:text-white">
                        Pendaftaran Belum Dibuka
                    </h1>
                    <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">
                        Saat ini belum ada program kursus aktif yang tersedia untuk pendaftaran online.
                    </p>
                    <Link
                        href="/"
                        className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-forest-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-forest-800"
                    >
                        Kembali ke Beranda
                    </Link>
                </div>
            </AppLayout>
        );
    }

    const perSessionFee = selectedProgram
        ? Math.round(selectedProgram.fee / Math.max(1, selectedProgram.sessions_count))
        : 0;

    return (
        <AppLayout title="Daftar Les Bahasa Inggris Online">
            <div className="grid gap-6 lg:grid-cols-12">
                <div className="lg:col-span-8">
                    <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs sm:p-8 dark:border-stone-800 dark:bg-surface-dark">
                        <div className="border-b border-stone-100 pb-5 dark:border-stone-800">
                            <span className="text-xs font-semibold uppercase tracking-widest text-forest-700 dark:text-forest-400">
                                Pendaftaran Murid Baru
                            </span>
                            <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-ink sm:text-3xl dark:text-white">
                                Formulir Pendaftaran Les
                            </h1>
                            <p className="mt-1.5 text-sm text-stone-600 dark:text-stone-400">
                                Lengkapi data calon murid di bawah ini. Data wali murid bersifat opsional (disarankan
                                untuk murid usia sekolah agar orang tua dapat memantau jadwal dan tagihan).
                            </p>
                            {placementScore !== null && placementScore !== undefined ? (
                                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-forest-200 bg-forest-50/70 px-4 py-3 text-xs text-forest-900 dark:border-forest-800 dark:bg-forest-950/60 dark:text-forest-100">
                                    <div className="flex items-center gap-2">
                                        <Award className="h-4 w-4 shrink-0 text-forest-700 dark:text-forest-400" />
                                        <span>
                                            Hasil Placement Test tersimpan:{' '}
                                            <strong className="tabular-nums">Skor {placementScore}/100</strong> •
                                            Rekomendasi level{' '}
                                            <strong>{recommendedLevel || form.data.english_level}</strong>
                                        </span>
                                    </div>
                                    <Link
                                        href="/placement-test"
                                        className="font-semibold text-forest-700 hover:underline dark:text-forest-300"
                                    >
                                        Ulangi Tes
                                    </Link>
                                </div>
                            ) : (
                                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-200 bg-paper px-4 py-3 text-xs text-stone-600 dark:border-stone-800 dark:bg-ink-dark dark:text-stone-400">
                                    <span>Belum yakin level bahasa Inggris Anda saat ini?</span>
                                    <Link
                                        href="/placement-test"
                                        className="inline-flex items-center gap-1 font-semibold text-forest-700 hover:underline dark:text-forest-300"
                                    >
                                        Ikuti Placement Test Gratis (±3 menit)
                                        <ArrowRight className="h-3.5 w-3.5" />
                                    </Link>
                                </div>
                            )}
                        </div>

                        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
                            <div>
                                <h2 className="text-sm font-bold text-ink dark:text-white">
                                    1. Program &amp; Jadwal Pilihan
                                </h2>
                                <div className="mt-3.5 grid gap-4 sm:grid-cols-2">
                                    <div>
                                        <label htmlFor="program_id" className={labelClass}>
                                            Pilih Program *
                                        </label>
                                        <Select
                                            id="program_id"
                                            className="mt-1.5"
                                            value={form.data.program_id}
                                            options={programOptions}
                                            invalid={Boolean(form.errors.program_id)}
                                            placeholder="Pilih program belajar..."
                                            onChange={(nextProgramId) => {
                                                form.setData((prev) => ({
                                                    ...prev,
                                                    program_id: nextProgramId,
                                                    course_class_id: '',
                                                }));
                                            }}
                                        />
                                        {form.errors.program_id && (
                                            <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">
                                                {form.errors.program_id}
                                            </p>
                                        )}
                                    </div>

                                    <div>
                                        <label htmlFor="course_class_id" className={labelClass}>
                                            Preferensi Jadwal Kelas
                                        </label>
                                        <Select
                                            id="course_class_id"
                                            className="mt-1.5"
                                            value={form.data.course_class_id}
                                            options={classOptions}
                                            invalid={Boolean(form.errors.course_class_id)}
                                            placeholder="Pilih jadwal kelas..."
                                            onChange={(val) => form.setData('course_class_id', val)}
                                        />
                                        {availableClasses.length === 0 && (
                                            <p className="mt-1.5 text-[11px] text-stone-500 dark:text-stone-400">
                                                Program ini belum memiliki jadwal tetap; Admin akan menjadwalkan untuk
                                                Anda.
                                            </p>
                                        )}
                                        {form.errors.course_class_id && (
                                            <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">
                                                {form.errors.course_class_id}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </div>

                            <div className="border-t border-stone-100 pt-6 dark:border-stone-800">
                                <h2 className="text-sm font-bold text-ink dark:text-white">2. Data Calon Murid</h2>
                                <div className="mt-3.5 grid gap-4 sm:grid-cols-2">
                                    <div>
                                        <label htmlFor="student_name" className={labelClass}>
                                            Nama Lengkap Murid *
                                        </label>
                                        <input
                                            id="student_name"
                                            type="text"
                                            required
                                            value={form.data.student_name}
                                            onChange={(e) => form.setData('student_name', e.target.value)}
                                            placeholder="Contoh: Alya Putri"
                                            className={inputClass}
                                        />
                                        {form.errors.student_name && (
                                            <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                                                {form.errors.student_name}
                                            </p>
                                        )}
                                    </div>

                                    <div>
                                        <label htmlFor="student_email" className={labelClass}>
                                            Email Murid *
                                        </label>
                                        <input
                                            id="student_email"
                                            type="email"
                                            required
                                            value={form.data.student_email}
                                            onChange={(e) => form.setData('student_email', e.target.value)}
                                            placeholder="nama@email.com"
                                            className={inputClass}
                                        />
                                        <p className="mt-1 text-[11px] text-stone-500 dark:text-stone-400">
                                            Digunakan untuk masuk ke Portal Murid setelah disetujui.
                                        </p>
                                        {form.errors.student_email && (
                                            <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                                                {form.errors.student_email}
                                            </p>
                                        )}
                                    </div>

                                    <div>
                                        <label htmlFor="student_phone" className={labelClass}>
                                            {form.data.has_guardian
                                                ? 'No. WhatsApp Murid (Opsional — sudah ada Wali)'
                                                : 'No. WhatsApp Murid *'}
                                        </label>
                                        <WhatsappPhoneInput
                                            id="student_phone"
                                            required={!form.data.has_guardian}
                                            value={form.data.student_phone}
                                            onChange={(val) => {
                                                form.clearErrors('student_phone');
                                                form.setData('student_phone', val);
                                            }}
                                            placeholder="0812-3456-7890"
                                            className={inputClass}
                                            serverError={form.errors.student_phone}
                                            helperText={
                                                form.data.has_guardian
                                                    ? 'Boleh dikosongkan jika murid belum punya HP/WhatsApp; seluruh notifikasi dikirim ke WA Wali.'
                                                    : 'Wajib aktif di WhatsApp untuk notifikasi jadwal, tagihan, dan bot otomatis Tiara Course.'
                                            }
                                        />
                                    </div>

                                    <div>
                                        <label htmlFor="student_birth_date" className={labelClass}>
                                            Tanggal Lahir (Opsional)
                                        </label>
                                        <input
                                            id="student_birth_date"
                                            type="date"
                                            value={form.data.student_birth_date}
                                            onChange={(e) => form.setData('student_birth_date', e.target.value)}
                                            className={inputClass}
                                        />
                                        {form.errors.student_birth_date && (
                                            <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                                                {form.errors.student_birth_date}
                                            </p>
                                        )}
                                    </div>

                                    <div>
                                        <label htmlFor="school_or_occupation" className={labelClass}>
                                            Sekolah / Pekerjaan (Opsional)
                                        </label>
                                        <input
                                            id="school_or_occupation"
                                            type="text"
                                            value={form.data.school_or_occupation}
                                            onChange={(e) => form.setData('school_or_occupation', e.target.value)}
                                            placeholder="Contoh: SMPN 1 / Mahasiswa"
                                            className={inputClass}
                                        />
                                        {form.errors.school_or_occupation && (
                                            <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                                                {form.errors.school_or_occupation}
                                            </p>
                                        )}
                                    </div>

                                    <div>
                                        <label htmlFor="english_level" className={labelClass}>
                                            Perkiraan Level Bahasa Inggris *
                                        </label>
                                        <Select
                                            id="english_level"
                                            className="mt-1.5"
                                            value={form.data.english_level}
                                            options={englishLevelOptions}
                                            invalid={Boolean(form.errors.english_level)}
                                            onChange={(val) => form.setData('english_level', val)}
                                        />
                                        {form.errors.english_level && (
                                            <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                                                {form.errors.english_level}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                <div className="mt-4">
                                    <label htmlFor="notes" className={labelClass}>
                                        Catatan Tambahan (Opsional)
                                    </label>
                                    <textarea
                                        id="notes"
                                        rows={2}
                                        value={form.data.notes}
                                        onChange={(e) => form.setData('notes', e.target.value)}
                                        placeholder="Target belajar, kendala jadwal, atau permintaan khusus..."
                                        className={inputClass}
                                    />
                                    {form.errors.notes && (
                                        <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                                            {form.errors.notes}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className="border-t border-stone-100 pt-6 dark:border-stone-800">
                                <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-stone-200 bg-paper px-4 py-3 text-sm font-medium text-ink transition hover:border-stone-300 dark:border-stone-800 dark:bg-ink-dark dark:text-stone-200">
                                    <input
                                        type="checkbox"
                                        checked={form.data.has_guardian}
                                        onChange={(e) => form.setData('has_guardian', e.target.checked)}
                                        className="mt-0.5 h-4 w-4 rounded border-stone-300 accent-forest-700"
                                    />
                                    <span>
                                        <span className="block font-semibold">Sertakan Data Wali Murid (Opsional)</span>
                                        <span className="mt-0.5 block text-xs font-normal text-stone-500 dark:text-stone-400">
                                            Orang tua/wali akan mendapatkan akun sendiri untuk memantau jadwal dan
                                            pembayaran.
                                        </span>
                                    </span>
                                </label>

                                <AnimatePresence initial={false}>
                                    {form.data.has_guardian && (
                                        <motion.div
                                            initial={{ opacity: 0, height: 0 }}
                                            animate={{ opacity: 1, height: 'auto' }}
                                            exit={{ opacity: 0, height: 0 }}
                                            transition={{ duration: 0.18 }}
                                            className="overflow-hidden"
                                        >
                                            <div className="mt-4 grid gap-4 rounded-xl border border-stone-200 bg-paper-muted/50 p-4 sm:grid-cols-3 dark:border-stone-800 dark:bg-ink-dark/70">
                                                <div>
                                                    <label htmlFor="guardian_name" className={labelClass}>
                                                        Nama Wali *
                                                    </label>
                                                    <input
                                                        id="guardian_name"
                                                        type="text"
                                                        required={form.data.has_guardian}
                                                        value={form.data.guardian_name}
                                                        onChange={(e) => form.setData('guardian_name', e.target.value)}
                                                        placeholder="Ibu / Bapak..."
                                                        className={inputClass}
                                                    />
                                                    {form.errors.guardian_name && (
                                                        <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                                                            {form.errors.guardian_name}
                                                        </p>
                                                    )}
                                                </div>
                                                <div>
                                                    <label htmlFor="guardian_email" className={labelClass}>
                                                        Email Wali *
                                                    </label>
                                                    <input
                                                        id="guardian_email"
                                                        type="email"
                                                        required={form.data.has_guardian}
                                                        value={form.data.guardian_email}
                                                        onChange={(e) => form.setData('guardian_email', e.target.value)}
                                                        placeholder="wali@email.com"
                                                        className={inputClass}
                                                    />
                                                    {form.errors.guardian_email && (
                                                        <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                                                            {form.errors.guardian_email}
                                                        </p>
                                                    )}
                                                </div>
                                                <div>
                                                    <label htmlFor="guardian_phone" className={labelClass}>
                                                        No. WhatsApp Wali *
                                                    </label>
                                                    <WhatsappPhoneInput
                                                        id="guardian_phone"
                                                        required={form.data.has_guardian}
                                                        value={form.data.guardian_phone}
                                                        onChange={(val) => {
                                                            form.clearErrors('guardian_phone');
                                                            form.setData('guardian_phone', val);
                                                        }}
                                                        placeholder="0812-3456-7890"
                                                        className={inputClass}
                                                        serverError={form.errors.guardian_phone}
                                                        helperText="Wajib aktif di WhatsApp untuk notifikasi kelas, nilai, & tagihan."
                                                    />
                                                </div>
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-5 dark:border-stone-800">
                                <p className="text-xs text-stone-500 dark:text-stone-400">
                                    Kolom bertanda <span className="font-semibold text-ink dark:text-stone-200">*</span>{' '}
                                    wajib diisi.
                                </p>
                                <button
                                    type="submit"
                                    disabled={form.processing}
                                    className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-forest-700 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-forest-800 disabled:opacity-50 dark:bg-forest-600 dark:hover:bg-forest-500"
                                >
                                    <span>{form.processing ? 'Mengirim...' : 'Kirim Pendaftaran'}</span>
                                    <ArrowRight className="h-4 w-4" />
                                </button>
                            </div>
                        </form>
                    </div>
                </div>

                {/* Live Summary Sidebar */}
                <aside className="space-y-4 lg:col-span-4">
                    {selectedProgram && (
                        <div className="sticky top-8 rounded-2xl border border-stone-200 bg-white p-6 shadow-xs dark:border-stone-800 dark:bg-surface-dark">
                            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-forest-700 dark:text-forest-400">
                                <GraduationCap className="h-4 w-4" />
                                Ringkasan Pilihan
                            </div>

                            <h2 className="mt-3 text-base font-bold text-ink dark:text-white">
                                {selectedProgram.name}
                            </h2>
                            <p className="mt-1 text-xs font-medium text-stone-500 dark:text-stone-400">
                                {selectedProgram.level}
                            </p>
                            <p className="mt-2.5 text-xs leading-relaxed text-stone-600 dark:text-stone-400">
                                {selectedProgram.description}
                            </p>

                            <dl className="mt-5 space-y-2.5 border-t border-stone-100 pt-4 text-xs dark:border-stone-800">
                                <div className="flex items-center justify-between gap-2">
                                    <dt className="text-stone-500 dark:text-stone-400">Jumlah Pertemuan</dt>
                                    <dd className="font-semibold tabular-nums text-ink dark:text-stone-100">
                                        {selectedProgram.sessions_count}x sesi
                                    </dd>
                                </div>
                                <div className="flex items-center justify-between gap-2">
                                    <dt className="text-stone-500 dark:text-stone-400">Estimasi / Pertemuan</dt>
                                    <dd className="font-semibold tabular-nums text-ink dark:text-stone-100">
                                        {formatRupiah(perSessionFee)}
                                    </dd>
                                </div>
                                <div className="flex items-center justify-between gap-2">
                                    <dt className="text-stone-500 dark:text-stone-400">Preferensi Kelas</dt>
                                    <dd className="text-right font-semibold text-ink dark:text-stone-100">
                                        {selectedClass ? selectedClass.name : 'Dipilihkan Admin'}
                                    </dd>
                                </div>
                                {selectedClass && (
                                    <div className="rounded-lg bg-paper p-2.5 text-[11px] text-stone-600 dark:bg-ink-dark dark:text-stone-400">
                                        <div>
                                            {selectedClass.schedule_days} • {selectedClass.schedule_time}
                                        </div>
                                        <div className="mt-0.5">
                                            Pengajar: {selectedClass.instructor_name} ({selectedClass.meeting_platform})
                                        </div>
                                    </div>
                                )}
                                <div className="flex items-baseline justify-between gap-2 border-t border-stone-100 pt-3 dark:border-stone-800">
                                    <dt className="font-semibold text-ink dark:text-stone-200">Total Biaya Paket</dt>
                                    <dd className="text-xl font-bold tracking-tight tabular-nums text-forest-700 dark:text-forest-300">
                                        {formatRupiah(selectedProgram.fee)}
                                    </dd>
                                </div>
                            </dl>

                            <div className="mt-5 flex items-start gap-2.5 rounded-xl bg-paper-muted/70 p-3 text-xs text-stone-600 dark:bg-ink-dark dark:text-stone-400">
                                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-forest-700 dark:text-forest-400" />
                                <span>
                                    Tidak perlu membayar sekarang. Tagihan resmi terbit setelah Admin menyetujui dan
                                    menempatkan kelas Anda.
                                </span>
                            </div>
                        </div>
                    )}
                </aside>
            </div>
        </AppLayout>
    );
}
