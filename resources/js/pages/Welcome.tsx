import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    ArrowUpRight,
    Calendar,
    Check,
    Clock,
    GraduationCap,
    Mail,
    MessageCircle,
    Users,
    Video,
} from 'lucide-react';
import ThemeSwitcher from '../components/ThemeSwitcher';
import type { LandingContent, Program, SharedPageProps } from '../types/course';
import { buildWhatsappHref, formatRupiah } from '../types/course';

interface WelcomeProps {
    programs: Program[];
    landing: LandingContent;
}

export default function Welcome({ programs, landing }: WelcomeProps) {
    const page = usePage<SharedPageProps>();
    const user = page.props.auth?.user ?? null;

    const classCards = programs.flatMap((program) =>
        (program.course_classes ?? [])
            .filter((cls) => cls.is_active)
            .map((cls) => ({
                ...cls,
                programName: program.name,
                programLevel: program.level,
                programId: program.id,
            })),
    );

    const stats = [
        { id: 'stat-1', value: landing.stat_1_value, label: landing.stat_1_label },
        { id: 'stat-2', value: landing.stat_2_value, label: landing.stat_2_label },
        { id: 'stat-3', value: landing.stat_3_value, label: landing.stat_3_label },
    ];

    const steps = [
        {
            num: '01',
            title: 'Pilih Program & Isi Formulir',
            desc: 'Tentukan paket pertemuan dan preferensi jadwal kelas. Data wali murid bersifat opsional untuk pemantauan orang tua.',
        },
        {
            num: '02',
            title: 'Penempatan Kelas & Akun Portal',
            desc: 'Admin memverifikasi pendaftaran, menempatkan murid ke kelas yang sesuai, serta mengaktifkan akun portal dan tagihan.',
        },
        {
            num: '03',
            title: 'Konfirmasi Bayar & Mulai Kelas',
            desc: 'Unggah bukti transfer langsung di portal, lalu akses jadwal rutin beserta tautan Zoom Meeting atau Google Meet.',
        },
    ];

    const whatsappHref = buildWhatsappHref(landing.contact_whatsapp);

    return (
        <div className="min-h-screen bg-paper text-ink transition-colors dark:bg-ink-dark dark:text-stone-100">
            <Head title="Tiara Course — Kursus Bahasa Inggris Online" />

            <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-paper/90 backdrop-blur-md dark:border-stone-800/80 dark:bg-ink-dark/90">
                <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
                    <Link href="/" className="flex items-center gap-2.5">
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-forest-700 text-white dark:bg-forest-600">
                            <GraduationCap className="h-5 w-5" />
                        </span>
                        <div>
                            <div className="text-sm font-bold leading-none tracking-tight text-ink dark:text-white">
                                Tiara Course
                            </div>
                            <div className="mt-0.5 text-[11px] font-medium tracking-wide text-stone-500 dark:text-stone-400">
                                English Academy
                            </div>
                        </div>
                    </Link>

                    <nav className="hidden items-center gap-7 text-sm font-medium text-stone-600 md:flex dark:text-stone-300">
                        <a href="#keunggulan" className="transition hover:text-forest-700 dark:hover:text-forest-300">
                            Metode
                        </a>
                        <a href="#program" className="transition hover:text-forest-700 dark:hover:text-forest-300">
                            Program
                        </a>
                        <a href="#jadwal" className="transition hover:text-forest-700 dark:hover:text-forest-300">
                            Jadwal Kelas
                        </a>
                        <a href="#cara-daftar" className="transition hover:text-forest-700 dark:hover:text-forest-300">
                            Cara Daftar
                        </a>
                        <Link
                            href="/register/status"
                            className="transition hover:text-forest-700 dark:hover:text-forest-300"
                        >
                            Cek Status
                        </Link>
                    </nav>

                    <div className="flex items-center gap-2.5">
                        <ThemeSwitcher compact />

                        {user ? (
                            <Link
                                href={user.role === 'admin' ? '/admin' : '/dashboard'}
                                className="rounded-xl bg-forest-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-forest-800 dark:bg-forest-600 dark:hover:bg-forest-500"
                            >
                                {user.role === 'admin' ? 'Panel Admin' : 'Portal Belajar'}
                            </Link>
                        ) : (
                            <>
                                <Link
                                    href="/login"
                                    className="rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm font-medium text-stone-700 transition hover:bg-paper-muted dark:border-stone-700 dark:bg-surface-dark dark:text-stone-200 dark:hover:bg-stone-800"
                                >
                                    Masuk
                                </Link>
                                <Link
                                    href="/register"
                                    className="hidden rounded-xl bg-forest-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-forest-800 sm:inline-flex dark:bg-forest-600 dark:hover:bg-forest-500"
                                >
                                    Daftar Les
                                </Link>
                            </>
                        )}
                    </div>
                </div>
            </header>

            <main>
                {/* Hero Section */}
                <section className="mx-auto max-w-6xl px-4 pt-12 pb-16 sm:px-6 sm:pt-16 sm:pb-20">
                    <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
                        <div className="lg:col-span-6">
                            <p className="border-l-2 border-terracotta-500 pl-3 text-xs font-semibold tracking-wide text-stone-600 dark:text-stone-300">
                                {landing.hero_badge}
                            </p>

                            <h1 className="mt-5 text-3xl font-bold leading-[1.12] tracking-tight text-ink sm:text-5xl dark:text-white">
                                {landing.hero_title}
                            </h1>

                            <p className="mt-5 max-w-xl text-base leading-relaxed text-stone-600 dark:text-stone-300">
                                {landing.hero_subtitle}
                            </p>

                            <div className="mt-8 flex flex-wrap items-center gap-3">
                                <Link
                                    href="/register"
                                    className="inline-flex items-center gap-2 rounded-xl bg-forest-700 px-6 py-3 text-sm font-semibold text-white transition hover:bg-forest-800 dark:bg-forest-600 dark:hover:bg-forest-500"
                                >
                                    {landing.hero_cta_primary}
                                    <ArrowRight className="h-4 w-4" />
                                </Link>
                                <Link
                                    href="/register/status"
                                    className="rounded-xl border border-stone-300 bg-white px-5 py-3 text-sm font-semibold text-stone-700 transition hover:bg-paper-muted dark:border-stone-700 dark:bg-surface-dark dark:text-stone-200 dark:hover:bg-stone-800"
                                >
                                    {landing.hero_cta_secondary}
                                </Link>
                            </div>

                            <div className="mt-10 grid grid-cols-3 gap-6 border-t border-stone-200 pt-7 dark:border-stone-800">
                                {stats.map((item) => (
                                    <div key={item.id}>
                                        <div className="text-2xl font-bold leading-none tracking-tight tabular-nums text-ink sm:text-3xl dark:text-white">
                                            {item.value}
                                        </div>
                                        <div className="mt-1.5 text-xs leading-snug text-stone-500 dark:text-stone-400">
                                            {item.label}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="lg:col-span-6">
                            <figure className="overflow-hidden rounded-2xl border border-stone-200 bg-white p-2.5 shadow-sm dark:border-stone-800 dark:bg-surface-dark">
                                <img
                                    src={landing.hero_image_url}
                                    alt="Suasana belajar bahasa Inggris online di Tiara Course"
                                    className="aspect-[4/3] w-full rounded-xl object-cover"
                                />
                                <figcaption className="flex flex-wrap items-center justify-between gap-2 px-2 pt-3 pb-1 text-xs text-stone-600 dark:text-stone-400">
                                    <span className="inline-flex items-center gap-1.5 font-medium text-ink dark:text-stone-200">
                                        <Video className="h-3.5 w-3.5 text-forest-700 dark:text-forest-400" />
                                        Kelas Live Interaktif — Zoom &amp; Google Meet
                                    </span>
                                    <span className="text-stone-500 dark:text-stone-400">
                                        Kelompok kecil &amp; terarah
                                    </span>
                                </figcaption>
                            </figure>
                        </div>
                    </div>
                </section>

                {/* About / Method Section */}
                <section
                    id="keunggulan"
                    className="border-y border-stone-200/90 bg-paper-muted/60 py-16 dark:border-stone-800 dark:bg-surface-dark/50"
                >
                    <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-14">
                        <div className="order-2 lg:order-1 lg:col-span-6">
                            <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white p-2.5 shadow-xs dark:border-stone-800 dark:bg-surface-dark">
                                <img
                                    src={landing.about_image_url}
                                    alt="Metode pembelajaran interaktif Tiara Course"
                                    className="aspect-[4/3] w-full rounded-xl object-cover"
                                />
                            </div>
                        </div>

                        <div className="order-1 lg:order-2 lg:col-span-6">
                            <span className="text-xs font-semibold uppercase tracking-widest text-terracotta-600 dark:text-terracotta-200">
                                Metode Belajar
                            </span>
                            <h2 className="mt-2 text-2xl font-bold leading-tight tracking-tight text-ink sm:text-3xl dark:text-white">
                                {landing.about_title}
                            </h2>
                            <p className="mt-4 text-sm leading-relaxed text-stone-600 sm:text-base dark:text-stone-300">
                                {landing.about_description}
                            </p>

                            <ul className="mt-6 space-y-3 border-t border-stone-200 pt-6 text-sm text-stone-700 dark:border-stone-800 dark:text-stone-300">
                                {[
                                    'Kelas kelompok kecil agar setiap murid punya porsi latihan berbicara yang cukup.',
                                    'Transparansi hitungan per pertemuan — tersedia kelas uji coba 1x maupun paket 20x.',
                                    'Portal terpadu untuk murid dan wali murid: jadwal, tautan kelas, serta riwayat tagihan.',
                                ].map((point) => (
                                    <li key={point} className="flex items-start gap-3">
                                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-forest-700/10 text-forest-700 dark:bg-forest-400/15 dark:text-forest-300">
                                            <Check className="h-3 w-3" />
                                        </span>
                                        <span>{point}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                </section>

                {/* Programs Section */}
                <section id="program" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
                    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-stone-200 pb-6 dark:border-stone-800">
                        <div className="max-w-2xl">
                            <span className="text-xs font-semibold uppercase tracking-widest text-forest-700 dark:text-forest-400">
                                Program &amp; Biaya
                            </span>
                            <h2 className="mt-2 text-2xl font-bold leading-tight tracking-tight text-ink sm:text-3xl dark:text-white">
                                {landing.programs_title}
                            </h2>
                            <p className="mt-2 text-sm text-stone-600 sm:text-base dark:text-stone-400">
                                {landing.programs_subtitle}
                            </p>
                        </div>
                        <Link
                            href="/register"
                            className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest-700 hover:text-forest-900 dark:text-forest-300 dark:hover:text-forest-200"
                        >
                            Formulir Pendaftaran
                            <ArrowUpRight className="h-4 w-4" />
                        </Link>
                    </div>

                    {programs.length === 0 ? (
                        <div className="mt-8 rounded-2xl border border-stone-200 bg-white p-10 text-center text-sm text-stone-500 dark:border-stone-800 dark:bg-surface-dark dark:text-stone-400">
                            Belum ada program aktif saat ini. Silakan hubungi kami untuk jadwal terbaru.
                        </div>
                    ) : (
                        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
                            {programs.map((program) => {
                                const perSession = Math.round(program.fee / Math.max(1, program.sessions_count));
                                const isPromo = program.fee < program.sessions_count * 50000;
                                return (
                                    <article
                                        key={program.id}
                                        className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-6 transition-colors hover:border-forest-600/50 dark:border-stone-800 dark:bg-surface-dark dark:hover:border-forest-500/50"
                                    >
                                        <div>
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <span className="rounded-md bg-paper-muted px-2.5 py-1 text-xs font-semibold tabular-nums text-stone-700 dark:bg-stone-800 dark:text-stone-200">
                                                    {program.sessions_count}x Pertemuan
                                                </span>
                                                {isPromo && (
                                                    <span className="rounded-md bg-terracotta-50 px-2 py-0.5 text-[11px] font-semibold text-terracotta-700 dark:bg-terracotta-700/20 dark:text-terracotta-200">
                                                        Harga Paket
                                                    </span>
                                                )}
                                            </div>

                                            <h3 className="mt-4 text-base font-bold leading-snug text-ink dark:text-white">
                                                {program.name}
                                            </h3>
                                            <div className="mt-1 text-xs font-medium text-forest-700 dark:text-forest-300">
                                                {program.level}
                                            </div>
                                            <p className="mt-3 text-sm leading-relaxed text-stone-600 dark:text-stone-400">
                                                {program.description}
                                            </p>
                                        </div>

                                        <div className="mt-6 border-t border-stone-100 pt-4 dark:border-stone-800">
                                            <div className="text-xs tabular-nums text-stone-500 dark:text-stone-400">
                                                {formatRupiah(perSession)} / pertemuan
                                            </div>
                                            <div className="mt-0.5 text-xl font-bold tracking-tight tabular-nums text-ink dark:text-white">
                                                {formatRupiah(program.fee)}
                                            </div>
                                            <Link
                                                href={`/register?program=${program.id}`}
                                                className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl bg-forest-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-forest-800 dark:bg-forest-600 dark:hover:bg-forest-500"
                                            >
                                                Pilih Program
                                                <ArrowRight className="h-4 w-4" />
                                            </Link>
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                    )}
                </section>

                {/* Online Schedule Section */}
                <section id="jadwal" className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
                    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-stone-200 pb-6 dark:border-stone-800">
                        <div>
                            <span className="text-xs font-semibold uppercase tracking-widest text-forest-700 dark:text-forest-400">
                                Jadwal Live
                            </span>
                            <h2 className="mt-2 text-2xl font-bold leading-tight tracking-tight text-ink sm:text-3xl dark:text-white">
                                Jadwal Kelas Online Tersedia
                            </h2>
                            <p className="mt-1.5 text-sm text-stone-600 dark:text-stone-400">
                                Tautan Zoom Meeting &amp; Google Meet dibuka di Portal Murid begitu pendaftaran
                                disetujui.
                            </p>
                        </div>
                    </div>

                    {classCards.length === 0 ? (
                        <div className="mt-8 rounded-2xl border border-stone-200 bg-white p-10 text-center text-sm text-stone-500 dark:border-stone-800 dark:bg-surface-dark dark:text-stone-400">
                            Jadwal kelas akan disesuaikan oleh Admin setelah Anda mengirim pendaftaran.
                        </div>
                    ) : (
                        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                            {classCards.map((cls) => (
                                <div
                                    key={cls.id}
                                    className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-6 transition-colors hover:border-stone-300 dark:border-stone-800 dark:bg-surface-dark dark:hover:border-stone-700"
                                >
                                    <div>
                                        <div className="flex items-start justify-between gap-3">
                                            <div>
                                                <div className="text-xs font-semibold text-forest-700 dark:text-forest-400">
                                                    {cls.programName}
                                                </div>
                                                <h3 className="mt-1 text-base font-bold text-ink dark:text-white">
                                                    {cls.name}
                                                </h3>
                                            </div>
                                            <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-stone-200 bg-paper px-2 py-1 text-xs font-medium text-stone-700 dark:border-stone-700 dark:bg-ink-dark dark:text-stone-300">
                                                <Video className="h-3.5 w-3.5 text-forest-700 dark:text-forest-400" />
                                                {cls.meeting_platform}
                                            </span>
                                        </div>

                                        <div className="mt-4 space-y-2 border-t border-stone-100 pt-4 text-xs text-stone-600 dark:border-stone-800 dark:text-stone-400">
                                            <div className="flex items-center gap-2">
                                                <Calendar className="h-3.5 w-3.5 text-stone-400" />
                                                <span>{cls.schedule_days}</span>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <Clock className="h-3.5 w-3.5 text-stone-400" />
                                                <span>{cls.schedule_time}</span>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <Users className="h-3.5 w-3.5 text-stone-400" />
                                                <span>
                                                    Pengajar:{' '}
                                                    <strong className="font-semibold text-ink dark:text-stone-200">
                                                        {cls.instructor_name}
                                                    </strong>{' '}
                                                    &bull; Kuota {cls.capacity} murid
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="mt-5 border-t border-stone-100 pt-3.5 dark:border-stone-800">
                                        <Link
                                            href={`/register?program=${cls.programId}&class=${cls.id}`}
                                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest-700 hover:text-forest-900 dark:text-forest-300 dark:hover:text-forest-200"
                                        >
                                            Pilih jadwal ini saat mendaftar
                                            <ArrowRight className="h-3.5 w-3.5" />
                                        </Link>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                {/* 3-Step Flow */}
                <section
                    id="cara-daftar"
                    className="border-t border-stone-200/90 bg-white py-16 dark:border-stone-800 dark:bg-surface-dark/60"
                >
                    <div className="mx-auto max-w-6xl px-4 sm:px-6">
                        <div className="max-w-xl">
                            <span className="text-xs font-semibold uppercase tracking-widest text-terracotta-600 dark:text-terracotta-200">
                                Alur Pendaftaran
                            </span>
                            <h2 className="mt-2 text-2xl font-bold leading-tight tracking-tight text-ink sm:text-3xl dark:text-white">
                                Tiga Langkah Mulai Belajar
                            </h2>
                        </div>

                        <div className="mt-10 grid gap-8 md:grid-cols-3">
                            {steps.map((step) => (
                                <div key={step.num} className="border-t-2 border-stone-200 pt-5 dark:border-stone-800">
                                    <span className="text-2xl font-bold tracking-tight tabular-nums text-forest-700 dark:text-forest-400">
                                        {step.num}
                                    </span>
                                    <h3 className="mt-3 text-base font-bold text-ink dark:text-white">{step.title}</h3>
                                    <p className="mt-2 text-sm leading-relaxed text-stone-600 dark:text-stone-400">
                                        {step.desc}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Bottom CTA */}
                <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
                    <div className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-forest-800 bg-forest-800 px-6 py-10 text-white sm:flex-row sm:items-center sm:px-12 dark:border-forest-900 dark:bg-forest-900">
                        <div className="max-w-xl">
                            <h2 className="text-2xl font-bold leading-tight tracking-tight sm:text-3xl">
                                {landing.cta_title}
                            </h2>
                            <p className="mt-2.5 text-sm leading-relaxed text-forest-100/90 sm:text-base">
                                {landing.cta_subtitle}
                            </p>
                        </div>
                        <Link
                            href="/register"
                            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-paper px-6 py-3.5 text-sm font-semibold text-forest-900 transition hover:bg-white"
                        >
                            {landing.cta_button}
                            <ArrowRight className="h-4 w-4" />
                        </Link>
                    </div>
                </section>
            </main>

            <footer className="border-t border-stone-200 bg-white py-10 dark:border-stone-800 dark:bg-surface-dark">
                <div className="mx-auto flex max-w-6xl flex-wrap items-start justify-between gap-8 px-4 sm:px-6">
                    <div className="max-w-sm">
                        <div className="flex items-center gap-2.5">
                            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-forest-700 text-white dark:bg-forest-600">
                                <GraduationCap className="h-4 w-4" />
                            </span>
                            <span className="text-sm font-bold tracking-tight text-ink dark:text-white">
                                Tiara Course
                            </span>
                        </div>
                        <p className="mt-3 text-xs leading-relaxed text-stone-500 dark:text-stone-400">
                            {landing.footer_tagline}
                        </p>
                    </div>

                    <div className="flex flex-wrap gap-10 text-xs text-stone-600 dark:text-stone-400">
                        <div className="space-y-2">
                            <div className="font-semibold text-ink dark:text-white">Navigasi</div>
                            <div>
                                <Link href="/register" className="hover:text-forest-700 dark:hover:text-forest-300">
                                    Daftar Les
                                </Link>
                            </div>
                            <div>
                                <Link
                                    href="/register/status"
                                    className="hover:text-forest-700 dark:hover:text-forest-300"
                                >
                                    Cek Status
                                </Link>
                            </div>
                            <div>
                                <Link href="/login" className="hover:text-forest-700 dark:hover:text-forest-300">
                                    Masuk Portal
                                </Link>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <div className="font-semibold text-ink dark:text-white">Hubungi Kami</div>
                            <div>
                                <a
                                    href={whatsappHref}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1.5 hover:text-forest-700 dark:hover:text-forest-300"
                                >
                                    <MessageCircle className="h-3.5 w-3.5 text-forest-600 dark:text-forest-400" />
                                    <span>WhatsApp: {landing.contact_whatsapp}</span>
                                </a>
                            </div>
                            <div>
                                <a
                                    href={`mailto:${landing.contact_email}`}
                                    className="inline-flex items-center gap-1.5 hover:text-forest-700 dark:hover:text-forest-300"
                                >
                                    <Mail className="h-3.5 w-3.5 text-terracotta-500" />
                                    <span>{landing.contact_email}</span>
                                </a>
                            </div>
                        </div>
                    </div>
                </div>
            </footer>
        </div>
    );
}
