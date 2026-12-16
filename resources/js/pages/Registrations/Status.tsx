import { Link, router } from '@inertiajs/react';
import { ArrowRight, Calendar, CheckCircle2, Clock, Search, XCircle } from 'lucide-react';
import { useState } from 'react';
import AppLayout from '../../components/AppLayout';
import type { Registration } from '../../types/course';
import { formatDateID, formatRupiah } from '../../types/course';

interface StatusProps {
    code: string;
    registration: Registration | null;
}

const statusBadges: Record<string, { label: string; classes: string }> = {
    pending: {
        label: 'Menunggu Verifikasi Admin',
        classes:
            'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-300',
    },
    approved: {
        label: 'Disetujui — Akun Aktif',
        classes:
            'border-forest-200 bg-forest-50 text-forest-800 dark:border-forest-800 dark:bg-forest-950/70 dark:text-forest-200',
    },
    rejected: {
        label: 'Ditolak',
        classes: 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300',
    },
};

export default function RegistrationStatus({ code, registration }: StatusProps) {
    const [searchCode, setSearchCode] = useState(code);

    function handleSearch(e: React.FormEvent) {
        e.preventDefault();
        const normalized = searchCode.trim().toUpperCase();
        setSearchCode(normalized);
        router.get('/register/status', normalized ? { code: normalized } : {});
    }

    const badge = registration ? (statusBadges[registration.status] ?? statusBadges.pending) : null;

    return (
        <AppLayout title="Cek Status Pendaftaran">
            <div className="mx-auto max-w-2xl space-y-6">
                <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs sm:p-8 dark:border-stone-800 dark:bg-surface-dark">
                    <span className="text-xs font-semibold uppercase tracking-widest text-forest-700 dark:text-forest-400">
                        Pelacakan Pendaftaran
                    </span>
                    <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-ink sm:text-3xl dark:text-white">
                        Cek Status Pendaftaran
                    </h1>
                    <p className="mt-1.5 text-sm text-stone-600 dark:text-stone-400">
                        Masukkan kode pendaftaran yang Anda terima setelah mengisi formulir (contoh:{' '}
                        <span className="font-mono text-xs font-semibold text-ink dark:text-stone-200">
                            TC-2026-0001
                        </span>
                        ).
                    </p>

                    <form onSubmit={handleSearch} className="mt-5 flex flex-col gap-2.5 sm:flex-row">
                        <div className="relative flex-1">
                            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-stone-400" />
                            <input
                                type="text"
                                value={searchCode}
                                onChange={(e) => setSearchCode(e.target.value)}
                                placeholder="TC-2026-XXXX"
                                className="w-full rounded-xl border border-stone-300 bg-white py-2.5 pr-4 pl-10 font-mono text-sm uppercase text-ink placeholder:font-sans placeholder:normal-case placeholder:text-stone-400 focus:border-forest-600 focus:ring-2 focus:ring-forest-600/15 focus:outline-none dark:border-stone-700 dark:bg-ink-dark dark:text-stone-100 dark:focus:border-forest-400"
                            />
                        </div>
                        <button
                            type="submit"
                            className="cursor-pointer rounded-xl bg-forest-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-forest-800 dark:bg-forest-600 dark:hover:bg-forest-500"
                        >
                            Cari Status
                        </button>
                    </form>
                </div>

                {code && !registration && (
                    <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-900 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200">
                        Kode pendaftaran <span className="font-mono font-bold">{code}</span> tidak ditemukan. Pastikan
                        kode yang dimasukkan sudah sesuai atau{' '}
                        <Link href="/register" className="font-semibold underline">
                            buat pendaftaran baru
                        </Link>
                        .
                    </div>
                )}

                {registration && badge && (
                    <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs sm:p-8 dark:border-stone-800 dark:bg-surface-dark">
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-5 dark:border-stone-800">
                            <div>
                                <div className="text-xs font-medium text-stone-500 dark:text-stone-400">
                                    Kode Pendaftaran
                                </div>
                                <div className="mt-0.5 font-mono text-xl font-bold text-ink dark:text-white">
                                    {registration.registration_code}
                                </div>
                                <div className="mt-1 text-xs text-stone-500 dark:text-stone-400">
                                    Dikirim pada {formatDateID(registration.created_at)}
                                </div>
                            </div>
                            <span
                                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${badge.classes}`}
                            >
                                {registration.status === 'approved' && <CheckCircle2 className="h-3.5 w-3.5" />}
                                {registration.status === 'pending' && <Clock className="h-3.5 w-3.5" />}
                                {registration.status === 'rejected' && <XCircle className="h-3.5 w-3.5" />}
                                {badge.label}
                            </span>
                        </div>

                        <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
                            <div>
                                <dt className="text-xs text-stone-500 dark:text-stone-400">Nama Murid</dt>
                                <dd className="mt-0.5 font-semibold text-ink dark:text-white">
                                    {registration.student_name}
                                </dd>
                            </div>
                            <div>
                                <dt className="text-xs text-stone-500 dark:text-stone-400">Email Murid</dt>
                                <dd className="mt-0.5 font-medium text-ink dark:text-stone-200">
                                    {registration.student_email}
                                </dd>
                            </div>
                            <div>
                                <dt className="text-xs text-stone-500 dark:text-stone-400">Program &amp; Biaya</dt>
                                <dd className="mt-0.5 font-semibold text-ink dark:text-white">
                                    {registration.program?.name ?? '-'}{' '}
                                    {registration.program ? `(${formatRupiah(registration.program.fee)})` : ''}
                                </dd>
                            </div>
                            <div>
                                <dt className="text-xs text-stone-500 dark:text-stone-400">Penempatan Kelas</dt>
                                <dd className="mt-0.5 font-medium text-ink dark:text-stone-200">
                                    {registration.course_class ? (
                                        <span className="inline-flex items-center gap-1.5">
                                            <Calendar className="h-3.5 w-3.5 text-forest-700 dark:text-forest-400" />
                                            {registration.course_class.name} ({registration.course_class.schedule_days})
                                        </span>
                                    ) : (
                                        'Menunggu penempatan Admin'
                                    )}
                                </dd>
                            </div>
                        </dl>

                        {registration.status === 'pending' && (
                            <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs leading-relaxed text-amber-900 dark:border-amber-900/70 dark:bg-amber-950/40 dark:text-amber-200">
                                Pendaftaran Anda sedang dalam antrean verifikasi Admin. Simpan kode{' '}
                                <strong className="font-mono">{registration.registration_code}</strong> dan periksa
                                halaman ini secara berkala.
                            </div>
                        )}

                        {registration.status === 'approved' && (
                            <div className="mt-6 rounded-xl border border-forest-200 bg-forest-50 p-5 text-sm text-forest-900 dark:border-forest-800 dark:bg-forest-950/60 dark:text-forest-100">
                                <p className="font-semibold">Akun portal Anda sudah aktif!</p>
                                <p className="mt-1 text-xs leading-relaxed text-forest-800 dark:text-forest-200">
                                    Masuk menggunakan email <strong>{registration.student_email}</strong>
                                    {registration.has_guardian && registration.guardian_email
                                        ? ` (atau email wali: ${registration.guardian_email})`
                                        : ''}{' '}
                                    untuk melihat jadwal kelas, tautan meeting, dan mengunggah bukti pembayaran.
                                </p>
                                <Link
                                    href="/login"
                                    className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-forest-700 px-4 py-2 text-xs font-semibold text-white transition hover:bg-forest-800 dark:bg-forest-600 dark:hover:bg-forest-500"
                                >
                                    Masuk ke Portal
                                    <ArrowRight className="h-3.5 w-3.5" />
                                </Link>
                            </div>
                        )}

                        {registration.status === 'rejected' && (
                            <div className="mt-6 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs leading-relaxed text-rose-900 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200">
                                Mohon maaf, pendaftaran ini belum dapat diproses. Silakan hubungi Admin melalui kontak
                                di halaman beranda atau ajukan pendaftaran ulang.
                            </div>
                        )}
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
