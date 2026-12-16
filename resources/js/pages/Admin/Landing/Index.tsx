import { Link, useForm } from '@inertiajs/react';
import { ExternalLink, RotateCcw, Save } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import AdminGuide from '../../../components/AdminGuide';
import AppLayout from '../../../components/AppLayout';
import ConfirmModal from '../../../components/ConfirmModal';
import type { LandingContent } from '../../../types/course';

interface AdminLandingProps {
    landing: LandingContent;
    defaults?: LandingContent;
}

const inputClass =
    'mt-1.5 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm text-ink placeholder:text-stone-400 transition focus:border-forest-600 focus:ring-2 focus:ring-forest-600/15 focus:outline-none dark:border-stone-700 dark:bg-ink-dark dark:text-stone-100 dark:focus:border-forest-400';
const labelClass = 'block text-xs font-semibold text-stone-700 dark:text-stone-300';

export default function AdminLanding({ landing, defaults }: AdminLandingProps) {
    const heroFileRef = useRef<HTMLInputElement | null>(null);
    const aboutFileRef = useRef<HTMLInputElement | null>(null);

    const [heroPreview, setHeroPreview] = useState<string | null>(null);
    const [aboutPreview, setAboutPreview] = useState<string | null>(null);
    const [confirmReset, setConfirmReset] = useState(false);

    const form = useForm({
        ...landing,
        hero_image: null as File | null,
        about_image: null as File | null,
    });

    // Keep form image URLs synced after server saves uploaded files
    useEffect(() => {
        form.setData((prev) => ({
            ...prev,
            hero_image_url: landing.hero_image_url,
            about_image_url: landing.about_image_url,
        }));
    }, [landing.hero_image_url, landing.about_image_url]);

    useEffect(() => {
        if (!form.data.hero_image) {
            setHeroPreview(null);
            return;
        }
        const url = URL.createObjectURL(form.data.hero_image);
        setHeroPreview(url);
        return () => URL.revokeObjectURL(url);
    }, [form.data.hero_image]);

    useEffect(() => {
        if (!form.data.about_image) {
            setAboutPreview(null);
            return;
        }
        const url = URL.createObjectURL(form.data.about_image);
        setAboutPreview(url);
        return () => URL.revokeObjectURL(url);
    }, [form.data.about_image]);

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        form.post('/admin/landing', {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                form.setData((prev) => ({
                    ...prev,
                    hero_image: null,
                    about_image: null,
                }));
                if (heroFileRef.current) heroFileRef.current.value = '';
                if (aboutFileRef.current) aboutFileRef.current.value = '';
            },
        });
    }

    function handleApplyDefaults() {
        if (!defaults) return;
        form.setData((prev) => ({
            ...prev,
            ...defaults,
            hero_image: null,
            about_image: null,
        }));
        if (heroFileRef.current) heroFileRef.current.value = '';
        if (aboutFileRef.current) aboutFileRef.current.value = '';
        setConfirmReset(false);
    }

    function renderError(field: keyof typeof form.errors) {
        const message = form.errors[field];
        if (!message) return null;
        return <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{message}</p>;
    }

    const errorCount = Object.keys(form.errors).length;

    return (
        <AppLayout title="Kelola Konten Landing Page">
            <div className="space-y-6 pb-16">
                <div className="flex flex-wrap items-end justify-between gap-4 border-b border-stone-200 pb-6 dark:border-stone-800">
                    <div>
                        <span className="text-xs font-semibold uppercase tracking-widest text-forest-700 dark:text-forest-400">
                            Admin Tools &bull; CMS Halaman Utama
                        </span>
                        <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl dark:text-white">
                            Konten Landing Page
                        </h1>
                        <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
                            Perbarui teks utama, foto kelas, statistik, serta informasi kontak di halaman depan.
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        {defaults && (
                            <button
                                type="button"
                                onClick={() => setConfirmReset(true)}
                                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 transition hover:bg-paper-muted dark:border-stone-700 dark:bg-surface-dark dark:text-stone-200 dark:hover:bg-stone-800"
                            >
                                <RotateCcw className="h-3.5 w-3.5" />
                                Isi Nilai Bawaan
                            </button>
                        )}
                        <Link
                            href="/"
                            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-4 py-2 text-sm font-semibold text-stone-700 transition hover:bg-paper-muted dark:border-stone-700 dark:bg-surface-dark dark:text-stone-200 dark:hover:bg-stone-800"
                        >
                            <ExternalLink className="h-4 w-4" />
                            Lihat Halaman Utama
                        </Link>
                    </div>
                </div>

                <AdminGuide
                    storageKey="landing"
                    title="Panduan Editor Konten Landing Page"
                    summary="Peta bagian halaman utama, ukuran gambar ideal, dan cara mengganti foto."
                    steps={[
                        {
                            title: 'Sesuaikan Teks per Bagian',
                            detail: 'Formulir dibagi berurutan dari atas ke bawah persis seperti tampilan halaman utama: Hero, Statistik, Metode & Program, lalu Banner CTA & Footer.',
                        },
                        {
                            title: 'Ganti Gambar dengan Unggah atau URL',
                            detail: 'Anda bisa mengunggah file gambar langsung (JPG/PNG/WebP, maks. 4 MB, rasio ideal 4:3) untuk mengganti URL gambar secara otomatis, atau menempel URL gambar.',
                        },
                        {
                            title: 'Simpan & Cek Hasilnya',
                            detail: 'Klik tombol Simpan di bagian bawah. Perubahan langsung aktif di halaman utama tanpa perlu memulai ulang aplikasi.',
                        },
                    ]}
                    tips={[
                        'Daftar kartu Program & Jadwal Kelas di halaman utama diambil otomatis dari menu Program & Kelas (yang berstatus Aktif).',
                        'Nomor WhatsApp di bagian Footer otomatis menjadi tautan klik-langsung ke wa.me.',
                    ]}
                />

                {errorCount > 0 && (
                    <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-200">
                        Terdapat {errorCount} kolom yang perlu diperbaiki. Periksa pesan kesalahan berwarna merah di
                        bawah.
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-6">
                    {/* 1. Hero Section */}
                    <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs dark:border-stone-800 dark:bg-surface-dark">
                        <div className="border-b border-stone-100 pb-3.5 dark:border-stone-800">
                            <h2 className="text-sm font-bold text-ink dark:text-white">1. Bagian Hero (Atas)</h2>
                            <p className="text-xs text-stone-500 dark:text-stone-400">
                                Tampilan pertama yang dilihat pengunjung saat membuka halaman utama.
                            </p>
                        </div>

                        <div className="mt-4 grid gap-4 sm:grid-cols-2">
                            <div className="sm:col-span-2">
                                <label htmlFor="hero_badge" className={labelClass}>
                                    Label Atas (Badge) *
                                </label>
                                <input
                                    id="hero_badge"
                                    type="text"
                                    required
                                    value={form.data.hero_badge}
                                    onChange={(e) => form.setData('hero_badge', e.target.value)}
                                    className={inputClass}
                                />
                                {renderError('hero_badge')}
                            </div>
                            <div className="sm:col-span-2">
                                <label htmlFor="hero_title" className={labelClass}>
                                    Judul Utama (Hero Title) *
                                </label>
                                <input
                                    id="hero_title"
                                    type="text"
                                    required
                                    value={form.data.hero_title}
                                    onChange={(e) => form.setData('hero_title', e.target.value)}
                                    className={inputClass}
                                />
                                {renderError('hero_title')}
                            </div>
                            <div className="sm:col-span-2">
                                <label htmlFor="hero_subtitle" className={labelClass}>
                                    Subjudul (Hero Subtitle) *
                                </label>
                                <textarea
                                    id="hero_subtitle"
                                    rows={3}
                                    required
                                    value={form.data.hero_subtitle}
                                    onChange={(e) => form.setData('hero_subtitle', e.target.value)}
                                    className={inputClass}
                                />
                                {renderError('hero_subtitle')}
                            </div>
                            <div>
                                <label htmlFor="hero_cta_primary" className={labelClass}>
                                    Teks Tombol Utama *
                                </label>
                                <input
                                    id="hero_cta_primary"
                                    type="text"
                                    required
                                    value={form.data.hero_cta_primary}
                                    onChange={(e) => form.setData('hero_cta_primary', e.target.value)}
                                    className={inputClass}
                                />
                                {renderError('hero_cta_primary')}
                            </div>
                            <div>
                                <label htmlFor="hero_cta_secondary" className={labelClass}>
                                    Teks Tombol Sekunder *
                                </label>
                                <input
                                    id="hero_cta_secondary"
                                    type="text"
                                    required
                                    value={form.data.hero_cta_secondary}
                                    onChange={(e) => form.setData('hero_cta_secondary', e.target.value)}
                                    className={inputClass}
                                />
                                {renderError('hero_cta_secondary')}
                            </div>
                            <div>
                                <label htmlFor="hero_image_url" className={labelClass}>
                                    URL Gambar Hero *
                                </label>
                                <input
                                    id="hero_image_url"
                                    type="text"
                                    required
                                    value={form.data.hero_image_url}
                                    onChange={(e) => form.setData('hero_image_url', e.target.value)}
                                    className={inputClass}
                                />
                                {renderError('hero_image_url')}
                                <label
                                    htmlFor="hero_image_file"
                                    className="mt-3 block text-xs font-medium text-stone-600 dark:text-stone-400"
                                >
                                    Atau Unggah Foto Baru (Rasio 4:3, maks. 4 MB)
                                </label>
                                <input
                                    ref={heroFileRef}
                                    id="hero_image_file"
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => form.setData('hero_image', e.target.files?.[0] ?? null)}
                                    className="mt-1.5 block w-full text-xs text-stone-600 file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-forest-50 file:px-3 py-1 file:py-1.5 file:text-xs file:font-semibold file:text-forest-800 hover:file:bg-forest-100 dark:text-stone-300 dark:file:bg-forest-950 dark:file:text-forest-200"
                                />
                                {renderError('hero_image')}
                            </div>
                            <div>
                                <div className="text-xs font-medium text-stone-500 dark:text-stone-400">
                                    Pratinjau Hero {heroPreview ? '(File baru belum disimpan)' : ''}
                                </div>
                                <img
                                    src={heroPreview ?? form.data.hero_image_url}
                                    alt="Pratinjau Hero"
                                    className="mt-1.5 aspect-[4/3] w-56 rounded-xl border border-stone-200 object-cover dark:border-stone-700"
                                />
                            </div>
                        </div>
                    </section>

                    {/* 2. Stats Section */}
                    <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs dark:border-stone-800 dark:bg-surface-dark">
                        <div className="border-b border-stone-100 pb-3.5 dark:border-stone-800">
                            <h2 className="text-sm font-bold text-ink dark:text-white">2. Statistik Kepercayaan</h2>
                            <p className="text-xs text-stone-500 dark:text-stone-400">
                                Tiga angka ringkas di bawah tombol Hero untuk membangun kepercayaan calon murid/orang
                                tua.
                            </p>
                        </div>

                        <div className="mt-4 grid gap-4 sm:grid-cols-3">
                            <div className="space-y-3 rounded-xl border border-stone-100 bg-paper/60 p-4 dark:border-stone-800 dark:bg-ink-dark/50">
                                <div>
                                    <label className={labelClass}>Angka 1 *</label>
                                    <input
                                        type="text"
                                        required
                                        value={form.data.stat_1_value}
                                        onChange={(e) => form.setData('stat_1_value', e.target.value)}
                                        className={inputClass}
                                    />
                                    {renderError('stat_1_value')}
                                </div>
                                <div>
                                    <label className={labelClass}>Keterangan 1 *</label>
                                    <input
                                        type="text"
                                        required
                                        value={form.data.stat_1_label}
                                        onChange={(e) => form.setData('stat_1_label', e.target.value)}
                                        className={inputClass}
                                    />
                                    {renderError('stat_1_label')}
                                </div>
                            </div>

                            <div className="space-y-3 rounded-xl border border-stone-100 bg-paper/60 p-4 dark:border-stone-800 dark:bg-ink-dark/50">
                                <div>
                                    <label className={labelClass}>Angka 2 *</label>
                                    <input
                                        type="text"
                                        required
                                        value={form.data.stat_2_value}
                                        onChange={(e) => form.setData('stat_2_value', e.target.value)}
                                        className={inputClass}
                                    />
                                    {renderError('stat_2_value')}
                                </div>
                                <div>
                                    <label className={labelClass}>Keterangan 2 *</label>
                                    <input
                                        type="text"
                                        required
                                        value={form.data.stat_2_label}
                                        onChange={(e) => form.setData('stat_2_label', e.target.value)}
                                        className={inputClass}
                                    />
                                    {renderError('stat_2_label')}
                                </div>
                            </div>

                            <div className="space-y-3 rounded-xl border border-stone-100 bg-paper/60 p-4 dark:border-stone-800 dark:bg-ink-dark/50">
                                <div>
                                    <label className={labelClass}>Angka 3 *</label>
                                    <input
                                        type="text"
                                        required
                                        value={form.data.stat_3_value}
                                        onChange={(e) => form.setData('stat_3_value', e.target.value)}
                                        className={inputClass}
                                    />
                                    {renderError('stat_3_value')}
                                </div>
                                <div>
                                    <label className={labelClass}>Keterangan 3 *</label>
                                    <input
                                        type="text"
                                        required
                                        value={form.data.stat_3_label}
                                        onChange={(e) => form.setData('stat_3_label', e.target.value)}
                                        className={inputClass}
                                    />
                                    {renderError('stat_3_label')}
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* 3. About & Programs Section */}
                    <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs dark:border-stone-800 dark:bg-surface-dark">
                        <div className="border-b border-stone-100 pb-3.5 dark:border-stone-800">
                            <h2 className="text-sm font-bold text-ink dark:text-white">
                                3. Metode Belajar &amp; Judul Program
                            </h2>
                            <p className="text-xs text-stone-500 dark:text-stone-400">
                                Penjelasan keunggulan metode belajar serta judul pengantar daftar paket kursus.
                            </p>
                        </div>

                        <div className="mt-4 grid gap-4 sm:grid-cols-2">
                            <div className="sm:col-span-2">
                                <label htmlFor="about_title" className={labelClass}>
                                    Judul Metode / Keunggulan *
                                </label>
                                <input
                                    id="about_title"
                                    type="text"
                                    required
                                    value={form.data.about_title}
                                    onChange={(e) => form.setData('about_title', e.target.value)}
                                    className={inputClass}
                                />
                                {renderError('about_title')}
                            </div>
                            <div className="sm:col-span-2">
                                <label htmlFor="about_description" className={labelClass}>
                                    Deskripsi Metode Belajar *
                                </label>
                                <textarea
                                    id="about_description"
                                    rows={3}
                                    required
                                    value={form.data.about_description}
                                    onChange={(e) => form.setData('about_description', e.target.value)}
                                    className={inputClass}
                                />
                                {renderError('about_description')}
                            </div>
                            <div>
                                <label htmlFor="about_image_url" className={labelClass}>
                                    URL Gambar Metode *
                                </label>
                                <input
                                    id="about_image_url"
                                    type="text"
                                    required
                                    value={form.data.about_image_url}
                                    onChange={(e) => form.setData('about_image_url', e.target.value)}
                                    className={inputClass}
                                />
                                {renderError('about_image_url')}
                                <label
                                    htmlFor="about_image_file"
                                    className="mt-3 block text-xs font-medium text-stone-600 dark:text-stone-400"
                                >
                                    Atau Unggah Foto Baru (Rasio 4:3, maks. 4 MB)
                                </label>
                                <input
                                    ref={aboutFileRef}
                                    id="about_image_file"
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => form.setData('about_image', e.target.files?.[0] ?? null)}
                                    className="mt-1.5 block w-full text-xs text-stone-600 file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-forest-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-forest-800 hover:file:bg-forest-100 dark:text-stone-300 dark:file:bg-forest-950 dark:file:text-forest-200"
                                />
                                {renderError('about_image')}
                            </div>
                            <div>
                                <div className="text-xs font-medium text-stone-500 dark:text-stone-400">
                                    Pratinjau Foto Metode {aboutPreview ? '(File baru belum disimpan)' : ''}
                                </div>
                                <img
                                    src={aboutPreview ?? form.data.about_image_url}
                                    alt="Pratinjau Metode"
                                    className="mt-1.5 aspect-[4/3] w-56 rounded-xl border border-stone-200 object-cover dark:border-stone-700"
                                />
                            </div>
                            <div>
                                <label htmlFor="programs_title" className={labelClass}>
                                    Judul Bagian Program *
                                </label>
                                <input
                                    id="programs_title"
                                    type="text"
                                    required
                                    value={form.data.programs_title}
                                    onChange={(e) => form.setData('programs_title', e.target.value)}
                                    className={inputClass}
                                />
                                {renderError('programs_title')}
                            </div>
                            <div>
                                <label htmlFor="programs_subtitle" className={labelClass}>
                                    Subjudul Bagian Program *
                                </label>
                                <input
                                    id="programs_subtitle"
                                    type="text"
                                    required
                                    value={form.data.programs_subtitle}
                                    onChange={(e) => form.setData('programs_subtitle', e.target.value)}
                                    className={inputClass}
                                />
                                {renderError('programs_subtitle')}
                            </div>
                        </div>
                    </section>

                    {/* 4. CTA & Footer */}
                    <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs dark:border-stone-800 dark:bg-surface-dark">
                        <div className="border-b border-stone-100 pb-3.5 dark:border-stone-800">
                            <h2 className="text-sm font-bold text-ink dark:text-white">
                                4. Banner Ajakan Daftar &amp; Kontak Footer
                            </h2>
                            <p className="text-xs text-stone-500 dark:text-stone-400">
                                Bagian penutup di bawah halaman utama beserta kontak WhatsApp dan email resmi.
                            </p>
                        </div>

                        <div className="mt-4 grid gap-4 sm:grid-cols-2">
                            <div>
                                <label htmlFor="cta_title" className={labelClass}>
                                    Judul Banner CTA *
                                </label>
                                <input
                                    id="cta_title"
                                    type="text"
                                    required
                                    value={form.data.cta_title}
                                    onChange={(e) => form.setData('cta_title', e.target.value)}
                                    className={inputClass}
                                />
                                {renderError('cta_title')}
                            </div>
                            <div>
                                <label htmlFor="cta_button" className={labelClass}>
                                    Teks Tombol CTA *
                                </label>
                                <input
                                    id="cta_button"
                                    type="text"
                                    required
                                    value={form.data.cta_button}
                                    onChange={(e) => form.setData('cta_button', e.target.value)}
                                    className={inputClass}
                                />
                                {renderError('cta_button')}
                            </div>
                            <div className="sm:col-span-2">
                                <label htmlFor="cta_subtitle" className={labelClass}>
                                    Subjudul Banner CTA *
                                </label>
                                <input
                                    id="cta_subtitle"
                                    type="text"
                                    required
                                    value={form.data.cta_subtitle}
                                    onChange={(e) => form.setData('cta_subtitle', e.target.value)}
                                    className={inputClass}
                                />
                                {renderError('cta_subtitle')}
                            </div>
                            <div>
                                <label htmlFor="contact_whatsapp" className={labelClass}>
                                    Nomor WhatsApp *
                                </label>
                                <input
                                    id="contact_whatsapp"
                                    type="text"
                                    required
                                    placeholder="0812-3456-7890"
                                    value={form.data.contact_whatsapp}
                                    onChange={(e) => form.setData('contact_whatsapp', e.target.value)}
                                    className={inputClass}
                                />
                                {renderError('contact_whatsapp')}
                            </div>
                            <div>
                                <label htmlFor="contact_email" className={labelClass}>
                                    Email Kontak *
                                </label>
                                <input
                                    id="contact_email"
                                    type="email"
                                    required
                                    value={form.data.contact_email}
                                    onChange={(e) => form.setData('contact_email', e.target.value)}
                                    className={inputClass}
                                />
                                {renderError('contact_email')}
                            </div>
                            <div className="sm:col-span-2">
                                <label htmlFor="footer_tagline" className={labelClass}>
                                    Tagline Footer *
                                </label>
                                <input
                                    id="footer_tagline"
                                    type="text"
                                    required
                                    value={form.data.footer_tagline}
                                    onChange={(e) => form.setData('footer_tagline', e.target.value)}
                                    className={inputClass}
                                />
                                {renderError('footer_tagline')}
                            </div>
                        </div>
                    </section>

                    {/* Sticky Save Action Bar */}
                    <div className="sticky bottom-4 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white/95 px-5 py-3.5 shadow-lg backdrop-blur-sm dark:border-stone-800 dark:bg-surface-dark/95">
                        <div className="text-xs text-stone-600 dark:text-stone-400">
                            {form.isDirty ? (
                                <span className="font-semibold text-terracotta-600 dark:text-terracotta-200">
                                    Ada perubahan yang belum disimpan.
                                </span>
                            ) : (
                                <span>Semua konten sudah sesuai dengan versi tersimpan.</span>
                            )}
                        </div>
                        <button
                            type="submit"
                            disabled={form.processing}
                            className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-forest-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-forest-800 disabled:opacity-50 dark:bg-forest-600 dark:hover:bg-forest-500"
                        >
                            <Save className="h-4 w-4" />
                            <span>{form.processing ? 'Menyimpan...' : 'Simpan Konten Landing Page'}</span>
                        </button>
                    </div>
                </form>
            </div>

            <ConfirmModal
                open={confirmReset}
                title="Isi formulir dengan konten bawaan?"
                description="Semua kolom di halaman ini akan diisi ulang dengan teks dan foto standar Tiara Course. Perubahan baru berlaku di halaman utama setelah Anda menekan tombol Simpan."
                confirmLabel="Ya, Isi Nilai Bawaan"
                variant="primary"
                onConfirm={handleApplyDefaults}
                onCancel={() => setConfirmReset(false)}
            />
        </AppLayout>
    );
}
