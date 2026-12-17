import { Link, useForm } from '@inertiajs/react';
import { Eye, EyeOff, KeyRound } from 'lucide-react';
import { useRef, useState } from 'react';
import AppLayout from '../../components/AppLayout';
import BrandLogo from '../../components/BrandLogo';

const demoAccounts = [
    { role: 'Admin', email: 'admin@tiaracourse.test' },
    { role: 'Guru', email: 'guru@tiaracourse.test' },
    { role: 'Murid', email: 'murid@tiaracourse.test' },
    { role: 'Wali Murid', email: 'wali@tiaracourse.test' },
];

export default function Login() {
    const [showPassword, setShowPassword] = useState(false);
    const [networkError, setNetworkError] = useState<string | null>(null);
    const passwordInputRef = useRef<HTMLInputElement>(null);

    const form = useForm({
        email: '',
        password: '',
        remember: false,
    });

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setNetworkError(null);
        form.post('/login', {
            onNetworkError: () => {
                setNetworkError('Gagal terhubung ke server. Periksa koneksi internet Anda lalu coba lagi.');
                return false;
            },
        });
    }

    function fillDemo(email: string) {
        form.setData('email', email);
        passwordInputRef.current?.focus();
    }

    return (
        <AppLayout title="Masuk Portal">
            <div className="mx-auto max-w-md">
                <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs sm:p-8 dark:border-stone-800 dark:bg-surface-dark">
                    <BrandLogo size="md" className="mb-5" />
                    <span className="block text-xs font-semibold uppercase tracking-widest text-forest-700 dark:text-forest-400">
                        Akses Akun
                    </span>
                    <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-ink dark:text-white">
                        Masuk ke Portal
                    </h1>
                    <p className="mt-1.5 text-sm text-stone-600 dark:text-stone-400">
                        Gunakan akun Admin, Guru, Murid, atau Wali Murid yang telah terdaftar.
                    </p>

                    <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                        {networkError && (
                            <div
                                role="alert"
                                className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/60 dark:text-rose-200"
                            >
                                {networkError}
                            </div>
                        )}
                        <div>
                            <label
                                htmlFor="email"
                                className="block text-xs font-semibold text-stone-700 dark:text-stone-300"
                            >
                                Email
                            </label>
                            <input
                                id="email"
                                name="email"
                                type="email"
                                required
                                autoComplete="email"
                                value={form.data.email}
                                onChange={(e) => form.setData('email', e.target.value)}
                                className="mt-1.5 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-stone-400 focus:border-forest-600 focus:ring-2 focus:ring-forest-600/15 focus:outline-none dark:border-stone-700 dark:bg-ink-dark dark:text-stone-100 dark:focus:border-forest-400"
                                placeholder="nama@email.com"
                            />
                            {form.errors.email && (
                                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{form.errors.email}</p>
                            )}
                        </div>

                        <div>
                            <div className="flex items-center justify-between">
                                <label
                                    htmlFor="password"
                                    className="block text-xs font-semibold text-stone-700 dark:text-stone-300"
                                >
                                    Password
                                </label>
                                <Link
                                    href="/forgot-password"
                                    className="text-xs font-semibold text-forest-700 hover:underline dark:text-forest-400"
                                >
                                    Lupa password?
                                </Link>
                            </div>
                            <div className="relative mt-1.5">
                                <input
                                    ref={passwordInputRef}
                                    id="password"
                                    name="password"
                                    type={showPassword ? 'text' : 'password'}
                                    required
                                    autoComplete="current-password"
                                    value={form.data.password}
                                    onChange={(e) => form.setData('password', e.target.value)}
                                    className="w-full rounded-xl border border-stone-300 bg-white py-2.5 pr-10 pl-3.5 text-sm text-ink focus:border-forest-600 focus:ring-2 focus:ring-forest-600/15 focus:outline-none dark:border-stone-700 dark:bg-ink-dark dark:text-stone-100 dark:focus:border-forest-400"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword((prev) => !prev)}
                                    aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                                    className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-stone-400 hover:text-stone-600 dark:hover:text-stone-200"
                                >
                                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                </button>
                            </div>
                            {form.errors.password && (
                                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{form.errors.password}</p>
                            )}
                        </div>

                        <label className="flex cursor-pointer items-center gap-2 text-sm text-stone-600 dark:text-stone-400">
                            <input
                                type="checkbox"
                                name="remember"
                                checked={form.data.remember}
                                onChange={(e) => form.setData('remember', e.target.checked)}
                                className="h-4 w-4 rounded border-stone-300 accent-forest-700"
                            />
                            Ingat saya di perangkat ini
                        </label>

                        <button
                            type="submit"
                            disabled={form.processing}
                            className="w-full cursor-pointer rounded-xl bg-forest-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-forest-800 disabled:opacity-50 dark:bg-forest-600 dark:hover:bg-forest-500"
                        >
                            {form.processing ? 'Memproses...' : 'Masuk'}
                        </button>
                    </form>

                    <div className="mt-6 rounded-xl border border-stone-200 bg-paper p-4 text-xs text-stone-600 dark:border-stone-800 dark:bg-ink-dark dark:text-stone-400">
                        <div className="flex items-center gap-1.5 font-semibold text-ink dark:text-stone-200">
                            <KeyRound className="h-3.5 w-3.5 text-forest-700 dark:text-forest-400" />
                            Akun Uji Cepat
                        </div>
                        <p className="mt-1 text-[11px] text-stone-500 dark:text-stone-400">
                            Klik salah satu peran di bawah untuk mengisi email, lalu ketik password secara manual:
                        </p>
                        <div className="mt-2.5 grid gap-1.5">
                            {demoAccounts.map((acc) => (
                                <button
                                    key={acc.email}
                                    type="button"
                                    onClick={() => fillDemo(acc.email)}
                                    className="flex cursor-pointer items-center justify-between rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-left transition hover:border-forest-600/50 hover:bg-forest-50/40 dark:border-stone-700 dark:bg-surface-dark dark:hover:border-forest-500/50 dark:hover:bg-forest-950/40"
                                >
                                    <span className="font-semibold text-ink dark:text-stone-200">{acc.role}</span>
                                    <span className="font-mono text-[11px] text-stone-500 dark:text-stone-400">
                                        {acc.email}
                                    </span>
                                </button>
                            ))}
                        </div>
                    </div>

                    <p className="mt-5 text-center text-xs text-stone-500 dark:text-stone-400">
                        Belum punya akun?{' '}
                        <Link
                            href="/register"
                            className="font-semibold text-forest-700 hover:underline dark:text-forest-300"
                        >
                            Daftar les terlebih dahulu
                        </Link>
                    </p>
                </div>
            </div>
        </AppLayout>
    );
}
