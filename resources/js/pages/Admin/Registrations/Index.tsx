import { router } from '@inertiajs/react';
import { useState } from 'react';
import AppLayout from '../../../components/AppLayout';
import type { CourseClass, Registration } from '../../../types/course';

interface RegistrationsIndexProps {
    registrations: Registration[];
    classes: CourseClass[];
}

const statusBadges: Record<string, { label: string; classes: string }> = {
    pending: {
        label: 'Menunggu',
        classes:
            'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-900',
    },
    approved: {
        label: 'Disetujui',
        classes:
            'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-900',
    },
    rejected: {
        label: 'Ditolak',
        classes: 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-900',
    },
};

export default function RegistrationsIndex({ registrations, classes }: RegistrationsIndexProps) {
    const [selectedClasses, setSelectedClasses] = useState<Record<number, number>>(() => {
        const initial: Record<number, number> = {};
        for (const reg of registrations) {
            const match =
                reg.course_class_id ?? classes.find((c) => c.program_id === reg.program_id)?.id ?? classes[0]?.id;
            if (match) {
                initial[reg.id] = match;
            }
        }
        return initial;
    });

    function handleApprove(regId: number) {
        const courseClassId = selectedClasses[regId];
        if (!courseClassId) return;
        router.post(`/admin/registrations/${regId}/approve`, { course_class_id: courseClassId });
    }

    function handleReject(regId: number) {
        router.post(`/admin/registrations/${regId}/reject`);
    }

    return (
        <AppLayout title="Kelola Pendaftaran">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Daftar Pendaftaran Murid</h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Setujui pendaftaran untuk otomatis membuat akun murid (dan wali murid jika diisi), menempatkan ke kelas,
                serta menerbitkan tagihan awal.
            </p>

            <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
                {registrations.length === 0 ? (
                    <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                        Belum ada data pendaftaran.
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                                <tr>
                                    <th className="px-4 py-3.5">Kode</th>
                                    <th className="px-4 py-3.5">Calon Murid</th>
                                    <th className="px-4 py-3.5">Program &amp; Level</th>
                                    <th className="px-4 py-3.5">Wali Murid</th>
                                    <th className="px-4 py-3.5">Status</th>
                                    <th className="px-4 py-3.5">Kelas</th>
                                    <th className="px-4 py-3.5 text-right">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {registrations.map((reg) => {
                                    const badge = statusBadges[reg.status] ?? statusBadges.pending;
                                    return (
                                        <tr
                                            key={reg.id}
                                            className="align-top hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                                        >
                                            <td className="px-4 py-3.5 whitespace-nowrap text-xs font-bold text-indigo-600 dark:text-indigo-400">
                                                {reg.registration_code}
                                            </td>
                                            <td className="px-4 py-3.5">
                                                <div className="font-semibold text-slate-900 dark:text-white">
                                                    {reg.student_name}
                                                </div>
                                                <div className="text-xs text-slate-500 dark:text-slate-400">
                                                    {reg.student_email}
                                                </div>
                                                <div className="text-xs text-slate-500 dark:text-slate-400">
                                                    {reg.student_phone}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3.5">
                                                <div className="font-medium text-slate-900 dark:text-white">
                                                    {reg.program?.name ?? '-'}
                                                </div>
                                                <div className="text-xs text-slate-500 dark:text-slate-400">
                                                    Level: {reg.english_level}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3.5 text-xs text-slate-600 dark:text-slate-400">
                                                {reg.has_guardian && reg.guardian_name ? (
                                                    <>
                                                        <div className="font-medium text-slate-800 dark:text-slate-200">
                                                            {reg.guardian_name}
                                                        </div>
                                                        <div>{reg.guardian_email}</div>
                                                    </>
                                                ) : (
                                                    <span className="text-slate-400">—</span>
                                                )}
                                            </td>
                                            <td className="px-4 py-3.5 whitespace-nowrap">
                                                <span
                                                    className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badge.classes}`}
                                                >
                                                    {badge.label}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3.5">
                                                {reg.status === 'pending' ? (
                                                    <select
                                                        value={selectedClasses[reg.id] ?? ''}
                                                        onChange={(e) =>
                                                            setSelectedClasses((prev) => ({
                                                                ...prev,
                                                                [reg.id]: Number(e.target.value),
                                                            }))
                                                        }
                                                        className="w-44 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                                    >
                                                        {classes.map((cls) => (
                                                            <option key={cls.id} value={cls.id}>
                                                                {cls.program?.name ? `${cls.program.name} — ` : ''}
                                                                {cls.name}
                                                            </option>
                                                        ))}
                                                    </select>
                                                ) : (
                                                    <span className="text-xs text-slate-600 dark:text-slate-400">
                                                        {reg.course_class?.name ?? '—'}
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-4 py-3.5 text-right whitespace-nowrap">
                                                {reg.status === 'pending' ? (
                                                    <div className="inline-flex gap-1.5">
                                                        <button
                                                            type="button"
                                                            onClick={() => handleApprove(reg.id)}
                                                            className="cursor-pointer rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                                                        >
                                                            Setujui
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleReject(reg.id)}
                                                            className="cursor-pointer rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400 dark:hover:bg-rose-950/60"
                                                        >
                                                            Tolak
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <span className="text-xs text-slate-400">Selesai</span>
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
        </AppLayout>
    );
}
