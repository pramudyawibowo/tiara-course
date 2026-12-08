import { router, useForm } from '@inertiajs/react';
import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { NumericFormat } from 'react-number-format';
import AppLayout from '../../../components/AppLayout';
import ConfirmModal from '../../../components/ConfirmModal';
import type { Program } from '../../../types/course';
import { formatRupiah } from '../../../types/course';

const BASE_SESSION_RATE = 50000;

const fieldClass =
    'rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white';

interface ProgramsIndexProps {
    programs: Program[];
}

export default function ProgramsIndex({ programs }: ProgramsIndexProps) {
    const [feeOverridden, setFeeOverridden] = useState(false);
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

    const allClasses = programs.flatMap((program) =>
        (program.course_classes ?? []).map((cls) => ({
            ...cls,
            programName: program.name,
        })),
    );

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

    function handleCreateProgram(e: React.FormEvent) {
        e.preventDefault();
        programForm.post('/admin/programs', {
            onSuccess: () => {
                programForm.reset();
                setFeeOverridden(false);
            },
        });
    }

    function handleCreateClass(e: React.FormEvent) {
        e.preventDefault();
        classForm.transform((data) => ({
            ...data,
            program_id: Number(data.program_id),
            capacity: Number(data.capacity),
            meeting_link: data.meeting_link.trim() || null,
        }));
        classForm.post('/admin/classes', {
            onSuccess: () =>
                classForm.reset('name', 'instructor_name', 'schedule_days', 'schedule_time', 'meeting_link', 'room'),
        });
    }

    return (
        <AppLayout title="Kelola Program & Kelas">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Kelola Program &amp; Jadwal Kelas</h1>

            <div className="mt-6 grid gap-6 lg:grid-cols-2">
                <form
                    onSubmit={handleCreateProgram}
                    className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900"
                >
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">+ Tambah Program Baru</h2>
                    <div className="grid gap-3 sm:grid-cols-2">
                        <input
                            type="text"
                            required
                            placeholder="Nama Program"
                            value={programForm.data.name}
                            onChange={(e) => programForm.setData('name', e.target.value)}
                            className={fieldClass}
                        />
                        <input
                            type="text"
                            required
                            placeholder="Level (mis. Beginner)"
                            value={programForm.data.level}
                            onChange={(e) => programForm.setData('level', e.target.value)}
                            className={fieldClass}
                        />
                        <div>
                            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                                Jumlah Pertemuan
                            </label>
                            <NumericFormat
                                required
                                thousandSeparator="."
                                decimalSeparator=","
                                allowNegative={false}
                                suffix="x pertemuan"
                                placeholder="20x pertemuan"
                                value={programForm.data.sessions_count}
                                onValueChange={(values) => {
                                    const count = Math.max(1, Math.round(values.floatValue ?? 1));
                                    programForm.setData('sessions_count', count);
                                    if (!feeOverridden) {
                                        programForm.setData('fee', count * BASE_SESSION_RATE);
                                    }
                                }}
                                className={`w-full ${fieldClass}`}
                            />
                        </div>
                        <div>
                            <div className="mb-1 flex items-center justify-between gap-2">
                                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                                    Biaya Paket (bisa harga khusus)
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
                                        className="cursor-pointer text-[11px] font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                                    >
                                        Reset 50rb/pertemuan
                                    </button>
                                )}
                            </div>
                            <NumericFormat
                                required
                                thousandSeparator="."
                                decimalSeparator=","
                                allowNegative={false}
                                prefix="Rp "
                                placeholder="Rp 1.000.000"
                                value={programForm.data.fee}
                                onValueChange={(values, sourceInfo) => {
                                    if (sourceInfo.source === 'event') {
                                        setFeeOverridden(true);
                                    }
                                    programForm.setData('fee', values.floatValue ?? 0);
                                }}
                                className={`w-full ${fieldClass}`}
                            />
                        </div>
                    </div>
                    <textarea
                        rows={2}
                        required
                        placeholder="Deskripsi singkat program..."
                        value={programForm.data.description}
                        onChange={(e) => programForm.setData('description', e.target.value)}
                        className={`w-full ${fieldClass}`}
                    />
                    <button
                        type="submit"
                        disabled={programForm.processing}
                        className="cursor-pointer rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                    >
                        Simpan Program
                    </button>
                </form>

                <form
                    onSubmit={handleCreateClass}
                    className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900"
                >
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">+ Tambah Jadwal Kelas</h2>
                    <div className="grid gap-3 sm:grid-cols-2">
                        <select
                            value={classForm.data.program_id}
                            onChange={(e) => classForm.setData('program_id', Number(e.target.value))}
                            className={fieldClass}
                        >
                            {programs.map((p) => (
                                <option key={p.id} value={p.id}>
                                    {p.name}
                                </option>
                            ))}
                        </select>
                        <input
                            type="text"
                            required
                            placeholder="Nama Kelas (mis. Kids B)"
                            value={classForm.data.name}
                            onChange={(e) => classForm.setData('name', e.target.value)}
                            className={fieldClass}
                        />
                        <input
                            type="text"
                            required
                            placeholder="Pengajar (mis. Miss Nadia)"
                            value={classForm.data.instructor_name}
                            onChange={(e) => classForm.setData('instructor_name', e.target.value)}
                            className={fieldClass}
                        />
                        <input
                            type="text"
                            required
                            placeholder="Hari (mis. Senin & Rabu)"
                            value={classForm.data.schedule_days}
                            onChange={(e) => classForm.setData('schedule_days', e.target.value)}
                            className={fieldClass}
                        />
                        <input
                            type="text"
                            required
                            placeholder="Jam (mis. 15:30 - 17:00 WIB)"
                            value={classForm.data.schedule_time}
                            onChange={(e) => classForm.setData('schedule_time', e.target.value)}
                            className={fieldClass}
                        />
                        <select
                            value={classForm.data.meeting_platform}
                            onChange={(e) => classForm.setData('meeting_platform', e.target.value)}
                            className={fieldClass}
                        >
                            <option value="Zoom Meeting">Zoom Meeting</option>
                            <option value="Google Meet">Google Meet</option>
                            <option value="Lainnya">Lainnya</option>
                        </select>
                        <input
                            type="url"
                            placeholder="Link Zoom / Google Meet (https://...)"
                            value={classForm.data.meeting_link}
                            onChange={(e) => classForm.setData('meeting_link', e.target.value)}
                            className={fieldClass}
                        />
                        <input
                            type="text"
                            placeholder="Passcode / Catatan (opsional)"
                            value={classForm.data.room}
                            onChange={(e) => classForm.setData('room', e.target.value)}
                            className={fieldClass}
                        />
                    </div>
                    <button
                        type="submit"
                        disabled={classForm.processing}
                        className="cursor-pointer rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600"
                    >
                        Simpan Kelas
                    </button>
                </form>
            </div>

            <div className="mt-8 space-y-8">
                <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
                    <div className="border-b border-slate-100 px-5 py-4 dark:border-slate-800">
                        <h2 className="text-base font-bold text-slate-900 dark:text-white">Daftar Program Kursus</h2>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                                <tr>
                                    <th className="px-4 py-3">Program</th>
                                    <th className="px-4 py-3">Level</th>
                                    <th className="px-4 py-3">Pertemuan</th>
                                    <th className="px-4 py-3 text-right">Harga / Pertemuan</th>
                                    <th className="px-4 py-3 text-right">Biaya Paket</th>
                                    <th className="px-4 py-3">Status</th>
                                    <th className="px-4 py-3 text-right">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {programs.map((program) => (
                                    <tr key={program.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                                        <td className="px-4 py-3">
                                            <div className="font-semibold text-slate-900 dark:text-white">
                                                {program.name}
                                            </div>
                                            <div className="line-clamp-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
                                                {program.description}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                                                {program.level}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 whitespace-nowrap text-xs font-medium text-slate-700 dark:text-slate-300">
                                            {program.sessions_count}x pertemuan
                                        </td>
                                        <td className="px-4 py-3 text-right whitespace-nowrap text-xs text-slate-600 dark:text-slate-400">
                                            {formatRupiah(
                                                Math.round(program.fee / Math.max(1, program.sessions_count)),
                                            )}
                                            {program.fee < program.sessions_count * BASE_SESSION_RATE && (
                                                <span className="ml-1.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                                                    Khusus
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 text-right font-semibold whitespace-nowrap text-slate-900 dark:text-white">
                                            {formatRupiah(program.fee)}
                                        </td>
                                        <td className="px-4 py-3 whitespace-nowrap">
                                            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                                                {program.is_active ? 'Aktif' : 'Nonaktif'}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-right whitespace-nowrap">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setDeleteTarget({
                                                        url: `/admin/programs/${program.id}`,
                                                        title: `Hapus program "${program.name}"?`,
                                                        description:
                                                            'Seluruh jadwal kelas di bawah program ini juga akan ikut terhapus dan tindakan ini tidak dapat dibatalkan.',
                                                    })
                                                }
                                                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-rose-200 px-3 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400 dark:hover:bg-rose-950/60"
                                            >
                                                <Trash2 className="h-3.5 w-3.5" />
                                                Hapus
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>

                <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
                    <div className="border-b border-slate-100 px-5 py-4 dark:border-slate-800">
                        <h2 className="text-base font-bold text-slate-900 dark:text-white">
                            Daftar Jadwal Kelas Online
                        </h2>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                                <tr>
                                    <th className="px-4 py-3">Kelas</th>
                                    <th className="px-4 py-3">Program</th>
                                    <th className="px-4 py-3">Pengajar</th>
                                    <th className="px-4 py-3">Hari &amp; Jam</th>
                                    <th className="px-4 py-3">Platform &amp; Link</th>
                                    <th className="px-4 py-3 text-right">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {allClasses.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={6}
                                            className="px-4 py-6 text-center text-sm text-slate-500 dark:text-slate-400"
                                        >
                                            Belum ada jadwal kelas.
                                        </td>
                                    </tr>
                                ) : (
                                    allClasses.map((cls) => (
                                        <tr key={cls.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                                            <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                                                {cls.name}
                                            </td>
                                            <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-400">
                                                {cls.programName}
                                            </td>
                                            <td className="px-4 py-3 text-xs text-slate-700 dark:text-slate-300">
                                                {cls.instructor_name}
                                            </td>
                                            <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-400">
                                                <div>{cls.schedule_days}</div>
                                                <div className="text-slate-500">{cls.schedule_time}</div>
                                            </td>
                                            <td className="px-4 py-3 text-xs">
                                                <div className="font-medium text-slate-800 dark:text-slate-200">
                                                    {cls.meeting_platform}
                                                    {cls.room ? ` (${cls.room})` : ''}
                                                </div>
                                                {cls.meeting_link && (
                                                    <a
                                                        href={cls.meeting_link}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        className="text-indigo-600 hover:underline dark:text-indigo-400"
                                                    >
                                                        Buka Link &rarr;
                                                    </a>
                                                )}
                                            </td>
                                            <td className="px-4 py-3 text-right whitespace-nowrap">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setDeleteTarget({
                                                            url: `/admin/classes/${cls.id}`,
                                                            title: `Hapus kelas "${cls.name}"?`,
                                                            description: `Jadwal kelas ${cls.programName} (${cls.schedule_days}) akan dihapus permanen beserta data penempatan murid di kelas ini.`,
                                                        })
                                                    }
                                                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-rose-200 px-3 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400 dark:hover:bg-rose-950/60"
                                                >
                                                    <Trash2 className="h-3.5 w-3.5" />
                                                    Hapus
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
            </div>

            <ConfirmModal
                open={deleteTarget !== null}
                title={deleteTarget?.title ?? ''}
                description={deleteTarget?.description ?? ''}
                processing={deleting}
                onConfirm={handleConfirmDelete}
                onCancel={() => setDeleteTarget(null)}
            />
        </AppLayout>
    );
}
