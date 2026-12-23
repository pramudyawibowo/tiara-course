import { useForm, usePage } from '@inertiajs/react';
import { Eye, EyeOff, Lock, Save, User as UserIcon } from 'lucide-react';
import { useState } from 'react';
import AppLayout from '../../components/AppLayout';
import WhatsappPhoneInput from '../../components/WhatsappPhoneInput';
import { validateWhatsappPhone } from '../../lib/whatsapp';
import type { SharedPageProps } from '../../types/course';

const inputClass =
    'mt-1.5 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-stone-400 transition focus:border-forest-600 focus:ring-2 focus:ring-forest-600/15 focus:outline-none dark:border-stone-700 dark:bg-ink-dark dark:text-stone-100 dark:focus:border-forest-400';
const labelClass = 'block text-xs font-semibold text-stone-700 dark:text-stone-300';

export default function ProfileEdit() {
    const page = usePage<SharedPageProps>();
    const user = page.props.auth?.user;
    const phoneOptional = user?.role === 'student' && Boolean(user?.guardian_id);

    const [showPasswords, setShowPasswords] = useState(false);

    const profileForm = useForm({
        name: user?.name ?? '',
        phone: user?.phone ?? '',
    });

    const passwordForm = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    function handleUpdateProfile(e: React.FormEvent) {
        e.preventDefault();
        const phoneErr = validateWhatsappPhone(profileForm.data.phone, !phoneOptional);
        if (phoneErr) {
            profileForm.setError('phone', phoneErr);
            return;
        }
        profileForm.transform((d) => ({
            ...d,
            phone: d.phone.trim() || null,
        }));
        profileForm.put('/settings/profile', { preserveScroll: true });
    }

    function handleUpdatePassword(e: React.FormEvent) {
        e.preventDefault();
        passwordForm.put('/settings/password', {
            preserveScroll: true,
            onSuccess: () => passwordForm.reset(),
        });
    }

    return (
        <AppLayout title="Pengaturan Akun">
            <div className="mx-auto max-w-3xl space-y-6">
                <div className="border-b border-stone-200 pb-5 dark:border-stone-800">
                    <span className="text-xs font-semibold uppercase tracking-widest text-forest-700 dark:text-forest-400">
                        Akun &amp; Keamanan
                    </span>
                    <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl dark:text-white">
                        Pengaturan Akun
                    </h1>
                    <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
                        Perbarui identitas kontak Anda dan pastikan password akun tetap aman.
                    </p>
                </div>

                {/* Profile Form */}
                <form
                    onSubmit={handleUpdateProfile}
                    className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs dark:border-stone-800 dark:bg-surface-dark"
                >
                    <div className="flex items-center gap-2 border-b border-stone-100 pb-3.5 dark:border-stone-800">
                        <UserIcon className="h-4 w-4 text-forest-700 dark:text-forest-400" />
                        <h2 className="text-sm font-bold text-ink dark:text-white">Informasi Profil</h2>
                    </div>

                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                        <div>
                            <label htmlFor="profile_name" className={labelClass}>
                                Nama Lengkap *
                            </label>
                            <input
                                id="profile_name"
                                type="text"
                                required
                                value={profileForm.data.name}
                                onChange={(e) => profileForm.setData('name', e.target.value)}
                                className={inputClass}
                            />
                            {profileForm.errors.name && (
                                <p className="mt-1 text-xs text-rose-600">{profileForm.errors.name}</p>
                            )}
                        </div>
                        <div>
                            <label htmlFor="profile_phone" className={labelClass}>
                                {phoneOptional ? 'No. WhatsApp (Opsional — terhubung ke Wali)' : 'No. WhatsApp *'}
                            </label>
                            <WhatsappPhoneInput
                                id="profile_phone"
                                required={!phoneOptional}
                                placeholder="0812-3456-7890"
                                value={profileForm.data.phone}
                                onChange={(val) => {
                                    profileForm.clearErrors('phone');
                                    profileForm.setData('phone', val);
                                }}
                                className={inputClass}
                                serverError={profileForm.errors.phone}
                                helperText={
                                    phoneOptional
                                        ? 'Boleh kosong jika belum memiliki WA pribadi; notifikasi tetap masuk ke WA Wali Murid.'
                                        : 'Digunakan untuk menerima notifikasi otomatis & perintah bot WhatsApp (jadwal, tagihan, nilai).'
                                }
                            />
                        </div>
                        <div className="sm:col-span-2">
                            <label className={labelClass}>Email Login</label>
                            <input
                                type="email"
                                disabled
                                value={user?.email ?? ''}
                                className={`${inputClass} cursor-not-allowed opacity-65`}
                            />
                            <p className="mt-1 text-[11px] text-stone-500">
                                Email login tidak dapat diubah langsung. Hubungi Admin jika perlu pembaruan email.
                            </p>
                        </div>
                    </div>

                    <div className="mt-5 flex justify-end">
                        <button
                            type="submit"
                            disabled={profileForm.processing}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-forest-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-forest-800 disabled:opacity-50 dark:bg-forest-600"
                        >
                            <Save className="h-4 w-4" />
                            {profileForm.processing ? 'Menyimpan...' : 'Simpan Profil'}
                        </button>
                    </div>
                </form>

                {/* Change Password Form */}
                <form
                    onSubmit={handleUpdatePassword}
                    className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs dark:border-stone-800 dark:bg-surface-dark"
                >
                    <div className="flex items-center justify-between gap-2 border-b border-stone-100 pb-3.5 dark:border-stone-800">
                        <div className="flex items-center gap-2">
                            <Lock className="h-4 w-4 text-forest-700 dark:text-forest-400" />
                            <h2 className="text-sm font-bold text-ink dark:text-white">Ubah Password</h2>
                        </div>
                        <button
                            type="button"
                            onClick={() => setShowPasswords((v) => !v)}
                            className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-stone-500 hover:text-ink dark:text-stone-400 dark:hover:text-stone-100"
                        >
                            {showPasswords ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                            {showPasswords ? 'Sembunyikan' : 'Tampilkan'}
                        </button>
                    </div>

                    <div className="mt-4 space-y-4">
                        <div>
                            <label htmlFor="current_password" className={labelClass}>
                                Password Saat Ini *
                            </label>
                            <input
                                id="current_password"
                                type={showPasswords ? 'text' : 'password'}
                                required
                                autoComplete="current-password"
                                value={passwordForm.data.current_password}
                                onChange={(e) => passwordForm.setData('current_password', e.target.value)}
                                className={inputClass}
                            />
                            {passwordForm.errors.current_password && (
                                <p className="mt-1 text-xs text-rose-600">{passwordForm.errors.current_password}</p>
                            )}
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                                <label htmlFor="new_password" className={labelClass}>
                                    Password Baru (min. 8 karakter) *
                                </label>
                                <input
                                    id="new_password"
                                    type={showPasswords ? 'text' : 'password'}
                                    required
                                    autoComplete="new-password"
                                    value={passwordForm.data.password}
                                    onChange={(e) => passwordForm.setData('password', e.target.value)}
                                    className={inputClass}
                                />
                                {passwordForm.errors.password && (
                                    <p className="mt-1 text-xs text-rose-600">{passwordForm.errors.password}</p>
                                )}
                            </div>
                            <div>
                                <label htmlFor="confirm_password" className={labelClass}>
                                    Konfirmasi Password Baru *
                                </label>
                                <input
                                    id="confirm_password"
                                    type={showPasswords ? 'text' : 'password'}
                                    required
                                    autoComplete="new-password"
                                    value={passwordForm.data.password_confirmation}
                                    onChange={(e) => passwordForm.setData('password_confirmation', e.target.value)}
                                    className={inputClass}
                                />
                            </div>
                        </div>
                    </div>

                    <div className="mt-5 flex justify-end">
                        <button
                            type="submit"
                            disabled={passwordForm.processing}
                            className="cursor-pointer rounded-xl bg-ink px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-stone-800 disabled:opacity-50 dark:bg-stone-100 dark:text-ink"
                        >
                            {passwordForm.processing ? 'Memperbarui...' : 'Perbarui Password'}
                        </button>
                    </div>
                </form>
            </div>
        </AppLayout>
    );
}
