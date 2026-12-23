import { Link, usePage } from '@inertiajs/react';
import { AnimatePresence, MotionConfig, motion, useScroll, useSpring, useTransform } from 'framer-motion';
import {
    ArrowRight,
    ArrowUpRight,
    Calendar,
    Check,
    ChevronDown,
    Clock,
    Mail,
    Menu,
    MessageCircle,
    Star,
    Users,
    Video,
    X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import BrandLogo from '../components/BrandLogo';
import LandingAiChat from '../components/LandingAiChat';
import ThemeSwitcher from '../components/ThemeSwitcher';
import type { FAQ, LandingContent, Program, SharedPageProps, Testimonial } from '../types/course';
import { buildWhatsappHref, formatRupiah } from '../types/course';

interface WelcomeProps {
    programs: Program[];
    landing: LandingContent;
    testimonials?: Testimonial[];
    faqs?: FAQ[];
    aiChatEnabled?: boolean;
}

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const VIEWPORT = { once: true, amount: 0.18 } as const;

const heroStagger = {
    hidden: {},
    visible: {
        transition: {
            staggerChildren: 0.07,
            delayChildren: 0.04,
        },
    },
};

const heroItem = {
    hidden: { opacity: 0, y: 14 },
    visible: {
        opacity: 1,
        y: 0,
        transition: { duration: 0.5, ease: EASE },
    },
};

export default function Welcome({
    programs,
    landing,
    testimonials = [],
    faqs = [],
    aiChatEnabled = true,
}: WelcomeProps) {
    const page = usePage<SharedPageProps>();
    const user = page.props.auth?.user ?? null;
    const [openFaqId, setOpenFaqId] = useState<number | null>(faqs.length > 0 ? faqs[0].id || 1 : null);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    useEffect(() => {
        if (!mobileMenuOpen) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setMobileMenuOpen(false);
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [mobileMenuOpen]);

    const heroRef = useRef<HTMLElement | null>(null);
    const { scrollYProgress } = useScroll();
    const progressScale = useSpring(scrollYProgress, {
        stiffness: 180,
        damping: 28,
        restDelta: 0.001,
    });

    const { scrollYProgress: heroProgress } = useScroll({
        target: heroRef,
        offset: ['start start', 'end start'],
    });
    const heroImageY = useTransform(heroProgress, [0, 1], [0, -18]);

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

    const aboutPoints = [
        'Kelas kelompok kecil agar setiap murid punya porsi latihan berbicara yang cukup.',
        'Transparansi hitungan per pertemuan — tersedia kelas uji coba 1x maupun paket 20x.',
        'Portal terpadu untuk murid dan wali murid: jadwal, tautan kelas, serta riwayat tagihan.',
    ];

    const whatsappHref = buildWhatsappHref(landing.contact_whatsapp);

    return (
        <MotionConfig reducedMotion="user">
            <div className="min-h-screen bg-paper text-ink transition-colors dark:bg-ink-dark dark:text-stone-100">
                <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-paper/90 backdrop-blur-md dark:border-stone-800/80 dark:bg-ink-dark/90">
                    <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
                        <Link href="/" className="group inline-flex items-center" aria-label="Tiara Course — Beranda">
                            <BrandLogo className="transition-transform duration-200 group-hover:scale-[1.01]" />
                        </Link>

                        <nav
                            aria-label="Navigasi utama"
                            className="hidden items-center gap-7 text-sm font-medium text-stone-600 md:flex dark:text-stone-300"
                        >
                            <a
                                href="#keunggulan"
                                className="transition-colors hover:text-forest-700 dark:hover:text-forest-300"
                            >
                                Metode
                            </a>
                            <a
                                href="#program"
                                className="transition-colors hover:text-forest-700 dark:hover:text-forest-300"
                            >
                                Program
                            </a>
                            <a
                                href="#jadwal"
                                className="transition-colors hover:text-forest-700 dark:hover:text-forest-300"
                            >
                                Jadwal Kelas
                            </a>
                            <a
                                href="#cara-daftar"
                                className="transition-colors hover:text-forest-700 dark:hover:text-forest-300"
                            >
                                Cara Daftar
                            </a>
                            <Link
                                href="/placement-test"
                                className="transition-colors hover:text-forest-700 dark:hover:text-forest-300"
                            >
                                Placement Test
                            </Link>
                            <Link
                                href="/register/status"
                                className="transition-colors hover:text-forest-700 dark:hover:text-forest-300"
                            >
                                Cek Status
                            </Link>
                        </nav>

                        <div className="flex items-center gap-2.5">
                            <ThemeSwitcher compact />

                            {user ? (
                                <Link
                                    href={
                                        user.role === 'admin'
                                            ? '/admin'
                                            : user.role === 'teacher'
                                              ? '/teacher'
                                              : '/dashboard'
                                    }
                                    className="rounded-xl bg-forest-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-forest-800 active:scale-[0.98] dark:bg-forest-600 dark:hover:bg-forest-500"
                                >
                                    {user.role === 'admin'
                                        ? 'Panel Admin'
                                        : user.role === 'teacher'
                                          ? 'Portal Guru'
                                          : 'Portal Belajar'}
                                </Link>
                            ) : (
                                <>
                                    <Link
                                        href="/login"
                                        className="rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm font-medium text-stone-700 transition hover:bg-paper-muted active:scale-[0.98] dark:border-stone-700 dark:bg-surface-dark dark:text-stone-200 dark:hover:bg-stone-800"
                                    >
                                        Masuk
                                    </Link>
                                    <Link
                                        href="/register"
                                        className="hidden rounded-xl bg-forest-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-forest-800 active:scale-[0.98] sm:inline-flex dark:bg-forest-600 dark:hover:bg-forest-500"
                                    >
                                        Daftar Les
                                    </Link>
                                </>
                            )}

                            <button
                                type="button"
                                onClick={() => setMobileMenuOpen((prev) => !prev)}
                                aria-label={mobileMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
                                aria-expanded={mobileMenuOpen}
                                className="inline-flex cursor-pointer items-center justify-center rounded-xl border border-stone-200 bg-white p-2 text-stone-700 transition hover:bg-paper-muted md:hidden dark:border-stone-700 dark:bg-surface-dark dark:text-stone-200 dark:hover:bg-stone-800"
                            >
                                {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                            </button>
                        </div>
                    </div>
                    <AnimatePresence initial={false}>
                        {mobileMenuOpen && (
                            <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                transition={{ duration: 0.18 }}
                                className="overflow-hidden border-t border-stone-200/80 bg-white md:hidden dark:border-stone-800 dark:bg-surface-dark"
                            >
                                <nav
                                    aria-label="Navigasi mobile"
                                    className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-3 text-sm font-medium text-stone-700 dark:text-stone-200"
                                >
                                    <a
                                        href="#keunggulan"
                                        onClick={() => setMobileMenuOpen(false)}
                                        className="rounded-xl px-3 py-2 transition hover:bg-paper-muted dark:hover:bg-stone-800"
                                    >
                                        Metode Belajar
                                    </a>
                                    <a
                                        href="#program"
                                        onClick={() => setMobileMenuOpen(false)}
                                        className="rounded-xl px-3 py-2 transition hover:bg-paper-muted dark:hover:bg-stone-800"
                                    >
                                        Program &amp; Biaya
                                    </a>
                                    <a
                                        href="#jadwal"
                                        onClick={() => setMobileMenuOpen(false)}
                                        className="rounded-xl px-3 py-2 transition hover:bg-paper-muted dark:hover:bg-stone-800"
                                    >
                                        Jadwal Kelas
                                    </a>
                                    <a
                                        href="#cara-daftar"
                                        onClick={() => setMobileMenuOpen(false)}
                                        className="rounded-xl px-3 py-2 transition hover:bg-paper-muted dark:hover:bg-stone-800"
                                    >
                                        Cara Daftar
                                    </a>
                                    <Link
                                        href="/placement-test"
                                        onClick={() => setMobileMenuOpen(false)}
                                        className="rounded-xl px-3 py-2 transition hover:bg-paper-muted dark:hover:bg-stone-800"
                                    >
                                        Placement Test Gratis
                                    </Link>
                                    <Link
                                        href="/register/status"
                                        onClick={() => setMobileMenuOpen(false)}
                                        className="rounded-xl px-3 py-2 transition hover:bg-paper-muted dark:hover:bg-stone-800"
                                    >
                                        Cek Status Pendaftaran
                                    </Link>
                                    {!user && (
                                        <div className="mt-2 grid grid-cols-2 gap-2 border-t border-stone-100 pt-3 dark:border-stone-800">
                                            <Link
                                                href="/login"
                                                onClick={() => setMobileMenuOpen(false)}
                                                className="flex items-center justify-center rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm font-medium text-stone-700 dark:border-stone-700 dark:bg-ink-dark dark:text-stone-200"
                                            >
                                                Masuk
                                            </Link>
                                            <Link
                                                href="/register"
                                                onClick={() => setMobileMenuOpen(false)}
                                                className="flex items-center justify-center rounded-xl bg-forest-700 px-3 py-2.5 text-sm font-semibold text-white dark:bg-forest-600"
                                            >
                                                Daftar Les
                                            </Link>
                                        </div>
                                    )}
                                </nav>
                            </motion.div>
                        )}
                    </AnimatePresence>
                    <motion.div
                        style={{ scaleX: progressScale }}
                        className="h-[2px] w-full origin-left bg-forest-700 dark:bg-forest-400"
                    />
                </header>

                <main>
                    {/* Hero Section */}
                    <section ref={heroRef} className="mx-auto max-w-6xl px-4 pt-12 pb-16 sm:px-6 sm:pt-16 sm:pb-20">
                        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
                            <motion.div
                                variants={heroStagger}
                                initial="hidden"
                                animate="visible"
                                className="lg:col-span-6"
                            >
                                <motion.p
                                    variants={heroItem}
                                    className="border-l-2 border-terracotta-500 pl-3 text-xs font-semibold tracking-wide text-stone-600 dark:text-stone-300"
                                >
                                    {landing.hero_badge}
                                </motion.p>

                                <motion.h1
                                    variants={heroItem}
                                    className="mt-5 text-3xl font-bold leading-[1.12] tracking-tight text-ink sm:text-5xl dark:text-white"
                                >
                                    {landing.hero_title}
                                </motion.h1>

                                <motion.p
                                    variants={heroItem}
                                    className="mt-5 max-w-xl text-base leading-relaxed text-stone-600 dark:text-stone-300"
                                >
                                    {landing.hero_subtitle}
                                </motion.p>

                                <motion.div variants={heroItem} className="mt-8 flex flex-wrap items-center gap-3">
                                    <Link
                                        href="/register"
                                        className="group inline-flex items-center gap-2 rounded-xl bg-forest-700 px-6 py-3 text-sm font-semibold text-white transition hover:bg-forest-800 active:scale-[0.98] dark:bg-forest-600 dark:hover:bg-forest-500"
                                    >
                                        {landing.hero_cta_primary}
                                        <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                                    </Link>
                                    <Link
                                        href="/register/status"
                                        className="rounded-xl border border-stone-300 bg-white px-5 py-3 text-sm font-semibold text-stone-700 transition hover:bg-paper-muted active:scale-[0.98] dark:border-stone-700 dark:bg-surface-dark dark:text-stone-200 dark:hover:bg-stone-800"
                                    >
                                        {landing.hero_cta_secondary}
                                    </Link>
                                </motion.div>

                                <motion.div
                                    variants={heroItem}
                                    className="mt-10 grid grid-cols-3 gap-3 border-t border-stone-200 pt-7 sm:gap-6 dark:border-stone-800"
                                >
                                    {stats.map((item) => (
                                        <div key={item.id}>
                                            <div className="text-xl font-bold leading-none tracking-tight tabular-nums text-ink sm:text-3xl dark:text-white">
                                                {item.value}
                                            </div>
                                            <div className="mt-1.5 text-[11px] leading-snug text-stone-500 sm:text-xs dark:text-stone-400">
                                                {item.label}
                                            </div>
                                        </div>
                                    ))}
                                </motion.div>
                            </motion.div>

                            <motion.div
                                initial={{ opacity: 0, y: 18, scale: 0.985 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                transition={{ duration: 0.6, delay: 0.12, ease: EASE }}
                                className="lg:col-span-6"
                            >
                                <figure className="overflow-hidden rounded-2xl border border-stone-200 bg-white p-2.5 shadow-sm dark:border-stone-800 dark:bg-surface-dark">
                                    <div className="overflow-hidden rounded-xl">
                                        <motion.img
                                            style={{ y: heroImageY }}
                                            src={landing.hero_image_url}
                                            alt="Suasana belajar bahasa Inggris online di Tiara Course"
                                            width={1200}
                                            height={900}
                                            fetchPriority="high"
                                            decoding="async"
                                            className="aspect-[4/3] w-full scale-[1.03] object-cover"
                                        />
                                    </div>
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
                            </motion.div>
                        </div>
                    </section>

                    {/* About / Method Section */}
                    <section
                        id="keunggulan"
                        className="border-y border-stone-200/90 bg-paper-muted/60 py-16 dark:border-stone-800 dark:bg-surface-dark/50"
                    >
                        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-14">
                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={VIEWPORT}
                                transition={{ duration: 0.55, ease: EASE }}
                                className="order-2 lg:order-1 lg:col-span-6"
                            >
                                <div className="group overflow-hidden rounded-2xl border border-stone-200 bg-white p-2.5 shadow-xs dark:border-stone-800 dark:bg-surface-dark">
                                    <div className="overflow-hidden rounded-xl">
                                        <img
                                            src={landing.about_image_url}
                                            alt="Metode pembelajaran interaktif Tiara Course"
                                            width={1200}
                                            height={900}
                                            loading="lazy"
                                            decoding="async"
                                            className="aspect-[4/3] w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.025]"
                                        />
                                    </div>
                                </div>
                            </motion.div>

                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={VIEWPORT}
                                transition={{ duration: 0.55, delay: 0.08, ease: EASE }}
                                className="order-1 lg:order-2 lg:col-span-6"
                            >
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
                                    {aboutPoints.map((point, idx) => (
                                        <motion.li
                                            key={point}
                                            initial={{ opacity: 0, x: -10 }}
                                            whileInView={{ opacity: 1, x: 0 }}
                                            viewport={VIEWPORT}
                                            transition={{ duration: 0.4, delay: 0.12 + idx * 0.07, ease: EASE }}
                                            className="flex items-start gap-3"
                                        >
                                            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-forest-700/10 text-forest-700 dark:bg-forest-400/15 dark:text-forest-300">
                                                <Check className="h-3 w-3" />
                                            </span>
                                            <span>{point}</span>
                                        </motion.li>
                                    ))}
                                </ul>
                            </motion.div>
                        </div>
                    </section>

                    {/* Programs Section */}
                    <section id="program" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
                        <motion.div
                            initial={{ opacity: 0, y: 16 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={VIEWPORT}
                            transition={{ duration: 0.5, ease: EASE }}
                            className="flex flex-wrap items-end justify-between gap-4 border-b border-stone-200 pb-6 dark:border-stone-800"
                        >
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
                            <div className="flex flex-wrap items-center gap-5">
                                <Link
                                    href="/placement-test"
                                    className="group inline-flex items-center gap-1.5 text-sm font-semibold text-stone-600 hover:text-forest-700 dark:text-stone-300 dark:hover:text-forest-300"
                                >
                                    Cek Level Gratis
                                    <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                                </Link>
                                <Link
                                    href="/register"
                                    className="group inline-flex items-center gap-1.5 text-sm font-semibold text-forest-700 hover:text-forest-900 dark:text-forest-300 dark:hover:text-forest-200"
                                >
                                    Formulir Pendaftaran
                                    <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                                </Link>
                            </div>
                        </motion.div>

                        {programs.length === 0 ? (
                            <div className="mt-8 rounded-2xl border border-stone-200 bg-white p-10 text-center text-sm text-stone-500 dark:border-stone-800 dark:bg-surface-dark dark:text-stone-400">
                                Belum ada program aktif saat ini. Silakan hubungi kami untuk jadwal terbaru.
                            </div>
                        ) : (
                            <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
                                {programs.map((program, idx) => {
                                    const perSession = Math.round(program.fee / Math.max(1, program.sessions_count));
                                    const isPromo = program.fee < program.sessions_count * 50000;
                                    return (
                                        <motion.article
                                            key={program.id}
                                            initial={{ opacity: 0, y: 18 }}
                                            whileInView={{ opacity: 1, y: 0 }}
                                            viewport={VIEWPORT}
                                            transition={{ duration: 0.45, delay: idx * 0.06, ease: EASE }}
                                            className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-6 transition-all duration-200 hover:-translate-y-1 hover:border-forest-600/50 hover:shadow-md dark:border-stone-800 dark:bg-surface-dark dark:hover:border-forest-500/50"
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
                                                    className="group mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl bg-forest-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-forest-800 active:scale-[0.98] dark:bg-forest-600 dark:hover:bg-forest-500"
                                                >
                                                    Pilih Program
                                                    <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                                                </Link>
                                            </div>
                                        </motion.article>
                                    );
                                })}
                            </div>
                        )}
                    </section>

                    {/* Online Schedule Section */}
                    <section id="jadwal" className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
                        <motion.div
                            initial={{ opacity: 0, y: 16 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={VIEWPORT}
                            transition={{ duration: 0.5, ease: EASE }}
                            className="flex flex-wrap items-end justify-between gap-4 border-b border-stone-200 pb-6 dark:border-stone-800"
                        >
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
                        </motion.div>

                        {classCards.length === 0 ? (
                            <div className="mt-8 rounded-2xl border border-stone-200 bg-white p-10 text-center text-sm text-stone-500 dark:border-stone-800 dark:bg-surface-dark dark:text-stone-400">
                                Jadwal kelas akan disesuaikan oleh Admin setelah Anda mengirim pendaftaran.
                            </div>
                        ) : (
                            <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                                {classCards.map((cls, idx) => (
                                    <motion.div
                                        key={cls.id}
                                        initial={{ opacity: 0, y: 18 }}
                                        whileInView={{ opacity: 1, y: 0 }}
                                        viewport={VIEWPORT}
                                        transition={{ duration: 0.45, delay: idx * 0.06, ease: EASE }}
                                        className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-6 transition-all duration-200 hover:-translate-y-1 hover:border-stone-300 hover:shadow-md dark:border-stone-800 dark:bg-surface-dark dark:hover:border-stone-700"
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
                                                className="group inline-flex items-center gap-1.5 text-xs font-semibold text-forest-700 hover:text-forest-900 dark:text-forest-300 dark:hover:text-forest-200"
                                            >
                                                Pilih jadwal ini saat mendaftar
                                                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                                            </Link>
                                        </div>
                                    </motion.div>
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
                            <motion.div
                                initial={{ opacity: 0, y: 16 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={VIEWPORT}
                                transition={{ duration: 0.5, ease: EASE }}
                                className="max-w-xl"
                            >
                                <span className="text-xs font-semibold uppercase tracking-widest text-terracotta-600 dark:text-terracotta-200">
                                    Alur Pendaftaran
                                </span>
                                <h2 className="mt-2 text-2xl font-bold leading-tight tracking-tight text-ink sm:text-3xl dark:text-white">
                                    Tiga Langkah Mulai Belajar
                                </h2>
                            </motion.div>

                            <div className="mt-10 grid gap-8 md:grid-cols-3">
                                {steps.map((step, idx) => (
                                    <div key={step.num}>
                                        <div className="relative h-0.5 w-full overflow-hidden bg-stone-200 dark:bg-stone-800">
                                            <motion.div
                                                initial={{ scaleX: 0 }}
                                                whileInView={{ scaleX: 1 }}
                                                viewport={VIEWPORT}
                                                transition={{ duration: 0.55, delay: idx * 0.1, ease: EASE }}
                                                className="h-full w-full origin-left bg-forest-700 dark:bg-forest-500"
                                            />
                                        </div>
                                        <motion.div
                                            initial={{ opacity: 0, y: 14 }}
                                            whileInView={{ opacity: 1, y: 0 }}
                                            viewport={VIEWPORT}
                                            transition={{ duration: 0.45, delay: 0.08 + idx * 0.1, ease: EASE }}
                                            className="pt-5"
                                        >
                                            <span className="text-2xl font-bold tracking-tight tabular-nums text-forest-700 dark:text-forest-400">
                                                {step.num}
                                            </span>
                                            <h3 className="mt-3 text-base font-bold text-ink dark:text-white">
                                                {step.title}
                                            </h3>
                                            <p className="mt-2 text-sm leading-relaxed text-stone-600 dark:text-stone-400">
                                                {step.desc}
                                            </p>
                                        </motion.div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </section>

                    {/* Testimonials Section */}
                    {testimonials.length > 0 && (
                        <section
                            id="testimoni"
                            className="border-t border-stone-200/90 bg-paper-muted/50 py-16 dark:border-stone-800 dark:bg-ink-dark"
                        >
                            <div className="mx-auto max-w-6xl px-4 sm:px-6">
                                <motion.div
                                    initial={{ opacity: 0, y: 16 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    viewport={VIEWPORT}
                                    transition={{ duration: 0.5, ease: EASE }}
                                    className="max-w-xl"
                                >
                                    <span className="text-xs font-semibold uppercase tracking-widest text-forest-700 dark:text-forest-400">
                                        Cerita Murid &amp; Orang Tua
                                    </span>
                                    <h2 className="mt-2 text-2xl font-bold leading-tight tracking-tight text-ink sm:text-3xl dark:text-white">
                                        Dipercaya Murid &amp; Wali Murid
                                    </h2>
                                </motion.div>

                                <div className="mt-10 grid gap-5 md:grid-cols-3">
                                    {testimonials.map((t, idx) => (
                                        <motion.figure
                                            key={t.id || `${t.author_name}-${idx}`}
                                            initial={{ opacity: 0, y: 16 }}
                                            whileInView={{ opacity: 1, y: 0 }}
                                            viewport={VIEWPORT}
                                            transition={{ duration: 0.45, delay: idx * 0.06, ease: EASE }}
                                            className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-6 shadow-xs dark:border-stone-800 dark:bg-surface-dark"
                                        >
                                            <div>
                                                <div className="flex items-center gap-0.5 text-amber-500">
                                                    {Array.from({ length: Math.min(5, Math.max(1, t.rating)) }).map(
                                                        (_, sIdx) => (
                                                            <Star key={sIdx} className="h-3.5 w-3.5 fill-current" />
                                                        ),
                                                    )}
                                                </div>
                                                <blockquote className="mt-4 text-sm leading-relaxed text-stone-700 dark:text-stone-300">
                                                    &ldquo;{t.quote}&rdquo;
                                                </blockquote>
                                            </div>
                                            <figcaption className="mt-5 border-t border-stone-100 pt-4 dark:border-stone-800">
                                                <div className="text-sm font-bold text-ink dark:text-white">
                                                    {t.author_name}
                                                </div>
                                                <div className="text-xs text-stone-500 dark:text-stone-400">
                                                    {t.author_role}
                                                </div>
                                            </figcaption>
                                        </motion.figure>
                                    ))}
                                </div>
                            </div>
                        </section>
                    )}

                    {/* FAQ Section */}
                    {faqs.length > 0 && (
                        <section id="faq" className="mx-auto max-w-4xl px-4 pt-16 pb-4 sm:px-6">
                            <motion.div
                                initial={{ opacity: 0, y: 16 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={VIEWPORT}
                                transition={{ duration: 0.5, ease: EASE }}
                                className="text-center"
                            >
                                <span className="text-xs font-semibold uppercase tracking-widest text-terracotta-600 dark:text-terracotta-200">
                                    Tanya Jawab
                                </span>
                                <h2 className="mt-2 text-2xl font-bold leading-tight tracking-tight text-ink sm:text-3xl dark:text-white">
                                    Pertanyaan yang Sering Diajukan
                                </h2>
                            </motion.div>

                            <div className="mt-8 divide-y divide-stone-200 overflow-hidden rounded-2xl border border-stone-200 bg-white dark:divide-stone-800 dark:border-stone-800 dark:bg-surface-dark">
                                {faqs.map((faq, idx) => {
                                    const faqKey = faq.id || idx + 1;
                                    const isOpen = openFaqId === faqKey;
                                    return (
                                        <div key={faqKey}>
                                            <button
                                                type="button"
                                                aria-expanded={isOpen}
                                                onClick={() => setOpenFaqId(isOpen ? null : faqKey)}
                                                className="flex w-full cursor-pointer items-center justify-between gap-4 px-6 py-4 text-left text-sm font-semibold text-ink transition hover:bg-paper/60 dark:text-white dark:hover:bg-stone-800/40"
                                            >
                                                <span>{faq.question}</span>
                                                <ChevronDown
                                                    className={`h-4 w-4 shrink-0 text-stone-400 transition-transform duration-200 ${
                                                        isOpen ? 'rotate-180 text-forest-700 dark:text-forest-400' : ''
                                                    }`}
                                                />
                                            </button>
                                            <AnimatePresence initial={false}>
                                                {isOpen && (
                                                    <motion.div
                                                        initial={{ height: 0, opacity: 0 }}
                                                        animate={{ height: 'auto', opacity: 1 }}
                                                        exit={{ height: 0, opacity: 0 }}
                                                        transition={{ duration: 0.2, ease: EASE }}
                                                        className="overflow-hidden"
                                                    >
                                                        <p className="px-6 pb-5 text-sm leading-relaxed text-stone-600 dark:text-stone-400">
                                                            {faq.answer}
                                                        </p>
                                                    </motion.div>
                                                )}
                                            </AnimatePresence>
                                        </div>
                                    );
                                })}
                            </div>
                        </section>
                    )}

                    {/* Bottom CTA */}
                    <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
                        <motion.div
                            initial={{ opacity: 0, y: 18, scale: 0.99 }}
                            whileInView={{ opacity: 1, y: 0, scale: 1 }}
                            viewport={VIEWPORT}
                            transition={{ duration: 0.55, ease: EASE }}
                            className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-forest-800 bg-forest-800 px-6 py-10 text-white sm:flex-row sm:items-center sm:px-12 dark:border-forest-900 dark:bg-forest-900"
                        >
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
                                className="group inline-flex shrink-0 items-center gap-2 rounded-xl bg-paper px-6 py-3.5 text-sm font-semibold text-forest-900 transition hover:bg-white active:scale-[0.98]"
                            >
                                {landing.cta_button}
                                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                            </Link>
                        </motion.div>
                    </section>
                </main>

                <footer
                    className={`border-t border-stone-200 bg-white pt-10 dark:border-stone-800 dark:bg-surface-dark ${
                        aiChatEnabled ? 'pb-28' : 'pb-10'
                    }`}
                >
                    <div className="mx-auto flex max-w-6xl flex-wrap items-start justify-between gap-8 px-4 sm:px-6">
                        <div className="max-w-sm">
                            <BrandLogo size="sm" showSubtitle={false} />
                            <p className="mt-3 text-xs leading-relaxed text-stone-500 dark:text-stone-400">
                                {landing.footer_tagline}
                            </p>
                        </div>

                        <div className="flex flex-wrap gap-10 text-xs text-stone-600 dark:text-stone-400">
                            <div className="space-y-2">
                                <div className="font-semibold text-ink dark:text-white">Navigasi</div>
                                <div>
                                    <Link
                                        href="/register"
                                        className="transition-colors hover:text-forest-700 dark:hover:text-forest-300"
                                    >
                                        Daftar Les
                                    </Link>
                                </div>
                                <div>
                                    <Link
                                        href="/placement-test"
                                        className="transition-colors hover:text-forest-700 dark:hover:text-forest-300"
                                    >
                                        Placement Test Gratis
                                    </Link>
                                </div>
                                <div>
                                    <Link
                                        href="/register/status"
                                        className="transition-colors hover:text-forest-700 dark:hover:text-forest-300"
                                    >
                                        Cek Status
                                    </Link>
                                </div>
                                <div>
                                    <Link
                                        href="/login"
                                        className="transition-colors hover:text-forest-700 dark:hover:text-forest-300"
                                    >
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
                                        className="inline-flex items-center gap-1.5 transition-colors hover:text-forest-700 dark:hover:text-forest-300"
                                    >
                                        <MessageCircle className="h-3.5 w-3.5 text-forest-600 dark:text-forest-400" />
                                        <span>WhatsApp: {landing.contact_whatsapp}</span>
                                    </a>
                                </div>
                                <div>
                                    <a
                                        href={`mailto:${landing.contact_email}`}
                                        className="inline-flex items-center gap-1.5 transition-colors hover:text-forest-700 dark:hover:text-forest-300"
                                    >
                                        <Mail className="h-3.5 w-3.5 text-terracotta-500" />
                                        <span>{landing.contact_email}</span>
                                    </a>
                                </div>
                            </div>
                        </div>
                    </div>
                </footer>

                {aiChatEnabled && (
                    <LandingAiChat whatsappHref={whatsappHref} contactWhatsapp={landing.contact_whatsapp} />
                )}
            </div>
        </MotionConfig>
    );
}
