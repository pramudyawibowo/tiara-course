import { router } from '@inertiajs/react';
import AppLayout from '../../../components/AppLayout';
import type { Invoice } from '../../../types/course';
import { formatRupiah } from '../../../types/course';

interface AdminInvoicesProps {
    invoices: Invoice[];
}

const statusBadges: Record<string, { label: string; classes: string }> = {
    unpaid: {
        label: 'Belum Bayar',
        classes:
            'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-900',
    },
    pending_verification: {
        label: 'Menunggu Verifikasi',
        classes: 'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-900',
    },
    paid: {
        label: 'Lunas',
        classes:
            'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-900',
    },
    rejected: {
        label: 'Ditolak',
        classes: 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-900',
    },
};

export default function AdminInvoices({ invoices }: AdminInvoicesProps) {
    return (
        <AppLayout title="Verifikasi Pembayaran">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Tagihan &amp; Verifikasi Pembayaran</h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Periksa bukti transfer yang diunggah murid atau wali murid dan konfirmasi status pelunasan.
            </p>

            <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
                {invoices.length === 0 ? (
                    <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">Belum ada tagihan.</div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                                <tr>
                                    <th className="px-4 py-3.5">No. Tagihan</th>
                                    <th className="px-4 py-3.5">Murid</th>
                                    <th className="px-4 py-3.5">Keterangan</th>
                                    <th className="px-4 py-3.5 text-right">Nominal</th>
                                    <th className="px-4 py-3.5">Bukti Bayar</th>
                                    <th className="px-4 py-3.5">Status</th>
                                    <th className="px-4 py-3.5 text-right">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {invoices.map((inv) => {
                                    const badge = statusBadges[inv.status] ?? statusBadges.unpaid;
                                    return (
                                        <tr
                                            key={inv.id}
                                            className="align-top hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                                        >
                                            <td className="px-4 py-3.5 whitespace-nowrap text-xs font-bold text-slate-600 dark:text-slate-300">
                                                {inv.invoice_number}
                                            </td>
                                            <td className="px-4 py-3.5">
                                                <div className="font-semibold text-slate-900 dark:text-white">
                                                    {inv.student?.name ?? '-'}
                                                </div>
                                                <div className="text-xs text-slate-500 dark:text-slate-400">
                                                    {inv.student?.email}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3.5">
                                                <div className="font-medium text-slate-900 dark:text-white">
                                                    {inv.title}
                                                </div>
                                                {inv.payment_notes && (
                                                    <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                                                        Catatan: {inv.payment_notes}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="px-4 py-3.5 text-right font-bold whitespace-nowrap text-slate-900 dark:text-white">
                                                {formatRupiah(inv.amount)}
                                            </td>
                                            <td className="px-4 py-3.5 whitespace-nowrap">
                                                {inv.payment_proof_url ? (
                                                    <a
                                                        href={inv.payment_proof_url}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-indigo-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-indigo-400 dark:hover:bg-slate-700"
                                                    >
                                                        Lihat Bukti &rarr;
                                                    </a>
                                                ) : (
                                                    <span className="text-xs text-slate-400">Belum ada</span>
                                                )}
                                            </td>
                                            <td className="px-4 py-3.5 whitespace-nowrap">
                                                <span
                                                    className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badge.classes}`}
                                                >
                                                    {badge.label}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3.5 text-right whitespace-nowrap">
                                                {inv.status === 'pending_verification' ? (
                                                    <div className="inline-flex gap-1.5">
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                router.post(`/admin/invoices/${inv.id}/verify`)
                                                            }
                                                            className="cursor-pointer rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                                                        >
                                                            Verifikasi
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                router.post(`/admin/invoices/${inv.id}/reject`)
                                                            }
                                                            className="cursor-pointer rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400 dark:hover:bg-rose-950/60"
                                                        >
                                                            Tolak
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <span className="text-xs text-slate-400">—</span>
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
