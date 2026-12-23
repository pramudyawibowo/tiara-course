import { Link, router, useForm } from '@inertiajs/react';
import { AnimatePresence, motion } from 'framer-motion';
import {
    ExternalLink,
    HelpCircle,
    MessageSquareQuote,
    Pencil,
    Plus,
    RotateCcw,
    Save,
    Star,
    Trash2,
    X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import AdminGuide from '../../../components/AdminGuide';
import AppLayout from '../../../components/AppLayout';
import ConfirmModal from '../../../components/ConfirmModal';
import Select from '../../../components/Select';
import type { SelectOption } from '../../../components/Select';
import WhatsappPhoneInput from '../../../components/WhatsappPhoneInput';
import { validateWhatsappPhone } from '../../../lib/whatsapp';
import type { FAQ, LandingContent, Testimonial } from '../../../types/course';

interface AdminLandingProps {
    landing: LandingContent;
    defaults?: LandingContent;
    testimonials: Testimonial[];
    faqs: FAQ[];
}

const ratingOptions: SelectOption<number>[] = [5, 4, 3, 2, 1].map((n) => ({
    value: n,
    label: `${n} Bintang`,
}));

const inputClass =
    'mt-1.5 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm text-ink placeholder:text-stone-400 transition focus:border-forest-600 focus:ring-2 focus:ring-forest-600/15 focus:outline-none dark:border-stone-700 dark:bg-ink-dark dark:text-stone-100 dark:focus:border-forest-400';
const labelClass = 'block text-xs font-semibold text-stone-700 dark:text-stone-300';

export default function AdminLanding({ landing, defaults, testimonials, faqs }: AdminLandingProps) {
    const heroFileRef = useRef<HTMLInputElement | null>(null);
    const aboutFileRef = useRef<HTMLInputElement | null>(null);

    const [heroPreview, setHeroPreview] = useState<string | null>(null);
    const [aboutPreview, setAboutPreview] = useState<string | null>(null);
    const [confirmReset, setConfirmReset] = useState(false);

    const [editingTestimonial, setEditingTestimonial] = useState<Testimonial | null>(null);
    const [editingFAQ, setEditingFAQ] = useState<FAQ | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<{ url: string; title: string; description: string } | null>(null);
    const [deleting, setDeleting] = useState(false);

    const testimonialForm = useForm({
        author_name: '',
        author_role: '',
        quote: '',
        rating: 5,
        is_active: true,
        sort_order: testimonials.length + 1,
    });

    const editTestimonialForm = useForm({
        author_name: '',
        author_role: '',
        quote: '',
        rating: 5,
        is_active: true,
        sort_order: 1,
    });

    const faqForm = useForm({
        question: '',
        answer: '',
        is_active: true,
        sort_order: faqs.length + 1,
    });

    const editFAQForm = useForm({
        question: '',
        answer: '',
        is_active: true,
        sort_order: 1,
    });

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
        const waErr = validateWhatsappPhone(form.data.contact_whatsapp, true);
        if (waErr) {
            form.setError('contact_whatsapp', waErr);
            return;
        }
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

    function handleCreateTestimonial(e: React.FormEvent) {
        e.preventDefault();
        testimonialForm.post('/admin/testimonials', {
            preserveScroll: true,
            onSuccess: () => testimonialForm.reset('author_name', 'author_role', 'quote'),
        });
    }

    function openEditTestimonial(item: Testimonial) {
        editTestimonialForm.clearErrors();
        editTestimonialForm.setData({
            author_name: item.author_name,
            author_role: item.author_role,
            quote: item.quote,
            rating: item.rating,
            is_active: item.is_active,
            sort_order: item.sort_order,
        });
        setEditingTestimonial(item);
    }

    function handleUpdateTestimonial(e: React.FormEvent) {
        e.preventDefault();
        if (!editingTestimonial) return;
        editTestimonialForm.put(`/admin/testimonials/${editingTestimonial.id}`, {
            preserveScroll: true,
            onSuccess: () => setEditingTestimonial(null),
        });
    }

    function handleCreateFAQ(e: React.FormEvent) {
        e.preventDefault();
        faqForm.post('/admin/faqs', {
            preserveScroll: true,
            onSuccess: () => faqForm.reset('question', 'answer'),
        });
    }

    function openEditFAQ(item: FAQ) {
        editFAQForm.clearErrors();
        editFAQForm.setData({
            question: item.question,
            answer: item.answer,
            is_active: item.is_active,
            sort_order: item.sort_order,
        });
        setEditingFAQ(item);
    }

    function handleUpdateFAQ(e: React.FormEvent) {
        e.preventDefault();
        if (!editingFAQ) return;
        editFAQForm.put(`/admin/faqs/${editingFAQ.id}`, {
            preserveScroll: true,
            onSuccess: () => setEditingFAQ(null),
        });
    }

    function handleConfirmDeleteItem() {
        if (!deleteTarget) return;
        router.delete(deleteTarget.url, {
            preserveScroll: true,
            onStart: () => setDeleting(true),
            onFinish: () => {
                setDeleting(false);
                setDeleteTarget(null);
            },
        });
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
                                <WhatsappPhoneInput
                                    id="contact_whatsapp"
                                    required
                                    placeholder="0812-3456-7890"
                                    value={form.data.contact_whatsapp}
                                    onChange={(val) => {
                                        form.clearErrors('contact_whatsapp');
                                        form.setData('contact_whatsapp', val);
                                    }}
                                    className={inputClass}
                                    serverError={form.errors.contact_whatsapp}
                                />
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

                {/* 5. Testimonials CMS */}
                <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs dark:border-stone-800 dark:bg-surface-dark">
                    <div className="flex items-center gap-2 border-b border-stone-100 pb-3.5 dark:border-stone-800">
                        <MessageSquareQuote className="h-4 w-4 text-forest-700 dark:text-forest-400" />
                        <div>
                            <h2 className="text-sm font-bold text-ink dark:text-white">
                                5. Testimoni Murid &amp; Wali Murid ({testimonials.length})
                            </h2>
                            <p className="text-xs text-stone-500 dark:text-stone-400">
                                Ulasan yang berstatus Aktif tampil di bagian Testimoni halaman utama.
                            </p>
                        </div>
                    </div>

                    <div className="mt-5 grid gap-6 lg:grid-cols-12">
                        <form onSubmit={handleCreateTestimonial} className="space-y-3 lg:col-span-5">
                            <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500">
                                Tambah Testimoni
                            </h3>
                            <div className="grid gap-3 sm:grid-cols-2">
                                <div>
                                    <label className={labelClass}>Nama Pemberi Ulasan *</label>
                                    <input
                                        type="text"
                                        required
                                        placeholder="Mis. Ibu Ratna"
                                        value={testimonialForm.data.author_name}
                                        onChange={(e) => testimonialForm.setData('author_name', e.target.value)}
                                        className={inputClass}
                                    />
                                </div>
                                <div>
                                    <label className={labelClass}>Peran / Kelas *</label>
                                    <input
                                        type="text"
                                        required
                                        placeholder="Mis. Wali Murid — Kids A"
                                        value={testimonialForm.data.author_role}
                                        onChange={(e) => testimonialForm.setData('author_role', e.target.value)}
                                        className={inputClass}
                                    />
                                </div>
                            </div>
                            <div>
                                <label className={labelClass}>Kutipan Testimoni *</label>
                                <textarea
                                    rows={3}
                                    required
                                    placeholder="Ceritakan pengalaman belajar di Tiara Course..."
                                    value={testimonialForm.data.quote}
                                    onChange={(e) => testimonialForm.setData('quote', e.target.value)}
                                    className={inputClass}
                                />
                            </div>
                            <div className="grid gap-3 sm:grid-cols-2">
                                <div>
                                    <label className={labelClass}>Rating *</label>
                                    <Select
                                        className="mt-1.5"
                                        value={testimonialForm.data.rating}
                                        options={ratingOptions}
                                        onChange={(v) => testimonialForm.setData('rating', v)}
                                    />
                                </div>
                                <div>
                                    <label className={labelClass}>Urutan</label>
                                    <input
                                        type="number"
                                        min={0}
                                        max={999}
                                        value={testimonialForm.data.sort_order}
                                        onChange={(e) => testimonialForm.setData('sort_order', Number(e.target.value))}
                                        className={inputClass}
                                    />
                                </div>
                            </div>
                            <div className="flex items-center justify-between pt-1">
                                <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-stone-700 dark:text-stone-300">
                                    <input
                                        type="checkbox"
                                        checked={testimonialForm.data.is_active}
                                        onChange={(e) => testimonialForm.setData('is_active', e.target.checked)}
                                        className="h-4 w-4 rounded border-stone-300 accent-forest-700"
                                    />
                                    Tampilkan di Beranda
                                </label>
                                <button
                                    type="submit"
                                    disabled={testimonialForm.processing}
                                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-forest-700 px-4 py-2 text-xs font-semibold text-white hover:bg-forest-800 disabled:opacity-50 dark:bg-forest-600"
                                >
                                    <Plus className="h-3.5 w-3.5" />
                                    Tambah
                                </button>
                            </div>
                        </form>

                        <div className="space-y-3 lg:col-span-7">
                            {testimonials.length === 0 ? (
                                <p className="rounded-xl border border-stone-200 bg-paper p-5 text-xs text-stone-500 dark:border-stone-800 dark:bg-ink-dark">
                                    Belum ada testimoni khusus (halaman utama menampilkan testimoni bawaan).
                                </p>
                            ) : (
                                testimonials.map((item) => (
                                    <div
                                        key={item.id}
                                        className="rounded-xl border border-stone-200 bg-paper p-4 dark:border-stone-800 dark:bg-ink-dark"
                                    >
                                        <div className="flex flex-wrap items-start justify-between gap-2">
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <span className="text-sm font-bold text-ink dark:text-white">
                                                        {item.author_name}
                                                    </span>
                                                    <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-amber-600">
                                                        <Star className="h-3.5 w-3.5 fill-current" />
                                                        {item.rating}
                                                    </span>
                                                    <span
                                                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                                            item.is_active
                                                                ? 'bg-forest-50 text-forest-800 dark:bg-forest-950/70 dark:text-forest-300'
                                                                : 'bg-stone-200 text-stone-600 dark:bg-stone-800 dark:text-stone-400'
                                                        }`}
                                                    >
                                                        {item.is_active ? 'Aktif' : 'Nonaktif'}
                                                    </span>
                                                </div>
                                                <p className="text-[11px] text-stone-500">{item.author_role}</p>
                                            </div>
                                            <div className="flex items-center gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => openEditTestimonial(item)}
                                                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs font-semibold text-stone-700 hover:bg-paper-muted dark:border-stone-700 dark:bg-surface-dark dark:text-stone-200 dark:hover:bg-stone-800"
                                                >
                                                    <Pencil className="h-3 w-3" />
                                                    Edit
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setDeleteTarget({
                                                            url: `/admin/testimonials/${item.id}`,
                                                            title: `Hapus testimoni "${item.author_name}"?`,
                                                            description: 'Testimoni ini akan dihapus permanen.',
                                                        })
                                                    }
                                                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400 dark:hover:bg-rose-950/60"
                                                >
                                                    <Trash2 className="h-3 w-3" />
                                                    Hapus
                                                </button>
                                            </div>
                                        </div>
                                        <p className="mt-2 text-xs leading-relaxed text-stone-700 dark:text-stone-300">
                                            &ldquo;{item.quote}&rdquo;
                                        </p>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </section>

                {/* 6. FAQ CMS */}
                <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs dark:border-stone-800 dark:bg-surface-dark">
                    <div className="flex items-center gap-2 border-b border-stone-100 pb-3.5 dark:border-stone-800">
                        <HelpCircle className="h-4 w-4 text-forest-700 dark:text-forest-400" />
                        <div>
                            <h2 className="text-sm font-bold text-ink dark:text-white">
                                6. Pertanyaan Umum / FAQ ({faqs.length})
                            </h2>
                            <p className="text-xs text-stone-500 dark:text-stone-400">
                                Jawab pertanyaan yang sering diajukan calon murid &amp; orang tua di halaman utama.
                            </p>
                        </div>
                    </div>

                    <div className="mt-5 grid gap-6 lg:grid-cols-12">
                        <form onSubmit={handleCreateFAQ} className="space-y-3 lg:col-span-5">
                            <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500">Tambah FAQ</h3>
                            <div>
                                <label className={labelClass}>Pertanyaan *</label>
                                <input
                                    type="text"
                                    required
                                    placeholder="Mis. Apakah ada kelas uji coba?"
                                    value={faqForm.data.question}
                                    onChange={(e) => faqForm.setData('question', e.target.value)}
                                    className={inputClass}
                                />
                            </div>
                            <div>
                                <label className={labelClass}>Jawaban *</label>
                                <textarea
                                    rows={3}
                                    required
                                    placeholder="Jelaskan jawaban secara jelas dan ringkas..."
                                    value={faqForm.data.answer}
                                    onChange={(e) => faqForm.setData('answer', e.target.value)}
                                    className={inputClass}
                                />
                            </div>
                            <div className="flex items-center justify-between gap-3 pt-1">
                                <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-stone-700 dark:text-stone-300">
                                    <input
                                        type="checkbox"
                                        checked={faqForm.data.is_active}
                                        onChange={(e) => faqForm.setData('is_active', e.target.checked)}
                                        className="h-4 w-4 rounded border-stone-300 accent-forest-700"
                                    />
                                    Tampilkan di Beranda
                                </label>
                                <div className="flex items-center gap-2">
                                    <input
                                        type="number"
                                        min={0}
                                        max={999}
                                        aria-label="Urutan FAQ"
                                        value={faqForm.data.sort_order}
                                        onChange={(e) => faqForm.setData('sort_order', Number(e.target.value))}
                                        className="w-16 rounded-lg border border-stone-300 bg-white px-2 py-1.5 text-xs text-ink dark:border-stone-700 dark:bg-ink-dark dark:text-stone-100"
                                    />
                                    <button
                                        type="submit"
                                        disabled={faqForm.processing}
                                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-forest-700 px-4 py-2 text-xs font-semibold text-white hover:bg-forest-800 disabled:opacity-50 dark:bg-forest-600"
                                    >
                                        <Plus className="h-3.5 w-3.5" />
                                        Tambah
                                    </button>
                                </div>
                            </div>
                        </form>

                        <div className="space-y-3 lg:col-span-7">
                            {faqs.length === 0 ? (
                                <p className="rounded-xl border border-stone-200 bg-paper p-5 text-xs text-stone-500 dark:border-stone-800 dark:bg-ink-dark">
                                    Belum ada FAQ khusus (halaman utama menampilkan FAQ bawaan).
                                </p>
                            ) : (
                                faqs.map((item) => (
                                    <div
                                        key={item.id}
                                        className="rounded-xl border border-stone-200 bg-paper p-4 dark:border-stone-800 dark:bg-ink-dark"
                                    >
                                        <div className="flex flex-wrap items-start justify-between gap-2">
                                            <div className="flex items-center gap-2">
                                                <h4 className="text-sm font-bold text-ink dark:text-white">
                                                    {item.question}
                                                </h4>
                                                <span
                                                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                                        item.is_active
                                                            ? 'bg-forest-50 text-forest-800 dark:bg-forest-950/70 dark:text-forest-300'
                                                            : 'bg-stone-200 text-stone-600 dark:bg-stone-800 dark:text-stone-400'
                                                    }`}
                                                >
                                                    {item.is_active ? 'Aktif' : 'Nonaktif'}
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => openEditFAQ(item)}
                                                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs font-semibold text-stone-700 hover:bg-paper-muted dark:border-stone-700 dark:bg-surface-dark dark:text-stone-200 dark:hover:bg-stone-800"
                                                >
                                                    <Pencil className="h-3 w-3" />
                                                    Edit
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setDeleteTarget({
                                                            url: `/admin/faqs/${item.id}`,
                                                            title: 'Hapus FAQ ini?',
                                                            description: item.question,
                                                        })
                                                    }
                                                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400 dark:hover:bg-rose-950/60"
                                                >
                                                    <Trash2 className="h-3 w-3" />
                                                    Hapus
                                                </button>
                                            </div>
                                        </div>
                                        <p className="mt-1.5 text-xs leading-relaxed text-stone-600 dark:text-stone-400">
                                            {item.answer}
                                        </p>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </section>
            </div>

            {/* Edit Testimonial Modal */}
            <AnimatePresence>
                {editingTestimonial && (
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-label="Edit Testimoni"
                        className="fixed inset-0 z-50 flex items-center justify-center p-4"
                    >
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setEditingTestimonial(null)}
                            className="fixed inset-0 bg-stone-950/50 backdrop-blur-[2px]"
                        />
                        <motion.form
                            onSubmit={handleUpdateTestimonial}
                            initial={{ opacity: 0, scale: 0.96, y: 8 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.96, y: 8 }}
                            className="relative z-10 w-full max-w-md rounded-2xl border border-stone-200 bg-white p-6 shadow-2xl dark:border-stone-800 dark:bg-surface-dark"
                        >
                            <div className="flex items-center justify-between border-b border-stone-100 pb-3 dark:border-stone-800">
                                <h3 className="text-base font-bold text-ink dark:text-white">Edit Testimoni</h3>
                                <button
                                    type="button"
                                    onClick={() => setEditingTestimonial(null)}
                                    className="cursor-pointer rounded-lg p-1 text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>
                            <div className="mt-4 space-y-3">
                                <div>
                                    <label className={labelClass}>Nama *</label>
                                    <input
                                        type="text"
                                        required
                                        value={editTestimonialForm.data.author_name}
                                        onChange={(e) => editTestimonialForm.setData('author_name', e.target.value)}
                                        className={inputClass}
                                    />
                                </div>
                                <div>
                                    <label className={labelClass}>Peran / Kelas *</label>
                                    <input
                                        type="text"
                                        required
                                        value={editTestimonialForm.data.author_role}
                                        onChange={(e) => editTestimonialForm.setData('author_role', e.target.value)}
                                        className={inputClass}
                                    />
                                </div>
                                <div>
                                    <label className={labelClass}>Kutipan *</label>
                                    <textarea
                                        rows={3}
                                        required
                                        value={editTestimonialForm.data.quote}
                                        onChange={(e) => editTestimonialForm.setData('quote', e.target.value)}
                                        className={inputClass}
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className={labelClass}>Rating *</label>
                                        <Select
                                            className="mt-1.5"
                                            value={editTestimonialForm.data.rating}
                                            options={ratingOptions}
                                            onChange={(v) => editTestimonialForm.setData('rating', v)}
                                        />
                                    </div>
                                    <div>
                                        <label className={labelClass}>Urutan</label>
                                        <input
                                            type="number"
                                            min={0}
                                            max={999}
                                            value={editTestimonialForm.data.sort_order}
                                            onChange={(e) =>
                                                editTestimonialForm.setData('sort_order', Number(e.target.value))
                                            }
                                            className={inputClass}
                                        />
                                    </div>
                                </div>
                                <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-stone-700 dark:text-stone-300">
                                    <input
                                        type="checkbox"
                                        checked={editTestimonialForm.data.is_active}
                                        onChange={(e) => editTestimonialForm.setData('is_active', e.target.checked)}
                                        className="h-4 w-4 rounded border-stone-300 accent-forest-700"
                                    />
                                    Aktif di Beranda
                                </label>
                            </div>
                            <div className="mt-5 flex justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => setEditingTestimonial(null)}
                                    className="cursor-pointer rounded-xl border border-stone-200 px-4 py-2 text-xs font-semibold text-stone-600 dark:border-stone-700 dark:text-stone-300"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={editTestimonialForm.processing}
                                    className="cursor-pointer rounded-xl bg-forest-700 px-4 py-2 text-xs font-semibold text-white hover:bg-forest-800 disabled:opacity-50 dark:bg-forest-600"
                                >
                                    Simpan
                                </button>
                            </div>
                        </motion.form>
                    </div>
                )}
            </AnimatePresence>

            {/* Edit FAQ Modal */}
            <AnimatePresence>
                {editingFAQ && (
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-label="Edit FAQ"
                        className="fixed inset-0 z-50 flex items-center justify-center p-4"
                    >
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setEditingFAQ(null)}
                            className="fixed inset-0 bg-stone-950/50 backdrop-blur-[2px]"
                        />
                        <motion.form
                            onSubmit={handleUpdateFAQ}
                            initial={{ opacity: 0, scale: 0.96, y: 8 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.96, y: 8 }}
                            className="relative z-10 w-full max-w-md rounded-2xl border border-stone-200 bg-white p-6 shadow-2xl dark:border-stone-800 dark:bg-surface-dark"
                        >
                            <div className="flex items-center justify-between border-b border-stone-100 pb-3 dark:border-stone-800">
                                <h3 className="text-base font-bold text-ink dark:text-white">Edit FAQ</h3>
                                <button
                                    type="button"
                                    onClick={() => setEditingFAQ(null)}
                                    className="cursor-pointer rounded-lg p-1 text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>
                            <div className="mt-4 space-y-3">
                                <div>
                                    <label className={labelClass}>Pertanyaan *</label>
                                    <input
                                        type="text"
                                        required
                                        value={editFAQForm.data.question}
                                        onChange={(e) => editFAQForm.setData('question', e.target.value)}
                                        className={inputClass}
                                    />
                                </div>
                                <div>
                                    <label className={labelClass}>Jawaban *</label>
                                    <textarea
                                        rows={4}
                                        required
                                        value={editFAQForm.data.answer}
                                        onChange={(e) => editFAQForm.setData('answer', e.target.value)}
                                        className={inputClass}
                                    />
                                </div>
                                <div className="flex items-center justify-between">
                                    <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-stone-700 dark:text-stone-300">
                                        <input
                                            type="checkbox"
                                            checked={editFAQForm.data.is_active}
                                            onChange={(e) => editFAQForm.setData('is_active', e.target.checked)}
                                            className="h-4 w-4 rounded border-stone-300 accent-forest-700"
                                        />
                                        Aktif di Beranda
                                    </label>
                                    <input
                                        type="number"
                                        min={0}
                                        max={999}
                                        aria-label="Urutan"
                                        value={editFAQForm.data.sort_order}
                                        onChange={(e) => editFAQForm.setData('sort_order', Number(e.target.value))}
                                        className="w-20 rounded-lg border border-stone-300 bg-white px-2.5 py-1 text-xs text-ink dark:border-stone-700 dark:bg-ink-dark dark:text-stone-100"
                                    />
                                </div>
                            </div>
                            <div className="mt-5 flex justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => setEditingFAQ(null)}
                                    className="cursor-pointer rounded-xl border border-stone-200 px-4 py-2 text-xs font-semibold text-stone-600 dark:border-stone-700 dark:text-stone-300"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={editFAQForm.processing}
                                    className="cursor-pointer rounded-xl bg-forest-700 px-4 py-2 text-xs font-semibold text-white hover:bg-forest-800 disabled:opacity-50 dark:bg-forest-600"
                                >
                                    Simpan
                                </button>
                            </div>
                        </motion.form>
                    </div>
                )}
            </AnimatePresence>

            <ConfirmModal
                open={confirmReset}
                title="Isi formulir dengan konten bawaan?"
                description="Semua kolom di halaman ini akan diisi ulang dengan teks dan foto standar Tiara Course. Perubahan baru berlaku di halaman utama setelah Anda menekan tombol Simpan."
                confirmLabel="Ya, Isi Nilai Bawaan"
                variant="primary"
                onConfirm={handleApplyDefaults}
                onCancel={() => setConfirmReset(false)}
            />

            <ConfirmModal
                open={deleteTarget !== null}
                title={deleteTarget?.title ?? ''}
                description={deleteTarget?.description ?? ''}
                confirmLabel="Ya, Hapus"
                processingLabel="Menghapus..."
                variant="danger"
                processing={deleting}
                onConfirm={handleConfirmDeleteItem}
                onCancel={() => setDeleteTarget(null)}
            />
        </AppLayout>
    );
}
