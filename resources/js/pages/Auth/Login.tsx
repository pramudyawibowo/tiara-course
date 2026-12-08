import { Form } from '@inertiajs/react';
import AppLayout from '../../components/AppLayout';

export default function Login() {
    return (
        <AppLayout title="Masuk">
            <div className="mx-auto max-w-md">
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8 dark:border-slate-800 dark:bg-slate-900">
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Masuk ke Portal</h1>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                        Gunakan akun Admin, Murid, atau Wali Murid yang sudah terdaftar.
                    </p>

                    <Form action="/login" method="post" className="mt-6 space-y-4">
                        {({ errors, processing }) => (
                            <>
                                <div>
                                    <label
                                        htmlFor="email"
                                        className="block text-sm font-medium text-slate-700 dark:text-slate-300"
                                    >
                                        Email
                                    </label>
                                    <input
                                        id="email"
                                        name="email"
                                        type="email"
                                        required
                                        autoComplete="email"
                                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                        placeholder="nama@email.com"
                                    />
                                    {errors.email && (
                                        <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.email}</p>
                                    )}
                                </div>

                                <div>
                                    <label
                                        htmlFor="password"
                                        className="block text-sm font-medium text-slate-700 dark:text-slate-300"
                                    >
                                        Password
                                    </label>
                                    <input
                                        id="password"
                                        name="password"
                                        type="password"
                                        required
                                        autoComplete="current-password"
                                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                    />
                                    {errors.password && (
                                        <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                                            {errors.password}
                                        </p>
                                    )}
                                </div>

                                <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                                    <input
                                        type="checkbox"
                                        name="remember"
                                        value="true"
                                        className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 dark:border-slate-600 dark:bg-slate-800"
                                    />
                                    Ingat saya
                                </label>

                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="w-full cursor-pointer rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
                                >
                                    {processing ? 'Memproses...' : 'Masuk'}
                                </button>
                            </>
                        )}
                    </Form>

                    <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
                        <p className="font-semibold text-slate-800 dark:text-slate-200">Akun Demo (Seeder):</p>
                        <ul className="mt-1.5 space-y-1">
                            <li>
                                <span className="font-medium">Admin:</span> admin@tiaracourse.test
                            </li>
                            <li>
                                <span className="font-medium">Murid:</span> murid@tiaracourse.test
                            </li>
                            <li>
                                <span className="font-medium">Wali Murid:</span> wali@tiaracourse.test
                            </li>
                            <li>
                                <span className="font-medium">Password:</span> password
                            </li>
                        </ul>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
