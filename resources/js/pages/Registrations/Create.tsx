import { useForm, usePage } from '@inertiajs/react';
import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import AppLayout from '../../components/AppLayout';
import type { Program, SharedPageProps } from '../../types/course';
import { formatRupiah } from '../../types/course';

interface CreateRegistrationProps {
    programs: Program[];
}

const inputClass =
    'mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white';
const labelClass = 'block text-sm font-medium text-slate-700 dark:text-slate-300';

export default function CreateRegistration({ programs }: CreateRegistrationProps) {
    const page = usePage<SharedPageProps>();
    const currentUser = page.props.auth?.user ?? null;
    const initialProgramId = programs[0]?.id ?? 0;

    const [hasGuardian, setHasGuardian] = useState(currentUser?.role === 'guardian');

    const form = useForm({
        program_id: initialProgramId,
        course_class_id: '',
        student_name: '',
        student_email: '',
        student_phone: '',
        student_birth_date: '',
        school_or_occupation: '',
        english_level: 'Beginner',
        notes: '',
        has_guardian: currentUser?.role === 'guardian',
        guardian_name: currentUser?.role === 'guardian' ? currentUser.name : '',
        guardian_email: currentUser?.role === 'guardian' ? currentUser.email : '',
        guardian_phone: currentUser?.role === 'guardian' ? (currentUser.phone ?? '') : '',
    });

    const selectedProgram = programs.find((p) => p.id === Number(form.data.program_id));
    const availableClasses = selectedProgram?.course_classes ?? [];

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        form.transform((data) => ({
            ...data,
            program_id: Number(data.program_id),
            course_class_id: data.course_class_id ? Number(data.course_class_id) : null,
            has_guardian: hasGuardian,
        }));
        form.post('/register');
    }

    return (
        <AppLayout title="Formulir Pendaftaran">
            <div className="mx-auto max-w-3xl">
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8 dark:border-slate-800 dark:bg-slate-900">
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                        Pendaftaran Les Bahasa Inggris
                    </h1>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                        Lengkapi data calon murid di bawah ini. Data wali murid bersifat opsional (disarankan untuk
                        murid usia sekolah).
                    </p>

                    <form onSubmit={handleSubmit} className="mt-6 space-y-6">
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                                <label htmlFor="program_id" className={labelClass}>
                                    Pilih Program *
                                </label>
                                <select
                                    id="program_id"
                                    value={form.data.program_id}
                                    onChange={(e) => {
                                        form.setData('program_id', Number(e.target.value));
                                        form.setData('course_class_id', '');
                                    }}
                                    className={inputClass}
                                >
                                    {programs.map((p) => (
                                        <option key={p.id} value={p.id}>
                                            {p.name} — {p.sessions_count}x pertemuan ({formatRupiah(p.fee)})
                                        </option>
                                    ))}
                                </select>
                                {form.errors.program_id && (
                                    <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                                        {form.errors.program_id}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label htmlFor="course_class_id" className={labelClass}>
                                    Preferensi Jadwal Kelas
                                </label>
                                <select
                                    id="course_class_id"
                                    value={form.data.course_class_id}
                                    onChange={(e) => form.setData('course_class_id', e.target.value)}
                                    className={inputClass}
                                >
                                    <option value="">Biarkan Admin memilihkan</option>
                                    {availableClasses.map((cls) => (
                                        <option key={cls.id} value={cls.id}>
                                            {cls.name} — {cls.schedule_days} ({cls.schedule_time})
                                        </option>
                                    ))}
                                </select>
                                {form.errors.course_class_id && (
                                    <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                                        {form.errors.course_class_id}
                                    </p>
                                )}
                            </div>
                        </div>

                        <div className="border-t border-slate-100 pt-6 dark:border-slate-800">
                            <h2 className="text-base font-semibold text-slate-900 dark:text-white">Data Calon Murid</h2>
                            <div className="mt-4 grid gap-4 sm:grid-cols-2">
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
                                        className={inputClass}
                                    />
                                    {form.errors.student_email && (
                                        <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                                            {form.errors.student_email}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label htmlFor="student_phone" className={labelClass}>
                                        No. WhatsApp / HP *
                                    </label>
                                    <input
                                        id="student_phone"
                                        type="text"
                                        required
                                        value={form.data.student_phone}
                                        onChange={(e) => form.setData('student_phone', e.target.value)}
                                        placeholder="0812..."
                                        className={inputClass}
                                    />
                                    {form.errors.student_phone && (
                                        <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                                            {form.errors.student_phone}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label htmlFor="student_birth_date" className={labelClass}>
                                        Tanggal Lahir
                                    </label>
                                    <input
                                        id="student_birth_date"
                                        type="date"
                                        value={form.data.student_birth_date}
                                        onChange={(e) => form.setData('student_birth_date', e.target.value)}
                                        className={inputClass}
                                    />
                                </div>

                                <div>
                                    <label htmlFor="school_or_occupation" className={labelClass}>
                                        Sekolah / Pekerjaan
                                    </label>
                                    <input
                                        id="school_or_occupation"
                                        type="text"
                                        value={form.data.school_or_occupation}
                                        onChange={(e) => form.setData('school_or_occupation', e.target.value)}
                                        placeholder="Contoh: SMPN 1 / Mahasiswa"
                                        className={inputClass}
                                    />
                                </div>

                                <div>
                                    <label htmlFor="english_level" className={labelClass}>
                                        Perkiraan Level Bahasa Inggris *
                                    </label>
                                    <select
                                        id="english_level"
                                        value={form.data.english_level}
                                        onChange={(e) => form.setData('english_level', e.target.value)}
                                        className={inputClass}
                                    >
                                        <option value="Beginner">Beginner (Pemula)</option>
                                        <option value="Elementary">Elementary (Dasar)</option>
                                        <option value="Intermediate">Intermediate (Menengah)</option>
                                        <option value="Advanced">Advanced (Lanjutan)</option>
                                    </select>
                                    {form.errors.english_level && (
                                        <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                                            {form.errors.english_level}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className="mt-4">
                                <label htmlFor="notes" className={labelClass}>
                                    Catatan Tambahan
                                </label>
                                <textarea
                                    id="notes"
                                    rows={2}
                                    value={form.data.notes}
                                    onChange={(e) => form.setData('notes', e.target.value)}
                                    placeholder="Target belajar atau preferensi khusus..."
                                    className={inputClass}
                                />
                            </div>
                        </div>

                        <div className="border-t border-slate-100 pt-6 dark:border-slate-800">
                            <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-slate-800 dark:text-slate-200">
                                <input
                                    type="checkbox"
                                    checked={hasGuardian}
                                    onChange={(e) => setHasGuardian(e.target.checked)}
                                    className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 dark:border-slate-600 dark:bg-slate-800"
                                />
                                Sertakan Data Wali Murid (Opsional — untuk akun pemantauan orang tua/wali)
                            </label>

                            <AnimatePresence initial={false}>
                                {hasGuardian && (
                                    <motion.div
                                        initial={{ opacity: 0, height: 0 }}
                                        animate={{ opacity: 1, height: 'auto' }}
                                        exit={{ opacity: 0, height: 0 }}
                                        transition={{ duration: 0.2 }}
                                        className="overflow-hidden"
                                    >
                                        <div className="mt-4 grid gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-3 dark:border-slate-800 dark:bg-slate-800/60">
                                            <div>
                                                <label
                                                    htmlFor="guardian_name"
                                                    className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                                                >
                                                    Nama Wali *
                                                </label>
                                                <input
                                                    id="guardian_name"
                                                    type="text"
                                                    required={hasGuardian}
                                                    value={form.data.guardian_name}
                                                    onChange={(e) => form.setData('guardian_name', e.target.value)}
                                                    className={inputClass}
                                                />
                                                {form.errors.guardian_name && (
                                                    <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                                                        {form.errors.guardian_name}
                                                    </p>
                                                )}
                                            </div>
                                            <div>
                                                <label
                                                    htmlFor="guardian_email"
                                                    className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                                                >
                                                    Email Wali *
                                                </label>
                                                <input
                                                    id="guardian_email"
                                                    type="email"
                                                    required={hasGuardian}
                                                    value={form.data.guardian_email}
                                                    onChange={(e) => form.setData('guardian_email', e.target.value)}
                                                    className={inputClass}
                                                />
                                                {form.errors.guardian_email && (
                                                    <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                                                        {form.errors.guardian_email}
                                                    </p>
                                                )}
                                            </div>
                                            <div>
                                                <label
                                                    htmlFor="guardian_phone"
                                                    className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                                                >
                                                    No. HP Wali *
                                                </label>
                                                <input
                                                    id="guardian_phone"
                                                    type="text"
                                                    required={hasGuardian}
                                                    value={form.data.guardian_phone}
                                                    onChange={(e) => form.setData('guardian_phone', e.target.value)}
                                                    className={inputClass}
                                                />
                                                {form.errors.guardian_phone && (
                                                    <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                                                        {form.errors.guardian_phone}
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>

                        <div className="flex items-center justify-end gap-3 pt-2">
                            <button
                                type="submit"
                                disabled={form.processing}
                                className="cursor-pointer rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-50"
                            >
                                {form.processing ? 'Mengirim...' : 'Kirim Pendaftaran'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </AppLayout>
    );
}
