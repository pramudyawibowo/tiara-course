import { Link, router, useForm } from '@inertiajs/react';
import { ArrowLeft, CheckCircle2, Lock, Send, ShieldCheck, Star } from 'lucide-react';
import { useState } from 'react';
import AppLayout from '../../components/AppLayout';
import {
    ticketCategoryLabels,
    ticketPriorityMeta,
    ticketStatusMeta,
    ticketTypeMeta,
} from '../../lib/support';
import type { SupportTicket } from '../../types/course';
import { formatDateID } from '../../types/course';

interface SupportShowProps {
    ticket: SupportTicket;
}

export default function SupportShow({ ticket }: SupportShowProps) {
    const [closing, setClosing] = useState(false);

    const replyForm = useForm({
        message: '',
    });

    const typeBadge = ticketTypeMeta[ticket.type] ?? ticketTypeMeta.support;
    const statusBadge = ticketStatusMeta[ticket.status] ?? ticketStatusMeta.open;
    const priorityBadge = ticketPriorityMeta[ticket.priority] ?? ticketPriorityMeta.normal;
    const replies = ticket.replies ?? [];
    const isClosed = ticket.status === 'closed';

    function handleSendReply(e: React.FormEvent) {
        e.preventDefault();
        replyForm.post(`/support/${ticket.id}/replies`, {
            preserveScroll: true,
            onSuccess: () => replyForm.reset(),
        });
    }

    function handleCloseTicket() {
        router.post(
            `/support/${ticket.id}/close`,
            {},
            {
                preserveScroll: true,
                onStart: () => setClosing(true),
                onFinish: () => setClosing(false),
            },
        );
    }

    return (
        <AppLayout title={`Tiket ${ticket.ticket_code}`}>
            <div className="mx-auto max-w-4xl space-y-6">
                <div>
                    <Link
                        href="/support"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest-700 hover:underline dark:text-forest-400"
                    >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        Kembali ke Daftar Tiket &amp; Feedback
                    </Link>

                    <div className="mt-3 rounded-2xl border border-stone-200 bg-white p-5 shadow-xs sm:p-6 dark:border-stone-800 dark:bg-surface-dark">
                        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-stone-100 pb-4 dark:border-stone-800">
                            <div className="space-y-2">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-mono text-xs font-bold text-forest-700 dark:text-forest-400">
                                        {ticket.ticket_code}
                                    </span>
                                    <span
                                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${typeBadge.badgeClass}`}
                                    >
                                        {typeBadge.label}
                                    </span>
                                    <span className="rounded-md bg-paper-muted px-2 py-0.5 text-[11px] font-medium text-stone-700 dark:bg-stone-800 dark:text-stone-300">
                                        {ticketCategoryLabels[ticket.category] ?? ticket.category}
                                    </span>
                                    {ticket.type === 'support' && (
                                        <span
                                            className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${priorityBadge.badgeClass}`}
                                        >
                                            {priorityBadge.label}
                                        </span>
                                    )}
                                    {ticket.rating ? (
                                        <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                                            <Star className="h-3 w-3 fill-amber-400 text-amber-500" />
                                            Rating {ticket.rating}/5
                                        </span>
                                    ) : null}
                                </div>
                                <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl dark:text-white">
                                    {ticket.subject}
                                </h1>
                                <p className="text-xs text-stone-500 dark:text-stone-400">
                                    Dibuat pada {formatDateID(ticket.created_at)}
                                    {ticket.page_url ? ` • Halaman terkait: ${ticket.page_url}` : ''}
                                </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                                <span
                                    className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold ${statusBadge.badgeClass}`}
                                >
                                    {ticket.status === 'resolved' && <CheckCircle2 className="h-3.5 w-3.5" />}
                                    {statusBadge.label}
                                </span>
                                {!isClosed && (
                                    <button
                                        type="button"
                                        disabled={closing}
                                        onClick={handleCloseTicket}
                                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-paper-muted disabled:opacity-50 dark:border-stone-700 dark:bg-ink-dark dark:text-stone-200 dark:hover:bg-stone-800"
                                    >
                                        <Lock className="h-3 w-3" />
                                        {closing ? 'Menutup...' : 'Tutup Tiket'}
                                    </button>
                                )}
                            </div>
                        </div>

                        <div className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-stone-700 dark:text-stone-200">
                            {ticket.description}
                        </div>
                    </div>
                </div>

                {/* Conversation Thread */}
                <div className="space-y-4">
                    <h2 className="text-sm font-bold text-ink dark:text-white">
                        Riwayat Balasan ({replies.length})
                    </h2>

                    {replies.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-stone-300 bg-white/70 p-6 text-center text-xs text-stone-500 dark:border-stone-700 dark:bg-surface-dark/50 dark:text-stone-400">
                            Belum ada balasan. Tim Admin akan segera meninjau laporan Anda.
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {replies.map((reply) => (
                                <div
                                    key={reply.id}
                                    className={`rounded-2xl border p-4 sm:p-5 ${
                                        reply.is_admin_reply
                                            ? 'border-forest-200 bg-forest-50/60 dark:border-forest-800/80 dark:bg-forest-950/35'
                                            : 'border-stone-200 bg-white dark:border-stone-800 dark:bg-surface-dark'
                                    }`}
                                >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <div className="flex items-center gap-2 text-xs">
                                            <span className="font-bold text-ink dark:text-white">
                                                {reply.user?.name ?? 'Pengguna'}
                                            </span>
                                            {reply.is_admin_reply && (
                                                <span className="inline-flex items-center gap-1 rounded-md bg-forest-700 px-2 py-0.5 text-[10px] font-semibold text-white dark:bg-forest-600">
                                                    <ShieldCheck className="h-3 w-3" />
                                                    Tim Tiara Course
                                                </span>
                                            )}
                                        </div>
                                        <span className="text-[11px] text-stone-500 dark:text-stone-400">
                                            {formatDateID(reply.created_at)}
                                        </span>
                                    </div>
                                    <p className="mt-2.5 whitespace-pre-wrap text-sm leading-relaxed text-stone-700 dark:text-stone-200">
                                        {reply.message}
                                    </p>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Reply Box */}
                {isClosed ? (
                    <div className="rounded-2xl border border-stone-200 bg-paper p-5 text-center text-xs text-stone-600 dark:border-stone-800 dark:bg-surface-dark dark:text-stone-400">
                        Tiket ini sudah ditutup. Jika masih membutuhkan bantuan, silakan{' '}
                        <Link href="/support" className="font-semibold text-forest-700 underline dark:text-forest-400">
                            buat tiket baru
                        </Link>
                        .
                    </div>
                ) : (
                    <form
                        onSubmit={handleSendReply}
                        className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs dark:border-stone-800 dark:bg-surface-dark"
                    >
                        <label htmlFor="reply_message" className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                            Tulis Balasan Tambahan
                        </label>
                        <textarea
                            id="reply_message"
                            rows={3}
                            required
                            maxLength={4000}
                            placeholder="Tambahkan informasi, tanggapan, atau konfirmasi..."
                            value={replyForm.data.message}
                            onChange={(e) => replyForm.setData('message', e.target.value)}
                            className="mt-1.5 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-stone-400 transition focus:border-forest-600 focus:ring-2 focus:ring-forest-600/15 focus:outline-none dark:border-stone-700 dark:bg-ink-dark dark:text-stone-100"
                        />
                        {replyForm.errors.message && (
                            <p className="mt-1 text-xs text-rose-600">{replyForm.errors.message}</p>
                        )}
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[11px] text-stone-500 dark:text-stone-400">
                                {ticket.status === 'resolved'
                                    ? 'Mengirim balasan akan membuka kembali tiket ini.'
                                    : 'Balasan akan langsung terlihat oleh Admin.'}
                            </span>
                            <button
                                type="submit"
                                disabled={replyForm.processing}
                                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-forest-700 px-4 py-2 text-xs font-semibold text-white transition hover:bg-forest-800 disabled:opacity-50 dark:bg-forest-600 dark:hover:bg-forest-500"
                            >
                                <Send className="h-3.5 w-3.5" />
                                {replyForm.processing ? 'Mengirim...' : 'Kirim Balasan'}
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </AppLayout>
    );
}
