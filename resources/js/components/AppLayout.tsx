import { Head, Link, usePage } from '@inertiajs/react';
import { AnimatePresence, motion } from 'framer-motion';
import {
    AlertCircle,
    Award,
    BookMarked,
    BookOpen,
    Bot,
    CheckCircle2,
    ClipboardCheck,
    ClipboardList,
    GraduationCap,
    Layers,
    LayoutDashboard,
    LayoutTemplate,
    LifeBuoy,
    LogIn,
    LogOut,
    Menu,
    MessageCircle,
    MessageSquarePlus,
    Receipt,
    Settings,
    UserPlus,
    Users,
    X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import type { SharedPageProps } from '../types/course';
import AdminAiAssistant from './AdminAiAssistant';
import BrandLogo from './BrandLogo';
import ThemeSwitcher from './ThemeSwitcher';

interface AppLayoutProps {
    title?: string;
    children: ReactNode;
}

const roleLabels: Record<string, string> = {
    admin: 'Admin',
    teacher: 'Guru',
    student: 'Murid',
    guardian: 'Wali Murid',
};

interface NavItem {
    href: string;
    label: string;
    icon: ReactNode;
    exact?: boolean;
    badge?: number;
}

export default function AppLayout({ title, children }: AppLayoutProps) {
    const page = usePage<SharedPageProps>();
    const user = page.props.auth?.user ?? null;
    const adminCounts = page.props.adminCounts;
    const teacherCounts = page.props.teacherCounts;
    const toast = typeof page.flash?.toast === 'string' ? page.flash.toast : null;
    const flashError = typeof page.flash?.error === 'string' ? page.flash.error : null;
    const status = typeof page.props.status === 'string' ? page.props.status : null;
    const currentPath = page.url.split('?')[0];

    const [mobileOpen, setMobileOpen] = useState(false);
    const [dismissedBanner, setDismissedBanner] = useState<string | null>(null);

    const activeBannerKey = `${toast ?? ''}|${flashError ?? ''}|${status ?? ''}`;

    useEffect(() => {
        setDismissedBanner(null);
    }, [activeBannerKey]);

    const publicItems: NavItem[] = [
        { href: '/', label: 'Beranda & Program', icon: <BookOpen className="h-4 w-4 shrink-0" />, exact: true },
        { href: '/placement-test', label: 'Tes Level', icon: <Award className="h-4 w-4 shrink-0" />, exact: true },
        { href: '/register', label: 'Daftar Les', icon: <UserPlus className="h-4 w-4 shrink-0" />, exact: true },
        {
            href: '/register/status',
            label: 'Cek Status',
            icon: <ClipboardCheck className="h-4 w-4 shrink-0" />,
        },
    ];

    const adminItems: NavItem[] = [
        {
            href: '/admin',
            label: 'Ringkasan',
            icon: <LayoutDashboard className="h-4 w-4 shrink-0" />,
            exact: true,
        },
        {
            href: '/admin/registrations',
            label: 'Pendaftaran',
            icon: <ClipboardList className="h-4 w-4 shrink-0" />,
            badge: adminCounts?.pendingRegistrations ?? 0,
        },
        {
            href: '/admin/programs',
            label: 'Program & Kelas',
            icon: <Layers className="h-4 w-4 shrink-0" />,
        },
        {
            href: '/admin/users',
            label: 'Guru & Akun',
            icon: <Users className="h-4 w-4 shrink-0" />,
        },
        {
            href: '/teacher',
            label: 'Supervisi Akademik',
            icon: <GraduationCap className="h-4 w-4 shrink-0" />,
            badge: teacherCounts?.pendingGrades ?? 0,
        },
        {
            href: '/admin/invoices',
            label: 'Pembayaran',
            icon: <Receipt className="h-4 w-4 shrink-0" />,
            badge: adminCounts?.pendingInvoices ?? 0,
        },
        {
            href: '/admin/landing',
            label: 'Konten Landing',
            icon: <LayoutTemplate className="h-4 w-4 shrink-0" />,
        },
        {
            href: '/admin/whatsapp',
            label: 'Bot WhatsApp',
            icon: <MessageCircle className="h-4 w-4 shrink-0" />,
        },
        {
            href: '/admin/ai',
            label: 'Asisten AI',
            icon: <Bot className="h-4 w-4 shrink-0" />,
        },
        {
            href: '/admin/support',
            label: 'Tiket & Feedback',
            icon: <LifeBuoy className="h-4 w-4 shrink-0" />,
            badge: adminCounts?.openSupportTickets ?? 0,
        },
    ];

    const teacherItems: NavItem[] = [
        {
            href: '/teacher',
            label: 'Dashboard Guru',
            icon: <LayoutDashboard className="h-4 w-4 shrink-0" />,
            badge: teacherCounts?.pendingGrades ?? 0,
        },
    ];

    const portalItems: NavItem[] = [
        {
            href: '/dashboard',
            label: 'Portal Belajar',
            icon: <LayoutDashboard className="h-4 w-4 shrink-0" />,
        },
    ];

    const settingsItems: NavItem[] = [
        {
            href: '/support',
            label: 'Bantuan & Feedback',
            icon: <MessageSquarePlus className="h-4 w-4 shrink-0" />,
        },
        {
            href: '/guide',
            label: 'Buku Pedoman',
            icon: <BookMarked className="h-4 w-4 shrink-0" />,
        },
        {
            href: '/settings/profile',
            label: 'Pengaturan Akun',
            icon: <Settings className="h-4 w-4 shrink-0" />,
        },
    ];

    function isActive(item: NavItem): boolean {
        if (item.exact) {
            return currentPath === item.href;
        }
        return currentPath === item.href || currentPath.startsWith(item.href + '/');
    }

    function renderNavLink(item: NavItem) {
        const active = isActive(item);
        return (
            <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                    active
                        ? 'bg-forest-700 text-white dark:bg-forest-600 dark:text-white'
                        : 'text-stone-600 hover:bg-paper-muted hover:text-ink dark:text-stone-400 dark:hover:bg-stone-800/70 dark:hover:text-stone-100'
                }`}
            >
                <span className="flex min-w-0 items-center gap-2.5">
                    <span className={active ? 'text-forest-100' : 'text-stone-400 dark:text-stone-500'}>
                        {item.icon}
                    </span>
                    <span className="truncate">{item.label}</span>
                </span>
                {typeof item.badge === 'number' && item.badge > 0 && (
                    <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                            active ? 'bg-white/20 text-white' : 'bg-terracotta-500 text-white dark:bg-terracotta-600'
                        }`}
                    >
                        {item.badge}
                    </span>
                )}
            </Link>
        );
    }

    const sidebarContent = (
        <div className="flex h-full flex-col justify-between overflow-y-auto">
            <div>
                <div className="flex items-center justify-between border-b border-stone-200/80 px-5 py-4 dark:border-stone-800">
                    <Link
                        href="/"
                        onClick={() => setMobileOpen(false)}
                        className="inline-flex items-center text-ink dark:text-stone-100"
                    >
                        <BrandLogo />
                    </Link>
                    <button
                        type="button"
                        onClick={() => setMobileOpen(false)}
                        className="cursor-pointer rounded-lg p-1.5 text-stone-500 hover:bg-paper-muted lg:hidden dark:text-stone-400 dark:hover:bg-stone-800"
                        aria-label="Tutup menu"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <nav className="space-y-5 px-3 py-5">
                    {user?.role === 'admin' && (
                        <div>
                            <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-stone-400 dark:text-stone-500">
                                Admin Tools
                            </p>
                            <div className="mt-2 space-y-1">{adminItems.map(renderNavLink)}</div>
                        </div>
                    )}

                    {user?.role === 'teacher' && (
                        <div>
                            <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-stone-400 dark:text-stone-500">
                                Portal Guru
                            </p>
                            <div className="mt-2 space-y-1">{teacherItems.map(renderNavLink)}</div>
                        </div>
                    )}

                    {user && (user.role === 'student' || user.role === 'guardian') && (
                        <div>
                            <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-stone-400 dark:text-stone-500">
                                Portal
                            </p>
                            <div className="mt-2 space-y-1">{portalItems.map(renderNavLink)}</div>
                        </div>
                    )}

                    {user && (
                        <div>
                            <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-stone-400 dark:text-stone-500">
                                Panduan &amp; Akun
                            </p>
                            <div className="mt-2 space-y-1">{settingsItems.map(renderNavLink)}</div>
                        </div>
                    )}

                    <div>
                        <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-stone-400 dark:text-stone-500">
                            Halaman Publik
                        </p>
                        <div className="mt-2 space-y-1">{publicItems.map(renderNavLink)}</div>
                    </div>
                </nav>
            </div>

            <div className="space-y-3 border-t border-stone-200/80 p-4 dark:border-stone-800">
                <ThemeSwitcher />

                {user ? (
                    <div className="space-y-2.5">
                        <div className="rounded-xl border border-stone-200/80 bg-paper px-3 py-2.5 dark:border-stone-800 dark:bg-ink-dark">
                            <div className="truncate text-sm font-semibold text-ink dark:text-stone-100">
                                {user.name}
                            </div>
                            <div className="mt-0.5 flex items-center justify-between gap-2">
                                <span className="truncate text-xs text-stone-500 dark:text-stone-400">
                                    {user.email}
                                </span>
                                <span className="shrink-0 rounded-md bg-forest-50 px-2 py-0.5 text-[10px] font-semibold text-forest-700 dark:bg-forest-950 dark:text-forest-300">
                                    {roleLabels[user.role] ?? user.role}
                                </span>
                            </div>
                        </div>
                        <Link
                            href="/logout"
                            method="post"
                            as="button"
                            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-50 dark:border-stone-700 dark:bg-ink-dark dark:text-stone-200 dark:hover:bg-stone-800"
                        >
                            <LogOut className="h-4 w-4 text-stone-500 dark:text-stone-400" />
                            <span>Keluar</span>
                        </Link>
                    </div>
                ) : (
                    <div className="space-y-2">
                        <Link
                            href="/login"
                            onClick={() => setMobileOpen(false)}
                            className="flex w-full items-center justify-center gap-2 rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-50 dark:border-stone-700 dark:bg-ink-dark dark:text-stone-200 dark:hover:bg-stone-800"
                        >
                            <LogIn className="h-4 w-4 text-stone-500 dark:text-stone-400" />
                            <span>Masuk Portal</span>
                        </Link>
                        <Link
                            href="/register"
                            onClick={() => setMobileOpen(false)}
                            className="flex w-full items-center justify-center gap-2 rounded-xl bg-forest-700 px-3 py-2 text-sm font-semibold text-white transition hover:bg-forest-800 dark:bg-forest-600 dark:hover:bg-forest-500"
                        >
                            <UserPlus className="h-4 w-4" />
                            <span>Daftar Sekarang</span>
                        </Link>
                    </div>
                )}
            </div>
        </div>
    );

    const showBanner = dismissedBanner !== activeBannerKey;

    return (
        <div className="min-h-screen bg-paper text-ink transition-colors dark:bg-ink-dark dark:text-stone-100">
            <Head title={title ? `${title} — Tiara Course` : 'Tiara Course — Kursus Bahasa Inggris'} />

            <header className="sticky top-0 z-30 flex items-center justify-between border-b border-stone-200/90 bg-white/95 px-4 py-3 backdrop-blur-sm lg:hidden print:hidden dark:border-stone-800 dark:bg-surface-dark/95">
                <Link href="/" className="inline-flex items-center text-ink dark:text-white">
                    <BrandLogo size="sm" showSubtitle={false} />
                </Link>
                <button
                    type="button"
                    onClick={() => setMobileOpen(true)}
                    className="cursor-pointer rounded-lg border border-stone-200 p-2 text-stone-700 hover:bg-paper-muted dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800"
                    aria-label="Buka menu"
                >
                    <Menu className="h-5 w-5" />
                </button>
            </header>

            <AnimatePresence>
                {mobileOpen && (
                    <div className="fixed inset-0 z-40 flex lg:hidden print:hidden">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.16 }}
                            className="fixed inset-0 bg-stone-950/50 backdrop-blur-[2px]"
                            onClick={() => setMobileOpen(false)}
                        />
                        <motion.aside
                            initial={{ x: '-100%' }}
                            animate={{ x: 0 }}
                            exit={{ x: '-100%' }}
                            transition={{ duration: 0.2, ease: 'easeOut' }}
                            className="relative z-50 w-72 max-w-[85vw] bg-white shadow-2xl dark:bg-surface-dark"
                        >
                            {sidebarContent}
                        </motion.aside>
                    </div>
                )}
            </AnimatePresence>

            <div className="flex min-h-screen">
                <aside className="hidden w-64 shrink-0 border-r border-stone-200/90 bg-white lg:sticky lg:top-0 lg:block lg:h-screen print:hidden dark:border-stone-800 dark:bg-surface-dark">
                    {sidebarContent}
                </aside>

                <main
                    className={`min-w-0 flex-1 px-4 pt-7 sm:px-8 lg:pt-9 print:p-0 ${
                        user?.role === 'admin' ? 'pb-28' : 'pb-7 lg:pb-9'
                    }`}
                >
                    <div className="mx-auto max-w-6xl">
                        <AnimatePresence>
                            {showBanner && toast && (
                                <motion.div
                                    role="status"
                                    initial={{ opacity: 0, y: -6 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -6 }}
                                    transition={{ duration: 0.16 }}
                                    className="mb-6 flex items-start justify-between gap-3 rounded-xl border border-forest-200 bg-forest-50 px-4 py-3 text-sm font-medium text-forest-900 print:hidden dark:border-forest-800/80 dark:bg-forest-950/70 dark:text-forest-100"
                                >
                                    <div className="flex items-start gap-2.5">
                                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-forest-700 dark:text-forest-300" />
                                        <span>{toast}</span>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setDismissedBanner(activeBannerKey)}
                                        aria-label="Tutup notifikasi"
                                        className="cursor-pointer rounded p-0.5 text-forest-700/70 hover:text-forest-900 dark:text-forest-300/70 dark:hover:text-forest-100"
                                    >
                                        <X className="h-4 w-4" />
                                    </button>
                                </motion.div>
                            )}
                            {showBanner && flashError && (
                                <motion.div
                                    role="alert"
                                    initial={{ opacity: 0, y: -6 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -6 }}
                                    transition={{ duration: 0.16 }}
                                    className="mb-6 flex items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-900 print:hidden dark:border-rose-900/70 dark:bg-rose-950/60 dark:text-rose-200"
                                >
                                    <div className="flex items-start gap-2.5">
                                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                                        <span>{flashError}</span>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setDismissedBanner(activeBannerKey)}
                                        aria-label="Tutup peringatan"
                                        className="cursor-pointer rounded p-0.5 text-rose-700/70 hover:text-rose-900 dark:text-rose-300/70 dark:hover:text-rose-100"
                                    >
                                        <X className="h-4 w-4" />
                                    </button>
                                </motion.div>
                            )}
                            {showBanner && status && (
                                <motion.div
                                    role="status"
                                    initial={{ opacity: 0, y: -6 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -6 }}
                                    transition={{ duration: 0.16 }}
                                    className="mb-6 flex items-start justify-between gap-3 rounded-xl border border-stone-200 bg-white px-4 py-3 text-sm font-medium text-stone-800 print:hidden dark:border-stone-800 dark:bg-surface-dark dark:text-stone-200"
                                >
                                    <span>{status}</span>
                                    <button
                                        type="button"
                                        onClick={() => setDismissedBanner(activeBannerKey)}
                                        aria-label="Tutup informasi"
                                        className="cursor-pointer rounded p-0.5 text-stone-400 hover:text-stone-700 dark:hover:text-stone-200"
                                    >
                                        <X className="h-4 w-4" />
                                    </button>
                                </motion.div>
                            )}
                        </AnimatePresence>

                        <div key={currentPath}>{children}</div>
                    </div>
                </main>
            </div>

            {user?.role === 'admin' && <AdminAiAssistant />}
        </div>
    );
}
