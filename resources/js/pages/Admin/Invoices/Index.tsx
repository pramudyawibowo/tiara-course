import { Link, router, useForm } from '@inertiajs/react';
import { AnimatePresence, motion } from 'framer-motion';
import {
    Building2,
    CheckCircle2,
    Download,
    ExternalLink,
    FileImage,
    Pencil,
    Plus,
    Printer,
    QrCode,
    Search,
    Trash2,
    User as UserIcon,
    X,
    XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { NumericFormat } from 'react-number-format';
import AdminGuide from '../../../components/AdminGuide';
import AppLayout from '../../../components/AppLayout';
import ConfirmModal from '../../../components/ConfirmModal';
import Select from '../../../components/Select';
import type { SelectOption } from '../../../components/Select';
import type { Enrollment, Invoice, PaymentMethod } from '../../../types/course';
import { formatDateID, formatRupiah } from '../../../types/course';

interface StudentOption {
    id: number;
    name: string;
    email: string;
    enrollments: Enrollment[];
}

interface AdminInvoicesProps {
    invoices: Invoice[];
    paymentMethods: PaymentMethod[];
    students: StudentOption[];
    monthlyRevenue: number;
}

type InvoiceFilter = 'all' | 'pending_verification' | 'unpaid' | 'paid' | 'rejected';

const fieldClass =
    'mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm text-ink placeholder:text-stone-400 transition focus:border-forest-600 focus:ring-2 focus:ring-forest-600/15 focus:outline-none dark:border-stone-700 dark:bg-ink-dark dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:border-forest-400';
const labelClass = 'block text-xs font-semibold text-stone-700 dark:text-stone-300';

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

export default function AdminInvoices({ invoices, paymentMethods, students, monthlyRevenue }: AdminInvoicesProps) {
    const [statusFilter, setStatusFilter] = useState<InvoiceFilter>('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [previewInvoice, setPreviewInvoice] = useState<Invoice | null>(null);
    const [showCreateInvoice, setShowCreateInvoice] = useState(false);
    const [confirmAction, setConfirmAction] = useState<{
        invoice: Invoice;
        type: 'verify' | 'reject';
    } | null>(null);
    const [editingMethod, setEditingMethod] = useState<PaymentMethod | null>(null);
    const [deleteMethodTarget, setDeleteMethodTarget] = useState<PaymentMethod | null>(null);
    const [processing, setProcessing] = useState(false);

    const newQrisRef = useRef<HTMLInputElement | null>(null);
    const editQrisRef = useRef<HTMLInputElement | null>(null);

    const invoiceForm = useForm({
        student_id: students[0]?.id ?? 0,
        enrollment_id: '' as string,
        title: '',
        amount: 1000000,
        due_date: '',
        sessions_added: 20,
    });

    const methodForm = useForm({
        bank_name: '',
        account_name: '',
        account_number: '',
        instructions: '',
        qris_image: null as File | null,
        is_active: true,
        sort_order: paymentMethods.length + 1,
    });

    const editMethodForm = useForm({
        bank_name: '',
        account_name: '',
        account_number: '',
        instructions: '',
        qris_image: null as File | null,
        is_active: true,
        sort_order: 1,
    });

    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                if (previewInvoice) setPreviewInvoice(null);
                if (editingMethod && !editMethodForm.processing) setEditingMethod(null);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [previewInvoice, editingMethod, editMethodForm.processing]);

    const selectedStudent = useMemo(
        () => students.find((s) => s.id === Number(invoiceForm.data.student_id)) ?? null,
        [students, invoiceForm.data.student_id],
    );

    const studentOptions = useMemo<SelectOption<number>[]>(
        () =>
            students.map((s) => ({
                value: s.id,
                label: s.name,
                description: s.email,
                badge: `${s.enrollments?.length ?? 0} kelas`,
                icon: <UserIcon className="h-3.5 w-3.5" />,
            })),
        [students],
    );

    const enrollmentOptions = useMemo<SelectOption<string>[]>(() => {
        const opts: SelectOption<string>[] = [
            {
                value: '',
                label: 'Tagihan Umum (Tanpa tambah kuota sesi)',
                description: 'Misalnya biaya modul, ujian, atau administrasi lain.',
            },
        ];
        for (const enr of selectedStudent?.enrollments ?? []) {
            opts.push({
                value: String(enr.id),
                label: enr.course_class?.name ?? `Kelas #${enr.course_class_id}`,
                description: `${enr.course_class?.program?.name ?? 'Program'} • Kuota saat ini: ${enr.sessions_quota} sesi`,
                badge: enr.course_class?.program ? formatRupiah(enr.course_class.program.fee) : undefined,
            });
        }
        return opts;
    }, [selectedStudent]);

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

    function handleCreateInvoice(e: React.FormEvent) {
        e.preventDefault();
        if (invoiceForm.data.student_id <= 0) return;
        invoiceForm.transform((data) => ({
            student_id: Number(data.student_id),
            enrollment_id: data.enrollment_id ? Number(data.enrollment_id) : null,
            title: data.title,
            amount: Number(data.amount),
            due_date: data.due_date.trim() || null,
            sessions_added: data.enrollment_id ? Number(data.sessions_added) : 0,
        }));
        invoiceForm.post('/admin/invoices', {
            preserveScroll: true,
            onSuccess: () => {
                invoiceForm.reset('enrollment_id', 'title', 'due_date');
                setShowCreateInvoice(false);
            },
        });
    }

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

    function handleCreateMethod(e: React.FormEvent) {
        e.preventDefault();
        methodForm.transform((data) => ({
            ...data,
            instructions: data.instructions.trim() || null,
            sort_order: Number(data.sort_order),
        }));
        methodForm.post('/admin/payment-methods', {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                methodForm.reset('bank_name', 'account_name', 'account_number', 'instructions', 'qris_image');
                if (newQrisRef.current) newQrisRef.current.value = '';
            },
        });
    }

    function openEditMethod(m: PaymentMethod) {
        editMethodForm.clearErrors();
        editMethodForm.setData({
            bank_name: m.bank_name,
            account_name: m.account_name,
            account_number: m.account_number,
            instructions: m.instructions ?? '',
            qris_image: null,
            is_active: m.is_active,
            sort_order: m.sort_order,
        });
        setEditingMethod(m);
    }

    function handleUpdateMethod(e: React.FormEvent) {
        e.preventDefault();
        if (!editingMethod) return;
        editMethodForm.transform((data) => ({
            ...data,
            instructions: data.instructions.trim() || null,
            sort_order: Number(data.sort_order),
        }));
        editMethodForm.post(`/admin/payment-methods/${editingMethod.id}`, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                setEditingMethod(null);
                if (editQrisRef.current) editQrisRef.current.value = '';
            },
        });
    }

    function handleDeleteMethod() {
        if (!deleteMethodTarget) return;
        router.delete(`/admin/payment-methods/${deleteMethodTarget.id}`, {
            preserveScroll: true,
            onStart: () => setProcessing(true),
            onFinish: () => {
                setProcessing(false);
                setDeleteMethodTarget(null);
            },
        });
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
                <div className="flex flex-wrap items-end justify-between gap-4 border-b border-stone-200 pb-6 dark:border-stone-800">
                    <div>
                        <span className="text-xs font-semibold uppercase tracking-widest text-forest-700 dark:text-forest-400">
                            Admin Tools &bull; Keuangan
                        </span>
                        <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl dark:text-white">
                            Tagihan, Perpanjangan &amp; Metode Bayar
                        </h1>
                        <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
                            Terbitkan tagihan perpanjangan kuota sesi, verifikasi bukti transfer, dan kelola rekening
                            bank/QRIS resmi.
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <a
                            href="/admin/exports/invoices"
                            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 transition hover:bg-paper-muted dark:border-stone-700 dark:bg-surface-dark dark:text-stone-200 dark:hover:bg-stone-800"
                        >
                            <Download className="h-3.5 w-3.5 text-forest-700 dark:text-forest-400" />
                            Ekspor CSV
                        </a>
                        <button
                            type="button"
                            onClick={() => setShowCreateInvoice((prev) => !prev)}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-forest-700 px-4 py-2 text-xs font-semibold text-white transition hover:bg-forest-800 dark:bg-forest-600 dark:hover:bg-forest-500"
                        >
                            <Plus className="h-3.5 w-3.5" />
                            {showCreateInvoice ? 'Tutup Form Tagihan' : 'Buat Tagihan / Perpanjangan'}
                        </button>
                    </div>
                </div>

                <AdminGuide
                    storageKey="invoices"
                    title="Panduan Keuangan, Perpanjangan Paket & Rekening Resmi"
                    summary="Verifikasi bukti transfer, penambahan kuota otomatis saat perpanjangan lunas, dan pengaturan QRIS."
                    steps={[
                        {
                            title: 'Terbitkan Tagihan Manual / Perpanjangan',
                            detail: 'Klik "Buat Tagihan / Perpanjangan", pilih murid dan kelas aktifnya, lalu isi jumlah sesi tambahan (mis. 20 sesi). Saat tagihan diverifikasi Lunas, kuota pertemuan murid otomatis bertambah!',
                        },
                        {
                            title: 'Verifikasi atau Tolak Bukti Transfer',
                            detail: 'Klik "Lihat Bukti" untuk pratinjau struk langsung di layar. Verifikasi menandai Lunas dan mengirim notifikasi email; Tolak memungkinkan murid mengunggah ulang.',
                        },
                        {
                            title: 'Atur Rekening Bank & QRIS',
                            detail: 'Kelola daftar rekening dan gambar QRIS di bagian bawah halaman ini. Metode pembayaran yang aktif langsung muncul di Portal Murid dan Wali Murid.',
                        },
                    ]}
                    tips={[
                        'Tagihan berstatus Lunas otomatis membuka tombol Kuitansi resmi yang bisa dicetak atau disimpan ke PDF.',
                        'Pengingat jatuh tempo dikirim otomatis oleh sistem setiap pukul 08:00 WIB untuk tagihan yang jatuh tempo dalam 2 hari.',
                    ]}
                />

                {/* Manual / Renewal Invoice Form */}
                <AnimatePresence initial={false}>
                    {showCreateInvoice && (
                        <motion.form
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.18 }}
                            onSubmit={handleCreateInvoice}
                            className="overflow-hidden"
                        >
                            <div className="rounded-2xl border border-forest-200 bg-white p-6 shadow-xs dark:border-forest-900 dark:bg-surface-dark">
                                <div className="flex items-center justify-between border-b border-stone-100 pb-3.5 dark:border-stone-800">
                                    <div>
                                        <h2 className="text-sm font-bold text-ink dark:text-white">
                                            Terbitkan Tagihan Manual / Perpanjangan Paket
                                        </h2>
                                        <p className="text-xs text-stone-500 dark:text-stone-400">
                                            Jika menautkan kelas aktif dan mengisi Tambahan Sesi, kuota murid otomatis
                                            bertambah begitu tagihan diverifikasi Lunas.
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setShowCreateInvoice(false)}
                                        className="cursor-pointer rounded-lg p-1 text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800"
                                    >
                                        <X className="h-4 w-4" />
                                    </button>
                                </div>

                                <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                    <div>
                                        <label className={labelClass}>Pilih Murid *</label>
                                        <Select
                                            className="mt-1"
                                            value={invoiceForm.data.student_id || ''}
                                            options={studentOptions}
                                            disabled={students.length === 0}
                                            placeholder="Pilih murid..."
                                            onChange={(sid) => {
                                                invoiceForm.setData((prev) => ({
                                                    ...prev,
                                                    student_id: sid,
                                                    enrollment_id: '',
                                                }));
                                            }}
                                        />
                                        {invoiceForm.errors.student_id && (
                                            <p className="mt-1 text-xs text-rose-600">
                                                {invoiceForm.errors.student_id}
                                            </p>
                                        )}
                                    </div>

                                    <div>
                                        <label className={labelClass}>Kelas untuk Perpanjangan (Opsional)</label>
                                        <Select
                                            className="mt-1"
                                            value={invoiceForm.data.enrollment_id}
                                            options={enrollmentOptions}
                                            onChange={(val) => {
                                                const enr = selectedStudent?.enrollments?.find(
                                                    (e) => String(e.id) === val,
                                                );
                                                invoiceForm.setData((prev) => ({
                                                    ...prev,
                                                    enrollment_id: val,
                                                    title:
                                                        enr && !prev.title
                                                            ? `Perpanjangan Paket — ${enr.course_class?.name ?? 'Kelas'}`
                                                            : prev.title,
                                                    amount: enr?.course_class?.program?.fee ?? prev.amount,
                                                    sessions_added:
                                                        enr?.course_class?.program?.sessions_count ??
                                                        prev.sessions_added,
                                                }));
                                            }}
                                        />
                                        {invoiceForm.errors.enrollment_id && (
                                            <p className="mt-1 text-xs text-rose-600">
                                                {invoiceForm.errors.enrollment_id}
                                            </p>
                                        )}
                                    </div>

                                    <div>
                                        <label className={labelClass}>Judul / Keterangan Tagihan *</label>
                                        <input
                                            type="text"
                                            required
                                            placeholder="Mis. Perpanjangan 20x Pertemuan"
                                            value={invoiceForm.data.title}
                                            onChange={(e) => invoiceForm.setData('title', e.target.value)}
                                            className={fieldClass}
                                        />
                                        {invoiceForm.errors.title && (
                                            <p className="mt-1 text-xs text-rose-600">{invoiceForm.errors.title}</p>
                                        )}
                                    </div>

                                    <div>
                                        <label className={labelClass}>Nominal Tagihan *</label>
                                        <NumericFormat
                                            required
                                            thousandSeparator="."
                                            decimalSeparator=","
                                            allowNegative={false}
                                            decimalScale={0}
                                            prefix="Rp "
                                            value={invoiceForm.data.amount}
                                            onValueChange={(v) =>
                                                invoiceForm.setData('amount', Math.round(v.floatValue ?? 0))
                                            }
                                            className={fieldClass}
                                        />
                                        {invoiceForm.errors.amount && (
                                            <p className="mt-1 text-xs text-rose-600">{invoiceForm.errors.amount}</p>
                                        )}
                                    </div>

                                    <div>
                                        <label className={labelClass}>Tambahan Kuota Sesi (jika terkait kelas)</label>
                                        <input
                                            type="number"
                                            min={0}
                                            max={500}
                                            disabled={!invoiceForm.data.enrollment_id}
                                            value={invoiceForm.data.enrollment_id ? invoiceForm.data.sessions_added : 0}
                                            onChange={(e) =>
                                                invoiceForm.setData('sessions_added', Number(e.target.value))
                                            }
                                            className={`${fieldClass} disabled:opacity-50`}
                                        />
                                        {invoiceForm.errors.sessions_added && (
                                            <p className="mt-1 text-xs text-rose-600">
                                                {invoiceForm.errors.sessions_added}
                                            </p>
                                        )}
                                    </div>

                                    <div>
                                        <label className={labelClass}>Jatuh Tempo (Default +7 hari)</label>
                                        <input
                                            type="date"
                                            value={invoiceForm.data.due_date}
                                            onChange={(e) => invoiceForm.setData('due_date', e.target.value)}
                                            className={fieldClass}
                                        />
                                        {invoiceForm.errors.due_date && (
                                            <p className="mt-1 text-xs text-rose-600">{invoiceForm.errors.due_date}</p>
                                        )}
                                    </div>
                                </div>

                                <div className="mt-4 flex justify-end gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setShowCreateInvoice(false)}
                                        className="cursor-pointer rounded-xl border border-stone-200 px-4 py-2 text-xs font-semibold text-stone-600 hover:bg-paper-muted dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
                                    >
                                        Batal
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={invoiceForm.processing || students.length === 0}
                                        className="cursor-pointer rounded-xl bg-forest-700 px-5 py-2 text-xs font-semibold text-white transition hover:bg-forest-800 disabled:opacity-50 dark:bg-forest-600"
                                    >
                                        {invoiceForm.processing ? 'Menerbitkan...' : 'Terbitkan Tagihan'}
                                    </button>
                                </div>
                            </div>
                        </motion.form>
                    )}
                </AnimatePresence>

                {/* Financial Summary Strip */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
                            Pendapatan Bulan Ini
                        </div>
                        <div className="mt-2 text-2xl font-bold tracking-tight tabular-nums text-forest-700 dark:text-forest-300">
                            {formatRupiah(monthlyRevenue)}
                        </div>
                    </div>
                    <div className="rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-surface-dark">
                        <div className="text-xs font-medium text-stone-500 dark:text-stone-400">
                            Total Terverifikasi Lunas ({summary.paidCount})
                        </div>
                        <div className="mt-2 text-2xl font-bold tracking-tight tabular-nums text-ink dark:text-white">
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
                        <>
                            {/* Mobile Card List */}
                            <div className="divide-y divide-stone-100 md:hidden dark:divide-stone-800">
                                {filteredInvoices.map((inv) => {
                                    const badge = statusBadges[inv.status] ?? statusBadges.unpaid;
                                    return (
                                        <div key={inv.id} className="space-y-3 p-4">
                                            <div className="flex items-start justify-between gap-2">
                                                <div>
                                                    <div className="font-mono text-xs font-bold text-stone-700 dark:text-stone-300">
                                                        {inv.invoice_number}
                                                    </div>
                                                    <div className="mt-0.5 font-semibold text-ink dark:text-white">
                                                        {inv.student?.name ?? '—'}
                                                    </div>
                                                    <div className="text-xs text-stone-500 dark:text-stone-400">
                                                        {inv.student?.email}
                                                    </div>
                                                </div>
                                                <span
                                                    className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badge.classes}`}
                                                >
                                                    {badge.label}
                                                </span>
                                            </div>

                                            <div className="space-y-1.5 rounded-xl bg-paper px-3 py-2.5 text-xs dark:bg-ink-dark">
                                                <div className="font-medium text-ink dark:text-white">{inv.title}</div>
                                                <div className="flex flex-wrap items-center justify-between gap-2">
                                                    <span className="text-stone-500 dark:text-stone-400">
                                                        Jatuh tempo: {formatDateID(inv.due_date)}
                                                    </span>
                                                    <span className="text-sm font-bold tabular-nums text-ink dark:text-white">
                                                        {formatRupiah(inv.amount)}
                                                    </span>
                                                </div>
                                                {inv.sessions_added && inv.sessions_added > 0 ? (
                                                    <span className="inline-flex rounded-md bg-forest-50 px-2 py-0.5 text-[11px] font-semibold text-forest-800 dark:bg-forest-950/70 dark:text-forest-300">
                                                        +{inv.sessions_added} sesi kuota
                                                    </span>
                                                ) : null}
                                                {inv.payment_notes && (
                                                    <div className="border-t border-stone-200/80 pt-1.5 text-[11px] text-stone-600 dark:border-stone-800 dark:text-stone-400">
                                                        Catatan: {inv.payment_notes}
                                                    </div>
                                                )}
                                            </div>

                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <div>
                                                    {inv.payment_proof_url ? (
                                                        <button
                                                            type="button"
                                                            onClick={() => setPreviewInvoice(inv)}
                                                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-stone-200 bg-paper px-3 py-1.5 text-xs font-semibold text-forest-700 transition hover:bg-paper-muted dark:border-stone-700 dark:bg-ink-dark dark:text-forest-300"
                                                        >
                                                            <FileImage className="h-3.5 w-3.5" />
                                                            Lihat Bukti
                                                        </button>
                                                    ) : (
                                                        <span className="text-xs text-stone-400">Belum ada bukti</span>
                                                    )}
                                                </div>

                                                {inv.status === 'pending_verification' ? (
                                                    <div className="flex items-center gap-2">
                                                        <button
                                                            type="button"
                                                            disabled={processing}
                                                            onClick={() =>
                                                                setConfirmAction({ invoice: inv, type: 'verify' })
                                                            }
                                                            className="cursor-pointer rounded-lg bg-forest-700 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-forest-800 disabled:opacity-50 dark:bg-forest-600"
                                                        >
                                                            Verifikasi
                                                        </button>
                                                        <button
                                                            type="button"
                                                            disabled={processing}
                                                            onClick={() =>
                                                                setConfirmAction({ invoice: inv, type: 'reject' })
                                                            }
                                                            className="cursor-pointer rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 disabled:opacity-50 dark:border-rose-900 dark:text-rose-400"
                                                        >
                                                            Tolak
                                                        </button>
                                                    </div>
                                                ) : inv.status === 'paid' ? (
                                                    <Link
                                                        href={`/invoices/${inv.id}`}
                                                        className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-paper px-3 py-1.5 text-xs font-semibold text-forest-700 transition hover:bg-paper-muted dark:border-stone-700 dark:bg-ink-dark dark:text-forest-300"
                                                    >
                                                        <Printer className="h-3.5 w-3.5" />
                                                        Kuitansi
                                                    </Link>
                                                ) : null}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>

                            <div className="hidden overflow-x-auto md:block">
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
                                                    {inv.sessions_added && inv.sessions_added > 0 ? (
                                                        <span className="mt-1 inline-flex rounded-md bg-forest-50 px-2 py-0.5 text-[11px] font-semibold text-forest-800 dark:bg-forest-950/70 dark:text-forest-300">
                                                            +{inv.sessions_added} sesi kuota
                                                        </span>
                                                    ) : null}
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
                                                    ) : inv.status === 'paid' ? (
                                                        <Link
                                                            href={`/invoices/${inv.id}`}
                                                            className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-paper px-2.5 py-1.5 text-xs font-semibold text-forest-700 transition hover:bg-paper-muted dark:border-stone-700 dark:bg-ink-dark dark:text-forest-300 dark:hover:bg-stone-800"
                                                        >
                                                            <Printer className="h-3.5 w-3.5" />
                                                            Kuitansi
                                                        </Link>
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
                        </>
                    )}
                </div>

                {/* Payment Methods (Bank & QRIS) Management */}
                <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs dark:border-stone-800 dark:bg-surface-dark">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-4 dark:border-stone-800">
                        <div className="flex items-center gap-2">
                            <Building2 className="h-4 w-4 text-forest-700 dark:text-forest-400" />
                            <div>
                                <h2 className="text-sm font-bold text-ink dark:text-white">
                                    Rekening Bank &amp; QRIS Resmi
                                </h2>
                                <p className="text-xs text-stone-500 dark:text-stone-400">
                                    Ditampilkan di Portal Murid dan Wali Murid sebagai tujuan transfer resmi.
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="mt-5 grid gap-6 lg:grid-cols-12">
                        {/* Add Payment Method Form */}
                        <form onSubmit={handleCreateMethod} className="space-y-3.5 lg:col-span-5">
                            <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500">
                                Tambah Rekening / QRIS
                            </h3>
                            <div className="grid gap-3 sm:grid-cols-2">
                                <div>
                                    <label className={labelClass}>Nama Bank / Channel *</label>
                                    <input
                                        type="text"
                                        required
                                        placeholder="Mis. Bank BCA / QRIS"
                                        value={methodForm.data.bank_name}
                                        onChange={(e) => methodForm.setData('bank_name', e.target.value)}
                                        className={fieldClass}
                                    />
                                    {methodForm.errors.bank_name && (
                                        <p className="mt-1 text-xs text-rose-600">{methodForm.errors.bank_name}</p>
                                    )}
                                </div>
                                <div>
                                    <label className={labelClass}>No. Rekening / ID *</label>
                                    <input
                                        type="text"
                                        required
                                        placeholder="1234567890"
                                        value={methodForm.data.account_number}
                                        onChange={(e) => methodForm.setData('account_number', e.target.value)}
                                        className={fieldClass}
                                    />
                                    {methodForm.errors.account_number && (
                                        <p className="mt-1 text-xs text-rose-600">{methodForm.errors.account_number}</p>
                                    )}
                                </div>
                            </div>
                            <div className="grid gap-3 sm:grid-cols-3">
                                <div className="sm:col-span-2">
                                    <label className={labelClass}>Atas Nama *</label>
                                    <input
                                        type="text"
                                        required
                                        placeholder="Tiara Course Indonesia"
                                        value={methodForm.data.account_name}
                                        onChange={(e) => methodForm.setData('account_name', e.target.value)}
                                        className={fieldClass}
                                    />
                                    {methodForm.errors.account_name && (
                                        <p className="mt-1 text-xs text-rose-600">{methodForm.errors.account_name}</p>
                                    )}
                                </div>
                                <div>
                                    <label className={labelClass}>Urutan</label>
                                    <input
                                        type="number"
                                        min={0}
                                        max={999}
                                        value={methodForm.data.sort_order}
                                        onChange={(e) => methodForm.setData('sort_order', Number(e.target.value))}
                                        className={fieldClass}
                                    />
                                </div>
                            </div>
                            <div>
                                <label className={labelClass}>Instruksi Singkat (Opsional)</label>
                                <input
                                    type="text"
                                    placeholder="Mis. Sertakan nama murid pada berita transfer"
                                    value={methodForm.data.instructions}
                                    onChange={(e) => methodForm.setData('instructions', e.target.value)}
                                    className={fieldClass}
                                />
                            </div>
                            <div>
                                <label className={labelClass}>Gambar QRIS (Opsional, JPG/PNG maks. 4 MB)</label>
                                <input
                                    ref={newQrisRef}
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => methodForm.setData('qris_image', e.target.files?.[0] ?? null)}
                                    className="mt-1.5 block w-full text-xs text-stone-600 file:mr-2.5 file:cursor-pointer file:rounded-lg file:border-0 file:bg-forest-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-forest-800 hover:file:bg-forest-100 dark:text-stone-300 dark:file:bg-forest-950 dark:file:text-forest-200"
                                />
                                {methodForm.errors.qris_image && (
                                    <p className="mt-1 text-xs text-rose-600">{methodForm.errors.qris_image}</p>
                                )}
                            </div>
                            <div className="flex items-center justify-between pt-1">
                                <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-stone-700 dark:text-stone-300">
                                    <input
                                        type="checkbox"
                                        checked={methodForm.data.is_active}
                                        onChange={(e) => methodForm.setData('is_active', e.target.checked)}
                                        className="h-4 w-4 rounded border-stone-300 accent-forest-700"
                                    />
                                    Tampilkan di Portal
                                </label>
                                <button
                                    type="submit"
                                    disabled={methodForm.processing}
                                    className="cursor-pointer rounded-xl bg-forest-700 px-4 py-2 text-xs font-semibold text-white transition hover:bg-forest-800 disabled:opacity-50 dark:bg-forest-600"
                                >
                                    {methodForm.processing ? 'Menyimpan...' : 'Simpan Metode'}
                                </button>
                            </div>
                        </form>

                        {/* Existing Payment Methods List */}
                        <div className="space-y-3 lg:col-span-7">
                            <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500">
                                Daftar Metode Tersimpan ({paymentMethods.length})
                            </h3>
                            {paymentMethods.length === 0 ? (
                                <div className="rounded-xl border border-stone-200 bg-paper p-6 text-center text-xs text-stone-500 dark:border-stone-800 dark:bg-ink-dark">
                                    Belum ada rekening bank atau QRIS terdaftar.
                                </div>
                            ) : (
                                <div className="grid gap-3 sm:grid-cols-2">
                                    {paymentMethods.map((pm) => (
                                        <div
                                            key={pm.id}
                                            className="flex flex-col justify-between rounded-xl border border-stone-200 bg-paper p-4 dark:border-stone-800 dark:bg-ink-dark"
                                        >
                                            <div>
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="text-xs font-bold uppercase tracking-wider text-forest-700 dark:text-forest-400">
                                                        {pm.bank_name}
                                                    </span>
                                                    <span
                                                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                                            pm.is_active
                                                                ? 'bg-forest-50 text-forest-800 dark:bg-forest-950/70 dark:text-forest-300'
                                                                : 'bg-stone-200 text-stone-600 dark:bg-stone-800 dark:text-stone-400'
                                                        }`}
                                                    >
                                                        {pm.is_active ? 'Aktif' : 'Nonaktif'}
                                                    </span>
                                                </div>
                                                <p className="mt-1.5 font-mono text-sm font-bold text-ink dark:text-white">
                                                    {pm.account_number}
                                                </p>
                                                <p className="text-xs text-stone-600 dark:text-stone-400">
                                                    a.n. {pm.account_name}
                                                </p>
                                                {pm.instructions && (
                                                    <p className="mt-1.5 text-[11px] text-stone-500">
                                                        {pm.instructions}
                                                    </p>
                                                )}
                                                {pm.qris_image_url && (
                                                    <a
                                                        href={pm.qris_image_url}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-forest-700 hover:underline dark:text-forest-400"
                                                    >
                                                        <QrCode className="h-3.5 w-3.5" />
                                                        Gambar QRIS terlampir
                                                    </a>
                                                )}
                                            </div>
                                            <div className="mt-3 flex items-center justify-end gap-1.5 border-t border-stone-200/80 pt-2.5 dark:border-stone-800">
                                                <button
                                                    type="button"
                                                    onClick={() => openEditMethod(pm)}
                                                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs font-semibold text-stone-700 hover:bg-paper-muted dark:border-stone-700 dark:bg-surface-dark dark:text-stone-200 dark:hover:bg-stone-800"
                                                >
                                                    <Pencil className="h-3 w-3" />
                                                    Edit
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setDeleteMethodTarget(pm)}
                                                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400 dark:hover:bg-rose-950/60"
                                                >
                                                    <Trash2 className="h-3 w-3" />
                                                    Hapus
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </section>
            </div>

            {/* Edit Payment Method Modal */}
            <AnimatePresence>
                {editingMethod && (
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-label="Edit Metode Pembayaran"
                        className="fixed inset-0 z-50 flex items-center justify-center p-4"
                    >
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => {
                                if (!editMethodForm.processing) setEditingMethod(null);
                            }}
                            className="fixed inset-0 bg-stone-950/50 backdrop-blur-[2px]"
                        />
                        <motion.form
                            onSubmit={handleUpdateMethod}
                            initial={{ opacity: 0, scale: 0.96, y: 8 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.96, y: 8 }}
                            transition={{ duration: 0.16 }}
                            className="relative z-10 w-full max-w-md rounded-2xl border border-stone-200 bg-white p-6 shadow-2xl dark:border-stone-800 dark:bg-surface-dark"
                        >
                            <div className="flex items-center justify-between border-b border-stone-100 pb-3.5 dark:border-stone-800">
                                <h3 className="text-base font-bold text-ink dark:text-white">Edit Metode Pembayaran</h3>
                                <button
                                    type="button"
                                    onClick={() => setEditingMethod(null)}
                                    className="cursor-pointer rounded-lg p-1 text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>
                            <div className="mt-4 space-y-3">
                                <div>
                                    <label className={labelClass}>Nama Bank / Channel *</label>
                                    <input
                                        type="text"
                                        required
                                        value={editMethodForm.data.bank_name}
                                        onChange={(e) => editMethodForm.setData('bank_name', e.target.value)}
                                        className={fieldClass}
                                    />
                                </div>
                                <div>
                                    <label className={labelClass}>No. Rekening / ID *</label>
                                    <input
                                        type="text"
                                        required
                                        value={editMethodForm.data.account_number}
                                        onChange={(e) => editMethodForm.setData('account_number', e.target.value)}
                                        className={fieldClass}
                                    />
                                </div>
                                <div>
                                    <label className={labelClass}>Atas Nama *</label>
                                    <input
                                        type="text"
                                        required
                                        value={editMethodForm.data.account_name}
                                        onChange={(e) => editMethodForm.setData('account_name', e.target.value)}
                                        className={fieldClass}
                                    />
                                </div>
                                <div>
                                    <label className={labelClass}>Instruksi Singkat</label>
                                    <input
                                        type="text"
                                        value={editMethodForm.data.instructions}
                                        onChange={(e) => editMethodForm.setData('instructions', e.target.value)}
                                        className={fieldClass}
                                    />
                                </div>
                                <div>
                                    <label className={labelClass}>Ganti Gambar QRIS (Opsional)</label>
                                    <input
                                        ref={editQrisRef}
                                        type="file"
                                        accept="image/*"
                                        onChange={(e) =>
                                            editMethodForm.setData('qris_image', e.target.files?.[0] ?? null)
                                        }
                                        className="mt-1.5 block w-full text-xs text-stone-600 file:mr-2.5 file:cursor-pointer file:rounded-lg file:border-0 file:bg-forest-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-forest-800 dark:text-stone-300 dark:file:bg-forest-950"
                                    />
                                </div>
                                <div className="flex items-center justify-between pt-1">
                                    <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-stone-700 dark:text-stone-300">
                                        <input
                                            type="checkbox"
                                            checked={editMethodForm.data.is_active}
                                            onChange={(e) => editMethodForm.setData('is_active', e.target.checked)}
                                            className="h-4 w-4 rounded border-stone-300 accent-forest-700"
                                        />
                                        Aktif di Portal
                                    </label>
                                    <div className="flex items-center gap-2">
                                        <span className="text-xs text-stone-500">Urutan:</span>
                                        <input
                                            type="number"
                                            min={0}
                                            max={999}
                                            value={editMethodForm.data.sort_order}
                                            onChange={(e) =>
                                                editMethodForm.setData('sort_order', Number(e.target.value))
                                            }
                                            className="w-20 rounded-lg border border-stone-300 bg-white px-2.5 py-1 text-xs text-ink dark:border-stone-700 dark:bg-ink-dark dark:text-stone-100"
                                        />
                                    </div>
                                </div>
                            </div>
                            <div className="mt-6 flex justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => setEditingMethod(null)}
                                    className="cursor-pointer rounded-xl border border-stone-200 px-4 py-2 text-xs font-semibold text-stone-600 dark:border-stone-700 dark:text-stone-300"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={editMethodForm.processing}
                                    className="cursor-pointer rounded-xl bg-forest-700 px-4 py-2 text-xs font-semibold text-white hover:bg-forest-800 disabled:opacity-50 dark:bg-forest-600"
                                >
                                    {editMethodForm.processing ? 'Menyimpan...' : 'Simpan Perubahan'}
                                </button>
                            </div>
                        </motion.form>
                    </div>
                )}
            </AnimatePresence>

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
                        ? `Tagihan sebesar ${formatRupiah(confirmAction.invoice.amount)} atas nama ${confirmAction.invoice.student?.name ?? 'murid'} akan ditandai Lunas${confirmAction.invoice.sessions_added && confirmAction.invoice.sessions_added > 0 ? ` dan kuota bertambah +${confirmAction.invoice.sessions_added} sesi` : ''}.`
                        : 'Status tagihan akan berubah menjadi Ditolak sehingga murid atau wali murid dapat mengunggah ulang bukti transfer yang benar.'
                }
                confirmLabel={confirmAction?.type === 'verify' ? 'Ya, Tandai Lunas' : 'Ya, Tolak Bukti'}
                processingLabel={confirmAction?.type === 'verify' ? 'Memverifikasi...' : 'Menolak...'}
                variant={confirmAction?.type === 'verify' ? 'primary' : 'danger'}
                processing={processing}
                onConfirm={executeConfirmAction}
                onCancel={() => setConfirmAction(null)}
            />

            <ConfirmModal
                open={deleteMethodTarget !== null}
                title={deleteMethodTarget ? `Hapus metode pembayaran ${deleteMethodTarget.bank_name}?` : ''}
                description="Rekening/QRIS ini tidak akan lagi ditampilkan di Portal Murid dan Wali Murid."
                confirmLabel="Ya, Hapus"
                processingLabel="Menghapus..."
                variant="danger"
                processing={processing}
                onConfirm={handleDeleteMethod}
                onCancel={() => setDeleteMethodTarget(null)}
            />
        </AppLayout>
    );
}
