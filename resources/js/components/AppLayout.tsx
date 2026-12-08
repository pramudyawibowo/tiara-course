import { Head, Link, usePage } from '@inertiajs/react';
import { AnimatePresence, motion } from 'framer-motion';
import {
    BookOpen,
    ClipboardCheck,
    ClipboardList,
    GraduationCap,
    Layers,
    LayoutDashboard,
    LogIn,
    LogOut,
    Menu,
    Receipt,
    Sparkles,
    UserPlus,
    X,
} from 'lucide-react';
import { useState } from 'react';
import type { ReactNode } from 'react';
import type { SharedPageProps } from '../types/course';
import ThemeSwitcher from './ThemeSwitcher';

interface AppLayoutProps {
    title?: string;
    children: ReactNode;
}

const roleLabels: Record<string, string> = {
    admin: 'Admin',
    student: 'Murid',
    guardian: 'Wali Murid',
};

interface NavItem {
    href: string;
    label: string;
    icon: ReactNode;
    exact?: boolean;
}

export default function AppLayout({ title, children }: AppLayoutProps) {
    const page = usePage<SharedPageProps>();
    const user = page.props.auth?.user ?? null;
    const toast = page.flash?.toast;
    const status = page.props.status;
    const currentPath = page.url.split('?')[0];
    const [mobileOpen, setMobileOpen] = useState(false);

    const publicItems: NavItem[] = [
        { href: '/', label: 'Program & Jadwal', icon: <BookOpen className="h-4 w-4 shrink-0" />, exact: true },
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
            label: 'Dashboard Admin',
            icon: <LayoutDashboard className="h-4 w-4 shrink-0" />,
            exact: true,
        },
        {
            href: '/admin/registrations',
            label: 'Pendaftaran',
            icon: <ClipboardList className="h-4 w-4 shrink-0" />,
        },
        {
            href: '/admin/programs',
            label: 'Program & Kelas',
            icon: <Layers className="h-4 w-4 shrink-0" />,
        },
        {
            href: '/admin/invoices',
            label: 'Pembayaran',
            icon: <Receipt className="h-4 w-4 shrink-0" />,
        },
        {
            href: '/admin/landing',
            label: 'Konten Landing',
            icon: <Sparkles className="h-4 w-4 shrink-0" />,
        },
    ];

    const portalItems: NavItem[] = [
        {
            href: '/dashboard',
            label: 'Portal Saya',
            icon: <LayoutDashboard className="h-4 w-4 shrink-0" />,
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
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                    active
                        ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
                }`}
            >
                <span
                    className={active ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400 dark:text-slate-500'}
                >
                    {item.icon}
                </span>
                <span>{item.label}</span>
            </Link>
        );
    }

    const sidebarContent = (
        <div className="flex h-full flex-col justify-between">
            <div>
                <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
                    <Link
                        href="/"
                        onClick={() => setMobileOpen(false)}
                        className="flex items-center gap-2.5 font-semibold tracking-tight text-slate-900 dark:text-white"
                    >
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
                    <button
                        type="button"
                        onClick={() => setMobileOpen(false)}
                        className="cursor-pointer rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden dark:text-slate-400 dark:hover:bg-slate-800"
                        aria-label="Tutup menu"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <nav className="space-y-6 px-3 py-5">
                    <div>
                        <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                            Menu Utama
                        </p>
                        <div className="mt-2 space-y-1">{publicItems.map(renderNavLink)}</div>
                    </div>

                    {user && user.role !== 'admin' && (
                        <div>
                            <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                                Portal
                            </p>
                            <div className="mt-2 space-y-1">{portalItems.map(renderNavLink)}</div>
                        </div>
                    )}

                    {user?.role === 'admin' && (
                        <div>
                            <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                                Panel Admin
                            </p>
                            <div className="mt-2 space-y-1">{adminItems.map(renderNavLink)}</div>
                        </div>
                    )}
                </nav>
            </div>

            <div className="space-y-3 border-t border-slate-200 p-4 dark:border-slate-800">
                <ThemeSwitcher />

                {user ? (
                    <div className="space-y-2.5">
                        <div className="rounded-xl bg-slate-50 px-3 py-2.5 dark:bg-slate-800/70">
                            <div className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                                {user.name}
                            </div>
                            <div className="mt-0.5 flex items-center justify-between gap-2">
                                <span className="truncate text-xs text-slate-500 dark:text-slate-400">
                                    {user.email}
                                </span>
                                <span className="shrink-0 rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                                    {roleLabels[user.role] ?? user.role}
                                </span>
                            </div>
                        </div>
                        <Link
                            href="/logout"
                            method="post"
                            as="button"
                            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                            <LogOut className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                            <span>Keluar</span>
                        </Link>
                    </div>
                ) : (
                    <div className="space-y-2">
                        <Link
                            href="/login"
                            onClick={() => setMobileOpen(false)}
                            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                            <LogIn className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                            <span>Masuk</span>
                        </Link>
                        <Link
                            href="/register"
                            onClick={() => setMobileOpen(false)}
                            className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-3 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
                        >
                            <UserPlus className="h-4 w-4" />
                            <span>Daftar Sekarang</span>
                        </Link>
                    </div>
                )}
            </div>
        </div>
    );

    return (
        <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
            <Head title={title ? `${title} — Tiara Course` : 'Tiara Course — Kursus Bahasa Inggris'} />

            {/* Mobile top bar */}
            <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 lg:hidden dark:border-slate-800 dark:bg-slate-900">
                <Link href="/" className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
                        <GraduationCap className="h-4 w-4" />
                    </span>
                    <span className="text-sm font-bold">Tiara Course</span>
                </Link>
                <button
                    type="button"
                    onClick={() => setMobileOpen(true)}
                    className="cursor-pointer rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    aria-label="Buka menu"
                >
                    <Menu className="h-5 w-5" />
                </button>
            </header>

            {/* Mobile drawer overlay */}
            <AnimatePresence>
                {mobileOpen && (
                    <div className="fixed inset-0 z-40 flex lg:hidden">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.18 }}
                            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
                            onClick={() => setMobileOpen(false)}
                        />
                        <motion.aside
                            initial={{ x: '-100%' }}
                            animate={{ x: 0 }}
                            exit={{ x: '-100%' }}
                            transition={{ duration: 0.22, ease: 'easeOut' }}
                            className="relative z-50 w-72 max-w-[85vw] bg-white shadow-xl dark:bg-slate-900"
                        >
                            {sidebarContent}
                        </motion.aside>
                    </div>
                )}
            </AnimatePresence>

            <div className="flex min-h-screen">
                {/* Desktop sidebar */}
                <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:sticky lg:top-0 lg:block lg:h-screen dark:border-slate-800 dark:bg-slate-900">
                    {sidebarContent}
                </aside>

                {/* Main content */}
                <main className="min-w-0 flex-1 px-4 py-8 sm:px-8">
                    <div className="mx-auto max-w-5xl">
                        <AnimatePresence>
                            {typeof toast === 'string' && toast.length > 0 && (
                                <motion.div
                                    initial={{ opacity: 0, y: -8 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -8 }}
                                    transition={{ duration: 0.2 }}
                                    className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 shadow-xs dark:border-emerald-900/70 dark:bg-emerald-950/60 dark:text-emerald-200"
                                >
                                    {toast}
                                </motion.div>
                            )}
                            {typeof status === 'string' && status.length > 0 && (
                                <motion.div
                                    initial={{ opacity: 0, y: -8 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -8 }}
                                    transition={{ duration: 0.2 }}
                                    className="mb-6 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm font-medium text-indigo-800 shadow-xs dark:border-indigo-900/70 dark:bg-indigo-950/60 dark:text-indigo-200"
                                >
                                    {status}
                                </motion.div>
                            )}
                        </AnimatePresence>
                        <motion.div
                            key={currentPath}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.22, ease: 'easeOut' }}
                        >
                            {children}
                        </motion.div>
                    </div>
                </main>
            </div>
        </div>
    );
}
