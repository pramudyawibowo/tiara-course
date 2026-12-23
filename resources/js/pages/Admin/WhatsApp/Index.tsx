import { router, useForm } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowDownLeft,
    ArrowUpRight,
    Bot,
    Check,
    CheckCircle2,
    Copy,
    MessageCircle,
    RefreshCw,
    Search,
    Send,
    ShieldCheck,
    Wifi,
    WifiOff,
    X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import AdminGuide from '../../../components/AdminGuide';
import AppLayout from '../../../components/AppLayout';
import WhatsappPhoneInput from '../../../components/WhatsappPhoneInput';
import { validateWhatsappPhone } from '../../../lib/whatsapp';
import type { WhatsappLog } from '../../../types/course';
import { formatDateID } from '../../../types/course';

interface ConfigSummary {
    enabled: boolean;
    base_url: string;
    has_basic_auth: boolean;
    device_id: string;
    has_webhook_secret: boolean;
}

interface DeviceInfo {
    name: string;
    device: string;
}

interface DeviceStatus {
    configured: boolean;
    connected: boolean;
    devices: DeviceInfo[];
    message: string;
}

interface AdminWhatsAppProps {
    config: ConfigSummary;
    status: DeviceStatus;
    webhookUrl: string;
    stats: {
        sent: number;
        failed: number;
        inbound: number;
        skipped: number;
    };
    logs: WhatsappLog[];
}

type LogFilter = 'all' | 'outbound' | 'inbound' | 'failed';

const inputClass =
    'mt-1.5 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-stone-400 transition focus:border-forest-600 focus:ring-2 focus:ring-forest-600/15 focus:outline-none dark:border-stone-700 dark:bg-ink-dark dark:text-stone-100 dark:focus:border-forest-400';
const labelClass = 'block text-xs font-semibold text-stone-700 dark:text-stone-300';

const statusMeta: Record<WhatsappLog['status'], { label: string; classes: string }> = {
    sent: {
        label: 'Terkirim',
        classes:
            'border-forest-200 bg-forest-50 text-forest-800 dark:border-forest-800 dark:bg-forest-950/70 dark:text-forest-200',
    },
    queued: {
        label: 'Antrean',
        classes: 'border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-900 dark:bg-sky-950/60 dark:text-sky-300',
    },
    failed: {
        label: 'Gagal',
        classes: 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300',
    },
    skipped: {
        label: 'Dilewati',
        classes:
            'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-300',
    },
    received: {
        label: 'Diterima',
        classes:
            'border-stone-200 bg-stone-100 text-stone-700 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300',
    },
};

const eventLabels: Record<string, string> = {
    registration_received: 'Pendaftaran Masuk',
    registration_approved: 'Pendaftaran Disetujui',
    registration_rejected: 'Pendaftaran Ditolak',
    invoice_created: 'Tagihan Baru',
    invoice_verified: 'Pembayaran Lunas',
    invoice_rejected: 'Bukti Bayar Ditolak',
    invoice_reminder: 'Pengingat Jatuh Tempo',
    final_grade_published: 'Nilai Akhir Paket',
    progress_report_created: 'Rapor Perkembangan',
    admin_test: 'Uji Kirim Admin',
    bot_inbound: 'Pesan Masuk Bot',
    bot_reply: 'Balasan Otomatis Bot',
};

const botCommands = [
    { cmd: 'menu', audience: 'Semua', desc: 'Menampilkan daftar menu & perintah bot sesuai peran akun.' },
    { cmd: 'program', audience: 'Publik', desc: 'Daftar program bahasa Inggris aktif beserta jumlah sesi & biaya.' },
    { cmd: 'daftar', audience: 'Publik', desc: 'Tautan pendaftaran online & placement test gratis.' },
    {
        cmd: 'status TC-2026-XXXX',
        audience: 'Publik',
        desc: 'Melacak status persetujuan pendaftaran dan jadwal kelas.',
    },
    {
        cmd: 'jadwal',
        audience: 'Murid, Wali, Guru',
        desc: 'Jadwal kelas aktif, tautan Zoom/GMeet, dan sisa kuota sesi.',
    },
    { cmd: 'tagihan', audience: 'Murid & Wali', desc: 'Daftar tagihan terbaru beserta rekening Bank/QRIS aktif.' },
    {
        cmd: 'nilai',
        audience: 'Murid & Wali',
        desc: 'Rata-rata nilai sesi, nilai akhir paket, & rapor perkembangan terbaru.',
    },
];

