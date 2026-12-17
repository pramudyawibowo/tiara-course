import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, CheckCircle2, Clock, Mail, Phone, Printer, XCircle } from 'lucide-react';
import BrandLogo from '../../components/BrandLogo';
import type { User } from '../../types/course';
import { formatDateID, formatRupiah } from '../../types/course';

interface ReceiptInvoice {
    id: number;
    invoice_number: string;
    title: string;
    amount: number;
    due_date: string | null;
    status: 'unpaid' | 'pending_verification' | 'paid' | 'rejected';
    payment_notes: string | null;
    payment_proof_url?: string;
    paid_at: string | null;
    verified_at: string | null;
    created_at: string;
    sessions_added?: number;
    student: User;
}

interface ReceiptProps {
    invoice: ReceiptInvoice;
    programName: string;
    className: string;
    contact: {
        whatsapp: string;
        email: string;
    };
}

const statusMeta: Record<
    ReceiptInvoice['status'],
    { label: string; badgeClass: string; icon: 'paid' | 'pending' | 'rejected' }
> = {
    paid: {
        label: 'LUNAS / TERVERIFIKASI',
        badgeClass: 'border-forest-300 bg-forest-50 text-forest-800',
        icon: 'paid',
    },
    pending_verification: {
        label: 'MENUNGGU VERIFIKASI',
        badgeClass: 'border-sky-300 bg-sky-50 text-sky-800',
        icon: 'pending',
    },
    unpaid: {
        label: 'BELUM DIBAYAR',
        badgeClass: 'border-amber-300 bg-amber-50 text-amber-800',
        icon: 'pending',
    },
    rejected: {
        label: 'DITOLAK',
        badgeClass: 'border-rose-300 bg-rose-50 text-rose-800',
        icon: 'rejected',
    },
};

