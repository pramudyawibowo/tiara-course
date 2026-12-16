import { Head, Link } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';

interface Props {
    error: {
        status: number;
        message: string;
    };
}

const statusHints: Record<number, { title: string; detail: string }> = {
    403: {
        title: 'Akses Dibatasi',
        detail: 'Akun Anda tidak memiliki izin untuk membuka halaman ini.',
    },
    404: {
        title: 'Halaman Tidak Ditemukan',
        detail: 'Tautan yang Anda buka mungkin telah dipindahkan atau tidak tersedia.',
    },
    419: {
        title: 'Sesi Kedaluwarsa',
        detail: 'Silakan muat ulang halaman dan coba kembali.',
    },
    429: {
        title: 'Terlalu Banyak Permintaan',
        detail: 'Mohon tunggu sebentar sebelum mencoba lagi.',
    },
    500: {
        title: 'Terjadi Gangguan Server',
        detail: 'Sistem sedang mengalami kendala sementara. Silakan coba beberapa saat lagi.',
    },
};

export default function Error({ error }: Props) {
    const hint = statusHints[error.status];

    return (
        <div className="flex min-h-screen items-center justify-center bg-paper px-6 text-ink dark:bg-ink-dark dark:text-stone-100">
            <Head title={`${error.status} — Tiara Course`} />
            <main className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-8 text-center shadow-xs dark:border-stone-800 dark:bg-surface-dark">
                <div className="text-5xl font-bold tracking-tight tabular-nums text-forest-700 dark:text-forest-400">
                    {error.status}
                </div>
                <h1 className="mt-3 text-lg font-bold text-ink dark:text-white">{hint?.title ?? error.message}</h1>
                <p className="mt-2 text-sm leading-relaxed text-stone-600 dark:text-stone-400">
                    {hint?.detail ?? error.message}
                </p>
                <div className="mt-6 flex justify-center">
                    <Link
                        href="/"
                        className="inline-flex items-center gap-2 rounded-xl bg-forest-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-forest-800 dark:bg-forest-600 dark:hover:bg-forest-500"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Kembali ke Beranda
                    </Link>
                </div>
            </main>
        </div>
    );
}
