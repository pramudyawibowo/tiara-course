import { useForm } from '@inertiajs/react';
import AppLayout from '../../components/AppLayout';
import BrandLogo from '../../components/BrandLogo';

interface ResetPasswordProps {
    token: string;
    email: string;
}

export default function ResetPassword({ token, email }: ResetPasswordProps) {
    const form = useForm({
        token,
        email: email ?? '',
        password: '',
        password_confirmation: '',
    });

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        form.post('/reset-password');
    }

    return (
        <AppLayout title="Buat Password Baru">
            <div className="mx-auto max-w-md">
                <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs sm:p-8 dark:border-stone-800 dark:bg-surface-dark">
                    <BrandLogo size="md" className="mb-5" />
                    <h1 className="text-2xl font-bold tracking-tight text-ink dark:text-white">Buat Password Baru</h1>
                    <p className="mt-1.5 text-sm text-stone-600 dark:text-stone-400">
                        Masukkan password baru minimal 8 karakter untuk akun Anda.
                    </p>

                    <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                        <div>
                            <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                                Email
                            </label>
                            <input
                                type="email"
                                required
                                value={form.data.email}
                                onChange={(e) => form.setData('email', e.target.value)}
                                className="mt-1.5 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-ink focus:border-forest-600 focus:outline-none dark:border-stone-700 dark:bg-ink-dark dark:text-stone-100"
                            />
                            {form.errors.email && <p className="mt-1 text-xs text-rose-600">{form.errors.email}</p>}
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                                Password Baru
                            </label>
                            <input
                                type="password"
                                required
                                value={form.data.password}
                                onChange={(e) => form.setData('password', e.target.value)}
                                className="mt-1.5 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-ink focus:border-forest-600 focus:outline-none dark:border-stone-700 dark:bg-ink-dark dark:text-stone-100"
                            />
                            {form.errors.password && (
                                <p className="mt-1 text-xs text-rose-600">{form.errors.password}</p>
                            )}
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                                Konfirmasi Password Baru
                            </label>
                            <input
                                type="password"
                                required
                                value={form.data.password_confirmation}
                                onChange={(e) => form.setData('password_confirmation', e.target.value)}
                                className="mt-1.5 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-ink focus:border-forest-600 focus:outline-none dark:border-stone-700 dark:bg-ink-dark dark:text-stone-100"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={form.processing}
                            className="w-full cursor-pointer rounded-xl bg-forest-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-forest-800 disabled:opacity-50 dark:bg-forest-600"
                        >
                            {form.processing ? 'Menyimpan...' : 'Simpan Password Baru'}
                        </button>
                    </form>
                </div>
            </div>
        </AppLayout>
    );
}
