import { Form, Link } from '@inertiajs/react';
import { Calendar, ExternalLink, FileImage, Plus, Shield, Upload, Video } from 'lucide-react';
import AppLayout from '../../components/AppLayout';
import type { Enrollment, Invoice, User } from '../../types/course';
import { formatDateID, formatRupiah } from '../../types/course';

interface StudentOverview {
    student: User;
    enrollments: Enrollment[];
    invoices: Invoice[];
}

interface DashboardProps {
    role: 'student' | 'guardian';
    students: StudentOverview[];
    guardian?: User | null;
}

const invoiceBadges: Record<string, { label: string; classes: string }> = {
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
        label: 'Ditolak (Unggah Ulang)',
        classes: 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300',
    },
};

export default function Dashboard({ role, students, guardian }: DashboardProps) {
    return (
        <AppLayout title={role === 'guardian' ? 'Portal Wali Murid' : 'Portal Murid'}>
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-stone-200 pb-6 dark:border-stone-800">
                <div>
                    <span className="text-xs font-semibold uppercase tracking-widest text-forest-700 dark:text-forest-400">
                        {role === 'guardian' ? 'Pemantauan Orang Tua / Wali' : 'Area Belajar'}
                    </span>
                    <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl dark:text-white">
                        {role === 'guardian' ? 'Portal Wali Murid' : 'Portal Murid'}
                    </h1>
                    <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
                        {role === 'guardian'
                            ? 'Pantau jadwal kelas online dan kelola pembayaran kursus putra-putri Anda.'
                            : 'Akses jadwal kelas live, tautan ruang belajar, dan riwayat pembayaran Anda.'}
                    </p>
                </div>

                {role === 'guardian' && (
                    <Link
                        href="/register"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-forest-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-forest-800 dark:bg-forest-600 dark:hover:bg-forest-500"
                    >
                        <Plus className="h-4 w-4" />
                        Daftarkan Anak Lain
                    </Link>
                )}
            </div>

            {guardian && (
                <div className="mt-6 flex items-center gap-3 rounded-xl border border-stone-200 bg-white px-4 py-3 text-sm text-stone-700 dark:border-stone-800 dark:bg-surface-dark dark:text-stone-300">
                    <Shield className="h-4 w-4 shrink-0 text-forest-700 dark:text-forest-400" />
                    <div>
                        <span className="font-semibold text-ink dark:text-white">Wali Murid Tertaut:</span>{' '}
                        {guardian.name} ({guardian.email})
                    </div>
                </div>
            )}

            {students.length === 0 ? (
                <div className="mt-8 rounded-2xl border border-stone-200 bg-white p-10 text-center text-sm text-stone-500 dark:border-stone-800 dark:bg-surface-dark dark:text-stone-400">
                    Belum ada data murid tertaut pada akun ini.
                </div>
            ) : (
                <div className="mt-8 space-y-10">
                    {students.map(({ student, enrollments, invoices }) => {
                        const unpaidCount = invoices.filter(
                            (inv) => inv.status === 'unpaid' || inv.status === 'rejected',
                        ).length;

                        return (
                            <section key={student.id} className="space-y-6">
                                <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-stone-200 bg-white px-5 py-4 shadow-xs dark:border-stone-800 dark:bg-surface-dark">
                                    <div>
                                        <h2 className="text-lg font-bold text-ink dark:text-white">{student.name}</h2>
                                        <p className="text-xs text-stone-500 dark:text-stone-400">
                                            {student.email} {student.phone ? `• ${student.phone}` : ''}
                                        </p>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2 text-xs">
                                        <span className="rounded-lg border border-stone-200 bg-paper px-3 py-1 font-medium tabular-nums text-stone-700 dark:border-stone-700 dark:bg-ink-dark dark:text-stone-300">
                                            {enrollments.length} Kelas Aktif
                                        </span>
                                        {unpaidCount > 0 && (
                                            <span className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1 font-semibold tabular-nums text-amber-800 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-300">
                                                {unpaidCount} Tagihan Perlu Dibayar
                                            </span>
                                        )}
                                    </div>
                                </div>

                                {/* Active Classes */}
                                <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xs dark:border-stone-800 dark:bg-surface-dark">
                                    <div className="flex items-center justify-between border-b border-stone-100 px-5 py-4 dark:border-stone-800">
                                        <div className="flex items-center gap-2">
                                            <Calendar className="h-4 w-4 text-forest-700 dark:text-forest-400" />
                                            <h3 className="text-sm font-bold text-ink dark:text-white">
                                                Jadwal Kelas Aktif
                                            </h3>
                                        </div>
                                    </div>
                                    {enrollments.length === 0 ? (
                                        <p className="p-6 text-sm text-stone-500 dark:text-stone-400">
                                            Belum ada kelas aktif untuk murid ini.
                                        </p>
                                    ) : (
                                        <div className="overflow-x-auto">
                                            <table className="w-full text-left text-sm">
                                                <thead className="bg-paper-muted/70 text-[11px] font-semibold uppercase tracking-wider text-stone-500 dark:bg-ink-dark/70 dark:text-stone-400">
                                                    <tr>
                                                        <th className="px-4 py-3">Program</th>
                                                        <th className="px-4 py-3">Kelas</th>
                                                        <th className="px-4 py-3">Pengajar</th>
                                                        <th className="px-4 py-3">Hari &amp; Jam</th>
                                                        <th className="px-4 py-3">Platform</th>
                                                        <th className="px-4 py-3 text-right">Akses Kelas</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                                                    {enrollments.map((enr) => (
                                                        <tr
                                                            key={enr.id}
                                                            className="hover:bg-paper/70 dark:hover:bg-stone-800/30"
                                                        >
                                                            <td className="px-4 py-3.5 text-xs font-semibold text-forest-700 dark:text-forest-300">
                                                                {enr.course_class?.program?.name ?? '—'}
                                                            </td>
                                                            <td className="px-4 py-3.5 font-semibold text-ink dark:text-white">
                                                                {enr.course_class?.name ?? '—'}
                                                            </td>
                                                            <td className="px-4 py-3.5 text-xs text-stone-700 dark:text-stone-300">
                                                                {enr.course_class?.instructor_name ?? '—'}
                                                            </td>
                                                            <td className="px-4 py-3.5 text-xs text-stone-600 dark:text-stone-400">
                                                                <div className="font-medium text-ink dark:text-stone-200">
                                                                    {enr.course_class?.schedule_days ?? '—'}
                                                                </div>
                                                                <div>{enr.course_class?.schedule_time ?? ''}</div>
                                                            </td>
                                                            <td className="px-4 py-3.5 text-xs">
                                                                <span className="inline-flex items-center gap-1 font-medium text-forest-700 dark:text-forest-300">
                                                                    <Video className="h-3.5 w-3.5" />
                                                                    {enr.course_class?.meeting_platform ?? '—'}
                                                                </span>
                                                                {enr.course_class?.room && (
                                                                    <div className="mt-0.5 text-stone-500 dark:text-stone-400">
                                                                        {enr.course_class.room}
                                                                    </div>
                                                                )}
                                                            </td>
                                                            <td className="px-4 py-3.5 text-right whitespace-nowrap">
                                                                {enr.course_class?.meeting_link ? (
                                                                    <a
                                                                        href={enr.course_class.meeting_link}
                                                                        target="_blank"
                                                                        rel="noreferrer"
                                                                        className="inline-flex items-center gap-1.5 rounded-xl bg-forest-700 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-forest-800 dark:bg-forest-600 dark:hover:bg-forest-500"
                                                                    >
                                                                        <ExternalLink className="h-3.5 w-3.5" />
                                                                        Gabung Kelas
                                                                    </a>
                                                                ) : (
                                                                    <span className="text-xs text-stone-400">
                                                                        Menunggu link
                                                                    </span>
                                                                )}
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    )}
                                </div>

                                {/* Invoices */}
                                <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xs dark:border-stone-800 dark:bg-surface-dark">
                                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 px-5 py-4 dark:border-stone-800">
                                        <div className="flex items-center gap-2">
                                            <Upload className="h-4 w-4 text-forest-700 dark:text-forest-400" />
                                            <h3 className="text-sm font-bold text-ink dark:text-white">
                                                Tagihan &amp; Pembayaran
                                            </h3>
                                        </div>
                                        <span className="text-[11px] text-stone-500 dark:text-stone-400">
                                            Bukti transfer format JPG/PNG/WebP (maks. 4 MB)
                                        </span>
                                    </div>
                                    {invoices.length === 0 ? (
                                        <p className="p-6 text-sm text-stone-500 dark:text-stone-400">
                                            Belum ada tagihan.
                                        </p>
                                    ) : (
                                        <div className="overflow-x-auto">
                                            <table className="w-full text-left text-sm">
                                                <thead className="bg-paper-muted/70 text-[11px] font-semibold uppercase tracking-wider text-stone-500 dark:bg-ink-dark/70 dark:text-stone-400">
                                                    <tr>
                                                        <th className="px-4 py-3">No. Tagihan</th>
                                                        <th className="px-4 py-3">Keterangan</th>
                                                        <th className="px-4 py-3">Jatuh Tempo</th>
                                                        <th className="px-4 py-3 text-right">Nominal</th>
                                                        <th className="px-4 py-3">Status</th>
                                                        <th className="px-4 py-3">Bukti Pembayaran</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                                                    {invoices.map((inv) => {
                                                        const badge = invoiceBadges[inv.status] ?? invoiceBadges.unpaid;
                                                        const canUpload =
                                                            inv.status === 'unpaid' || inv.status === 'rejected';
                                                        return (
                                                            <tr
                                                                key={inv.id}
                                                                className="align-top hover:bg-paper/70 dark:hover:bg-stone-800/30"
                                                            >
                                                                <td className="px-4 py-3.5 font-mono text-xs font-semibold whitespace-nowrap text-stone-700 dark:text-stone-300">
                                                                    {inv.invoice_number}
                                                                </td>
                                                                <td className="px-4 py-3.5">
                                                                    <div className="font-medium text-ink dark:text-white">
                                                                        {inv.title}
                                                                    </div>
                                                                    {inv.payment_notes && (
                                                                        <div className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
                                                                            Catatan: {inv.payment_notes}
                                                                        </div>
                                                                    )}
                                                                </td>
                                                                <td className="px-4 py-3.5 text-xs whitespace-nowrap tabular-nums text-stone-600 dark:text-stone-400">
                                                                    {formatDateID(inv.due_date)}
                                                                </td>
                                                                <td className="px-4 py-3.5 text-right font-bold whitespace-nowrap tabular-nums text-ink dark:text-white">
                                                                    {formatRupiah(inv.amount)}
                                                                </td>
                                                                <td className="px-4 py-3.5 whitespace-nowrap">
                                                                    <span
                                                                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badge.classes}`}
                                                                    >
                                                                        {badge.label}
                                                                    </span>
                                                                </td>
                                                                <td className="px-4 py-3.5">
                                                                    {canUpload ? (
                                                                        <Form
                                                                            action={`/invoices/${inv.id}/proof`}
                                                                            method="post"
                                                                            className="flex flex-wrap items-center gap-2"
                                                                        >
                                                                            {({ errors, processing }) => (
                                                                                <>
                                                                                    <input
                                                                                        name="proof"
                                                                                        type="file"
                                                                                        accept="image/*"
                                                                                        required
                                                                                        className="w-48 text-xs text-stone-600 file:mr-2 file:cursor-pointer file:rounded-lg file:border-0 file:bg-forest-50 file:px-2.5 py-1 file:text-xs file:font-semibold file:text-forest-800 hover:file:bg-forest-100 dark:text-stone-300 dark:file:bg-forest-950 dark:file:text-forest-200"
                                                                                    />
                                                                                    <input
                                                                                        name="notes"
                                                                                        type="text"
                                                                                        placeholder="Catatan (mis. BCA a.n Budi)"
                                                                                        className="w-40 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-ink placeholder:text-stone-400 focus:border-forest-600 focus:outline-none dark:border-stone-700 dark:bg-ink-dark dark:text-stone-100"
                                                                                    />
                                                                                    <button
                                                                                        type="submit"
                                                                                        disabled={processing}
                                                                                        className="cursor-pointer rounded-lg bg-forest-700 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-forest-800 disabled:opacity-50 dark:bg-forest-600 dark:hover:bg-forest-500"
                                                                                    >
                                                                                        {processing
                                                                                            ? 'Mengunggah...'
                                                                                            : 'Kirim Bukti'}
                                                                                    </button>
                                                                                    {errors.proof && (
                                                                                        <p className="w-full text-xs text-rose-600 dark:text-rose-400">
                                                                                            {errors.proof}
                                                                                        </p>
                                                                                    )}
                                                                                    {errors.notes && (
                                                                                        <p className="w-full text-xs text-rose-600 dark:text-rose-400">
                                                                                            {errors.notes}
                                                                                        </p>
                                                                                    )}
                                                                                </>
                                                                            )}
                                                                        </Form>
                                                                    ) : (
                                                                        <div className="flex items-center gap-2">
                                                                            {inv.payment_proof_url ? (
                                                                                <a
                                                                                    href={inv.payment_proof_url}
                                                                                    target="_blank"
                                                                                    rel="noreferrer"
                                                                                    className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-paper px-2.5 py-1 text-xs font-medium text-forest-700 transition hover:bg-paper-muted dark:border-stone-700 dark:bg-ink-dark dark:text-forest-300"
                                                                                >
                                                                                    <FileImage className="h-3.5 w-3.5" />
                                                                                    Lihat Bukti
                                                                                </a>
                                                                            ) : (
                                                                                <span className="text-xs text-stone-400">
                                                                                    Sudah diunggah
                                                                                </span>
                                                                            )}
                                                                        </div>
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
                            </section>
                        );
                    })}
                </div>
            )}
        </AppLayout>
    );
}
