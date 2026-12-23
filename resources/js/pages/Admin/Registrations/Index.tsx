import { Link, router } from '@inertiajs/react';
import { AlertTriangle, Award, Calendar, Check, Copy, Download, MessageCircle, Search, Video, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import AdminGuide from '../../../components/AdminGuide';
import AppLayout from '../../../components/AppLayout';
import ConfirmModal from '../../../components/ConfirmModal';
import Select from '../../../components/Select';
import type { SelectOption } from '../../../components/Select';
import type { CourseClass, Registration } from '../../../types/course';
import { buildWhatsappHref, formatDateID, formatRupiah } from '../../../types/course';

interface RegistrationsIndexProps {
    registrations: Registration[];
    classes: CourseClass[];
    defaultPassword?: string;
}

type StatusFilter = 'all' | 'pending' | 'approved' | 'rejected';

const statusBadges: Record<string, { label: string; classes: string }> = {
    pending: {
        label: 'Menunggu',
        classes:
            'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-300',
    },
    approved: {
        label: 'Disetujui',
        classes:
            'border-forest-200 bg-forest-50 text-forest-800 dark:border-forest-800 dark:bg-forest-950/70 dark:text-forest-200',
    },
    rejected: {
        label: 'Ditolak',
        classes: 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300',
    },
};

export default function RegistrationsIndex({
    registrations,
    classes,
    defaultPassword = 'password',
}: RegistrationsIndexProps) {
    const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [processingRegId, setProcessingRegId] = useState<number | null>(null);
    const [copiedId, setCopiedId] = useState<number | null>(null);
    const [rejectTarget, setRejectTarget] = useState<Registration | null>(null);

    const [selectedClasses, setSelectedClasses] = useState<Record<number, number>>({});

    useEffect(() => {
        setSelectedClasses((prev) => {
            const next: Record<number, number> = {};
            for (const reg of registrations) {
                const existingSelection = prev[reg.id];
                const existingStillValid =
                    existingSelection !== undefined && classes.some((c) => c.id === existingSelection);

                if (existingStillValid) {
                    next[reg.id] = existingSelection;
                } else {
                    const preferred =
                        reg.course_class_id && classes.some((c) => c.id === reg.course_class_id)
                            ? reg.course_class_id
                            : undefined;
                    const match =
                        preferred ?? classes.find((c) => c.program_id === reg.program_id)?.id ?? classes[0]?.id;
                    if (match) {
                        next[reg.id] = match;
                    }
                }
            }
            return next;
        });
    }, [registrations, classes]);

    const counts = useMemo(
        () => ({
            all: registrations.length,
            pending: registrations.filter((r) => r.status === 'pending').length,
            approved: registrations.filter((r) => r.status === 'approved').length,
            rejected: registrations.filter((r) => r.status === 'rejected').length,
        }),
        [registrations],
    );

    const filteredRegistrations = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return registrations.filter((reg) => {
            if (statusFilter !== 'all' && reg.status !== statusFilter) return false;
            if (!q) return true;
            return (
                reg.registration_code.toLowerCase().includes(q) ||
                reg.student_name.toLowerCase().includes(q) ||
                reg.student_email.toLowerCase().includes(q) ||
                (reg.student_phone?.toLowerCase().includes(q) ?? false) ||
                (reg.guardian_phone?.toLowerCase().includes(q) ?? false) ||
                (reg.program?.name.toLowerCase().includes(q) ?? false) ||
                (reg.guardian_name?.toLowerCase().includes(q) ?? false)
            );
        });
    }, [registrations, statusFilter, searchQuery]);

    function buildClassOptionsFor(reg: Registration): SelectOption<number>[] {
        const matching: SelectOption<number>[] = [];
        const others: SelectOption<number>[] = [];

        for (const cls of classes) {
            const enrolled = cls.enrollments_count ?? 0;
            const option: SelectOption<number> = {
                value: cls.id,
                label: cls.name,
                description: `${cls.program?.name ? `${cls.program.name} • ` : ''}${cls.schedule_days} (${cls.schedule_time}) — ${cls.instructor_name}`,
                badge: `${enrolled}/${cls.capacity}`,
                icon: <Video className="h-3.5 w-3.5" />,
                group: cls.program_id === reg.program_id ? 'Sesuai Program Pendaftar' : 'Kelas Program Lain',
            };
            if (cls.program_id === reg.program_id) {
                matching.push(option);
            } else {
                others.push(option);
            }
        }

        return [...matching, ...others];
    }

    function handleApprove(regId: number) {
        const courseClassId = selectedClasses[regId];
        if (!courseClassId || processingRegId !== null) return;
        router.post(
            `/admin/registrations/${regId}/approve`,
            { course_class_id: courseClassId },
            {
                preserveScroll: true,
                onStart: () => setProcessingRegId(regId),
                onFinish: () => setProcessingRegId(null),
            },
        );
    }

    function handleConfirmReject() {
        if (!rejectTarget) return;
        const targetId = rejectTarget.id;
        router.post(
            `/admin/registrations/${targetId}/reject`,
            {},
            {
                preserveScroll: true,
                onStart: () => setProcessingRegId(targetId),
                onFinish: () => {
                    setProcessingRegId(null);
                    setRejectTarget(null);
                },
            },
        );
    }

    async function handleCopyLoginInfo(reg: Registration) {
        const lines = [
            `Halo ${reg.student_name}, pendaftaran Tiara Course (${reg.registration_code}) telah disetujui!`,
            `Program: ${reg.program?.name ?? '-'}`,
            reg.course_class
                ? `Kelas: ${reg.course_class.name} (${reg.course_class.schedule_days}, ${reg.course_class.schedule_time})`
                : '',
            `Login Portal Murid: ${reg.student_email} | Password awal: ${defaultPassword}`,
            reg.has_guardian && reg.guardian_email
                ? `Login Portal Wali: ${reg.guardian_email} | Password awal: ${defaultPassword}`
                : '',
            'Silakan masuk untuk melihat link kelas dan mengunggah bukti pembayaran.',
        ].filter(Boolean);

        try {
            await navigator.clipboard.writeText(lines.join('\n'));
            setCopiedId(reg.id);
            setTimeout(() => setCopiedId((curr) => (curr === reg.id ? null : curr)), 2200);
        } catch {
            // clipboard unavailable
        }
    }

    const filterTabs: { id: StatusFilter; label: string; count: number }[] = [
        { id: 'all', label: 'Semua', count: counts.all },
        { id: 'pending', label: 'Menunggu', count: counts.pending },
        { id: 'approved', label: 'Disetujui', count: counts.approved },
        { id: 'rejected', label: 'Ditolak', count: counts.rejected },
    ];

    return (
        <AppLayout title="Kelola Pendaftaran">
            <div className="space-y-6">
                <div className="flex flex-wrap items-end justify-between gap-4 border-b border-stone-200 pb-6 dark:border-stone-800">
                    <div>
                        <span className="text-xs font-semibold uppercase tracking-widest text-forest-700 dark:text-forest-400">
                            Admin Tools &bull; Pendaftaran
                        </span>
                        <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl dark:text-white">
                            Daftar Pendaftaran Murid
                        </h1>
                        <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
                            Review data pendaftar baru, tentukan penempatan kelas, lalu aktifkan akun &amp; tagihan
                            awal.
                        </p>
                    </div>
                    <a
                        href="/admin/exports/registrations"
                        className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 transition hover:bg-paper-muted dark:border-stone-700 dark:bg-surface-dark dark:text-stone-200 dark:hover:bg-stone-800"
                    >
                        <Download className="h-3.5 w-3.5 text-forest-700 dark:text-forest-400" />
                        Ekspor CSV
                    </a>
                </div>

                <AdminGuide
                    storageKey="registrations"
                    title="Cara Memproses Pendaftaran Masuk"
                    summary="Penempatan kelas, pembuatan akun otomatis, dan pengiriman info login ke murid/wali."
                    steps={[
                        {
                            title: 'Periksa Profil & Catatan Murid',
                            detail: 'Cek program yang dipilih, level bahasa Inggris, sekolah/pekerjaan, serta catatan khusus dari pendaftar.',
                        },
                        {
                            title: 'Pilih Jadwal Kelas yang Tepat',
                            detail: 'Gunakan dropdown Penempatan Kelas. Kelas yang sesuai program ditampilkan paling atas lengkap dengan jumlah terisi/kuota.',
                        },
                        {
                            title: 'Klik Setujui & Kirim Info Login',
                            detail: 'Sistem otomatis membuat akun murid (dan wali jika ada) dengan password awal "password" beserta invoice. Gunakan tombol Salin Info Login untuk mengirim via WhatsApp.',
                        },
                    ]}
                    tips={[
                        'Pendaftaran yang sudah Disetujui atau Ditolak terkunci otomatis untuk mencegah duplikasi akun maupun tagihan.',
                        'Jika calon murid sudah pernah punya akun sebelumnya dengan email yang sama, sistem akan memakai akun lama tersebut tanpa membuat duplikat.',
                    ]}
                />

                {counts.pending > 0 && classes.length === 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-200">
                        <div className="flex items-start gap-2.5">
                            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                            <span>
                                Belum ada <strong>jadwal kelas aktif</strong>. Tambahkan minimal satu kelas agar Anda
                                dapat menyetujui pendaftaran yang menunggu.
                            </span>
                        </div>
                        <Link
                            href="/admin/programs"
                            className="shrink-0 rounded-xl bg-amber-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-800"
                        >
                            Buat Jadwal Kelas &rarr;
                        </Link>
                    </div>
                )}

                {/* Filters & Search Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div
                        role="tablist"
                        aria-label="Filter status pendaftaran"
                        className="inline-flex flex-wrap gap-1 rounded-xl border border-stone-200 bg-white p-1 dark:border-stone-800 dark:bg-surface-dark"
                    >
                        {filterTabs.map((tab) => {
                            const active = statusFilter === tab.id;
                            return (
                                <button
                                    key={tab.id}
                                    type="button"
                                    role="tab"
                                    aria-selected={active}
                                    onClick={() => setStatusFilter(tab.id)}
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
                            placeholder="Cari kode, nama, email, program..."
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

                {/* Registrations Table */}
                <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xs dark:border-stone-800 dark:bg-surface-dark">
                    {filteredRegistrations.length === 0 ? (
                        <div className="p-10 text-center text-sm text-stone-500 dark:text-stone-400">
                            {registrations.length === 0
                                ? 'Belum ada data pendaftaran yang masuk.'
                                : 'Tidak ada pendaftaran yang cocok dengan filter atau pencarian.'}
                        </div>
                    ) : (
                        <>
                            {/* Mobile Card List */}
                            <div className="divide-y divide-stone-100 md:hidden dark:divide-stone-800">
                                {filteredRegistrations.map((reg) => {
                                    const badge = statusBadges[reg.status] ?? statusBadges.pending;
                                    const isBusy = processingRegId === reg.id;
                                    const classOptions = reg.status === 'pending' ? buildClassOptionsFor(reg) : [];

                                    return (
                                        <div key={reg.id} className="space-y-3 p-4">
                                            <div className="flex items-start justify-between gap-2">
                                                <div>
                                                    <div className="font-mono text-xs font-bold text-forest-700 dark:text-forest-300">
                                                        {reg.registration_code}
                                                    </div>
                                                    <div className="mt-0.5 text-[11px] text-stone-500 dark:text-stone-400">
                                                        {formatDateID(reg.created_at)}
                                                    </div>
                                                </div>
                                                <span
                                                    className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badge.classes}`}
                                                >
                                                    {badge.label}
                                                </span>
                                            </div>

                                            <div className="space-y-1">
                                                <div className="font-semibold text-ink dark:text-white">
                                                    {reg.student_name}
                                                </div>
                                                <div className="text-xs text-stone-500 dark:text-stone-400">
                                                    {reg.student_email}
                                                </div>
                                                {reg.student_phone ? (
                                                    <a
                                                        href={buildWhatsappHref(reg.student_phone)}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        className="inline-flex items-center gap-1 text-xs font-medium text-forest-700 hover:underline dark:text-forest-400"
                                                    >
                                                        <MessageCircle className="h-3 w-3" />
                                                        {reg.student_phone}
                                                    </a>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                                                        <MessageCircle className="h-3 w-3" />
                                                        Via WA Wali
                                                    </span>
                                                )}
                                            </div>

                                            <div className="space-y-1.5 rounded-xl bg-paper px-3 py-2.5 text-xs dark:bg-ink-dark">
                                                <div className="font-semibold text-ink dark:text-white">
                                                    {reg.program?.name ?? '—'}
                                                </div>
                                                <div className="flex flex-wrap items-center gap-2 text-stone-600 dark:text-stone-400">
                                                    <span>
                                                        Level: <strong>{reg.english_level}</strong>
                                                    </span>
                                                    {reg.placement_score !== null &&
                                                        reg.placement_score !== undefined && (
                                                            <span className="inline-flex items-center gap-1 rounded-md bg-forest-50 px-2 py-0.5 text-[10px] font-semibold tabular-nums text-forest-800 dark:bg-forest-950/70 dark:text-forest-300">
                                                                <Award className="h-3 w-3" />
                                                                {reg.placement_score}/100
                                                            </span>
                                                        )}
                                                    {reg.program && (
                                                        <span className="tabular-nums">
                                                            {reg.program.sessions_count}x &bull;{' '}
                                                            {formatRupiah(reg.program.fee)}
                                                        </span>
                                                    )}
                                                </div>
                                                {reg.has_guardian && reg.guardian_name && (
                                                    <div className="border-t border-stone-200/80 pt-1.5 text-[11px] text-stone-600 dark:border-stone-800 dark:text-stone-400">
                                                        Wali: <strong className="text-ink dark:text-stone-200">{reg.guardian_name}</strong>{' '}
                                                        {reg.guardian_phone ? `(${reg.guardian_phone})` : ''}
                                                    </div>
                                                )}
                                                {reg.notes && (
                                                    <div className="border-t border-stone-200/80 pt-1.5 text-[11px] text-stone-600 dark:border-stone-800 dark:text-stone-400">
                                                        &ldquo;{reg.notes}&rdquo;
                                                    </div>
                                                )}
                                            </div>

                                            {reg.status === 'pending' ? (
                                                <div className="space-y-2.5">
                                                    {classes.length === 0 ? (
                                                        <p className="text-xs text-amber-700 dark:text-amber-400">
                                                            Belum ada kelas aktif
                                                        </p>
                                                    ) : (
                                                        <Select
                                                            size="sm"
                                                            ariaLabel={`Pilih kelas untuk ${reg.student_name}`}
                                                            value={selectedClasses[reg.id] ?? ''}
                                                            options={classOptions}
                                                            placeholder="Pilih jadwal kelas..."
                                                            onChange={(classId) =>
                                                                setSelectedClasses((prev) => ({
                                                                    ...prev,
                                                                    [reg.id]: classId,
                                                                }))
                                                            }
                                                        />
                                                    )}
                                                    <div className="grid grid-cols-2 gap-2">
                                                        <button
                                                            type="button"
                                                            disabled={
                                                                isBusy ||
                                                                processingRegId !== null ||
                                                                !selectedClasses[reg.id]
                                                            }
                                                            onClick={() => handleApprove(reg.id)}
                                                            className="cursor-pointer rounded-xl bg-forest-700 px-3 py-2 text-xs font-semibold text-white transition hover:bg-forest-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-forest-600"
                                                        >
                                                            {isBusy ? 'Memproses...' : 'Setujui'}
                                                        </button>
                                                        <button
                                                            type="button"
                                                            disabled={isBusy || processingRegId !== null}
                                                            onClick={() => setRejectTarget(reg)}
                                                            className="cursor-pointer rounded-xl border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 disabled:opacity-50 dark:border-rose-900 dark:text-rose-400"
                                                        >
                                                            Tolak
                                                        </button>
                                                    </div>
                                                </div>
                                            ) : reg.status === 'approved' ? (
                                                <div className="flex flex-wrap items-center justify-between gap-2">
                                                    {reg.course_class && (
                                                        <span className="inline-flex items-center gap-1 text-xs text-stone-600 dark:text-stone-400">
                                                            <Calendar className="h-3.5 w-3.5 text-forest-700 dark:text-forest-400" />
                                                            {reg.course_class.name}
                                                        </span>
                                                    )}
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            void handleCopyLoginInfo(reg);
                                                        }}
                                                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-stone-200 bg-paper px-3 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-paper-muted dark:border-stone-700 dark:bg-ink-dark dark:text-stone-200"
                                                    >
                                                        {copiedId === reg.id ? (
                                                            <>
                                                                <Check className="h-3.5 w-3.5 text-forest-700 dark:text-forest-400" />
                                                                Tersalin
                                                            </>
                                                        ) : (
                                                            <>
                                                                <Copy className="h-3.5 w-3.5" />
                                                                Salin Info Login
                                                            </>
                                                        )}
                                                    </button>
                                                </div>
                                            ) : null}
                                        </div>
                                    );
                                })}
                            </div>

                            <div className="hidden overflow-x-auto md:block">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-paper-muted/70 text-[11px] font-semibold uppercase tracking-wider text-stone-500 dark:bg-ink-dark/70 dark:text-stone-400">
                                    <tr>
                                        <th className="px-4 py-3.5">Kode &amp; Tanggal</th>
                                        <th className="px-4 py-3.5">Calon Murid</th>
                                        <th className="px-4 py-3.5">Program &amp; Level</th>
                                        <th className="px-4 py-3.5">Wali Murid</th>
                                        <th className="px-4 py-3.5">Status</th>
                                        <th className="px-4 py-3.5">Penempatan Kelas</th>
                                        <th className="px-4 py-3.5 text-right">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                                    {filteredRegistrations.map((reg) => {
                                        const badge = statusBadges[reg.status] ?? statusBadges.pending;
                                        const isBusy = processingRegId === reg.id;
                                        const classOptions = reg.status === 'pending' ? buildClassOptionsFor(reg) : [];

                                        return (
                                            <tr
                                                key={reg.id}
                                                className="align-top hover:bg-paper/70 dark:hover:bg-stone-800/30"
                                            >
                                                <td className="px-4 py-4 whitespace-nowrap">
                                                    <div className="font-mono text-xs font-bold text-forest-700 dark:text-forest-300">
                                                        {reg.registration_code}
                                                    </div>
                                                    <div className="mt-1 text-[11px] text-stone-500 dark:text-stone-400">
                                                        {formatDateID(reg.created_at)}
                                                    </div>
                                                </td>

                                                <td className="px-4 py-4">
                                                    <div className="font-semibold text-ink dark:text-white">
                                                        {reg.student_name}
                                                    </div>
                                                    <div className="text-xs text-stone-500 dark:text-stone-400">
                                                        {reg.student_email}
                                                    </div>
                                                    {reg.student_phone ? (
                                                        <a
                                                            href={buildWhatsappHref(reg.student_phone)}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-forest-700 hover:underline dark:text-forest-400"
                                                        >
                                                            <MessageCircle className="h-3 w-3" />
                                                            {reg.student_phone}
                                                        </a>
                                                    ) : (
                                                        <span className="mt-0.5 inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                                                            <MessageCircle className="h-3 w-3" />
                                                            Via WA Wali
                                                        </span>
                                                    )}
                                                    {(reg.school_or_occupation || reg.student_birth_date) && (
                                                        <div className="mt-1 text-[11px] text-stone-500 dark:text-stone-400">
                                                            {[
                                                                reg.school_or_occupation,
                                                                reg.student_birth_date
                                                                    ? `Lahir: ${formatDateID(reg.student_birth_date)}`
                                                                    : null,
                                                            ]
                                                                .filter(Boolean)
                                                                .join(' • ')}
                                                        </div>
                                                    )}
                                                    {reg.notes && (
                                                        <div className="mt-1.5 max-w-xs rounded-lg bg-paper px-2.5 py-1.5 text-[11px] text-stone-600 dark:bg-ink-dark dark:text-stone-400">
                                                            &ldquo;{reg.notes}&rdquo;
                                                        </div>
                                                    )}
                                                </td>

                                                <td className="px-4 py-4">
                                                    <div className="font-semibold text-ink dark:text-white">
                                                        {reg.program?.name ?? '—'}
                                                    </div>
                                                    <div className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
                                                        Level:{' '}
                                                        <strong className="text-ink dark:text-stone-200">
                                                            {reg.english_level}
                                                        </strong>
                                                    </div>
                                                    {reg.placement_score !== null &&
                                                        reg.placement_score !== undefined && (
                                                            <span className="mt-1 inline-flex items-center gap-1 rounded-md bg-forest-50 px-2 py-0.5 text-[10px] font-semibold tabular-nums text-forest-800 dark:bg-forest-950/70 dark:text-forest-300">
                                                                <Award className="h-3 w-3" />
                                                                Placement: {reg.placement_score}/100
                                                            </span>
                                                        )}
                                                    {reg.program && (
                                                        <div className="mt-0.5 text-[11px] tabular-nums text-stone-500 dark:text-stone-400">
                                                            {reg.program.sessions_count}x •{' '}
                                                            {formatRupiah(reg.program.fee)}
                                                        </div>
                                                    )}
                                                </td>

                                                <td className="px-4 py-4 text-xs text-stone-600 dark:text-stone-400">
                                                    {reg.has_guardian && reg.guardian_name ? (
                                                        <>
                                                            <div className="font-semibold text-ink dark:text-stone-200">
                                                                {reg.guardian_name}
                                                            </div>
                                                            <div>{reg.guardian_email}</div>
                                                            {reg.guardian_phone && (
                                                                <a
                                                                    href={buildWhatsappHref(reg.guardian_phone)}
                                                                    target="_blank"
                                                                    rel="noreferrer"
                                                                    className="mt-0.5 inline-flex items-center gap-1 text-forest-700 hover:underline dark:text-forest-400"
                                                                >
                                                                    <MessageCircle className="h-3 w-3" />
                                                                    {reg.guardian_phone}
                                                                </a>
                                                            )}
                                                        </>
                                                    ) : (
                                                        <span className="text-stone-400">Tanpa wali</span>
                                                    )}
                                                </td>

                                                <td className="px-4 py-4 whitespace-nowrap">
                                                    <span
                                                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badge.classes}`}
                                                    >
                                                        {badge.label}
                                                    </span>
                                                </td>

                                                <td className="px-4 py-4">
                                                    {reg.status === 'pending' ? (
                                                        classes.length === 0 ? (
                                                            <span className="text-xs text-amber-700 dark:text-amber-400">
                                                                Belum ada kelas aktif
                                                            </span>
                                                        ) : (
                                                            <Select
                                                                size="sm"
                                                                className="w-52"
                                                                dropdownMinWidth={300}
                                                                ariaLabel={`Pilih kelas untuk ${reg.student_name}`}
                                                                value={selectedClasses[reg.id] ?? ''}
                                                                options={classOptions}
                                                                placeholder="Pilih jadwal kelas..."
                                                                onChange={(classId) =>
                                                                    setSelectedClasses((prev) => ({
                                                                        ...prev,
                                                                        [reg.id]: classId,
                                                                    }))
                                                                }
                                                            />
                                                        )
                                                    ) : reg.course_class ? (
                                                        <div className="text-xs">
                                                            <div className="font-semibold text-ink dark:text-stone-200">
                                                                {reg.course_class.name}
                                                            </div>
                                                            <div className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-stone-500 dark:text-stone-400">
                                                                <Calendar className="h-3 w-3" />
                                                                {reg.course_class.schedule_days}
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <span className="text-xs text-stone-400">—</span>
                                                    )}
                                                </td>

                                                <td className="px-4 py-4 text-right whitespace-nowrap">
                                                    {reg.status === 'pending' ? (
                                                        <div className="inline-flex items-center gap-1.5">
                                                            <button
                                                                type="button"
                                                                disabled={
                                                                    isBusy ||
                                                                    processingRegId !== null ||
                                                                    !selectedClasses[reg.id]
                                                                }
                                                                onClick={() => handleApprove(reg.id)}
                                                                className="cursor-pointer rounded-lg bg-forest-700 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-forest-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-forest-600 dark:hover:bg-forest-500"
                                                            >
                                                                {isBusy ? 'Memproses...' : 'Setujui'}
                                                            </button>
                                                            <button
                                                                type="button"
                                                                disabled={isBusy || processingRegId !== null}
                                                                onClick={() => setRejectTarget(reg)}
                                                                className="cursor-pointer rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 disabled:opacity-50 dark:border-rose-900 dark:text-rose-400 dark:hover:bg-rose-950/60"
                                                            >
                                                                Tolak
                                                            </button>
                                                        </div>
                                                    ) : reg.status === 'approved' ? (
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                void handleCopyLoginInfo(reg);
                                                            }}
                                                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-stone-200 bg-paper px-2.5 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-paper-muted dark:border-stone-700 dark:bg-ink-dark dark:text-stone-200 dark:hover:bg-stone-800"
                                                        >
                                                            {copiedId === reg.id ? (
                                                                <>
                                                                    <Check className="h-3.5 w-3.5 text-forest-700 dark:text-forest-400" />
                                                                    Tersalin
                                                                </>
                                                            ) : (
                                                                <>
                                                                    <Copy className="h-3.5 w-3.5" />
                                                                    Salin Info Login
                                                                </>
                                                            )}
                                                        </button>
                                                    ) : (
                                                        <span className="text-xs text-stone-400">Ditolak</span>
                                                    )}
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

            <ConfirmModal
                open={rejectTarget !== null}
                title={rejectTarget ? `Tolak pendaftaran ${rejectTarget.student_name}?` : ''}
                description={
                    rejectTarget
                        ? `Pendaftaran kode ${rejectTarget.registration_code} akan ditandai Ditolak. Tidak ada akun murid maupun tagihan yang dibuat.`
                        : ''
                }
                confirmLabel="Ya, Tolak"
                processingLabel="Menolak..."
                variant="danger"
                processing={processingRegId !== null}
                onConfirm={handleConfirmReject}
                onCancel={() => setRejectTarget(null)}
            />
        </AppLayout>
    );
}
