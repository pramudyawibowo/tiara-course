import { Link } from '@inertiajs/react';
import AppLayout from '../../components/AppLayout';
import type { Invoice, Registration } from '../../types/course';
import { formatRupiah } from '../../types/course';

interface AdminDashboardProps {
    stats: {
        pendingRegistrations: number;
        activeStudents: number;
        activeClasses: number;
        pendingInvoices: number;
    };
    pendingRegistrations: Registration[];
    pendingInvoices: Invoice[];
}

export default function AdminDashboard({ stats, pendingRegistrations, pendingInvoices }: AdminDashboardProps) {
    const cards = [
        { label: 'Pendaftar Menunggu', value: stats.pendingRegistrations, href: '/admin/registrations' },
        { label: 'Murid Terdaftar', value: stats.activeStudents, href: '/admin/registrations' },
        { label: 'Kelas Aktif', value: stats.activeClasses, href: '/admin/programs' },
        { label: 'Pembayaran Perlu Verifikasi', value: stats.pendingInvoices, href: '/admin/invoices' },
    ];

    return (
        <AppLayout title="Dashboard Admin">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Dashboard Admin</h1>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                        Kelola pendaftaran murid, program &amp; jadwal kelas, serta verifikasi pembayaran.
                    </p>
                </div>
                <div className="flex flex-wrap gap-2">
                    <Link
                        href="/admin/registrations"
                        className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                    >
                        Kelola Pendaftaran
                    </Link>
                    <Link
                        href="/admin/programs"
                        className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                        Program &amp; Kelas
                    </Link>
                </div>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {cards.map((card) => (
                    <Link
                        key={card.label}
                        href={card.href}
                        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-indigo-200 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700"
                    >
                        <div className="text-xs font-medium text-slate-500 dark:text-slate-400">{card.label}</div>
                        <div className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">{card.value}</div>
                    </Link>
                ))}
            </div>

            <div className="mt-8 grid gap-6 lg:grid-cols-2">
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
                        <h2 className="text-base font-bold text-slate-900 dark:text-white">Pendaftar Baru (Pending)</h2>
                        <Link
                            href="/admin/registrations"
                            className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
                        >
                            Lihat Semua &rarr;
                        </Link>
                    </div>
                    {pendingRegistrations.length === 0 ? (
                        <p className="p-5 text-sm text-slate-500 dark:text-slate-400">
                            Tidak ada pendaftaran menunggu.
                        </p>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                                    <tr>
                                        <th className="px-4 py-3">Kode</th>
                                        <th className="px-4 py-3">Murid</th>
                                        <th className="px-4 py-3">Program</th>
                                        <th className="px-4 py-3">Level</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                    {pendingRegistrations.map((reg) => (
                                        <tr key={reg.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                                            <td className="px-4 py-3 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                                                {reg.registration_code}
                                            </td>
                                            <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">
                                                {reg.student_name}
                                            </td>
                                            <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-400">
                                                {reg.program?.name ?? '-'}
                                            </td>
                                            <td className="px-4 py-3">
                                                <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                                                    {reg.english_level}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>

                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
                        <h2 className="text-base font-bold text-slate-900 dark:text-white">
                            Pembayaran Menunggu Verifikasi
                        </h2>
                        <Link
                            href="/admin/invoices"
                            className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
                        >
                            Lihat Semua &rarr;
                        </Link>
                    </div>
                    {pendingInvoices.length === 0 ? (
                        <p className="p-5 text-sm text-slate-500 dark:text-slate-400">
                            Tidak ada bukti pembayaran menunggu verifikasi.
                        </p>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                                    <tr>
                                        <th className="px-4 py-3">No. Tagihan</th>
                                        <th className="px-4 py-3">Murid</th>
                                        <th className="px-4 py-3 text-right">Nominal</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                    {pendingInvoices.map((inv) => (
                                        <tr key={inv.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                                            <td className="px-4 py-3 text-xs font-semibold text-slate-600 dark:text-slate-300">
                                                {inv.invoice_number}
                                            </td>
                                            <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">
                                                {inv.student?.name ?? '-'}
                                            </td>
                                            <td className="px-4 py-3 text-right font-semibold text-slate-900 dark:text-white">
                                                {formatRupiah(inv.amount)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
