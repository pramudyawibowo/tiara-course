import { Link } from '@inertiajs/react';
import { ArrowRight, LifeBuoy, MessageSquare, Search, Star, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import AdminGuide from '../../../components/AdminGuide';
import AppLayout from '../../../components/AppLayout';
import Select from '../../../components/Select';
import type { SelectOption } from '../../../components/Select';
import {
    ticketCategoryLabels,
    ticketPriorityMeta,
    ticketStatusMeta,
    ticketTypeMeta,
    userRoleLabels,
} from '../../../lib/support';
import type { SupportTicket } from '../../../types/course';
import { formatDateID } from '../../../types/course';

interface AdminSupportIndexProps {
    tickets: SupportTicket[];
}

type StatusFilter = 'all' | SupportTicket['status'];
type TypeFilter = 'all' | SupportTicket['type'];

const typeOptions: SelectOption<TypeFilter>[] = [
    { value: 'all', label: 'Semua Jenis' },
    { value: 'support', label: 'Tiket Support' },
    { value: 'feedback', label: 'Feedback & Saran' },
];

export default function AdminSupportIndex({ tickets }: AdminSupportIndexProps) {
    const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
    const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
    const [searchQuery, setSearchQuery] = useState('');

    const summary = useMemo(() => {
        let open = 0;
        let inProgress = 0;
        let resolved = 0;
        let ratingSum = 0;
        let ratingCount = 0;

        for (const t of tickets) {
            if (t.status === 'open') open++;
            else if (t.status === 'in_progress') inProgress++;
            else resolved++;

            if (t.type === 'feedback' && typeof t.rating === 'number' && t.rating > 0) {
                ratingSum += t.rating;
                ratingCount++;
            }
        }

        const avgRating = ratingCount > 0 ? (ratingSum / ratingCount).toFixed(1) : '—';
        return { open, inProgress, resolved, avgRating, ratingCount };
    }, [tickets]);

    const filteredTickets = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return tickets.filter((t) => {
            if (statusFilter !== 'all' && t.status !== statusFilter) return false;
            if (typeFilter !== 'all' && t.type !== typeFilter) return false;
            if (!q) return true;
            return (
                t.ticket_code.toLowerCase().includes(q) ||
                t.subject.toLowerCase().includes(q) ||
                t.description.toLowerCase().includes(q) ||
                (t.user?.name.toLowerCase().includes(q) ?? false) ||
                (t.user?.email.toLowerCase().includes(q) ?? false) ||
                ticketCategoryLabels[t.category].toLowerCase().includes(q)
            );
        });
    }, [tickets, statusFilter, typeFilter, searchQuery]);

    const filterTabs: { id: StatusFilter; label: string; count: number }[] = [
        { id: 'all', label: 'Semua', count: tickets.length },
        { id: 'open', label: 'Baru', count: summary.open },
        { id: 'in_progress', label: 'Diproses', count: summary.inProgress },
        {
            id: 'resolved',
            label: 'Selesai',
            count: tickets.filter((t) => t.status === 'resolved').length,
        },
        {
            id: 'closed',
            label: 'Ditutup',
            count: tickets.filter((t) => t.status === 'closed').length,
        },
    ];

    return (
        <AppLayout title="Tiket Support & Feedback">
            <div className="space-y-6">
                <div className="border-b border-stone-200 pb-6 dark:border-stone-800">
                    <span className="text-xs font-semibold uppercase tracking-widest text-forest-700 dark:text-forest-400">
                        Admin Tools &bull; Masukan Pengguna
                    </span>
                    <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl dark:text-white">
                        Tiket Support &amp; Feedback Aplikasi
                    </h1>
                    <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
                        Pantau kendala teknis serta saran fitur dari Murid, Wali Murid, dan Guru untuk pengembangan
                        Tiara Course.
                    </p>
                </div>

                <AdminGuide
                    storageKey="support"
                    title="Alur Penanganan Tiket & Feedback"
                    summary="Tindak lanjuti laporan kendala, ubah status progres, dan kumpulkan ide fitur dari pengguna."
                    steps={[
                        {
                            title: 'Prioritaskan Tiket Baru',
                            detail: 'Filter tab "Baru" untuk melihat laporan yang belum ditanggapi, terutama tiket dengan prioritas Tinggi.',
                        },
                        {
                            title: 'Balas & Perbarui Status Sekaligus',
                            detail: 'Buka detail tiket lalu kirim balasan Admin. Anda bisa langsung mengubah status menjadi Diproses atau Selesai dalam satu kali kirim.',
                        },
                        {
                            title: 'Catat Feedback untuk Pengembangan',
                            detail: 'Gunakan filter Feedback & Saran untuk membaca rating kepuasan dan usulan fitur dari pengguna aktif.',
                        },
                    ]}
                />

                {/* KPI Summary */}
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    <div className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-5 dark:border-stone-800 dark:bg-surface-dark">
                        <div className="text-xs font-medium text-stone-500 dark:text-stone-400">Tiket Baru</div>
                        <div className="mt-1.5 text-2xl font-bold tabular-nums text-amber-700 dark:text-amber-300">
                            {summary.open}
                        </div>
                    </div>
                    <div className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-5 dark:border-stone-800 dark:bg-surface-dark">
                        <div className="text-xs font-medium text-stone-500 dark:text-stone-400">Sedang Diproses</div>
                        <div className="mt-1.5 text-2xl font-bold tabular-nums text-sky-700 dark:text-sky-300">
                            {summary.inProgress}
                        </div>
                    </div>
                    <div className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-5 dark:border-stone-800 dark:bg-surface-dark">
                        <div className="text-xs font-medium text-stone-500 dark:text-stone-400">Selesai / Ditutup</div>
                        <div className="mt-1.5 text-2xl font-bold tabular-nums text-forest-700 dark:text-forest-400">
                            {summary.resolved}
                        </div>
                    </div>
                    <div className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-5 dark:border-stone-800 dark:bg-surface-dark">
                        <div className="text-xs font-medium text-stone-500 dark:text-stone-400">
                            Rata-rata Rating ({summary.ratingCount})
                        </div>
                        <div className="mt-1.5 flex items-center gap-1.5 text-2xl font-bold tabular-nums text-ink dark:text-white">
                            <Star className="h-5 w-5 fill-amber-400 text-amber-500" />
                            {summary.avgRating}
                        </div>
                    </div>
                </div>

                {/* Filters Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div
                        role="tablist"
                        aria-label="Filter status tiket"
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

                    <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                        <Select
                            size="sm"
                            className="w-full sm:w-44"
                            ariaLabel="Filter jenis tiket"
                            value={typeFilter}
                            options={typeOptions}
                            onChange={(val) => setTypeFilter(val)}
                        />

                        <div className="relative w-full sm:w-64">
                            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Cari kode, pengirim, judul..."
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
                </div>

                {/* Tickets Table / Mobile Cards */}
                <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xs dark:border-stone-800 dark:bg-surface-dark">
                    {filteredTickets.length === 0 ? (
                        <div className="p-10 text-center">
                            <LifeBuoy className="mx-auto h-8 w-8 text-stone-300 dark:text-stone-600" />
                            <p className="mt-2 text-sm text-stone-500 dark:text-stone-400">
                                {tickets.length === 0
                                    ? 'Belum ada tiket support maupun feedback yang masuk.'
                                    : 'Tidak ada tiket yang cocok dengan filter atau pencarian.'}
                            </p>
                        </div>
                    ) : (
                        <>
                            {/* Mobile Card List */}
                            <div className="divide-y divide-stone-100 md:hidden dark:divide-stone-800">
                                {filteredTickets.map((ticket) => {
                                    const typeBadge = ticketTypeMeta[ticket.type] ?? ticketTypeMeta.support;
                                    const statusBadge = ticketStatusMeta[ticket.status] ?? ticketStatusMeta.open;
                                    const priorityBadge =
                                        ticketPriorityMeta[ticket.priority] ?? ticketPriorityMeta.normal;
                                    const replyCount = ticket.replies_count ?? 0;

                                    return (
                                        <div key={ticket.id} className="space-y-3 p-4">
                                            <div className="flex items-start justify-between gap-2">
                                                <div>
                                                    <div className="font-mono text-xs font-bold text-forest-700 dark:text-forest-400">
                                                        {ticket.ticket_code}
                                                    </div>
                                                    <div className="mt-0.5 text-sm font-bold text-ink dark:text-white">
                                                        {ticket.subject}
                                                    </div>
                                                </div>
                                                <span
                                                    className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusBadge.badgeClass}`}
                                                >
                                                    {statusBadge.label}
                                                </span>
                                            </div>

                                            <div className="flex flex-wrap items-center gap-1.5">
                                                <span
                                                    className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${typeBadge.badgeClass}`}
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
                                                        {ticket.rating}/5
                                                    </span>
                                                ) : null}
                                            </div>

                                            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-paper px-3 py-2 text-xs dark:bg-ink-dark">
                                                <div>
                                                    <span className="font-semibold text-ink dark:text-white">
                                                        {ticket.user?.name ?? '—'}
                                                    </span>
                                                    {ticket.user?.role && (
                                                        <span className="ml-1.5 text-[11px] text-stone-500 dark:text-stone-400">
                                                            ({userRoleLabels[ticket.user.role] ?? ticket.user.role})
                                                        </span>
                                                    )}
                                                </div>
                                                <span className="inline-flex items-center gap-1 text-[11px] tabular-nums text-stone-500 dark:text-stone-400">
                                                    <MessageSquare className="h-3 w-3" />
                                                    {replyCount} &bull; {formatDateID(ticket.updated_at)}
                                                </span>
                                            </div>

                                            <div className="flex justify-end">
                                                <Link
                                                    href={`/admin/support/${ticket.id}`}
                                                    className="inline-flex items-center gap-1.5 rounded-xl bg-forest-700 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-forest-800 dark:bg-forest-600"
                                                >
                                                    Lihat &amp; Balas
                                                    <ArrowRight className="h-3.5 w-3.5" />
                                                </Link>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>

                            {/* Desktop Table */}
                            <div className="hidden overflow-x-auto md:block">
                                <table className="w-full text-left text-sm">
                                    <thead className="bg-paper-muted/70 text-[11px] font-semibold uppercase tracking-wider text-stone-500 dark:bg-ink-dark/70 dark:text-stone-400">
                                        <tr>
                                            <th className="px-4 py-3.5">Kode &amp; Tanggal</th>
                                            <th className="px-4 py-3.5">Pengirim</th>
                                            <th className="px-4 py-3.5">Subjek &amp; Kategori</th>
                                            <th className="px-4 py-3.5">Jenis &amp; Urgensi</th>
                                            <th className="px-4 py-3.5">Status</th>
                                            <th className="px-4 py-3.5 text-right">Aksi</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                                        {filteredTickets.map((ticket) => {
                                            const typeBadge = ticketTypeMeta[ticket.type] ?? ticketTypeMeta.support;
                                            const statusBadge =
                                                ticketStatusMeta[ticket.status] ?? ticketStatusMeta.open;
                                            const priorityBadge =
                                                ticketPriorityMeta[ticket.priority] ?? ticketPriorityMeta.normal;
                                            const replyCount = ticket.replies_count ?? 0;

                                            return (
                                                <tr
                                                    key={ticket.id}
                                                    className="align-top hover:bg-paper/70 dark:hover:bg-stone-800/30"
                                                >
                                                    <td className="px-4 py-4 whitespace-nowrap">
                                                        <div className="font-mono text-xs font-bold text-forest-700 dark:text-forest-400">
                                                            {ticket.ticket_code}
                                                        </div>
                                                        <div className="mt-1 text-[11px] text-stone-500 dark:text-stone-400">
                                                            {formatDateID(ticket.updated_at)}
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-4">
                                                        <div className="font-semibold text-ink dark:text-white">
                                                            {ticket.user?.name ?? '—'}
                                                        </div>
                                                        <div className="text-xs text-stone-500 dark:text-stone-400">
                                                            {ticket.user?.email}
                                                        </div>
                                                        {ticket.user?.role && (
                                                            <span className="mt-1 inline-flex rounded-md bg-paper-muted px-2 py-0.5 text-[10px] font-semibold text-stone-700 dark:bg-stone-800 dark:text-stone-300">
                                                                {userRoleLabels[ticket.user.role] ?? ticket.user.role}
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-4">
                                                        <div className="font-semibold text-ink dark:text-white">
                                                            {ticket.subject}
                                                        </div>
                                                        <div className="mt-0.5 line-clamp-1 max-w-md text-xs text-stone-500 dark:text-stone-400">
                                                            {ticket.description}
                                                        </div>
                                                        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-stone-500 dark:text-stone-400">
                                                            <span className="rounded-md bg-paper-muted px-2 py-0.5 font-medium text-stone-700 dark:bg-stone-800 dark:text-stone-300">
                                                                {ticketCategoryLabels[ticket.category] ??
                                                                    ticket.category}
                                                            </span>
                                                            <span className="inline-flex items-center gap-1 tabular-nums">
                                                                <MessageSquare className="h-3 w-3" />
                                                                {replyCount} balasan
                                                            </span>
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-4 whitespace-nowrap">
                                                        <div className="flex flex-col items-start gap-1.5">
                                                            <span
                                                                className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${typeBadge.badgeClass}`}
                                                            >
                                                                {typeBadge.label}
                                                            </span>
                                                            {ticket.type === 'support' ? (
                                                                <span
                                                                    className={`inline-flex rounded-md px-2 py-0.5 text-[11px] font-semibold ${priorityBadge.badgeClass}`}
                                                                >
                                                                    {priorityBadge.label}
                                                                </span>
                                                            ) : ticket.rating ? (
                                                                <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                                                                    <Star className="h-3 w-3 fill-amber-400 text-amber-500" />
                                                                    {ticket.rating}/5
                                                                </span>
                                                            ) : null}
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-4 whitespace-nowrap">
                                                        <span
                                                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusBadge.badgeClass}`}
                                                        >
                                                            {statusBadge.label}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-4 text-right whitespace-nowrap">
                                                        <Link
                                                            href={`/admin/support/${ticket.id}`}
                                                            className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-paper px-3 py-1.5 text-xs font-semibold text-forest-700 transition hover:bg-paper-muted dark:border-stone-700 dark:bg-ink-dark dark:text-forest-300 dark:hover:bg-stone-800"
                                                        >
                                                            Lihat &amp; Balas
                                                            <ArrowRight className="h-3 w-3" />
                                                        </Link>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
