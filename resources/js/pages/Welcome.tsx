import { Head, Link, usePage } from '@inertiajs/react';
import { motion } from 'framer-motion';
import {
    ArrowRight,
    Calendar,
    CheckCircle2,
    Clock,
    GraduationCap,
    Mail,
    MessageCircle,
    Sparkles,
    Users,
    Video,
} from 'lucide-react';
import ThemeSwitcher from '../components/ThemeSwitcher';
import type { LandingContent, Program, SharedPageProps } from '../types/course';
import { formatRupiah } from '../types/course';

interface WelcomeProps {
    programs: Program[];
    landing: LandingContent;
}

const fadeUp = {
    initial: { opacity: 0, y: 20 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, margin: '-40px' },
    transition: { duration: 0.45, ease: 'easeOut' as const },
};

export default function Welcome({ programs, landing }: WelcomeProps) {
    const page = usePage<SharedPageProps>();
    const user = page.props.auth?.user ?? null;

    const classCards = programs.flatMap((program) =>
        (program.course_classes ?? []).map((cls) => ({
            ...cls,
            programName: program.name,
            programLevel: program.level,
            programId: program.id,
        })),
    );

    const stats = [
        { value: landing.stat_1_value, label: landing.stat_1_label },
        { value: landing.stat_2_value, label: landing.stat_2_label },
        { value: landing.stat_3_value, label: landing.stat_3_label },
    ];

    const steps = [
        {
            num: '01',
            title: 'Pilih Program & Daftar Online',
            desc: 'Isi data calon murid serta preferensi jadwal. Data wali murid bisa ditambahkan secara opsional.',
        },
        {
            num: '02',
            title: 'Verifikasi & Penempatan Kelas',
            desc: 'Admin memverifikasi pendaftaran, membuat akun portal, dan menempatkan murid ke kelas yang tepat.',
        },
        {
            num: '03',
            title: 'Bayar & Gabung Kelas Live',
            desc: 'Unggah bukti transfer di portal lalu langsung bergabung lewat link Zoom Meeting atau Google Meet.',
        },
    ];

    return (
        <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
            <Head title="Tiara Course — Kursus Bahasa Inggris Online" />

            {/* Top Navbar */}
            <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-950/85">
                <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
                    <Link href="/" className="flex items-center gap-2.5">
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
                            <GraduationCap className="h-5 w-5" />
                        </span>
                        <div>
                            <div className="text-sm font-bold leading-tight text-slate-900 dark:text-white">
                                Tiara Course
                            </div>
                            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                                English Academy
                            </div>
                        </div>
                    </Link>

                    <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex dark:text-slate-300">
                        <a href="#keunggulan" className="transition hover:text-indigo-600 dark:hover:text-indigo-400">
                            Keunggulan
                        </a>
                        <a href="#program" className="transition hover:text-indigo-600 dark:hover:text-indigo-400">
                            Program
                        </a>
                        <a href="#jadwal" className="transition hover:text-indigo-600 dark:hover:text-indigo-400">
                            Jadwal Kelas
                        </a>
                        <a href="#cara-daftar" className="transition hover:text-indigo-600 dark:hover:text-indigo-400">
                            Cara Daftar
                        </a>
                        <Link
                            href="/register/status"
                            className="transition hover:text-indigo-600 dark:hover:text-indigo-400"
                        >
                            Cek Status
                        </Link>
                    </nav>

                    <div className="flex items-center gap-2.5">
                        <ThemeSwitcher compact />

                        {user ? (
                            <Link
                                href={user.role === 'admin' ? '/admin' : '/dashboard'}
                                className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
                            >
                                {user.role === 'admin' ? 'Dashboard Admin' : 'Portal Saya'}
                            </Link>
                        ) : (
                            <>
                                <Link
                                    href="/login"
                                    className="rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                                >
                                    Masuk
                                </Link>
                                <Link
                                    href="/register"
                                    className="hidden rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 sm:inline-flex"
                                >
                                    Daftar Sekarang
                                </Link>
                            </>
                        )}
                    </div>
                </div>
            </header>

            <main>
                {/* Split Hero Section */}
                <section className="relative overflow-hidden bg-gradient-to-b from-indigo-50/70 via-white to-slate-50 pt-12 pb-16 sm:pt-16 sm:pb-24 dark:from-indigo-950/30 dark:via-slate-950 dark:to-slate-950">
                    <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12">
                        <motion.div
                            initial={{ opacity: 0, y: 18 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.5, ease: 'easeOut' }}
                            className="lg:col-span-6"
                        >
                            <span className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1.5 text-xs font-semibold text-indigo-700 dark:border-indigo-900 dark:bg-indigo-950/70 dark:text-indigo-300">
                                <Sparkles className="h-3.5 w-3.5" />
                                {landing.hero_badge}
                            </span>

                            <h1 className="mt-5 text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl sm:leading-[1.12] dark:text-white">
                                {landing.hero_title}
                            </h1>

                            <p className="mt-5 text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
                                {landing.hero_subtitle}
                            </p>

                            <div className="mt-8 flex flex-wrap gap-3">
                                <Link
                                    href="/register"
                                    className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
                                >
                                    {landing.hero_cta_primary}
                                    <ArrowRight className="h-4 w-4" />
                                </Link>
                                <Link
                                    href="/register/status"
                                    className="rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                                >
                                    {landing.hero_cta_secondary}
                                </Link>
                            </div>

                            {/* Stats strip */}
                            <div className="mt-10 grid grid-cols-3 gap-4 border-t border-slate-200/80 pt-7 dark:border-slate-800">
                                {stats.map((item) => (
                                    <div key={item.label}>
                                        <div className="text-xl font-bold text-slate-900 sm:text-2xl dark:text-white">
                                            {item.value}
                                        </div>
                                        <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                                            {item.label}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </motion.div>

                        <motion.div
                            initial={{ opacity: 0, scale: 0.96 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ duration: 0.55, delay: 0.1, ease: 'easeOut' }}
                            className="relative lg:col-span-6"
                        >
                            <div className="relative overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-2 shadow-xl dark:border-slate-800 dark:bg-slate-900">
                                <img
                                    src={landing.hero_image_url}
                                    alt="Belajar bahasa Inggris online di Tiara Course"
                                    className="aspect-[4/3] w-full rounded-2xl object-cover"
                                />
                            </div>

                            <motion.div
                                animate={{ y: [0, -6, 0] }}
                                transition={{ duration: 4, repeat: Number.POSITIVE_INFINITY, ease: 'easeInOut' }}
                                className="mt-4 inline-flex items-center gap-3 rounded-2xl border border-slate-200 bg-white/95 px-4 py-3 shadow-lg backdrop-blur sm:absolute sm:-bottom-5 sm:left-6 sm:mt-0 dark:border-slate-700 dark:bg-slate-900/95"
                            >
                                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                                    <Video className="h-5 w-5" />
                                </span>
                                <div>
                                    <div className="text-xs font-bold text-slate-900 dark:text-white">
                                        Kelas Live Interaktif
                                    </div>
                                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                        Zoom Meeting &amp; Google Meet
                                    </div>
                                </div>
                            </motion.div>
                        </motion.div>
                    </div>
                </section>

                {/* About / Experience Split Section */}
                <section id="keunggulan" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
                    <motion.div {...fadeUp} className="grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
                        <div className="order-2 lg:order-1 lg:col-span-6">
                            <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white p-2 shadow-lg dark:border-slate-800 dark:bg-slate-900">
                                <img
                                    src={landing.about_image_url}
                                    alt="Suasana kelas online interaktif"
                                    className="aspect-[4/3] w-full rounded-2xl object-cover"
                                />
                            </div>
                        </div>

                        <div className="order-1 lg:order-2 lg:col-span-6">
                            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                                Kenapa Tiara Course
                            </span>
                            <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                                {landing.about_title}
                            </h2>
                            <p className="mt-4 text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">
                                {landing.about_description}
                            </p>

                            <ul className="mt-6 space-y-3 text-sm text-slate-700 dark:text-slate-300">
                                {[
                                    'Kelas kelompok kecil agar setiap murid aktif berbicara',
                                    'Hitungan paket jelas per pertemuan — bisa coba 1x atau paket 20x',
                                    'Portal khusus murid & wali murid untuk jadwal, link kelas, dan tagihan',
                                ].map((point) => (
                                    <li key={point} className="flex items-start gap-2.5">
                                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                                        <span>{point}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </motion.div>
                </section>

                {/* Programs Cards (No Tables) */}
                <section id="program" className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
                    <motion.div {...fadeUp} className="mx-auto max-w-2xl text-center">
                        <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                            Program Belajar
                        </span>
                        <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                            {landing.programs_title}
                        </h2>
                        <p className="mt-2 text-sm text-slate-600 sm:text-base dark:text-slate-400">
                            {landing.programs_subtitle}
                        </p>
                    </motion.div>

                    <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                        {programs.map((program, idx) => {
                            const perSession = Math.round(program.fee / Math.max(1, program.sessions_count));
                            const isPromo = program.fee < program.sessions_count * 50000;
                            return (
                                <motion.div
                                    key={program.id}
                                    initial={{ opacity: 0, y: 18 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    viewport={{ once: true, margin: '-30px' }}
                                    transition={{ duration: 0.35, delay: idx * 0.06 }}
                                    whileHover={{ y: -4 }}
                                    className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:border-indigo-300 hover:shadow-lg dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700"
                                >
                                    <div>
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                                                {program.sessions_count}x Pertemuan
                                            </span>
                                            {isPromo && (
                                                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                                                    Paket Hemat
                                                </span>
                                            )}
                                        </div>

                                        <h3 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
                                            {program.name}
                                        </h3>
                                        <div className="mt-1 text-xs font-medium text-indigo-600 dark:text-indigo-400">
                                            {program.level}
                                        </div>
                                        <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                                            {program.description}
                                        </p>
                                    </div>

                                    <div className="mt-6 border-t border-slate-100 pt-4 dark:border-slate-800">
                                        <div className="text-xs text-slate-500 dark:text-slate-400">
                                            {formatRupiah(perSession)} / pertemuan
                                        </div>
                                        <div className="mt-0.5 text-2xl font-bold text-slate-900 dark:text-white">
                                            {formatRupiah(program.fee)}
                                        </div>
                                        <Link
                                            href={`/register?program=${program.id}`}
                                            className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
                                        >
                                            Pilih Program
                                            <ArrowRight className="h-4 w-4" />
                                        </Link>
                                    </div>
                                </motion.div>
                            );
                        })}
                    </div>
                </section>

                {/* Online Class Schedule Cards (No Tables) */}
                <section id="jadwal" className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
                    <motion.div {...fadeUp} className="flex flex-wrap items-end justify-between gap-4">
                        <div>
                            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                                Jadwal Live
                            </span>
                            <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                                Jadwal Kelas Online Tersedia
                            </h2>
                            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                                Link Zoom Meeting &amp; Google Meet dibagikan melalui Portal Murid setelah pendaftaran
                                disetujui.
                            </p>
                        </div>
                        <Link
                            href="/register"
                            className="text-sm font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
                        >
                            Daftar Sekarang &rarr;
                        </Link>
                    </motion.div>

                    <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                        {classCards.map((cls, idx) => (
                            <motion.div
                                key={cls.id}
                                initial={{ opacity: 0, y: 16 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true, margin: '-30px' }}
                                transition={{ duration: 0.35, delay: idx * 0.06 }}
                                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:border-indigo-200 dark:border-slate-800 dark:bg-slate-900"
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div>
                                        <div className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                                            {cls.programName}
                                        </div>
                                        <h3 className="mt-1 text-base font-bold text-slate-900 dark:text-white">
                                            {cls.name}
                                        </h3>
                                    </div>
                                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                                        <Video className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                                        {cls.meeting_platform}
                                    </span>
                                </div>

                                <div className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
                                    <div className="flex items-center gap-2">
                                        <Calendar className="h-3.5 w-3.5 text-slate-400" />
                                        <span>{cls.schedule_days}</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Clock className="h-3.5 w-3.5 text-slate-400" />
                                        <span>{cls.schedule_time}</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Users className="h-3.5 w-3.5 text-slate-400" />
                                        <span>
                                            Pengajar:{' '}
                                            <strong className="text-slate-800 dark:text-slate-200">
                                                {cls.instructor_name}
                                            </strong>{' '}
                                            &bull; Kuota {cls.capacity} murid
                                        </span>
                                    </div>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </section>

                {/* 3-Step Flow */}
                <section id="cara-daftar" className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
                    <motion.div {...fadeUp}>
                        <h2 className="text-center text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
                            Alur Pendaftaran Mudah
                        </h2>
                        <div className="mt-8 grid gap-6 md:grid-cols-3">
                            {steps.map((step, idx) => (
                                <motion.div
                                    key={step.num}
                                    initial={{ opacity: 0, y: 16 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    viewport={{ once: true }}
                                    transition={{ duration: 0.35, delay: idx * 0.08 }}
                                    className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900"
                                >
                                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-xs font-bold text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300">
                                        {step.num}
                                    </span>
                                    <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
                                        {step.title}
                                    </h3>
                                    <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                                        {step.desc}
                                    </p>
                                </motion.div>
                            ))}
                        </div>
                    </motion.div>
                </section>

                {/* Bottom CTA Banner */}
                <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
                    <motion.div
                        {...fadeUp}
                        className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-gradient-to-r from-indigo-600 to-violet-700 px-6 py-10 text-white shadow-lg sm:flex-row sm:items-center sm:px-12"
                    >
                        <div className="max-w-xl">
                            <h2 className="text-2xl font-bold sm:text-3xl">{landing.cta_title}</h2>
                            <p className="mt-2 text-sm text-indigo-100 sm:text-base">{landing.cta_subtitle}</p>
                        </div>
                        <Link
                            href="/register"
                            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-semibold text-indigo-700 shadow-xs transition hover:bg-indigo-50"
                        >
                            {landing.cta_button}
                            <ArrowRight className="h-4 w-4" />
                        </Link>
                    </motion.div>
                </section>
            </main>

            <footer className="mt-12 border-t border-slate-200 bg-white py-10 dark:border-slate-800 dark:bg-slate-900">
                <div className="mx-auto flex max-w-6xl flex-wrap items-start justify-between gap-8 px-4 sm:px-6">
                    <div className="max-w-sm">
                        <div className="flex items-center gap-2.5">
                            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
                                <GraduationCap className="h-4 w-4" />
                            </span>
                            <span className="text-sm font-bold text-slate-900 dark:text-white">Tiara Course</span>
                        </div>
                        <p className="mt-3 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                            {landing.footer_tagline}
                        </p>
                    </div>

                    <div className="flex flex-wrap gap-10 text-xs text-slate-600 dark:text-slate-400">
                        <div className="space-y-2">
                            <div className="font-semibold text-slate-900 dark:text-white">Navigasi</div>
                            <div>
                                <Link href="/register" className="hover:text-indigo-600 dark:hover:text-indigo-400">
                                    Daftar Les
                                </Link>
                            </div>
                            <div>
                                <Link
                                    href="/register/status"
                                    className="hover:text-indigo-600 dark:hover:text-indigo-400"
                                >
                                    Cek Status
                                </Link>
                            </div>
                            <div>
                                <Link href="/login" className="hover:text-indigo-600 dark:hover:text-indigo-400">
                                    Masuk Portal
                                </Link>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <div className="font-semibold text-slate-900 dark:text-white">Hubungi Kami</div>
                            <div className="flex items-center gap-1.5">
                                <MessageCircle className="h-3.5 w-3.5 text-emerald-500" />
                                <span>WhatsApp: {landing.contact_whatsapp}</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                                <Mail className="h-3.5 w-3.5 text-indigo-500" />
                                <span>{landing.contact_email}</span>
                            </div>
                        </div>
                    </div>
                </div>
            </footer>
        </div>
    );
}
