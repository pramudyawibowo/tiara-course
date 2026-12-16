import { router } from '@inertiajs/react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, ExternalLink, FileImage, Search, X, XCircle } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import AdminGuide from '../../../components/AdminGuide';
import AppLayout from '../../../components/AppLayout';
import ConfirmModal from '../../../components/ConfirmModal';
import type { Invoice } from '../../../types/course';
import { formatDateID, formatRupiah } from '../../../types/course';

interface AdminInvoicesProps {
    invoices: Invoice[];
}

type InvoiceFilter = 'all' | 'pending_verification' | 'unpaid' | 'paid' | 'rejected';

const statusBadges: Record<string, { label: string; classes: string }> = {
    unpaid: {
        label: 'Belum Bayar',
        classes:
            'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-300',
    },
    pending_verification: {
        label: 'Menunggu Verifikasi',
        classes: 'border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-900 dark:bg-sky-950/60 dark:text-sky-300',
    },
    paid: {
        label: 'Lunas',
        classes:
            'border-forest-200 bg-forest-50 text-forest-800 dark:border-forest-800 dark:bg-forest-950/70 dark:text-forest-200',
    },
    rejected: {
        label: 'Ditolak',
        classes: 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300',
    },
};

export default function AdminInvoices({ invoices }: AdminInvoicesProps) {
    const [statusFilter, setStatusFilter] = useState<InvoiceFilter>('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [previewInvoice, setPreviewInvoice] = useState<Invoice | null>(null);
    const [confirmAction, setConfirmAction] = useState<{
        invoice: Invoice;
        type: 'verify' | 'reject';
    } | null>(null);
    const [processing, setProcessing] = useState(false);

    useEffect(() => {
        if (!previewInvoice) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setPreviewInvoice(null);
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [previewInvoice]);

    const summary = useMemo(() => {
        let pendingCount = 0;
        let pendingAmount = 0;
        let unpaidCount = 0;
        let paidCount = 0;
        let paidAmount = 0;
        let rejectedCount = 0;

        for (const inv of invoices) {
            if (inv.status === 'pending_verification') {
                pendingCount++;
                pendingAmount += inv.amount;
            } else if (inv.status === 'unpaid') {
                unpaidCount++;
            } else if (inv.status === 'paid') {
                paidCount++;
                paidAmount += inv.amount;
            } else if (inv.status === 'rejected') {
                rejectedCount++;
            }
        }

        return { pendingCount, pendingAmount, unpaidCount, paidCount, paidAmount, rejectedCount };
    }, [invoices]);

    const filteredInvoices = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return invoices.filter((inv) => {
            if (statusFilter !== 'all' && inv.status !== statusFilter) return false;
            if (!q) return true;
            return (
                inv.invoice_number.toLowerCase().includes(q) ||
                inv.title.toLowerCase().includes(q) ||
                (inv.student?.name.toLowerCase().includes(q) ?? false) ||
                (inv.student?.email.toLowerCase().includes(q) ?? false) ||
                (inv.payment_notes?.toLowerCase().includes(q) ?? false)
            );
        });
    }, [invoices, statusFilter, searchQuery]);

    function executeConfirmAction() {
        if (!confirmAction) return;
        const { invoice, type } = confirmAction;
        router.post(
            `/admin/invoices/${invoice.id}/${type}`,
            {},
            {
                preserveScroll: true,
                onStart: () => setProcessing(true),
                onFinish: () => {
                    setProcessing(false);
                    setConfirmAction(null);
                    setPreviewInvoice(null);
                },
            },
        );
    }

    const filterTabs: { id: InvoiceFilter; label: string; count: number }[] = [
        { id: 'all', label: 'Semua', count: invoices.length },
        { id: 'pending_verification', label: 'Perlu Verifikasi', count: summary.pendingCount },
        { id: 'unpaid', label: 'Belum Bayar', count: summary.unpaidCount },
        { id: 'paid', label: 'Lunas', count: summary.paidCount },
        { id: 'rejected', label: 'Ditolak', count: summary.rejectedCount },
    ];

    return (
        <AppLayout title="Verifikasi Pembayaran">
            <div className="space-y-6">
                <div className="border-b border-stone-200 pb-6 dark:border-stone-800">
                    <span className="text-xs font-semibold uppercase tracking-widest text-forest-700 dark:text-forest-400">
                        Admin Tools &bull; Keuangan
                    </span>
                    <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl dark:text-white">
                        Tagihan &amp; Verifikasi Pembayaran
                    </h1>
                    <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
                        Periksa bukti transfer yang diunggah murid atau wali murid dan konfirmasi status pelunasan.
                    </p>
                </div>

                <AdminGuide
                    storageKey="invoices"
                    title="Cara Memverifikasi Pembayaran Murid"
                    summary="Alur pengecekan bukti transfer dan arti setiap status tagihan."
                    steps={[
                        {
                            title: 'Buka Pratinjau Bukti Bayar',
                            detail: 'Klik tombol "Lihat Bukti" untuk menampilkan foto struk transfer langsung di layar tanpa perlu berpindah tab.',
                        },
                        {
                            title: 'Cocokkan Nominal & Mutasi',
                            detail: 'Pastikan nominal transfer, nama pengirim/catatan pembayaran, dan mutasi rekening bank sudah sesuai tagihan.',
                        },
                        {
                            title: 'Verifikasi atau Tolak',
                            detail: 'Klik Verifikasi untuk menandai Lunas. Jika bukti buram atau salah nominal, klik Tolak agar murid/wali bisa mengunggah ulang bukti baru.',
                        },
                    ]}
                    tips={[
                        'Tagihan dibuat otomatis saat Anda menyetujui pendaftaran murid dengan jatuh tempo 7 hari.',
                        'Tagihan yang sudah berstatus Lunas tidak dapat diubah atau diunggah ulang oleh murid.',
                    ]}
                />

                {/* Financial Summary Strip */}
                <div className="grid gap-4 sm:grid-cols-3">
                    <div className="rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-surface-dark">
                        <div className="text-xs font-medium text-stone-500 dark:text-stone-400">
                            Menunggu Verifikasi ({summary.pendingCount})
                        </div>
                        <div className="mt-2 text-2xl font-bold tracking-tight tabular-nums text-sky-700 dark:text-sky-300">
                            {formatRupiah(summary.pendingAmount)}
                        </div>
                    </div>
                    <div className="rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-surface-dark">
                        <div className="text-xs font-medium text-stone-500 dark:text-stone-400">
                            Tagihan Belum Dibayar
                        </div>
                        <div className="mt-2 text-2xl font-bold tracking-tight tabular-nums text-amber-700 dark:text-amber-300">
                            {summary.unpaidCount} tagihan
                        </div>
                    </div>
                    <div className="rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-surface-dark">
                        <div className="text-xs font-medium text-stone-500 dark:text-stone-400">
                            Total Terverifikasi Lunas ({summary.paidCount})
                        </div>
                        <div className="mt-2 text-2xl font-bold tracking-tight tabular-nums text-forest-700 dark:text-forest-300">
                            {formatRupiah(summary.paidAmount)}
                        </div>
                    </div>
                </div>

                {/* Filters & Search */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div
                        role="tablist"
                        aria-label="Filter status tagihan"
                        className="inline-flex flex-wrap gap-1 rounded-xl border border-stone-200 bg-white p-1 dark:border-stone-800 dark:bg-surface-dark"
                    >
                        {filterTabs.map((tab) => {
                            const active = statusFilter === tab.id;
                            return (
                                <button
                                    key={tab.id}
                                    type="button"
                                    role="tab"
                                    aria-selected={active}
                                    onClick={() => setStatusFilter(tab.id)}
                                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                                        active
                                            ? 'bg-forest-700 text-white dark:bg-forest-600'
                                            : 'text-stone-600 hover:bg-paper-muted hover:text-ink dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-200'
                                    }`}
                                >
                                    <span>{tab.label}</span>
                                    <span
                                        className={`rounded-md px-1.5 py-0.5 text-[10px] tabular-nums ${
                                            active
                                                ? 'bg-white/20 text-white'
                                                : 'bg-paper-muted text-stone-600 dark:bg-ink-dark dark:text-stone-400'
                                        }`}
                                    >
                                        {tab.count}
                                    </span>
                                </button>
                            );
                        })}
                    </div>

                    <div className="relative w-full sm:w-72">
                        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Cari no. tagihan, murid, catatan..."
                            className="w-full rounded-xl border border-stone-200 bg-white py-2 pr-8 pl-9 text-xs text-ink placeholder:text-stone-400 focus:border-forest-600 focus:ring-2 focus:ring-forest-600/15 focus:outline-none dark:border-stone-800 dark:bg-surface-dark dark:text-stone-100"
                        />
                        {searchQuery && (
                            <button
                                type="button"
                                onClick={() => setSearchQuery('')}
                                aria-label="Hapus pencarian"
                                className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-stone-400 hover:text-stone-600"
                            >
                                <X className="h-3.5 w-3.5" />
                            </button>
                        )}
                    </div>
                </div>

                {/* Invoices Table */}
                <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xs dark:border-stone-800 dark:bg-surface-dark">
                    {filteredInvoices.length === 0 ? (
                        <div className="p-10 text-center text-sm text-stone-500 dark:text-stone-400">
                            {invoices.length === 0
                                ? 'Belum ada tagihan yang diterbitkan.'
                                : 'Tidak ada tagihan yang sesuai dengan filter atau pencarian.'}
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-paper-muted/70 text-[11px] font-semibold uppercase tracking-wider text-stone-500 dark:bg-ink-dark/70 dark:text-stone-400">
                                    <tr>
                                        <th className="px-4 py-3.5">No. Tagihan</th>
                                        <th className="px-4 py-3.5">Murid</th>
                                        <th className="px-4 py-3.5">Keterangan &amp; Jatuh Tempo</th>
                                        <th className="px-4 py-3.5 text-right">Nominal</th>
                                        <th className="px-4 py-3.5">Bukti Bayar</th>
                                        <th className="px-4 py-3.5">Status</th>
                                        <th className="px-4 py-3.5 text-right">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                                    {filteredInvoices.map((inv) => {
                                        const badge = statusBadges[inv.status] ?? statusBadges.unpaid;
                                        return (
                                            <tr
                                                key={inv.id}
                                                className="align-top hover:bg-paper/70 dark:hover:bg-stone-800/30"
                                            >
                                                <td className="px-4 py-4 font-mono text-xs font-bold whitespace-nowrap text-stone-700 dark:text-stone-300">
                                                    {inv.invoice_number}
                                                </td>
                                                <td className="px-4 py-4">
                                                    <div className="font-semibold text-ink dark:text-white">
                                                        {inv.student?.name ?? '—'}
                                                    </div>
                                                    <div className="text-xs text-stone-500 dark:text-stone-400">
                                                        {inv.student?.email}
                                                    </div>
                                                </td>
                                                <td className="px-4 py-4">
                                                    <div className="font-medium text-ink dark:text-white">
                                                        {inv.title}
                                                    </div>
                                                    <div className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
                                                        Jatuh tempo: {formatDateID(inv.due_date)}
                                                    </div>
                                                    {inv.payment_notes && (
                                                        <div className="mt-1 rounded-md bg-paper px-2 py-1 text-xs text-stone-600 dark:bg-ink-dark dark:text-stone-400">
                                                            Catatan: {inv.payment_notes}
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="px-4 py-4 text-right font-bold whitespace-nowrap tabular-nums text-ink dark:text-white">
                                                    {formatRupiah(inv.amount)}
                                                </td>
                                                <td className="px-4 py-4 whitespace-nowrap">
                                                    {inv.payment_proof_url ? (
                                                        <button
                                                            type="button"
                                                            onClick={() => setPreviewInvoice(inv)}
                                                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-stone-200 bg-paper px-2.5 py-1.5 text-xs font-semibold text-forest-700 transition hover:bg-paper-muted dark:border-stone-700 dark:bg-ink-dark dark:text-forest-300 dark:hover:bg-stone-800"
                                                        >
                                                            <FileImage className="h-3.5 w-3.5" />
                                                            Lihat Bukti
                                                        </button>
                                                    ) : (
                                                        <span className="text-xs text-stone-400">Belum diunggah</span>
                                                    )}
                                                </td>
                                                <td className="px-4 py-4 whitespace-nowrap">
                                                    <span
                                                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badge.classes}`}
                                                    >
                                                        {badge.label}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-4 text-right whitespace-nowrap">
                                                    {inv.status === 'pending_verification' ? (
                                                        <div className="inline-flex gap-1.5">
                                                            <button
                                                                type="button"
                                                                disabled={processing}
                                                                onClick={() =>
                                                                    setConfirmAction({ invoice: inv, type: 'verify' })
                                                                }
                                                                className="cursor-pointer rounded-lg bg-forest-700 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-forest-800 disabled:opacity-50 dark:bg-forest-600 dark:hover:bg-forest-500"
                                                            >
                                                                Verifikasi
                                                            </button>
                                                            <button
                                                                type="button"
                                                                disabled={processing}
                                                                onClick={() =>
                                                                    setConfirmAction({ invoice: inv, type: 'reject' })
                                                                }
                                                                className="cursor-pointer rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 disabled:opacity-50 dark:border-rose-900 dark:text-rose-400 dark:hover:bg-rose-950/60"
                                                            >
                                                                Tolak
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <span className="text-xs text-stone-400">—</span>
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
            </div>

            {/* In-app Receipt Lightbox Preview */}
            <AnimatePresence>
                {previewInvoice && previewInvoice.payment_proof_url && (
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-label={`Bukti pembayaran ${previewInvoice.invoice_number}`}
                        className="fixed inset-0 z-50 flex items-center justify-center p-4"
                    >
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.15 }}
                            onClick={() => setPreviewInvoice(null)}
                            className="fixed inset-0 bg-stone-950/65 backdrop-blur-[2px]"
                        />
                        <motion.div
                            initial={{ opacity: 0, scale: 0.96 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.96 }}
                            transition={{ duration: 0.16, ease: 'easeOut' }}
                            className="relative z-10 flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xl dark:border-stone-800 dark:bg-surface-dark"
                        >
                            <div className="flex items-center justify-between gap-4 border-b border-stone-100 px-5 py-4 dark:border-stone-800">
                                <div>
                                    <div className="font-mono text-xs font-bold text-forest-700 dark:text-forest-300">
                                        {previewInvoice.invoice_number}
                                    </div>
                                    <div className="text-sm font-semibold text-ink dark:text-white">
                                        {previewInvoice.student?.name ?? 'Murid'} &bull;{' '}
                                        <span className="tabular-nums">{formatRupiah(previewInvoice.amount)}</span>
                                    </div>
                                    {previewInvoice.payment_notes && (
                                        <div className="text-xs text-stone-500 dark:text-stone-400">
                                            Catatan: {previewInvoice.payment_notes}
                                        </div>
                                    )}
                                </div>
                                <div className="flex items-center gap-2">
                                    <a
                                        href={previewInvoice.payment_proof_url}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-paper-muted dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
                                    >
                                        <ExternalLink className="h-3.5 w-3.5" />
                                        Tab Baru
                                    </a>
                                    <button
                                        type="button"
                                        onClick={() => setPreviewInvoice(null)}
                                        aria-label="Tutup pratinjau"
                                        className="cursor-pointer rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-stone-800 dark:hover:text-stone-200"
                                    >
                                        <X className="h-4 w-4" />
                                    </button>
                                </div>
                            </div>

                            <div className="flex-1 overflow-auto bg-paper-muted/50 p-4 dark:bg-ink-dark">
                                <img
                                    src={previewInvoice.payment_proof_url}
                                    alt={`Bukti transfer ${previewInvoice.invoice_number}`}
                                    className="mx-auto max-h-[60vh] rounded-xl border border-stone-200 object-contain shadow-xs dark:border-stone-800"
                                />
                            </div>

                            {previewInvoice.status === 'pending_verification' && (
                                <div className="flex items-center justify-end gap-2.5 border-t border-stone-100 px-5 py-3.5 dark:border-stone-800">
                                    <button
                                        type="button"
                                        onClick={() => setConfirmAction({ invoice: previewInvoice, type: 'reject' })}
                                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-rose-200 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400 dark:hover:bg-rose-950/60"
                                    >
                                        <XCircle className="h-3.5 w-3.5" />
                                        Tolak Bukti
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setConfirmAction({ invoice: previewInvoice, type: 'verify' })}
                                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-forest-700 px-4 py-2 text-xs font-semibold text-white hover:bg-forest-800 dark:bg-forest-600 dark:hover:bg-forest-500"
                                    >
                                        <CheckCircle2 className="h-3.5 w-3.5" />
                                        Verifikasi Lunas
                                    </button>
                                </div>
                            )}
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            <ConfirmModal
                open={confirmAction !== null}
                title={
                    confirmAction?.type === 'verify'
                        ? `Verifikasi pelunasan ${confirmAction.invoice.invoice_number}?`
                        : confirmAction
                          ? `Tolak bukti pembayaran ${confirmAction.invoice.invoice_number}?`
                          : ''
                }
                description={
                    confirmAction?.type === 'verify'
                        ? `Tagihan sebesar ${formatRupiah(confirmAction.invoice.amount)} atas nama ${confirmAction.invoice.student?.name ?? 'murid'} akan ditandai Lunas.`
                        : 'Status tagihan akan berubah menjadi Ditolak sehingga murid atau wali murid dapat mengunggah ulang bukti transfer yang benar.'
                }
                confirmLabel={confirmAction?.type === 'verify' ? 'Ya, Tandai Lunas' : 'Ya, Tolak Bukti'}
                processingLabel={confirmAction?.type === 'verify' ? 'Memverifikasi...' : 'Menolak...'}
                variant={confirmAction?.type === 'verify' ? 'primary' : 'danger'}
                processing={processing}
                onConfirm={executeConfirmAction}
                onCancel={() => setConfirmAction(null)}
            />
        </AppLayout>
    );
}
