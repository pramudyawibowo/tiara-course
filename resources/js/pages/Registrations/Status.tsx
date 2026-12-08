import { Link, router } from '@inertiajs/react';
import { useState } from 'react';
import AppLayout from '../../components/AppLayout';
import type { Registration } from '../../types/course';
import { formatRupiah } from '../../types/course';

interface StatusProps {
    code: string;
    registration: Registration | null;
}

const statusBadges: Record<string, { label: string; classes: string }> = {
    pending: {
        label: 'Menunggu Verifikasi Admin',
        classes:
            'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-900',
    },
    approved: {
        label: 'Disetujui — Akun Aktif',
        classes:
            'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-900',
    },
    rejected: {
        label: 'Ditolak',
        classes: 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-900',
    },
};

export default function RegistrationStatus({ code, registration }: StatusProps) {
    const [searchCode, setSearchCode] = useState(code);

    function handleSearch(e: React.FormEvent) {
        e.preventDefault();
        router.get('/register/status', { code: searchCode.trim() });
    }

    const badge = registration ? (statusBadges[registration.status] ?? statusBadges.pending) : null;

    return (
        <AppLayout title="Cek Status Pendaftaran">
            <div className="mx-auto max-w-2xl space-y-6">
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Cek Status Pendaftaran</h1>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                        Masukkan kode pendaftaran yang Anda terima setelah mengisi formulir (contoh: TC-2026-0001).
                    </p>

                    <form onSubmit={handleSearch} className="mt-4 flex gap-3">
                        <input
                            type="text"
                            value={searchCode}
                            onChange={(e) => setSearchCode(e.target.value)}
                            placeholder="TC-2026-XXXX"
                            className="flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        />
                        <button
                            type="submit"
                            className="cursor-pointer rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
                        >
                            Cari
                        </button>
                    </form>
                </div>

                {code && !registration && (
                    <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-200">
                        Kode pendaftaran <span className="font-semibold">{code}</span> tidak ditemukan. Periksa kembali
                        kode Anda.
                    </div>
                )}

                {registration && badge && (
                    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
                            <div>
                                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                    Kode Pendaftaran
                                </div>
                                <div className="text-lg font-bold text-slate-900 dark:text-white">
                                    {registration.registration_code}
                                </div>
                            </div>
                            <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${badge.classes}`}>
                                {badge.label}
                            </span>
                        </div>

                        <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
                            <div>
                                <dt className="text-slate-500 dark:text-slate-400">Nama Murid</dt>
                                <dd className="font-medium text-slate-900 dark:text-white">
                                    {registration.student_name}
                                </dd>
                            </div>
                            <div>
                                <dt className="text-slate-500 dark:text-slate-400">Email Murid</dt>
                                <dd className="font-medium text-slate-900 dark:text-white">
                                    {registration.student_email}
                                </dd>
                            </div>
                            <div>
                                <dt className="text-slate-500 dark:text-slate-400">Program</dt>
                                <dd className="font-medium text-slate-900 dark:text-white">
                                    {registration.program?.name ?? '-'}{' '}
                                    {registration.program ? `(${formatRupiah(registration.program.fee)})` : ''}
                                </dd>
                            </div>
                            <div>
                                <dt className="text-slate-500 dark:text-slate-400">Kelas</dt>
                                <dd className="font-medium text-slate-900 dark:text-white">
                                    {registration.course_class
                                        ? `${registration.course_class.name} (${registration.course_class.schedule_days})`
                                        : 'Menunggu penempatan Admin'}
                                </dd>
                            </div>
                        </dl>

                        {registration.status === 'approved' && (
                            <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200">
                                <p className="font-semibold">Akun portal Anda sudah aktif!</p>
                                <p className="mt-1">
                                    Silakan masuk menggunakan email <strong>{registration.student_email}</strong>
                                    {registration.has_guardian && registration.guardian_email
                                        ? ` (atau email wali: ${registration.guardian_email})`
                                        : ''}{' '}
                                    untuk melihat jadwal kelas dan mengunggah bukti pembayaran.
                                </p>
                                <Link
                                    href="/login"
                                    className="mt-3 inline-block rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                                >
                                    Masuk ke Portal
                                </Link>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
