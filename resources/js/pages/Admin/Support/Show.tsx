import { Link, useForm } from '@inertiajs/react';
import { ArrowLeft, CheckCircle2, Save, Send, ShieldCheck, Star, User as UserIcon } from 'lucide-react';
import AppLayout from '../../../components/AppLayout';
import Select from '../../../components/Select';
import type { SelectOption } from '../../../components/Select';
import {
    ticketCategoryLabels,
    ticketStatusMeta,
    ticketTypeMeta,
    userRoleLabels,
} from '../../../lib/support';
import type { SupportTicket } from '../../../types/course';
import { formatDateID } from '../../../types/course';

interface AdminSupportShowProps {
    ticket: SupportTicket;
}

const statusOptions: SelectOption<SupportTicket['status']>[] = [
    { value: 'open', label: 'Baru / Menunggu' },
    { value: 'in_progress', label: 'Sedang Diproses' },
    { value: 'resolved', label: 'Selesai' },
    { value: 'closed', label: 'Ditutup' },
];

const priorityOptions: SelectOption<SupportTicket['priority']>[] = [
    { value: 'low', label: 'Rendah' },
    { value: 'normal', label: 'Normal' },
    { value: 'high', label: 'Prioritas Tinggi' },
];

const replyStatusOptions: SelectOption<string>[] = [
    { value: '', label: 'Otomatis (Baru → Diproses)' },
    { value: 'in_progress', label: 'Tandai Sedang Diproses' },
    { value: 'resolved', label: 'Tandai Selesai' },
    { value: 'closed', label: 'Tandai Ditutup' },
];

export default function AdminSupportShow({ ticket }: AdminSupportShowProps) {
    const metaForm = useForm({
        status: ticket.status,
        priority: ticket.priority,
    });

    const replyForm = useForm({
        message: '',
        status: '',
    });

    const typeBadge = ticketTypeMeta[ticket.type] ?? ticketTypeMeta.support;
    const statusBadge = ticketStatusMeta[ticket.status] ?? ticketStatusMeta.open;
    const replies = ticket.replies ?? [];

    function handleUpdateMeta(e: React.FormEvent) {
        e.preventDefault();
        metaForm.put(`/admin/support/${ticket.id}`, {
            preserveScroll: true,
        });
    }

    function handleSendReply(e: React.FormEvent) {
        e.preventDefault();
        replyForm.post(`/admin/support/${ticket.id}/replies`, {
            preserveScroll: true,
            onSuccess: () => replyForm.reset('message', 'status'),
        });
    }

    return (
        <AppLayout title={`Admin Tiket ${ticket.ticket_code}`}>
            <div className="mx-auto max-w-4xl space-y-6">
                <div>
                    <Link
                        href="/admin/support"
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
                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-500 dark:text-stone-400">
                                    <span className="inline-flex items-center gap-1 font-medium text-ink dark:text-stone-200">
                                        <UserIcon className="h-3.5 w-3.5 text-forest-700 dark:text-forest-400" />
                                        {ticket.user?.name ?? '—'} ({ticket.user?.email})
                                    </span>
                                    {ticket.user?.role && (
                                        <span className="rounded-md bg-paper-muted px-2 py-0.5 text-[10px] font-semibold text-stone-700 dark:bg-stone-800 dark:text-stone-300">
                                            {userRoleLabels[ticket.user.role] ?? ticket.user.role}
                                        </span>
                                    )}
                                    <span>&bull; {formatDateID(ticket.created_at)}</span>
                                    {ticket.page_url && <span>&bull; Halaman: {ticket.page_url}</span>}
                                </div>
                            </div>

                            <span
                                className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold ${statusBadge.badgeClass}`}
                            >
                                {ticket.status === 'resolved' && <CheckCircle2 className="h-3.5 w-3.5" />}
                                {statusBadge.label}
                            </span>
                        </div>

                        <div className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-stone-700 dark:text-stone-200">
                            {ticket.description}
                        </div>

                        {/* Admin Status & Priority Controls */}
                        <form
                            onSubmit={handleUpdateMeta}
                            className="mt-5 grid gap-3 rounded-xl border border-stone-200 bg-paper p-4 sm:grid-cols-3 sm:items-end dark:border-stone-800 dark:bg-ink-dark"
                        >
                            <div>
                                <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                                    Status Tiket
                                </label>
                                <Select
                                    size="sm"
                                    className="mt-1"
                                    value={metaForm.data.status}
                                    options={statusOptions}
                                    onChange={(val) => metaForm.setData('status', val)}
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                                    Prioritas
                                </label>
                                <Select
                                    size="sm"
                                    className="mt-1"
                                    value={metaForm.data.priority}
                                    options={priorityOptions}
                                    onChange={(val) => metaForm.setData('priority', val)}
                                />
                            </div>
                            <div>
                                <button
                                    type="submit"
                                    disabled={metaForm.processing}
                                    className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-ink px-4 py-2 text-xs font-semibold text-white transition hover:bg-stone-800 disabled:opacity-50 dark:bg-stone-100 dark:text-ink dark:hover:bg-white"
                                >
                                    <Save className="h-3.5 w-3.5" />
                                    {metaForm.processing ? 'Menyimpan...' : 'Perbarui Status'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>

                {/* Conversation Thread */}
                <div className="space-y-4">
                    <h2 className="text-sm font-bold text-ink dark:text-white">
                        Riwayat Balasan ({replies.length})
                    </h2>

                    {replies.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-stone-300 bg-white/70 p-6 text-center text-xs text-stone-500 dark:border-stone-700 dark:bg-surface-dark/50 dark:text-stone-400">
                            Belum ada balasan. Tulis tanggapan pertama di bawah ini.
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
                                                    Admin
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

                {/* Admin Reply Form */}
                <form
                    onSubmit={handleSendReply}
                    className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-xs dark:border-stone-800 dark:bg-surface-dark"
                >
                    <div>
                        <label
                            htmlFor="admin_reply_message"
                            className="block text-xs font-semibold text-stone-700 dark:text-stone-300"
                        >
                            Balasan Admin *
                        </label>
                        <textarea
                            id="admin_reply_message"
                            rows={3}
                            required
                            maxLength={4000}
                            placeholder="Tulis penjelasan, solusi, atau apresiasi masukan untuk pengguna..."
                            value={replyForm.data.message}
                            onChange={(e) => replyForm.setData('message', e.target.value)}
                            className="mt-1.5 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-stone-400 transition focus:border-forest-600 focus:ring-2 focus:ring-forest-600/15 focus:outline-none dark:border-stone-700 dark:bg-ink-dark dark:text-stone-100"
                        />
                        {replyForm.errors.message && (
                            <p className="mt-1 text-xs text-rose-600">{replyForm.errors.message}</p>
                        )}
                    </div>

                    <div className="flex flex-wrap items-end justify-between gap-3">
                        <div className="w-full sm:w-64">
                            <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                                Ubah Status Setelah Kirim
                            </label>
                            <Select
                                size="sm"
                                className="mt-1"
                                value={replyForm.data.status}
                                options={replyStatusOptions}
                                onChange={(val) => replyForm.setData('status', val)}
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={replyForm.processing}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-forest-700 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-forest-800 disabled:opacity-50 dark:bg-forest-600 dark:hover:bg-forest-500"
                        >
                            <Send className="h-3.5 w-3.5" />
                            {replyForm.processing ? 'Mengirim...' : 'Kirim Balasan Admin'}
                        </button>
                    </div>
                </form>
            </div>
        </AppLayout>
    );
}
