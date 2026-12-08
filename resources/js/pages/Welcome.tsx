import { Link } from '@inertiajs/react';
import { Video } from 'lucide-react';
import AppLayout from '../components/AppLayout';
import type { Program } from '../types/course';
import { formatRupiah } from '../types/course';

interface WelcomeProps {
    programs: Program[];
}

export default function Welcome({ programs }: WelcomeProps) {
    const classRows = programs.flatMap((program) =>
        (program.course_classes ?? []).map((cls) => ({
            ...cls,
            programName: program.name,
            programFee: program.fee,
        })),
    );

    return (
        <AppLayout title="Kursus Bahasa Inggris">
            <section className="overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-600 via-indigo-700 to-slate-900 px-6 py-12 text-white shadow-sm sm:px-12 sm:py-14">
                <div className="max-w-2xl">
                    <span className="inline-flex items-center rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-indigo-100 backdrop-blur">
                        Kelas Online Interaktif (Zoom Meeting &amp; Google Meet)
                    </span>
                    <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-5xl">
                        Belajar Bahasa Inggris Lebih Percaya Diri di Tiara Course
                    </h1>
                    <p className="mt-4 text-base leading-relaxed text-indigo-100 sm:text-lg">
                        Program terstruktur untuk anak-anak, remaja, hingga persiapan TOEFL/IELTS bersama pengajar
                        berpengalaman. Daftar online dalam beberapa menit dan pantau jadwal serta tagihan langsung dari
                        portal murid maupun wali murid.
                    </p>
                    <div className="mt-8 flex flex-wrap gap-3">
                        <Link
                            href="/register"
                            className="rounded-xl bg-white px-5 py-3 text-sm font-semibold text-indigo-700 shadow-xs transition hover:bg-indigo-50"
                        >
                            Daftar Les Sekarang
                        </Link>
                        <Link
                            href="/register/status"
                            className="rounded-xl border border-white/30 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/20"
                        >
                            Cek Status Pendaftaran
                        </Link>
                    </div>
                </div>
            </section>

            <section className="mt-10 space-y-8">
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-4 dark:border-slate-800">
                        <div>
                            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Daftar Program Kursus</h2>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                Bandingkan level, jumlah pertemuan, dan biaya paket yang tersedia.
                            </p>
                        </div>
                        <Link
                            href="/register"
                            className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
                        >
                            Formulir Pendaftaran &rarr;
                        </Link>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                                <tr>
                                    <th className="px-5 py-3">Program</th>
                                    <th className="px-5 py-3">Level</th>
                                    <th className="px-5 py-3">Pertemuan</th>
                                    <th className="px-5 py-3 text-right">Harga / Pertemuan</th>
                                    <th className="px-5 py-3 text-right">Biaya Paket</th>
                                    <th className="px-5 py-3 text-right">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {programs.map((program) => (
                                    <tr key={program.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                                        <td className="px-5 py-4">
                                            <div className="font-bold text-slate-900 dark:text-white">
                                                {program.name}
                                            </div>
                                            <div className="mt-0.5 max-w-md text-xs text-slate-500 dark:text-slate-400">
                                                {program.description}
                                            </div>
                                        </td>
                                        <td className="px-5 py-4 whitespace-nowrap">
                                            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                                                {program.level}
                                            </span>
                                        </td>
                                        <td className="px-5 py-4 whitespace-nowrap text-xs font-medium text-slate-700 dark:text-slate-300">
                                            {program.sessions_count}x pertemuan
                                        </td>
                                        <td className="px-5 py-4 text-right whitespace-nowrap text-xs text-slate-600 dark:text-slate-400">
                                            {formatRupiah(
                                                Math.round(program.fee / Math.max(1, program.sessions_count)),
                                            )}
                                            {program.fee < program.sessions_count * 50000 && (
                                                <span className="ml-1.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                                                    Hemat
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-5 py-4 text-right font-bold whitespace-nowrap text-slate-900 dark:text-white">
                                            {formatRupiah(program.fee)}
                                        </td>
                                        <td className="px-5 py-4 text-right whitespace-nowrap">
                                            <Link
                                                href={`/register?program=${program.id}`}
                                                className="inline-block rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700"
                                            >
                                                Daftar
                                            </Link>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
                    <div className="border-b border-slate-100 px-6 py-4 dark:border-slate-800">
                        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                            Jadwal Kelas Online Tersedia
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            Link Zoom Meeting / Google Meet akan tampil di Portal Murid setelah pendaftaran disetujui.
                        </p>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                                <tr>
                                    <th className="px-5 py-3">Kelas</th>
                                    <th className="px-5 py-3">Program</th>
                                    <th className="px-5 py-3">Pengajar</th>
                                    <th className="px-5 py-3">Hari &amp; Jam</th>
                                    <th className="px-5 py-3">Platform</th>
                                    <th className="px-5 py-3 text-right">Kuota</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {classRows.map((cls) => (
                                    <tr key={cls.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                                        <td className="px-5 py-3.5 font-semibold text-slate-900 dark:text-white">
                                            {cls.name}
                                        </td>
                                        <td className="px-5 py-3.5 text-xs font-medium text-indigo-600 dark:text-indigo-400">
                                            {cls.programName}
                                        </td>
                                        <td className="px-5 py-3.5 text-xs text-slate-700 dark:text-slate-300">
                                            {cls.instructor_name}
                                        </td>
                                        <td className="px-5 py-3.5 text-xs text-slate-600 dark:text-slate-400">
                                            <div>{cls.schedule_days}</div>
                                            <div className="text-slate-500 dark:text-slate-500">
                                                {cls.schedule_time}
                                            </div>
                                        </td>
                                        <td className="px-5 py-3.5 text-xs">
                                            <span className="inline-flex items-center gap-1 font-medium text-slate-800 dark:text-slate-200">
                                                <Video className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                                                {cls.meeting_platform}
                                            </span>
                                        </td>
                                        <td className="px-5 py-3.5 text-right text-xs text-slate-600 dark:text-slate-400">
                                            {cls.capacity} murid
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </section>
        </AppLayout>
    );
}
