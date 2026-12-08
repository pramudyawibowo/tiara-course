import { Link, useForm } from '@inertiajs/react';
import { ExternalLink } from 'lucide-react';
import AppLayout from '../../../components/AppLayout';
import type { LandingContent } from '../../../types/course';

interface AdminLandingProps {
    landing: LandingContent;
}

const inputClass =
    'mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white';
const labelClass = 'block text-xs font-medium text-slate-700 dark:text-slate-300';

export default function AdminLanding({ landing }: AdminLandingProps) {
    const form = useForm({
        ...landing,
        hero_image: null as File | null,
        about_image: null as File | null,
    });

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        form.post('/admin/landing', {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                form.setData('hero_image', null);
                form.setData('about_image', null);
            },
        });
    }

    return (
        <AppLayout title="Kelola Konten Landing Page">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Konten Landing Page</h1>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                        Perbarui teks, gambar ilustrasi, statistik, dan kontak yang tampil di halaman utama.
                    </p>
                </div>
                <Link
                    href="/"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                    <ExternalLink className="h-4 w-4" />
                    Lihat Landing Page
                </Link>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-6">
                {/* Hero section */}
                <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">1. Hero Section</h2>
                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                        <div className="sm:col-span-2">
                            <label className={labelClass}>Badge Atas</label>
                            <input
                                type="text"
                                required
                                value={form.data.hero_badge}
                                onChange={(e) => form.setData('hero_badge', e.target.value)}
                                className={inputClass}
                            />
                        </div>
                        <div className="sm:col-span-2">
                            <label className={labelClass}>Judul Utama (Hero Title)</label>
                            <input
                                type="text"
                                required
                                value={form.data.hero_title}
                                onChange={(e) => form.setData('hero_title', e.target.value)}
                                className={inputClass}
                            />
                        </div>
                        <div className="sm:col-span-2">
                            <label className={labelClass}>Subjudul (Hero Subtitle)</label>
                            <textarea
                                rows={3}
                                required
                                value={form.data.hero_subtitle}
                                onChange={(e) => form.setData('hero_subtitle', e.target.value)}
                                className={inputClass}
                            />
                        </div>
                        <div>
                            <label className={labelClass}>Teks Tombol Utama</label>
                            <input
                                type="text"
                                required
                                value={form.data.hero_cta_primary}
                                onChange={(e) => form.setData('hero_cta_primary', e.target.value)}
                                className={inputClass}
                            />
                        </div>
                        <div>
                            <label className={labelClass}>Teks Tombol Sekunder</label>
                            <input
                                type="text"
                                required
                                value={form.data.hero_cta_secondary}
                                onChange={(e) => form.setData('hero_cta_secondary', e.target.value)}
                                className={inputClass}
                            />
                        </div>
                        <div>
                            <label className={labelClass}>URL Gambar Hero</label>
                            <input
                                type="text"
                                required
                                value={form.data.hero_image_url}
                                onChange={(e) => form.setData('hero_image_url', e.target.value)}
                                className={inputClass}
                            />
                            <label className="mt-3 block text-xs font-medium text-slate-600 dark:text-slate-400">
                                Atau Unggah Gambar Hero Baru (Opsional)
                            </label>
                            <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => form.setData('hero_image', e.target.files?.[0] ?? null)}
                                className="mt-1 block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-indigo-700 hover:file:bg-indigo-100 dark:text-slate-300 dark:file:bg-indigo-950 dark:file:text-indigo-300"
                            />
                        </div>
                        <div>
                            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Pratinjau Hero</div>
                            <img
                                src={form.data.hero_image_url}
                                alt="Preview Hero"
                                className="mt-1 aspect-[4/3] w-48 rounded-xl border border-slate-200 object-cover dark:border-slate-700"
                            />
                        </div>
                    </div>
                </section>

                {/* Stats section */}
                <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">2. Statistik Kepercayaan</h2>
                    <div className="mt-4 grid gap-4 sm:grid-cols-3">
                        <div className="space-y-2">
                            <label className={labelClass}>Angka Statistik 1</label>
                            <input
                                type="text"
                                required
                                value={form.data.stat_1_value}
                                onChange={(e) => form.setData('stat_1_value', e.target.value)}
                                className={inputClass}
                            />
                            <label className={labelClass}>Label Statistik 1</label>
                            <input
                                type="text"
                                required
                                value={form.data.stat_1_label}
                                onChange={(e) => form.setData('stat_1_label', e.target.value)}
                                className={inputClass}
                            />
                        </div>
                        <div className="space-y-2">
                            <label className={labelClass}>Angka Statistik 2</label>
                            <input
                                type="text"
                                required
                                value={form.data.stat_2_value}
                                onChange={(e) => form.setData('stat_2_value', e.target.value)}
                                className={inputClass}
                            />
                            <label className={labelClass}>Label Statistik 2</label>
                            <input
                                type="text"
                                required
                                value={form.data.stat_2_label}
                                onChange={(e) => form.setData('stat_2_label', e.target.value)}
                                className={inputClass}
                            />
                        </div>
                        <div className="space-y-2">
                            <label className={labelClass}>Angka Statistik 3</label>
                            <input
                                type="text"
                                required
                                value={form.data.stat_3_value}
                                onChange={(e) => form.setData('stat_3_value', e.target.value)}
                                className={inputClass}
                            />
                            <label className={labelClass}>Label Statistik 3</label>
                            <input
                                type="text"
                                required
                                value={form.data.stat_3_label}
                                onChange={(e) => form.setData('stat_3_label', e.target.value)}
                                className={inputClass}
                            />
                        </div>
                    </div>
                </section>

                {/* About & Programs section */}
                <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">
                        3. Keunggulan &amp; Bagian Program
                    </h2>
                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                        <div className="sm:col-span-2">
                            <label className={labelClass}>Judul Keunggulan</label>
                            <input
                                type="text"
                                required
                                value={form.data.about_title}
                                onChange={(e) => form.setData('about_title', e.target.value)}
                                className={inputClass}
                            />
                        </div>
                        <div className="sm:col-span-2">
                            <label className={labelClass}>Deskripsi Keunggulan</label>
                            <textarea
                                rows={3}
                                required
                                value={form.data.about_description}
                                onChange={(e) => form.setData('about_description', e.target.value)}
                                className={inputClass}
                            />
                        </div>
                        <div>
                            <label className={labelClass}>URL Gambar Keunggulan</label>
                            <input
                                type="text"
                                required
                                value={form.data.about_image_url}
                                onChange={(e) => form.setData('about_image_url', e.target.value)}
                                className={inputClass}
                            />
                            <label className="mt-3 block text-xs font-medium text-slate-600 dark:text-slate-400">
                                Atau Unggah Gambar Baru (Opsional)
                            </label>
                            <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => form.setData('about_image', e.target.files?.[0] ?? null)}
                                className="mt-1 block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-indigo-700 hover:file:bg-indigo-100 dark:text-slate-300 dark:file:bg-indigo-950 dark:file:text-indigo-300"
                            />
                        </div>
                        <div>
                            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                Pratinjau Keunggulan
                            </div>
                            <img
                                src={form.data.about_image_url}
                                alt="Preview Keunggulan"
                                className="mt-1 aspect-[4/3] w-48 rounded-xl border border-slate-200 object-cover dark:border-slate-700"
                            />
                        </div>
                        <div>
                            <label className={labelClass}>Judul Bagian Program</label>
                            <input
                                type="text"
                                required
                                value={form.data.programs_title}
                                onChange={(e) => form.setData('programs_title', e.target.value)}
                                className={inputClass}
                            />
                        </div>
                        <div>
                            <label className={labelClass}>Subjudul Bagian Program</label>
                            <input
                                type="text"
                                required
                                value={form.data.programs_subtitle}
                                onChange={(e) => form.setData('programs_subtitle', e.target.value)}
                                className={inputClass}
                            />
                        </div>
                    </div>
                </section>

                {/* CTA & Footer */}
                <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">
                        4. Banner CTA &amp; Kontak Footer
                    </h2>
                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                        <div>
                            <label className={labelClass}>Judul Banner CTA</label>
                            <input
                                type="text"
                                required
                                value={form.data.cta_title}
                                onChange={(e) => form.setData('cta_title', e.target.value)}
                                className={inputClass}
                            />
                        </div>
                        <div>
                            <label className={labelClass}>Teks Tombol CTA</label>
                            <input
                                type="text"
                                required
                                value={form.data.cta_button}
                                onChange={(e) => form.setData('cta_button', e.target.value)}
                                className={inputClass}
                            />
                        </div>
                        <div className="sm:col-span-2">
                            <label className={labelClass}>Subjudul Banner CTA</label>
                            <input
                                type="text"
                                required
                                value={form.data.cta_subtitle}
                                onChange={(e) => form.setData('cta_subtitle', e.target.value)}
                                className={inputClass}
                            />
                        </div>
                        <div>
                            <label className={labelClass}>WhatsApp</label>
                            <input
                                type="text"
                                required
                                value={form.data.contact_whatsapp}
                                onChange={(e) => form.setData('contact_whatsapp', e.target.value)}
                                className={inputClass}
                            />
                        </div>
                        <div>
                            <label className={labelClass}>Email Kontak</label>
                            <input
                                type="email"
                                required
                                value={form.data.contact_email}
                                onChange={(e) => form.setData('contact_email', e.target.value)}
                                className={inputClass}
                            />
                        </div>
                        <div className="sm:col-span-2">
                            <label className={labelClass}>Tagline Footer</label>
                            <input
                                type="text"
                                required
                                value={form.data.footer_tagline}
                                onChange={(e) => form.setData('footer_tagline', e.target.value)}
                                className={inputClass}
                            />
                        </div>
                    </div>
                </section>

                <div className="flex justify-end">
                    <button
                        type="submit"
                        disabled={form.processing}
                        className="cursor-pointer rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-50"
                    >
                        {form.processing ? 'Menyimpan...' : 'Simpan Konten Landing Page'}
                    </button>
                </div>
            </form>
        </AppLayout>
    );
}
