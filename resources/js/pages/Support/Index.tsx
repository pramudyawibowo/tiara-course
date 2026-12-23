import { Link, useForm } from '@inertiajs/react';
import { AnimatePresence, motion } from 'framer-motion';
import {
    ArrowRight,
    Bug,
    CheckCircle2,
    Lightbulb,
    LifeBuoy,
    MessageSquare,
    MessageSquarePlus,
    Plus,
    Search,
    Send,
    Star,
    X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import AppLayout from '../../components/AppLayout';
import Select from '../../components/Select';
import type { SelectOption } from '../../components/Select';
import {
    ticketCategoryLabels,
    ticketPriorityMeta,
    ticketStatusMeta,
    ticketTypeMeta,
} from '../../lib/support';
import type { SupportTicket } from '../../types/course';
import { formatDateID } from '../../types/course';

interface SupportIndexProps {
    tickets: SupportTicket[];
}

type StatusFilter = 'all' | 'active' | 'done';

const fieldClass =
    'mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-stone-400 transition focus:border-forest-600 focus:ring-2 focus:ring-forest-600/15 focus:outline-none dark:border-stone-700 dark:bg-ink-dark dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:border-forest-400';
const labelClass = 'block text-xs font-semibold text-stone-700 dark:text-stone-300';

const categoryOptions: SelectOption<SupportTicket['category']>[] = [
    { value: 'bug', label: 'Kendala Teknis / Bug', description: 'Error tampilan, tombol tidak berfungsi, atau gagal unggah.' },
    { value: 'feature', label: 'Usulan Fitur / Perbaikan', description: 'Ide fitur baru atau alur yang ingin dibuat lebih nyaman.' },
    { value: 'schedule_billing', label: 'Jadwal & Tagihan', description: 'Pertanyaan jadwal kelas, kuota sesi, atau pembayaran.' },
    { value: 'account', label: 'Akun & Akses', description: 'Masalah login, profil, atau tautan akun wali murid.' },
    { value: 'general', label: 'Masukan Umum', description: 'Kesan, kritik, atau masukan lain mengenai Tiara Course.' },
];

const priorityOptions: SelectOption<SupportTicket['priority']>[] = [
    { value: 'low', label: 'Rendah', description: 'Tidak mendesak.' },
    { value: 'normal', label: 'Normal', description: 'Kendala atau pertanyaan standar.' },
    { value: 'high', label: 'Tinggi', description: 'Menghambat belajar atau aktivitas penting.' },
];

export default function SupportIndex({ tickets }: SupportIndexProps) {
    const [showCreateForm, setShowCreateForm] = useState(tickets.length === 0);
    const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
    const [searchQuery, setSearchQuery] = useState('');

    const form = useForm({
        type: 'support' as SupportTicket['type'],
        category: 'bug' as SupportTicket['category'],
        priority: 'normal' as SupportTicket['priority'],
        subject: '',
        description: '',
        page_url: '',
        rating: 5,
    });

    const isFormOpen = showCreateForm || Object.keys(form.errors).length > 0;

    const counts = useMemo(() => {
        let active = 0;
        let done = 0;
        for (const t of tickets) {
            if (t.status === 'open' || t.status === 'in_progress') {
                active++;
            } else {
                done++;
            }
        }
        return { all: tickets.length, active, done };
    }, [tickets]);

    const filteredTickets = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return tickets.filter((t) => {
            if (statusFilter === 'active' && t.status !== 'open' && t.status !== 'in_progress') return false;
            if (statusFilter === 'done' && t.status !== 'resolved' && t.status !== 'closed') return false;
            if (!q) return true;
            return (
                t.ticket_code.toLowerCase().includes(q) ||
                t.subject.toLowerCase().includes(q) ||
                t.description.toLowerCase().includes(q) ||
                ticketCategoryLabels[t.category].toLowerCase().includes(q)
            );
        });
    }, [tickets, statusFilter, searchQuery]);

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        form.transform((data) => ({
            ...data,
            page_url: data.page_url.trim() || null,
            rating: data.type === 'feedback' ? data.rating : null,
        }));
        form.post('/support', {
            preserveScroll: true,
            onSuccess: () => {
                form.reset('subject', 'description', 'page_url');
                setShowCreateForm(false);
            },
        });
    }

    const filterTabs: { id: StatusFilter; label: string; count: number }[] = [
        { id: 'all', label: 'Semua', count: counts.all },
        { id: 'active', label: 'Aktif', count: counts.active },
        { id: 'done', label: 'Selesai / Ditutup', count: counts.done },
    ];

    return (
        <AppLayout title="Bantuan & Feedback">
            <div className="space-y-6">
                <div className="flex flex-wrap items-end justify-between gap-4 border-b border-stone-200 pb-6 dark:border-stone-800">
                    <div>
                        <span className="text-xs font-semibold uppercase tracking-widest text-forest-700 dark:text-forest-400">
                            Pusat Bantuan &amp; Masukan
                        </span>
                        <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl dark:text-white">
                            Tiket Support &amp; Feedback
                        </h1>
                        <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
                            Laporkan kendala penggunaan aplikasi atau kirim saran perbaikan agar Tiara Course makin
                            nyaman digunakan.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => setShowCreateForm((prev) => !prev)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-forest-700 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-forest-800 dark:bg-forest-600 dark:hover:bg-forest-500"
                    >
                        {isFormOpen ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                        {isFormOpen ? 'Tutup Formulir' : 'Buat Tiket / Kirim Masukan'}
                    </button>
                </div>

                <AnimatePresence initial={false}>
                    {isFormOpen && (
                        <motion.form
                            onSubmit={handleSubmit}
                            initial={{ opacity: 0, y: -6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -6 }}
                            transition={{ duration: 0.16 }}
                            className="space-y-5 rounded-2xl border border-stone-200 bg-white p-5 shadow-xs sm:p-6 dark:border-stone-800 dark:bg-surface-dark"
                        >
                            <div className="flex items-center justify-between border-b border-stone-100 pb-3.5 dark:border-stone-800">
                                <div>
                                    <h2 className="text-sm font-bold text-ink dark:text-white">
                                        Kirim Tiket Bantuan atau Feedback
                                    </h2>
                                    <p className="text-xs text-stone-500 dark:text-stone-400">
                                        Tim Admin akan menindaklanjuti dan membalas langsung di thread tiket ini
                                    </p>
                                </div>
                                <MessageSquarePlus className="h-4 w-4 text-forest-700 dark:text-forest-400" />
                            </div>

                            {/* Type switcher */}
                            <div>
                                <span className={labelClass}>Jenis Laporan *</span>
                                <div className="mt-1.5 grid gap-3 sm:grid-cols-2">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            form.setData((prev) => ({
                                                ...prev,
                                                type: 'support',
                                                category: prev.category === 'feature' ? 'bug' : prev.category,
                                            }))
                                        }
                                        className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                                            form.data.type === 'support'
                                                ? 'border-forest-600 bg-forest-50/70 dark:border-forest-500 dark:bg-forest-950/60'
                                                : 'border-stone-200 bg-paper hover:border-stone-300 dark:border-stone-800 dark:bg-ink-dark'
                                        }`}
                                    >
                                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300">
                                            <Bug className="h-4 w-4" />
                                        </span>
                                        <div>
                                            <div className="text-sm font-bold text-ink dark:text-white">
                                                Tiket Bantuan / Kendala
                                            </div>
                                            <div className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
                                                Laporkan bug, error, masalah akun, jadwal, atau pembayaran.
                                            </div>
                                        </div>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            form.setData((prev) => ({
                                                ...prev,
                                                type: 'feedback',
                                                category: prev.category === 'bug' ? 'feature' : prev.category,
                                            }))
                                        }
                                        className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                                            form.data.type === 'feedback'
                                                ? 'border-forest-600 bg-forest-50/70 dark:border-forest-500 dark:bg-forest-950/60'
                                                : 'border-stone-200 bg-paper hover:border-stone-300 dark:border-stone-800 dark:bg-ink-dark'
                                        }`}
                                    >
                                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300">
                                            <Lightbulb className="h-4 w-4" />
                                        </span>
                                        <div>
                                            <div className="text-sm font-bold text-ink dark:text-white">
                                                Feedback &amp; Saran Aplikasi
                                            </div>
                                            <div className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
                                                Usulkan fitur baru, perbaikan tampilan, atau beri penilaian pengalaman.
                                            </div>
                                        </div>
                                    </button>
                                </div>
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                <div>
                                    <label htmlFor="ticket_category" className={labelClass}>
                                        Kategori *
                                    </label>
                                    <Select
                                        id="ticket_category"
                                        className="mt-1"
                                        value={form.data.category}
                                        options={categoryOptions}
                                        invalid={Boolean(form.errors.category)}
                                        onChange={(val) => form.setData('category', val)}
                                    />
                                    {form.errors.category && (
                                        <p className="mt-1 text-xs text-rose-600">{form.errors.category}</p>
                                    )}
                                </div>

                                {form.data.type === 'support' ? (
                                    <div>
                                        <label htmlFor="ticket_priority" className={labelClass}>
                                            Tingkat Urgensi *
                                        </label>
                                        <Select
                                            id="ticket_priority"
                                            className="mt-1"
                                            value={form.data.priority}
                                            options={priorityOptions}
                                            invalid={Boolean(form.errors.priority)}
                                            onChange={(val) => form.setData('priority', val)}
                                        />
                                        {form.errors.priority && (
                                            <p className="mt-1 text-xs text-rose-600">{form.errors.priority}</p>
                                        )}
                                    </div>
                                ) : (
                                    <div>
                                        <span className={labelClass}>Rating Pengalaman Aplikasi</span>
                                        <div className="mt-2 flex items-center gap-1.5">
                                            {[1, 2, 3, 4, 5].map((star) => {
                                                const active = star <= form.data.rating;
                                                return (
                                                    <button
                                                        key={star}
                                                        type="button"
                                                        onClick={() => form.setData('rating', star)}
                                                        aria-label={`Beri rating ${star} bintang`}
                                                        className="cursor-pointer rounded-lg p-1 transition hover:scale-110"
                                                    >
                                                        <Star
                                                            className={`h-6 w-6 ${
                                                                active
                                                                    ? 'fill-amber-400 text-amber-500'
                                                                    : 'text-stone-300 dark:text-stone-700'
                                                            }`}
                                                        />
                                                    </button>
                                                );
                                            })}
                                            <span className="ml-1 text-xs font-semibold tabular-nums text-stone-600 dark:text-stone-300">
                                                {form.data.rating}/5
                                            </span>
                                        </div>
                                    </div>
                                )}

                                <div className="sm:col-span-2 lg:col-span-1">
                                    <label htmlFor="ticket_page_url" className={labelClass}>
                                        Halaman / Menu Terkait (Opsional)
                                    </label>
                                    <input
                                        id="ticket_page_url"
                                        type="text"
                                        placeholder="Mis. /dashboard atau Menu Tagihan"
                                        value={form.data.page_url}
                                        onChange={(e) => form.setData('page_url', e.target.value)}
                                        className={fieldClass}
                                    />
                                    {form.errors.page_url && (
                                        <p className="mt-1 text-xs text-rose-600">{form.errors.page_url}</p>
                                    )}
                                </div>
                            </div>

                            <div>
                                <label htmlFor="ticket_subject" className={labelClass}>
                                    Judul Singkat *
                                </label>
                                <input
                                    id="ticket_subject"
                                    type="text"
                                    required
                                    maxLength={180}
                                    placeholder={
                                        form.data.type === 'support'
                                            ? 'Mis. Link Zoom belum muncul di jadwal kelas Kids A'
                                            : 'Mis. Saran tambah notifikasi pengingat H-1 sebelum kelas dimulai'
                                    }
                                    value={form.data.subject}
                                    onChange={(e) => form.setData('subject', e.target.value)}
                                    className={fieldClass}
                                />
                                {form.errors.subject && (
                                    <p className="mt-1 text-xs text-rose-600">{form.errors.subject}</p>
                                )}
                            </div>

                            <div>
                                <label htmlFor="ticket_description" className={labelClass}>
                                    Detail / Penjelasan *
                                </label>
                                <textarea
                                    id="ticket_description"
                                    rows={4}
                                    required
                                    maxLength={4000}
                                    placeholder={
                                        form.data.type === 'support'
                                            ? 'Jelaskan kronologi kendala, perangkat yang dipakai (HP/Laptop), dan apa yang Anda harapkan...'
                                            : 'Ceritakan ide perbaikan atau hal yang ingin Anda tingkatkan pada aplikasi...'
                                    }
                                    value={form.data.description}
                                    onChange={(e) => form.setData('description', e.target.value)}
                                    className={fieldClass}
                                />
                                {form.errors.description && (
                                    <p className="mt-1 text-xs text-rose-600">{form.errors.description}</p>
                                )}
                            </div>

                            <div className="flex flex-wrap items-center justify-end gap-2.5">
                                {tickets.length > 0 && (
                                    <button
                                        type="button"
                                        onClick={() => setShowCreateForm(false)}
                                        className="cursor-pointer rounded-xl border border-stone-200 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-paper-muted dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800"
                                    >
                                        Batal
                                    </button>
                                )}
                                <button
                                    type="submit"
                                    disabled={form.processing}
                                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-forest-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-forest-800 disabled:opacity-50 dark:bg-forest-600 dark:hover:bg-forest-500"
                                >
                                    <Send className="h-3.5 w-3.5" />
                                    {form.processing ? 'Mengirim...' : 'Kirim Sekarang'}
                                </button>
                            </div>
                        </motion.form>
                    )}
                </AnimatePresence>

                {/* Toolbar */}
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

                    <div className="relative w-full sm:w-72">
                        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Cari kode tiket, judul, kategori..."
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

                {/* Tickets List */}
                <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xs dark:border-stone-800 dark:bg-surface-dark">
                    {filteredTickets.length === 0 ? (
                        <div className="p-10 text-center">
                            <LifeBuoy className="mx-auto h-8 w-8 text-stone-300 dark:text-stone-600" />
                            <p className="mt-2 text-sm text-stone-500 dark:text-stone-400">
                                {tickets.length === 0
                                    ? 'Anda belum memiliki tiket bantuan atau feedback.'
                                    : 'Tidak ada tiket yang cocok dengan filter atau pencarian.'}
                            </p>
                        </div>
                    ) : (
                        <div className="divide-y divide-stone-100 dark:divide-stone-800">
                            {filteredTickets.map((ticket) => {
                                const typeBadge = ticketTypeMeta[ticket.type] ?? ticketTypeMeta.support;
                                const statusBadge = ticketStatusMeta[ticket.status] ?? ticketStatusMeta.open;
                                const priorityBadge = ticketPriorityMeta[ticket.priority] ?? ticketPriorityMeta.normal;
                                const replyCount = ticket.replies_count ?? 0;

                                return (
                                    <Link
                                        key={ticket.id}
                                        href={`/support/${ticket.id}`}
                                        className="flex flex-col justify-between gap-3 p-4 transition hover:bg-paper/80 sm:flex-row sm:items-center sm:p-5 dark:hover:bg-stone-800/30"
                                    >
                                        <div className="min-w-0 space-y-1.5">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="font-mono text-xs font-bold text-forest-700 dark:text-forest-400">
                                                    {ticket.ticket_code}
                                                </span>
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
                                            <h3 className="text-sm font-bold text-ink dark:text-white">
                                                {ticket.subject}
                                            </h3>
                                            <p className="line-clamp-1 text-xs text-stone-500 dark:text-stone-400">
                                                {ticket.description}
                                            </p>
                                        </div>

                                        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 sm:flex-col sm:items-end">
                                            <span
                                                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusBadge.badgeClass}`}
                                            >
                                                {ticket.status === 'resolved' && <CheckCircle2 className="h-3 w-3" />}
                                                {statusBadge.label}
                                            </span>
                                            <div className="flex items-center gap-3 text-xs text-stone-500 dark:text-stone-400">
                                                <span className="inline-flex items-center gap-1 tabular-nums">
                                                    <MessageSquare className="h-3.5 w-3.5" />
                                                    {replyCount} balasan
                                                </span>
                                                <span>{formatDateID(ticket.updated_at)}</span>
                                                <ArrowRight className="h-3.5 w-3.5 text-forest-700 dark:text-forest-400" />
                                            </div>
                                        </div>
                                    </Link>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
