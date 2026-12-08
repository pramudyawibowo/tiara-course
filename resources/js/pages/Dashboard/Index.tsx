import { Form, Link } from '@inertiajs/react';
import { ExternalLink, Video } from 'lucide-react';
import AppLayout from '../../components/AppLayout';
import type { Enrollment, Invoice, User } from '../../types/course';
import { formatRupiah } from '../../types/course';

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
        label: 'Ditolak (Unggah Ulang)',
        classes: 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-900',
    },
};

export default function Dashboard({ role, students, guardian }: DashboardProps) {
    return (
        <AppLayout title={role === 'guardian' ? 'Portal Wali Murid' : 'Portal Murid'}>
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                        {role === 'guardian' ? 'Portal Wali Murid' : 'Portal Murid'}
                    </h1>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                        {role === 'guardian'
                            ? 'Pantau jadwal kelas dan status tagihan anak Anda.'
                            : 'Lihat jadwal kelas aktif dan kelola pembayaran Anda.'}
                    </p>
                </div>

                {role === 'guardian' && (
                    <Link
                        href="/register"
                        className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
                    >
                        + Daftarkan Anak Lain
                    </Link>
                )}
            </div>

            {guardian && (
                <div className="mt-6 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
                    <span className="font-medium text-slate-900 dark:text-white">Wali Murid Tertaut:</span>{' '}
                    {guardian.name} ({guardian.email})
                </div>
            )}

            {students.length === 0 ? (
                <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                    Belum ada data murid tertaut pada akun ini.
                </div>
            ) : (
                <div className="mt-8 space-y-10">
                    {students.map(({ student, enrollments, invoices }) => (
                        <section key={student.id} className="space-y-6">
                            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                                <div>
                                    <h2 className="text-lg font-bold text-slate-900 dark:text-white">{student.name}</h2>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                        {student.email} {student.phone ? `• ${student.phone}` : ''}
                                    </p>
                                </div>
                            </div>

                            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
                                <div className="border-b border-slate-100 px-5 py-3.5 dark:border-slate-800">
                                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                                        Jadwal Kelas Aktif
                                    </h3>
                                </div>
                                {enrollments.length === 0 ? (
                                    <p className="p-5 text-sm text-slate-500 dark:text-slate-400">
                                        Belum ada kelas aktif.
                                    </p>
                                ) : (
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-left text-sm">
                                            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                                                <tr>
                                                    <th className="px-4 py-3">Program</th>
                                                    <th className="px-4 py-3">Kelas</th>
                                                    <th className="px-4 py-3">Pengajar</th>
                                                    <th className="px-4 py-3">Hari &amp; Jam</th>
                                                    <th className="px-4 py-3">Platform</th>
                                                    <th className="px-4 py-3 text-right">Link Kelas</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                                {enrollments.map((enr) => (
                                                    <tr
                                                        key={enr.id}
                                                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                                                    >
                                                        <td className="px-4 py-3 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                                                            {enr.course_class?.program?.name ?? '-'}
                                                        </td>
                                                        <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                                                            {enr.course_class?.name ?? '-'}
                                                        </td>
                                                        <td className="px-4 py-3 text-xs text-slate-700 dark:text-slate-300">
                                                            {enr.course_class?.instructor_name ?? '-'}
                                                        </td>
                                                        <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-400">
                                                            <div>{enr.course_class?.schedule_days ?? '-'}</div>
                                                            <div className="text-slate-500">
                                                                {enr.course_class?.schedule_time ?? ''}
                                                            </div>
                                                        </td>
                                                        <td className="px-4 py-3 text-xs">
                                                            <span className="inline-flex items-center gap-1 font-medium text-indigo-700 dark:text-indigo-400">
                                                                <Video className="h-3.5 w-3.5" />
                                                                {enr.course_class?.meeting_platform ?? '-'}
                                                            </span>
                                                            {enr.course_class?.room && (
                                                                <div className="text-slate-500 dark:text-slate-400">
                                                                    {enr.course_class.room}
                                                                </div>
                                                            )}
                                                        </td>
                                                        <td className="px-4 py-3 text-right whitespace-nowrap">
                                                            {enr.course_class?.meeting_link ? (
                                                                <a
                                                                    href={enr.course_class.meeting_link}
                                                                    target="_blank"
                                                                    rel="noreferrer"
                                                                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700"
                                                                >
                                                                    <ExternalLink className="h-3.5 w-3.5" />
                                                                    Gabung
                                                                </a>
                                                            ) : (
                                                                <span className="text-xs text-slate-400">—</span>
                                                            )}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </div>

                            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
                                <div className="border-b border-slate-100 px-5 py-3.5 dark:border-slate-800">
                                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                                        Tagihan &amp; Pembayaran
                                    </h3>
                                </div>
                                {invoices.length === 0 ? (
                                    <p className="p-5 text-sm text-slate-500 dark:text-slate-400">Belum ada tagihan.</p>
                                ) : (
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-left text-sm">
                                            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                                                <tr>
                                                    <th className="px-4 py-3">No. Tagihan</th>
                                                    <th className="px-4 py-3">Keterangan</th>
                                                    <th className="px-4 py-3">Jatuh Tempo</th>
                                                    <th className="px-4 py-3 text-right">Nominal</th>
                                                    <th className="px-4 py-3">Status</th>
                                                    <th className="px-4 py-3">Unggah Bukti Transfer</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                                {invoices.map((inv) => {
                                                    const badge = invoiceBadges[inv.status] ?? invoiceBadges.unpaid;
                                                    const canUpload =
                                                        inv.status === 'unpaid' || inv.status === 'rejected';
                                                    return (
                                                        <tr
                                                            key={inv.id}
                                                            className="align-top hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                                                        >
                                                            <td className="px-4 py-3 whitespace-nowrap text-xs font-bold text-slate-600 dark:text-slate-300">
                                                                {inv.invoice_number}
                                                            </td>
                                                            <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">
                                                                {inv.title}
                                                            </td>
                                                            <td className="px-4 py-3 whitespace-nowrap text-xs text-slate-600 dark:text-slate-400">
                                                                {inv.due_date ?? '—'}
                                                            </td>
                                                            <td className="px-4 py-3 text-right font-bold whitespace-nowrap text-slate-900 dark:text-white">
                                                                {formatRupiah(inv.amount)}
                                                            </td>
                                                            <td className="px-4 py-3 whitespace-nowrap">
                                                                <span
                                                                    className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badge.classes}`}
                                                                >
                                                                    {badge.label}
                                                                </span>
                                                            </td>
                                                            <td className="px-4 py-3">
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
                                                                                    className="w-44 text-xs text-slate-600 file:mr-2 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-indigo-700 hover:file:bg-indigo-100 dark:text-slate-300 dark:file:bg-indigo-950 dark:file:text-indigo-300"
                                                                                />
                                                                                <input
                                                                                    name="notes"
                                                                                    type="text"
                                                                                    placeholder="Catatan..."
                                                                                    className="w-28 rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                                                                />
                                                                                <button
                                                                                    type="submit"
                                                                                    disabled={processing}
                                                                                    className="cursor-pointer rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
                                                                                >
                                                                                    {processing ? 'Proses...' : 'Kirim'}
                                                                                </button>
                                                                                {errors.proof && (
                                                                                    <p className="w-full text-xs text-rose-600 dark:text-rose-400">
                                                                                        {errors.proof}
                                                                                    </p>
                                                                                )}
                                                                            </>
                                                                        )}
                                                                    </Form>
                                                                ) : (
                                                                    <span className="text-xs text-slate-400">
                                                                        Sudah diunggah
                                                                    </span>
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
                    ))}
                </div>
            )}
        </AppLayout>
    );
}
