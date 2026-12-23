import { router, useForm, usePage } from '@inertiajs/react';
import { AnimatePresence, motion } from 'framer-motion';
import { GraduationCap, Pencil, Plus, Search, ShieldCheck, Trash2, UserCheck, Users, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import AdminGuide from '../../../components/AdminGuide';
import AppLayout from '../../../components/AppLayout';
import ConfirmModal from '../../../components/ConfirmModal';
import Select from '../../../components/Select';
import type { SelectOption } from '../../../components/Select';
import WhatsappPhoneInput from '../../../components/WhatsappPhoneInput';
import { validateWhatsappPhone } from '../../../lib/whatsapp';
import type { SharedPageProps, User } from '../../../types/course';

interface GuardianOption {
    id: number;
    name: string;
    email: string;
    phone: string | null;
}

interface AdminUsersProps {
    users: User[];
    guardians?: GuardianOption[];
}

type RoleFilter = 'all' | User['role'];

const fieldClass =
    'mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm text-ink placeholder:text-stone-400 transition focus:border-forest-600 focus:ring-2 focus:ring-forest-600/15 focus:outline-none dark:border-stone-700 dark:bg-ink-dark dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:border-forest-400';
const labelClass = 'block text-xs font-semibold text-stone-700 dark:text-stone-300';

const roleMeta: Record<User['role'], { label: string; badgeClass: string }> = {
    admin: {
        label: 'Admin',
        badgeClass:
            'border-stone-300 bg-stone-100 text-stone-800 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200',
    },
    teacher: {
        label: 'Guru',
        badgeClass:
            'border-forest-200 bg-forest-50 text-forest-800 dark:border-forest-800 dark:bg-forest-950/70 dark:text-forest-200',
    },
    student: {
        label: 'Murid',
        badgeClass: 'border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-900 dark:bg-sky-950/60 dark:text-sky-300',
    },
    guardian: {
        label: 'Wali Murid',
        badgeClass:
            'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-300',
    },
};

const roleOptions: SelectOption<User['role']>[] = [
    {
        value: 'teacher',
        label: 'Guru (Pengajar)',
        description: 'Mengelola kelas yang diampu, absensi pertemuan, materi belajar, dan rapor murid.',
        icon: <GraduationCap className="h-3.5 w-3.5" />,
    },
    {
        value: 'admin',
        label: 'Admin (Pengelola)',
        description: 'Akses penuh administrasi, program, pendaftaran, keuangan, dan CMS landing page.',
        icon: <ShieldCheck className="h-3.5 w-3.5" />,
    },
    {
        value: 'student',
        label: 'Murid',
        description: 'Akses Portal Murid: jadwal, tautan Zoom/GMeet, materi, rapor, dan tagihan.',
        icon: <UserCheck className="h-3.5 w-3.5" />,
    },
    {
        value: 'guardian',
        label: 'Wali Murid',
        description: 'Memantau jadwal, absensi, rapor, dan pembayaran anak yang tertaut.',
        icon: <Users className="h-3.5 w-3.5" />,
    },
];

export default function AdminUsers({ users, guardians = [] }: AdminUsersProps) {
    const page = usePage<SharedPageProps>();
    const currentUser = page.props.auth?.user ?? null;

    const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [editingUser, setEditingUser] = useState<User | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<User | null>(null);
    const [deleting, setDeleting] = useState(false);

    const createForm = useForm({
        name: '',
        email: '',
        role: 'teacher' as User['role'],
        phone: '',
        guardian_id: '',
        password: '',
    });

    const editForm = useForm({
        name: '',
        email: '',
        role: 'teacher' as User['role'],
        phone: '',
        guardian_id: '',
        password: '',
    });

    const guardianOptions = useMemo<SelectOption<string>[]>(() => {
        const list: SelectOption<string>[] = [
            {
                value: '',
                label: 'Tanpa Wali Murid (WA Murid Wajib)',
                description: 'Murid wajib mengisi nomor WhatsApp sendiri untuk menerima notifikasi.',
            },
        ];
        for (const g of guardians) {
            list.push({
                value: String(g.id),
                label: g.name,
                description: `${g.email}${g.phone ? ` • WA: ${g.phone}` : ''}`,
                icon: <Users className="h-3.5 w-3.5" />,
            });
        }
        return list;
    }, [guardians]);

    const createPhoneOptional = createForm.data.role === 'student' && createForm.data.guardian_id !== '';
    const editPhoneOptional = editForm.data.role === 'student' && editForm.data.guardian_id !== '';

    useEffect(() => {
        if (!editingUser) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && !editForm.processing) {
                setEditingUser(null);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [editingUser, editForm.processing]);

    const counts = useMemo(
        () => ({
            all: users.length,
            admin: users.filter((u) => u.role === 'admin').length,
            teacher: users.filter((u) => u.role === 'teacher').length,
            student: users.filter((u) => u.role === 'student').length,
            guardian: users.filter((u) => u.role === 'guardian').length,
        }),
        [users],
    );

    const filteredUsers = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return users.filter((u) => {
            if (roleFilter !== 'all' && u.role !== roleFilter) return false;
            if (!q) return true;
            return (
                u.name.toLowerCase().includes(q) ||
                u.email.toLowerCase().includes(q) ||
                (u.phone?.toLowerCase().includes(q) ?? false)
            );
        });
    }, [users, roleFilter, searchQuery]);

    function handleCreate(e: React.FormEvent) {
        e.preventDefault();
        const phoneErr = validateWhatsappPhone(createForm.data.phone, !createPhoneOptional);
        if (phoneErr) {
            createForm.setError('phone', phoneErr);
            return;
        }
        createForm.transform((data) => ({
            ...data,
            phone: data.phone.trim() || null,
            guardian_id: data.role === 'student' && data.guardian_id ? Number(data.guardian_id) : null,
        }));
        createForm.post('/admin/users', {
            preserveScroll: true,
            onSuccess: () => createForm.reset('name', 'email', 'phone', 'guardian_id', 'password'),
        });
    }

    function openEdit(user: User) {
        editForm.clearErrors();
        editForm.setData({
            name: user.name,
            email: user.email,
            role: user.role,
            phone: user.phone ?? '',
            guardian_id: user.guardian_id ? String(user.guardian_id) : '',
            password: '',
        });
        setEditingUser(user);
    }

    function handleUpdate(e: React.FormEvent) {
        e.preventDefault();
        if (!editingUser) return;
        const phoneErr = validateWhatsappPhone(editForm.data.phone, !editPhoneOptional);
        if (phoneErr) {
            editForm.setError('phone', phoneErr);
            return;
        }
        editForm.transform((data) => ({
            ...data,
            phone: data.phone.trim() || null,
            guardian_id: data.role === 'student' && data.guardian_id ? Number(data.guardian_id) : null,
            password: data.password.trim() || null,
        }));
        editForm.put(`/admin/users/${editingUser.id}`, {
            preserveScroll: true,
            onSuccess: () => setEditingUser(null),
        });
    }

    function handleConfirmDelete() {
        if (!deleteTarget) return;
        router.delete(`/admin/users/${deleteTarget.id}`, {
            preserveScroll: true,
            onStart: () => setDeleting(true),
            onFinish: () => {
                setDeleting(false);
                setDeleteTarget(null);
            },
        });
    }

    const filterTabs: { id: RoleFilter; label: string; count: number }[] = [
        { id: 'all', label: 'Semua', count: counts.all },
        { id: 'teacher', label: 'Guru', count: counts.teacher },
        { id: 'admin', label: 'Admin', count: counts.admin },
        { id: 'student', label: 'Murid', count: counts.student },
        { id: 'guardian', label: 'Wali Murid', count: counts.guardian },
    ];

    return (
        <AppLayout title="Kelola Guru & Akun">
            <div className="space-y-6">
                <div className="border-b border-stone-200 pb-6 dark:border-stone-800">
                    <span className="text-xs font-semibold uppercase tracking-widest text-forest-700 dark:text-forest-400">
                        Admin Tools &bull; Manajemen Pengguna
                    </span>
                    <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl dark:text-white">
                        Kelola Guru &amp; Akun Pengguna
                    </h1>
                    <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
                        Tambahkan akun Guru pengajar baru, atur peran pengguna, atau reset password akun yang lupa kata
                        sandi.
                    </p>
                </div>

                <AdminGuide
                    storageKey="users"
                    title="Pembagian Peran Admin, Guru, Murid & Wali Murid"
                    summary="Pahami batas wewenang masing-masing peran agar operasional tetap rapi dan aman."
                    steps={[
                        {
                            title: 'Buat Akun Guru Terlebih Dahulu',
                            detail: 'Tambahkan pengajar dengan peran "Guru" di formulir di bawah, lalu hubungkan akun Guru tersebut ke kelas di menu Program & Kelas.',
                        },
                        {
                            title: 'Wewenang Khusus Guru (Akademik)',
                            detail: 'Guru memiliki Portal Guru (/teacher) untuk mencatat absensi pertemuan, memperbarui tautan Zoom/GMeet kelasnya, mengunggah materi/rekaman, serta menulis rapor perkembangan murid.',
                        },
                        {
                            title: 'Wewenang Khusus Admin (Administratif)',
                            detail: 'Admin mengatur pendaftaran, harga paket, tagihan & verifikasi pembayaran, akun pengguna, ekspor laporan, serta konten halaman utama.',
                        },
                    ]}
                    tips={[
                        'Untuk mereset password akun yang bermasalah, klik tombol Edit lalu isi kolom Password Baru (kosongkan jika tidak ingin mengubah password).',
                        'Akun Admin yang sedang Anda gunakan tidak dapat diturunkan perannya atau dihapus sendiri.',
                    ]}
                />

                {/* Create User Card */}
                <form
                    onSubmit={handleCreate}
                    className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs dark:border-stone-800 dark:bg-surface-dark"
                >
                    <div className="flex items-center justify-between border-b border-stone-100 pb-3.5 dark:border-stone-800">
                        <div>
                            <h2 className="text-sm font-bold text-ink dark:text-white">Tambah Akun Baru</h2>
                            <p className="text-xs text-stone-500 dark:text-stone-400">
                                Default peran diarahkan ke Guru agar cepat mendaftarkan pengajar baru
                            </p>
                        </div>
                        <Plus className="h-4 w-4 text-forest-700 dark:text-forest-400" />
                    </div>

                    <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                        <div>
                            <label htmlFor="new_user_name" className={labelClass}>
                                Nama Lengkap *
                            </label>
                            <input
                                id="new_user_name"
                                type="text"
                                required
                                placeholder="Mis. Miss Rania"
                                value={createForm.data.name}
                                onChange={(e) => createForm.setData('name', e.target.value)}
                                className={fieldClass}
                            />
                            {createForm.errors.name && (
                                <p className="mt-1 text-xs text-rose-600">{createForm.errors.name}</p>
                            )}
                        </div>

                        <div>
                            <label htmlFor="new_user_email" className={labelClass}>
                                Email *
                            </label>
                            <input
                                id="new_user_email"
                                type="email"
                                required
                                placeholder="guru@tiaracourse.test"
                                value={createForm.data.email}
                                onChange={(e) => createForm.setData('email', e.target.value)}
                                className={fieldClass}
                            />
                            {createForm.errors.email && (
                                <p className="mt-1 text-xs text-rose-600">{createForm.errors.email}</p>
                            )}
                        </div>

                        <div>
                            <label htmlFor="new_user_role" className={labelClass}>
                                Peran Akun *
                            </label>
                            <Select
                                id="new_user_role"
                                className="mt-1"
                                value={createForm.data.role}
                                options={roleOptions}
                                invalid={Boolean(createForm.errors.role)}
                                onChange={(val) =>
                                    createForm.setData((prev) => ({
                                        ...prev,
                                        role: val,
                                        guardian_id: val === 'student' ? prev.guardian_id : '',
                                    }))
                                }
                            />
                            {createForm.errors.role && (
                                <p className="mt-1 text-xs text-rose-600">{createForm.errors.role}</p>
                            )}
                        </div>

                        <div>
                            <label htmlFor="new_user_phone" className={labelClass}>
                                {createPhoneOptional ? 'No. WhatsApp (Opsional)' : 'No. WhatsApp *'}
                            </label>
                            <WhatsappPhoneInput
                                id="new_user_phone"
                                required={!createPhoneOptional}
                                placeholder="0812-3456-7890"
                                value={createForm.data.phone}
                                onChange={(val) => {
                                    createForm.clearErrors('phone');
                                    createForm.setData('phone', val);
                                }}
                                className={fieldClass}
                                serverError={createForm.errors.phone}
                                showValidHint={false}
                            />
                        </div>

                        <div>
                            <label htmlFor="new_user_password" className={labelClass}>
                                Password Awal * (min. 8)
                            </label>
                            <input
                                id="new_user_password"
                                type="password"
                                required
                                minLength={8}
                                placeholder="Minimal 8 karakter"
                                value={createForm.data.password}
                                onChange={(e) => createForm.setData('password', e.target.value)}
                                className={fieldClass}
                            />
                            {createForm.errors.password && (
                                <p className="mt-1 text-xs text-rose-600">{createForm.errors.password}</p>
                            )}
                        </div>
                    </div>

                    {createForm.data.role === 'student' && (
                        <div className="mt-4 max-w-md">
                            <label htmlFor="new_user_guardian" className={labelClass}>
                                Tautkan Wali Murid (Opsional — jika ditautkan, WA murid boleh kosong)
                            </label>
                            <Select
                                id="new_user_guardian"
                                className="mt-1"
                                value={createForm.data.guardian_id}
                                options={guardianOptions}
                                invalid={Boolean(createForm.errors.guardian_id)}
                                onChange={(val) => createForm.setData('guardian_id', val)}
                            />
                            {createForm.errors.guardian_id && (
                                <p className="mt-1 text-xs text-rose-600">{createForm.errors.guardian_id}</p>
                            )}
                        </div>
                    )}

                    <div className="mt-4 flex justify-end">
                        <button
                            type="submit"
                            disabled={createForm.processing}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-forest-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-forest-800 disabled:opacity-50 dark:bg-forest-600 dark:hover:bg-forest-500"
                        >
                            <Plus className="h-4 w-4" />
                            {createForm.processing ? 'Menyimpan...' : 'Buat Akun'}
                        </button>
                    </div>
                </form>

                {/* Filter & Search */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div
                        role="tablist"
                        aria-label="Filter peran pengguna"
                        className="inline-flex flex-wrap gap-1 rounded-xl border border-stone-200 bg-white p-1 dark:border-stone-800 dark:bg-surface-dark"
                    >
                        {filterTabs.map((tab) => {
                            const active = roleFilter === tab.id;
                            return (
                                <button
                                    key={tab.id}
                                    type="button"
                                    role="tab"
                                    aria-selected={active}
                                    onClick={() => setRoleFilter(tab.id)}
                                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                                        active
                                            ? 'bg-forest-700 text-white dark:bg-forest-600'
                                            : 'text-stone-600 hover:bg-paper-muted hover:text-ink dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-200'
                                    }`}
                                >
                                    <span>{tab.label}</span>
                                    <span
                                        className={`rounded-md px-1.5 py-0.5 text-[10px] tabular-nums ${
                                            active
                                                ? 'bg-white/20 text-white'
                                                : 'bg-paper-muted text-stone-600 dark:bg-ink-dark dark:text-stone-400'
                                        }`}
                                    >
                                        {tab.count}
                                    </span>
                                </button>
                            );
                        })}
                    </div>

                    <div className="relative w-full sm:w-72">
                        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Cari nama, email, atau nomor HP..."
                            className="w-full rounded-xl border border-stone-200 bg-white py-2 pr-8 pl-9 text-xs text-ink placeholder:text-stone-400 focus:border-forest-600 focus:ring-2 focus:ring-forest-600/15 focus:outline-none dark:border-stone-800 dark:bg-surface-dark dark:text-stone-100"
                        />
                        {searchQuery && (
                            <button
                                type="button"
                                onClick={() => setSearchQuery('')}
                                aria-label="Hapus pencarian"
                                className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-stone-400 hover:text-stone-600"
                            >
                                <X className="h-3.5 w-3.5" />
                            </button>
                        )}
                    </div>
                </div>

                {/* Users Table */}
                <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xs dark:border-stone-800 dark:bg-surface-dark">
                    {filteredUsers.length === 0 ? (
                        <div className="p-10 text-center text-sm text-stone-500 dark:text-stone-400">
                            Tidak ada pengguna yang cocok dengan filter atau pencarian.
                        </div>
                    ) : (
                        <>
                            {/* Mobile Card List */}
                            <div className="divide-y divide-stone-100 md:hidden dark:divide-stone-800">
                                {filteredUsers.map((u) => {
                                    const badge = roleMeta[u.role] ?? roleMeta.student;
                                    const isSelf = currentUser?.id === u.id;
                                    return (
                                        <div key={u.id} className="space-y-3 p-4">
                                            <div className="flex items-start justify-between gap-2">
                                                <div className="min-w-0">
                                                    <div className="flex flex-wrap items-center gap-1.5">
                                                        <span className="font-semibold text-ink dark:text-white">
                                                            {u.name}
                                                        </span>
                                                        {isSelf && (
                                                            <span className="rounded-md bg-forest-50 px-1.5 py-0.5 text-[10px] font-semibold text-forest-800 dark:bg-forest-950/70 dark:text-forest-300">
                                                                Anda
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="truncate text-xs text-stone-500 dark:text-stone-400">
                                                        {u.email}
                                                    </div>
                                                </div>
                                                <span
                                                    className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badge.badgeClass}`}
                                                >
                                                    {badge.label}
                                                </span>
                                            </div>

                                            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-paper px-3 py-2 text-xs dark:bg-ink-dark">
                                                <span className="text-stone-600 dark:text-stone-400">
                                                    {u.phone ? (
                                                        u.phone
                                                    ) : u.role === 'student' && u.guardian_id ? (
                                                        <span className="inline-flex rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                                                            Via WA Wali
                                                        </span>
                                                    ) : (
                                                        'Tanpa nomor WA'
                                                    )}
                                                </span>
                                                <span className="text-stone-600 dark:text-stone-300">
                                                    {u.role === 'teacher' ? (
                                                        <span className="font-medium tabular-nums text-forest-700 dark:text-forest-300">
                                                            {u.classes_count ?? 0} kelas
                                                        </span>
                                                    ) : u.role === 'student' && u.guardian_name ? (
                                                        <span>Wali: {u.guardian_name}</span>
                                                    ) : null}
                                                </span>
                                            </div>

                                            <div className="flex items-center justify-end gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => openEdit(u)}
                                                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-paper-muted dark:border-stone-700 dark:bg-ink-dark dark:text-stone-200"
                                                >
                                                    <Pencil className="h-3 w-3" />
                                                    Edit
                                                </button>
                                                {!isSelf && (
                                                    <button
                                                        type="button"
                                                        onClick={() => setDeleteTarget(u)}
                                                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400"
                                                    >
                                                        <Trash2 className="h-3 w-3" />
                                                        Hapus
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>

                            <div className="hidden overflow-x-auto md:block">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-paper-muted/70 text-[11px] font-semibold uppercase tracking-wider text-stone-500 dark:bg-ink-dark/70 dark:text-stone-400">
                                    <tr>
                                        <th className="px-4 py-3.5">Pengguna</th>
                                        <th className="px-4 py-3.5">Peran</th>
                                        <th className="px-4 py-3.5">Kontak</th>
                                        <th className="px-4 py-3.5">Info Tugas</th>
                                        <th className="px-4 py-3.5 text-right">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                                    {filteredUsers.map((u) => {
                                        const badge = roleMeta[u.role] ?? roleMeta.student;
                                        const isSelf = currentUser?.id === u.id;
                                        return (
                                            <tr key={u.id} className="hover:bg-paper/70 dark:hover:bg-stone-800/30">
                                                <td className="px-4 py-3.5">
                                                    <div className="flex items-center gap-2">
                                                        <span className="font-semibold text-ink dark:text-white">
                                                            {u.name}
                                                        </span>
                                                        {isSelf && (
                                                            <span className="rounded-md bg-forest-50 px-1.5 py-0.5 text-[10px] font-semibold text-forest-800 dark:bg-forest-950/70 dark:text-forest-300">
                                                                Anda
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="text-xs text-stone-500 dark:text-stone-400">
                                                        {u.email}
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3.5 whitespace-nowrap">
                                                    <span
                                                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badge.badgeClass}`}
                                                    >
                                                        {badge.label}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3.5 text-xs text-stone-600 dark:text-stone-400">
                                                    {u.phone ? (
                                                        u.phone
                                                    ) : u.role === 'student' && u.guardian_id ? (
                                                        <span className="inline-flex rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                                                            Via WA Wali
                                                        </span>
                                                    ) : (
                                                        '—'
                                                    )}
                                                </td>
                                                <td className="px-4 py-3.5 text-xs text-stone-600 dark:text-stone-400">
                                                    {u.role === 'teacher' ? (
                                                        <span className="font-medium tabular-nums text-forest-700 dark:text-forest-300">
                                                            Mengampu {u.classes_count ?? 0} kelas
                                                        </span>
                                                    ) : u.role === 'student' && u.guardian_name ? (
                                                        <span className="text-stone-600 dark:text-stone-300">
                                                            Wali: <strong>{u.guardian_name}</strong>
                                                        </span>
                                                    ) : (
                                                        <span className="text-stone-400">—</span>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3.5 text-right whitespace-nowrap">
                                                    <div className="inline-flex items-center gap-1.5">
                                                        <button
                                                            type="button"
                                                            onClick={() => openEdit(u)}
                                                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs font-semibold text-stone-700 transition hover:bg-paper-muted dark:border-stone-700 dark:bg-ink-dark dark:text-stone-200 dark:hover:bg-stone-800"
                                                        >
                                                            <Pencil className="h-3 w-3" />
                                                            Edit
                                                        </button>
                                                        {!isSelf && (
                                                            <button
                                                                type="button"
                                                                onClick={() => setDeleteTarget(u)}
                                                                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400 dark:hover:bg-rose-950/60"
                                                            >
                                                                <Trash2 className="h-3 w-3" />
                                                                Hapus
                                                            </button>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                        </>
                    )}
                </div>
            </div>

            {/* Edit User Modal */}
            <AnimatePresence>
                {editingUser && (
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-label="Edit Akun Pengguna"
                        className="fixed inset-0 z-50 flex items-center justify-center p-4"
                    >
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => {
                                if (!editForm.processing) setEditingUser(null);
                            }}
                            className="fixed inset-0 bg-stone-950/50 backdrop-blur-[2px]"
                        />
                        <motion.form
                            onSubmit={handleUpdate}
                            initial={{ opacity: 0, scale: 0.96, y: 8 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.96, y: 8 }}
                            transition={{ duration: 0.16 }}
                            className="relative z-10 max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-stone-200 bg-white p-6 shadow-2xl dark:border-stone-800 dark:bg-surface-dark"
                        >
                            <div className="flex items-center justify-between border-b border-stone-100 pb-3.5 dark:border-stone-800">
                                <div>
                                    <h3 className="text-base font-bold text-ink dark:text-white">Edit Pengguna</h3>
                                    <p className="text-xs text-stone-500">{editingUser.email}</p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setEditingUser(null)}
                                    aria-label="Tutup modal edit pengguna"
                                    className="cursor-pointer rounded-lg p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-600 dark:hover:bg-stone-800"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>

                            <div className="mt-4 space-y-3.5">
                                <div>
                                    <label className={labelClass}>Nama Lengkap *</label>
                                    <input
                                        type="text"
                                        required
                                        value={editForm.data.name}
                                        onChange={(e) => editForm.setData('name', e.target.value)}
                                        className={fieldClass}
                                    />
                                    {editForm.errors.name && (
                                        <p className="mt-1 text-xs text-rose-600">{editForm.errors.name}</p>
                                    )}
                                </div>

                                <div>
                                    <label className={labelClass}>Email *</label>
                                    <input
                                        type="email"
                                        required
                                        value={editForm.data.email}
                                        onChange={(e) => editForm.setData('email', e.target.value)}
                                        className={fieldClass}
                                    />
                                    {editForm.errors.email && (
                                        <p className="mt-1 text-xs text-rose-600">{editForm.errors.email}</p>
                                    )}
                                </div>

                                <div>
                                    <label className={labelClass}>Peran Akun *</label>
                                    <Select
                                        className="mt-1"
                                        value={editForm.data.role}
                                        options={roleOptions}
                                        disabled={currentUser?.id === editingUser.id}
                                        onChange={(val) =>
                                            editForm.setData((prev) => ({
                                                ...prev,
                                                role: val,
                                                guardian_id: val === 'student' ? prev.guardian_id : '',
                                            }))
                                        }
                                    />
                                    {editForm.errors.role && (
                                        <p className="mt-1 text-xs text-rose-600">{editForm.errors.role}</p>
                                    )}
                                </div>

                                {editForm.data.role === 'student' && (
                                    <div>
                                        <label className={labelClass}>Wali Murid (Opsional)</label>
                                        <Select
                                            className="mt-1"
                                            value={editForm.data.guardian_id}
                                            options={guardianOptions}
                                            invalid={Boolean(editForm.errors.guardian_id)}
                                            onChange={(val) => editForm.setData('guardian_id', val)}
                                        />
                                        {editForm.errors.guardian_id && (
                                            <p className="mt-1 text-xs text-rose-600">{editForm.errors.guardian_id}</p>
                                        )}
                                    </div>
                                )}

                                <div>
                                    <label className={labelClass}>
                                        {editPhoneOptional ? 'No. WhatsApp (Opsional — ada Wali)' : 'No. WhatsApp *'}
                                    </label>
                                    <WhatsappPhoneInput
                                        required={!editPhoneOptional}
                                        placeholder="0812-3456-7890"
                                        value={editForm.data.phone}
                                        onChange={(val) => {
                                            editForm.clearErrors('phone');
                                            editForm.setData('phone', val);
                                        }}
                                        className={fieldClass}
                                        serverError={editForm.errors.phone}
                                    />
                                </div>

                                <div>
                                    <label className={labelClass}>Reset Password (Opsional, min. 8 karakter)</label>
                                    <input
                                        type="password"
                                        minLength={8}
                                        placeholder="Kosongkan jika tidak mengubah password"
                                        value={editForm.data.password}
                                        onChange={(e) => editForm.setData('password', e.target.value)}
                                        className={fieldClass}
                                    />
                                    {editForm.errors.password && (
                                        <p className="mt-1 text-xs text-rose-600">{editForm.errors.password}</p>
                                    )}
                                </div>
                            </div>

                            <div className="mt-6 flex justify-end gap-2.5">
                                <button
                                    type="button"
                                    disabled={editForm.processing}
                                    onClick={() => setEditingUser(null)}
                                    className="cursor-pointer rounded-xl border border-stone-200 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-paper-muted dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={editForm.processing}
                                    className="cursor-pointer rounded-xl bg-forest-700 px-4 py-2 text-sm font-semibold text-white hover:bg-forest-800 disabled:opacity-50 dark:bg-forest-600"
                                >
                                    {editForm.processing ? 'Menyimpan...' : 'Simpan Perubahan'}
                                </button>
                            </div>
                        </motion.form>
                    </div>
                )}
            </AnimatePresence>

            <ConfirmModal
                open={deleteTarget !== null}
                title={deleteTarget ? `Hapus akun "${deleteTarget.name}"?` : ''}
                description={
                    deleteTarget
                        ? `Akun ${deleteTarget.email} (${roleMeta[deleteTarget.role]?.label ?? deleteTarget.role}) akan dihapus secara permanen dari sistem.`
                        : ''
                }
                confirmLabel="Ya, Hapus Akun"
                processingLabel="Menghapus..."
                variant="danger"
                processing={deleting}
                onConfirm={handleConfirmDelete}
                onCancel={() => setDeleteTarget(null)}
            />
        </AppLayout>
    );
}
