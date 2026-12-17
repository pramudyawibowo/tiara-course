import { Link, useForm } from '@inertiajs/react';
import { ArrowLeft, Mail } from 'lucide-react';
import AppLayout from '../../components/AppLayout';
import BrandLogo from '../../components/BrandLogo';

export default function ForgotPassword() {
    const form = useForm({ email: '' });

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        form.post('/forgot-password');
    }

    return (
        <AppLayout title="Lupa Password">
            <div className="mx-auto max-w-md">
                <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs sm:p-8 dark:border-stone-800 dark:bg-surface-dark">
                    <BrandLogo size="md" className="mb-5" />
                    <h1 className="text-2xl font-bold tracking-tight text-ink dark:text-white">Reset Password</h1>
                    <p className="mt-1.5 text-sm text-stone-600 dark:text-stone-400">
                        Masukkan alamat email akun Anda. Kami akan mengirimkan tautan untuk membuat password baru.
                    </p>

                    <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                        <div>
                            <label
                                htmlFor="forgot_email"
                                className="block text-xs font-semibold text-stone-700 dark:text-stone-300"
                            >
                                Email Akun
                            </label>
                            <input
                                id="forgot_email"
                                type="email"
                                required
                                value={form.data.email}
                                onChange={(e) => form.setData('email', e.target.value)}
                                placeholder="nama@email.com"
                                className="mt-1.5 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-ink focus:border-forest-600 focus:ring-2 focus:ring-forest-600/15 focus:outline-none dark:border-stone-700 dark:bg-ink-dark dark:text-stone-100"
                            />
                            {form.errors.email && <p className="mt-1 text-xs text-rose-600">{form.errors.email}</p>}
                        </div>

                        <button
                            type="submit"
                            disabled={form.processing}
                            className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-forest-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-forest-800 disabled:opacity-50 dark:bg-forest-600"
                        >
                            <Mail className="h-4 w-4" />
                            {form.processing ? 'Mengirim...' : 'Kirim Tautan Reset'}
                        </button>
                    </form>

                    <div className="mt-5 text-center">
                        <Link
                            href="/login"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-forest-700 hover:underline dark:text-forest-300"
                        >
                            <ArrowLeft className="h-3.5 w-3.5" />
                            Kembali ke Halaman Masuk
                        </Link>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