export default function AdminWhatsApp({ config, status, webhookUrl, stats, logs }: AdminWhatsAppProps) {
    const [copiedWebhook, setCopiedWebhook] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [logFilter, setLogFilter] = useState<LogFilter>('all');
    const [searchQuery, setSearchQuery] = useState('');

    const testForm = useForm({
        phone: '',
        message: 'Halo! Ini pesan uji coba dari Bot WhatsApp Tiara Course via GOWA.',
    });

    function handleCopyWebhook() {
        if (!navigator.clipboard) return;
        void navigator.clipboard.writeText(webhookUrl).then(() => {
            setCopiedWebhook(true);
            setTimeout(() => setCopiedWebhook(false), 2000);
        });
    }

    function handleRefreshStatus() {
        router.reload({
            only: ['status', 'stats', 'logs'],
            onStart: () => setRefreshing(true),
            onFinish: () => setRefreshing(false),
        });
    }

    function handleSendTest(e: React.FormEvent) {
        e.preventDefault();
        const phoneErr = validateWhatsappPhone(testForm.data.phone, true);
        if (phoneErr) {
            testForm.setError('phone', phoneErr);
            return;
        }
        testForm.post('/admin/whatsapp/test', {
            preserveScroll: true,
        });
    }

    const filteredLogs = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return logs.filter((item) => {
            if (logFilter === 'outbound' && item.direction !== 'outbound') return false;
            if (logFilter === 'inbound' && item.direction !== 'inbound') return false;
            if (logFilter === 'failed' && item.status !== 'failed') return false;
            if (!q) return true;
            return (
                item.phone.toLowerCase().includes(q) ||
                (item.recipient_name?.toLowerCase().includes(q) ?? false) ||
                item.message.toLowerCase().includes(q) ||
                item.event_type.toLowerCase().includes(q)
            );
        });
    }, [logs, logFilter, searchQuery]);

    return (
        <AppLayout title="Bot WhatsApp (GOWA)">
            <div className="space-y-6">
                <div className="flex flex-wrap items-end justify-between gap-4 border-b border-stone-200 pb-6 dark:border-stone-800">
                    <div>
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-forest-700 dark:text-forest-400">
                            <MessageCircle className="h-3.5 w-3.5" />
                            Admin Tools &bull; Integrasi GOWA
                        </span>
                        <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl dark:text-white">
                            Bot &amp; Notifikasi WhatsApp (GOWA)
                        </h1>
                        <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
                            Kelola koneksi gateway Go WhatsApp Web Multidevice (GOWA), uji kirim pesan, dan pantau
                            riwayat notifikasi otomatis ke murid &amp; wali murid.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={handleRefreshStatus}
                        disabled={refreshing}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-4 py-2 text-xs font-semibold text-ink transition hover:bg-paper-muted disabled:opacity-50 dark:border-stone-700 dark:bg-surface-dark dark:text-stone-100 dark:hover:bg-stone-800"
                    >
                        <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                        {refreshing ? 'Memeriksa...' : 'Cek Ulang Koneksi'}
                    </button>
                </div>

                <AdminGuide
                    storageKey="whatsapp-gowa"
                    title="Cara Menghubungkan Server GOWA (Go WhatsApp Web Multidevice)"
                    summary="Aktifkan bot balasan otomatis dan pengiriman notifikasi pendaftaran, tagihan, serta nilai langsung ke WhatsApp."
                    steps={[
                        {
                            title: '1. Jalankan Container GOWA & Scan QR WhatsApp',
                            detail: 'Jalankan layanan GOWA (via docker compose --profile whatsapp up -d atau server GOWA terpisah), lalu buka dashboard GOWA untuk memindai QR Code dengan nomor WhatsApp resmi Tiara Course.',
                        },
                        {
                            title: '2. Isi Variabel GOWA di File .env',
                            detail: 'Atur GOWA_URL (mis. http://gowa:3000), GOWA_BASIC_AUTH_USER, GOWA_BASIC_AUTH_PASSWORD, opsional GOWA_DEVICE_ID, dan GOWA_WEBHOOK_SECRET lalu restart container app & queue.',
                        },
                        {
                            title: '3. Pasang URL Webhook di GOWA',
                            detail: 'Salin URL Webhook di bawah ini lalu pasang sebagai WHATSAPP_WEBHOOK di GOWA agar pesan masuk dari murid/wali otomatis dibalas oleh bot (perintah: menu, jadwal, tagihan, nilai, status).',
                        },
                    ]}
                    tips={[
                        'Jika murid belum memiliki HP/WhatsApp dan didaftarkan bersama Wali Murid, seluruh notifikasi WhatsApp otomatis diteruskan ke nomor WA Wali Murid tanpa duplikasi.',
                        'Jika GOWA_URL belum diisi, operasional portal tetap berjalan normal dan pesan tercatat sebagai Dilewati di riwayat log.',
                    ]}
                />

                {/* Connection Status + KPIs */}
                <div className="grid gap-4 lg:grid-cols-12">
                    <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs lg:col-span-7 dark:border-stone-800 dark:bg-surface-dark">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="flex items-start gap-3">
                                <div
                                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                                        status.connected
                                            ? 'bg-forest-50 text-forest-700 dark:bg-forest-950 dark:text-forest-300'
                                            : status.configured
                                              ? 'bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                                              : 'bg-stone-100 text-stone-500 dark:bg-stone-800 dark:text-stone-400'
                                    }`}
                                >
                                    {status.connected ? <Wifi className="h-5 w-5" /> : <WifiOff className="h-5 w-5" />}
                                </div>
                                <div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <h2 className="text-sm font-bold text-ink dark:text-white">
                                            Status Gateway GOWA
                                        </h2>
                                        <span
                                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                                                status.connected
                                                    ? 'border-forest-200 bg-forest-50 text-forest-800 dark:border-forest-800 dark:bg-forest-950/70 dark:text-forest-200'
                                                    : status.configured
                                                      ? 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-300'
                                                      : 'border-stone-200 bg-stone-100 text-stone-600 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300'
                                            }`}
                                        >
                                            {status.connected ? (
                                                <>
                                                    <CheckCircle2 className="h-3 w-3" />
                                                    Terhubung
                                                </>
                                            ) : status.configured ? (
                                                <>
                                                    <AlertTriangle className="h-3 w-3" />
                                                    Perlu Perhatian
                                                </>
                                            ) : (
                                                'Belum Dikonfigurasi'
                                            )}
                                        </span>
                                    </div>
                                    <p className="mt-1 text-xs leading-relaxed text-stone-600 dark:text-stone-400">
                                        {status.message}
                                    </p>
                                </div>
                            </div>
                        </div>

                        <dl className="mt-4 grid gap-3 border-t border-stone-100 pt-4 text-xs sm:grid-cols-2 dark:border-stone-800">
                            <div>
                                <dt className="text-stone-500 dark:text-stone-400">Server GOWA (GOWA_URL)</dt>
                                <dd className="mt-0.5 font-mono font-semibold text-ink dark:text-stone-200">
                                    {config.base_url || 'Belum diatur'}
                                </dd>
                            </div>
                            <div>
                                <dt className="text-stone-500 dark:text-stone-400">Autentikasi &amp; Keamanan</dt>
                                <dd className="mt-0.5 flex flex-wrap gap-1.5">
                                    <span className="inline-flex items-center gap-1 rounded-md bg-paper px-2 py-0.5 font-medium text-stone-700 dark:bg-ink-dark dark:text-stone-300">
                                        <ShieldCheck className="h-3 w-3 text-forest-700 dark:text-forest-400" />
                                        Basic Auth: {config.has_basic_auth ? 'Aktif' : 'Nonaktif'}
                                    </span>
                                    <span className="inline-flex items-center gap-1 rounded-md bg-paper px-2 py-0.5 font-medium text-stone-700 dark:bg-ink-dark dark:text-stone-300">
                                        Webhook Secret: {config.has_webhook_secret ? 'Aktif' : 'Opsional'}
                                    </span>
                                    {config.device_id && (
                                        <span className="inline-flex items-center gap-1 rounded-md bg-paper px-2 py-0.5 font-mono text-[11px] text-stone-700 dark:bg-ink-dark dark:text-stone-300">
                                            Device: {config.device_id}
                                        </span>
                                    )}
                                </dd>
                            </div>
                        </dl>

                        {status.devices.length > 0 && (
                            <div className="mt-4 rounded-xl border border-forest-200/70 bg-forest-50/60 p-3 text-xs dark:border-forest-900/70 dark:bg-forest-950/40">
                                <div className="font-semibold text-forest-900 dark:text-forest-200">
                                    Perangkat WhatsApp Aktif
                                </div>
                                <div className="mt-1.5 space-y-1">
                                    {status.devices.map((dev, idx) => (
                                        <div
                                            key={`${dev.device}-${idx}`}
                                            className="flex flex-wrap items-center justify-between gap-2 text-forest-800 dark:text-forest-300"
                                        >
                                            <span className="font-medium">{dev.name}</span>
                                            <span className="font-mono text-[11px]">{dev.device}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        <div className="mt-4 rounded-xl border border-stone-200 bg-paper p-3.5 dark:border-stone-800 dark:bg-ink-dark">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                                    Endpoint Webhook GOWA (POST)
                                </span>
                                <button
                                    type="button"
                                    onClick={handleCopyWebhook}
                                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-ink transition hover:bg-paper-muted dark:border-stone-700 dark:bg-surface-dark dark:text-stone-200 dark:hover:bg-stone-800"
                                >
                                    {copiedWebhook ? (
                                        <>
                                            <Check className="h-3 w-3 text-forest-700 dark:text-forest-400" />
                                            Tersalin
                                        </>
                                    ) : (
                                        <>
                                            <Copy className="h-3 w-3" />
                                            Salin URL
                                        </>
                                    )}
                                </button>
                            </div>
                            <code className="mt-1.5 block overflow-x-auto font-mono text-xs text-forest-800 dark:text-forest-300">
                                {webhookUrl}
                            </code>
                        </div>
                    </div>

                    {/* KPI Cards + Send Test Form */}
                    <div className="space-y-4 lg:col-span-5">
                        <div className="grid grid-cols-2 gap-3">
                            <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs dark:border-stone-800 dark:bg-surface-dark">
                                <div className="text-xs font-medium text-stone-500 dark:text-stone-400">Terkirim</div>
                                <div className="mt-1 text-2xl font-bold tabular-nums text-forest-700 dark:text-forest-400">
                                    {stats.sent}
                                </div>
                            </div>
                            <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs dark:border-stone-800 dark:bg-surface-dark">
                                <div className="text-xs font-medium text-stone-500 dark:text-stone-400">
                                    Chat Masuk Bot
                                </div>
                                <div className="mt-1 text-2xl font-bold tabular-nums text-ink dark:text-white">
                                    {stats.inbound}
                                </div>
                            </div>
                            <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs dark:border-stone-800 dark:bg-surface-dark">
                                <div className="text-xs font-medium text-stone-500 dark:text-stone-400">Gagal</div>
                                <div className="mt-1 text-2xl font-bold tabular-nums text-rose-600 dark:text-rose-400">
                                    {stats.failed}
                                </div>
                            </div>
                            <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs dark:border-stone-800 dark:bg-surface-dark">
                                <div className="text-xs font-medium text-stone-500 dark:text-stone-400">Dilewati</div>
                                <div className="mt-1 text-2xl font-bold tabular-nums text-amber-700 dark:text-amber-400">
                                    {stats.skipped}
                                </div>
                            </div>
                        </div>

                        <form
                            onSubmit={handleSendTest}
                            className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs dark:border-stone-800 dark:bg-surface-dark"
                        >
                            <div className="flex items-center gap-2 border-b border-stone-100 pb-3 dark:border-stone-800">
                                <Send className="h-4 w-4 text-forest-700 dark:text-forest-400" />
                                <h2 className="text-sm font-bold text-ink dark:text-white">Uji Kirim Pesan WhatsApp</h2>
                            </div>
                            <div className="mt-3.5 space-y-3">
                                <div>
                                    <label htmlFor="wa_test_phone" className={labelClass}>
                                        Nomor WhatsApp Tujuan *
                                    </label>
                                    <WhatsappPhoneInput
                                        id="wa_test_phone"
                                        required
                                        placeholder="0812-3456-7890 atau 6281234567890"
                                        value={testForm.data.phone}
                                        onChange={(val) => {
                                            testForm.clearErrors('phone');
                                            testForm.setData('phone', val);
                                        }}
                                        className={inputClass}
                                        serverError={testForm.errors.phone}
                                    />
                                </div>
                                <div>
                                    <label htmlFor="wa_test_message" className={labelClass}>
                                        Isi Pesan *
                                    </label>
                                    <textarea
                                        id="wa_test_message"
                                        rows={3}
                                        required
                                        value={testForm.data.message}
                                        onChange={(e) => testForm.setData('message', e.target.value)}
                                        className={inputClass}
                                    />
                                    {testForm.errors.message && (
                                        <p className="mt-1 text-xs text-rose-600">{testForm.errors.message}</p>
                                    )}
                                </div>
                                <button
                                    type="submit"
                                    disabled={testForm.processing}
                                    className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-forest-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-forest-800 disabled:opacity-50 dark:bg-forest-600 dark:hover:bg-forest-500"
                                >
                                    <Send className="h-4 w-4" />
                                    {testForm.processing ? 'Mengirim...' : 'Kirim Pesan Uji Coba'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>

                {/* Bot Commands Reference */}
                <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs dark:border-stone-800 dark:bg-surface-dark">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-4 dark:border-stone-800">
                        <div className="flex items-center gap-2">
                            <Bot className="h-4 w-4 text-forest-700 dark:text-forest-400" />
                            <h2 className="text-sm font-bold text-ink dark:text-white">
                                Perintah Otomatis Bot WhatsApp &amp; Aturan Pengiriman
                            </h2>
                        </div>
                        <span className="text-xs text-stone-500 dark:text-stone-400">
                            Otomatis mengenali akun dari nomor WhatsApp terdaftar
                        </span>
                    </div>
                    <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {botCommands.map((item) => (
                            <div
                                key={item.cmd}
                                className="rounded-xl border border-stone-200/80 bg-paper p-3.5 dark:border-stone-800 dark:bg-ink-dark"
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <code className="rounded-md bg-forest-50 px-2 py-0.5 font-mono text-xs font-bold text-forest-800 dark:bg-forest-950/70 dark:text-forest-300">
                                        {item.cmd}
                                    </code>
                                    <span className="text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                                        {item.audience}
                                    </span>
                                </div>
                                <p className="mt-2 text-xs leading-relaxed text-stone-600 dark:text-stone-400">
                                    {item.desc}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Message Logs */}
                <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div
                            role="tablist"
                            aria-label="Filter log WhatsApp"
                            className="inline-flex flex-wrap gap-1 rounded-xl border border-stone-200 bg-white p-1 dark:border-stone-800 dark:bg-surface-dark"
                        >
                            {(
                                [
                                    { id: 'all', label: 'Semua' },
                                    { id: 'outbound', label: 'Keluar' },
                                    { id: 'inbound', label: 'Masuk (Bot)' },
                                    { id: 'failed', label: 'Gagal' },
                                ] as const
                            ).map((tab) => {
                                const active = logFilter === tab.id;
                                return (
                                    <button
                                        key={tab.id}
                                        type="button"
                                        role="tab"
                                        aria-selected={active}
                                        onClick={() => setLogFilter(tab.id)}
                                        className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                                            active
                                                ? 'bg-forest-700 text-white dark:bg-forest-600'
                                                : 'text-stone-600 hover:bg-paper-muted hover:text-ink dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-200'
                                        }`}
                                    >
                                        {tab.label}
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
                                placeholder="Cari nomor, nama, atau isi pesan..."
                                className="w-full rounded-xl border border-stone-200 bg-white py-2 pr-8 pl-9 text-xs text-ink placeholder:text-stone-400 focus:border-forest-600 focus:ring-2 focus:ring-forest-600/15 focus:outline-none dark:border-stone-800 dark:bg-surface-dark dark:text-stone-100"
                            />
                            {searchQuery && (
                                <button
                                    type="button"
                                    onClick={() => setSearchQuery('')}
                                    aria-label="Hapus pencarian log"
                                    className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-stone-400 hover:text-stone-600"
                                >
                                    <X className="h-3.5 w-3.5" />
                                </button>
                            )}
                        </div>
                    </div>

                    <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xs dark:border-stone-800 dark:bg-surface-dark">
                        {filteredLogs.length === 0 ? (
                            <div className="p-10 text-center text-sm text-stone-500 dark:text-stone-400">
                                Belum ada riwayat pesan WhatsApp yang cocok dengan filter ini.
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead className="bg-paper-muted/70 text-[11px] font-semibold uppercase tracking-wider text-stone-500 dark:bg-ink-dark/70 dark:text-stone-400">
                                        <tr>
                                            <th className="px-4 py-3.5">Arah &amp; Tujuan</th>
                                            <th className="px-4 py-3.5">Jenis</th>
                                            <th className="px-4 py-3.5">Isi Pesan</th>
                                            <th className="px-4 py-3.5">Status</th>
                                            <th className="px-4 py-3.5 whitespace-nowrap">Waktu</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                                        {filteredLogs.map((item) => {
                                            const badge = statusMeta[item.status] ?? statusMeta.queued;
                                            return (
                                                <tr
                                                    key={item.id}
                                                    className="align-top hover:bg-paper/70 dark:hover:bg-stone-800/30"
                                                >
                                                    <td className="px-4 py-3.5 whitespace-nowrap">
                                                        <div className="flex items-center gap-1.5 font-mono text-xs font-semibold text-ink dark:text-white">
                                                            {item.direction === 'inbound' ? (
                                                                <ArrowDownLeft className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
                                                            ) : (
                                                                <ArrowUpRight className="h-3.5 w-3.5 text-forest-700 dark:text-forest-400" />
                                                            )}
                                                            {item.phone}
                                                        </div>
                                                        {item.recipient_name && (
                                                            <div className="mt-0.5 text-[11px] text-stone-500 dark:text-stone-400">
                                                                {item.recipient_name}
                                                            </div>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-3.5 text-xs whitespace-nowrap text-stone-600 dark:text-stone-300">
                                                        {eventLabels[item.event_type] ?? item.event_type}
                                                    </td>
                                                    <td className="max-w-md px-4 py-3.5 text-xs">
                                                        <p className="line-clamp-3 whitespace-pre-line text-stone-700 dark:text-stone-300">
                                                            {item.message}
                                                        </p>
                                                        {item.error_message && (
                                                            <p className="mt-1 text-[11px] text-rose-600 dark:text-rose-400">
                                                                {item.error_message}
                                                            </p>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-3.5 whitespace-nowrap">
                                                        <span
                                                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badge.classes}`}
                                                        >
                                                            {badge.label}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-3.5 text-xs whitespace-nowrap text-stone-500 dark:text-stone-400">
                                                        {formatDateID(item.created_at)}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