export default function Receipt({ invoice, programName, className, contact }: ReceiptProps) {
    const meta = statusMeta[invoice.status] ?? statusMeta.unpaid;

    return (
        <div className="min-h-screen bg-paper px-4 py-8 text-ink print:bg-white print:p-0 dark:bg-ink-dark dark:text-stone-100">
            <Head title={`Kuitansi ${invoice.invoice_number} — Tiara Course`} />

            {/* Action bar — hidden when printing */}
            <div className="mx-auto mb-6 flex max-w-3xl flex-wrap items-center justify-between gap-3 print:hidden">
                <Link
                    href="/dashboard"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 transition hover:bg-paper-muted dark:border-stone-700 dark:bg-surface-dark dark:text-stone-200 dark:hover:bg-stone-800"
                >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Kembali ke Portal
                </Link>
                <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-forest-700 px-4 py-2 text-xs font-semibold text-white transition hover:bg-forest-800 dark:bg-forest-600 dark:hover:bg-forest-500"
                >
                    <Printer className="h-3.5 w-3.5" />
                    Cetak / Simpan PDF
                </button>
            </div>

            {/* Printable Receipt Sheet */}
            <article className="mx-auto max-w-3xl overflow-hidden rounded-2xl border border-stone-200 bg-white text-ink shadow-xs print:rounded-none print:border-0 print:shadow-none">
                {/* Top Header */}
                <div className="flex flex-wrap items-start justify-between gap-6 border-b border-stone-200 bg-paper/70 px-6 py-6 sm:px-8 print:bg-white">
                    <div>
                        <BrandLogo size="md" />
                        <p className="mt-2 text-xs text-stone-500">Akademi Bahasa Inggris Online Interaktif</p>
                        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-stone-500">
                            {contact.whatsapp && (
                                <span className="inline-flex items-center gap-1">
                                    <Phone className="h-3 w-3 text-forest-700" />
                                    {contact.whatsapp}
                                </span>
                            )}
                            {contact.email && (
                                <span className="inline-flex items-center gap-1">
                                    <Mail className="h-3 w-3 text-forest-700" />
                                    {contact.email}
                                </span>
                            )}
                        </div>
                    </div>

                    <div className="text-left sm:text-right">
                        <span className="text-[11px] font-semibold uppercase tracking-widest text-stone-500">
                            {invoice.status === 'paid' ? 'Kuitansi Pembayaran Resmi' : 'Rincian Tagihan'}
                        </span>
                        <h1 className="mt-1 font-mono text-lg font-bold text-ink">{invoice.invoice_number}</h1>
                        <div
                            className={`mt-2.5 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold tracking-wider ${meta.badgeClass}`}
                        >
                            {meta.icon === 'paid' && <CheckCircle2 className="h-3.5 w-3.5" />}
                            {meta.icon === 'pending' && <Clock className="h-3.5 w-3.5" />}
                            {meta.icon === 'rejected' && <XCircle className="h-3.5 w-3.5" />}
                            {meta.label}
                        </div>
                    </div>
                </div>

                {/* Recipient & Dates */}
                <div className="grid gap-6 border-b border-stone-100 px-6 py-6 sm:grid-cols-2 sm:px-8">
                    <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                            Diterima Dari / Tagihan Untuk
                        </p>
                        <p className="mt-1.5 text-base font-bold text-ink">{invoice.student.name}</p>
                        <p className="text-xs text-stone-600">{invoice.student.email}</p>
                        {invoice.student.phone && <p className="text-xs text-stone-500">{invoice.student.phone}</p>}
                    </div>

                    <dl className="space-y-1.5 text-xs sm:text-right">
                        <div className="flex justify-between gap-4 sm:justify-end">
                            <dt className="text-stone-500">Tanggal Terbit:</dt>
                            <dd className="font-semibold tabular-nums text-ink">{formatDateID(invoice.created_at)}</dd>
                        </div>
                        {invoice.due_date && (
                            <div className="flex justify-between gap-4 sm:justify-end">
                                <dt className="text-stone-500">Jatuh Tempo:</dt>
                                <dd className="font-semibold tabular-nums text-ink">
                                    {formatDateID(invoice.due_date)}
                                </dd>
                            </div>
                        )}
                        {invoice.paid_at && (
                            <div className="flex justify-between gap-4 sm:justify-end">
                                <dt className="text-stone-500">Tanggal Bayar:</dt>
                                <dd className="font-semibold tabular-nums text-ink">{formatDateID(invoice.paid_at)}</dd>
                            </div>
                        )}
                        {invoice.verified_at && (
                            <div className="flex justify-between gap-4 sm:justify-end">
                                <dt className="text-stone-500">Tanggal Verifikasi:</dt>
                                <dd className="font-semibold tabular-nums text-forest-700">
                                    {formatDateID(invoice.verified_at)}
                                </dd>
                            </div>
                        )}
                    </dl>
                </div>

                {/* Line Item Table */}
                <div className="px-6 py-6 sm:px-8">
                    <div className="overflow-hidden rounded-xl border border-stone-200">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-paper-muted/70 text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                                <tr>
                                    <th className="px-4 py-3">Deskripsi Layanan</th>
                                    <th className="px-4 py-3 text-right">Nominal</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-stone-100">
                                <tr>
                                    <td className="px-4 py-4">
                                        <p className="font-semibold text-ink">{invoice.title}</p>
                                        {(programName || className) && (
                                            <p className="mt-1 text-xs text-stone-500">
                                                {[programName, className].filter(Boolean).join(' — ')}
                                            </p>
                                        )}
                                        {invoice.sessions_added && invoice.sessions_added > 0 ? (
                                            <p className="mt-1 inline-flex rounded-md bg-forest-50 px-2 py-0.5 text-[11px] font-semibold text-forest-800">
                                                Tambahan Kuota: +{invoice.sessions_added} sesi pertemuan
                                            </p>
                                        ) : null}
                                    </td>
                                    <td className="px-4 py-4 text-right font-bold whitespace-nowrap tabular-nums text-ink">
                                        {formatRupiah(invoice.amount)}
                                    </td>
                                </tr>
                            </tbody>
                            <tfoot className="border-t border-stone-200 bg-paper/60">
                                <tr>
                                    <td className="px-4 py-3.5 text-xs font-bold uppercase tracking-wider text-stone-600">
                                        Total Pembayaran
                                    </td>
                                    <td className="px-4 py-3.5 text-right text-lg font-bold whitespace-nowrap tabular-nums text-forest-800">
                                        {formatRupiah(invoice.amount)}
                                    </td>
                                </tr>
                            </tfoot>
                        </table>
                    </div>

                    {invoice.payment_notes && (
                        <div className="mt-4 rounded-xl border border-stone-200 bg-paper/60 px-4 py-3 text-xs text-stone-600">
                            <span className="font-semibold text-ink">Catatan Pembayaran:</span> {invoice.payment_notes}
                        </div>
                    )}
                </div>

                {/* Footer Verification Note */}
                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-stone-200 bg-paper/50 px-6 py-5 text-xs text-stone-500 sm:px-8 print:bg-white">
                    <p className="max-w-md leading-relaxed">
                        Dokumen ini diterbitkan secara elektronik oleh sistem administrasi Tiara Course dan sah tanpa
                        tanda tangan basah.
                    </p>
                    <div className="text-right">
                        <p className="font-bold text-ink">Tiara Course</p>
                        <p className="text-[11px] text-stone-500">Bagian Administrasi &amp; Keuangan</p>
                    </div>
                </div>
            </article>
        </div>
    );
}
