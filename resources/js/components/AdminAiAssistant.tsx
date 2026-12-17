import { Link, router } from '@inertiajs/react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Bot, CheckCircle2, RotateCcw, Send, Sparkles, X } from 'lucide-react';
import { Fragment, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';

interface AdminChatMessage {
    id: string;
    role: 'user' | 'assistant';
    content: string;
    actions?: string[];
    sources?: string[];
    mutated?: boolean;
}

const STORAGE_KEY = 'tiara_admin_ai_copilot_v1';
const MAX_MESSAGE_LENGTH = 600;

const quickAdminPrompts = [
    'Berikan ringkasan pendaftaran, tagihan, dan kelas hari ini',
    'Tampilkan pendaftaran yang masih menunggu persetujuan',
    'Tampilkan tagihan yang menunggu verifikasi pembayaran',
    'Lihat daftar semua program beserta biaya dan kuota kelasnya',
];

const welcomeMessage: AdminChatMessage = {
    id: 'admin-welcome',
    role: 'assistant',
    content:
        'Halo Admin! Saya siap membantu memantau dan mengontrol panel Tiara Course langsung dari chat ini.\n\nAnda dapat meminta saya untuk:\n- Melihat ringkasan pendaftaran, tagihan, program, dan pengguna\n- Menyetujui atau menolak pendaftaran (berdasarkan kode TC-...)\n- Memverifikasi, menolak, atau menerbitkan tagihan baru\n- Mengubah biaya/status program, menambah FAQ, mengubah kontak halaman utama, atau mengirim pesan WhatsApp',
};

const safeAdminPathPattern =
    /(\/(?:admin(?:\/(?:registrations|invoices|programs|users|landing|whatsapp|ai))?|teacher|guide|dashboard))\b/g;

function readXsrfCookie(): string {
    if (typeof document === 'undefined') return '';
    const match = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]+)/);
    return match ? decodeURIComponent(match[1]) : '';
}

function createSessionId(): string {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return `admin-copilot-${crypto.randomUUID().slice(0, 10)}`;
    }
    return `admin-copilot-${Date.now().toString(36)}`;
}

function renderInlineFormatting(text: string, keyPrefix: string): ReactNode[] {
    const boldParts = text.split(/(\*\*[^*]+\*\*)/g);
    const nodes: ReactNode[] = [];

    boldParts.forEach((segment, segIdx) => {
        if (segment.startsWith('**') && segment.endsWith('**') && segment.length > 4) {
            nodes.push(
                <strong key={`${keyPrefix}-b-${segIdx}`} className="font-semibold text-ink dark:text-white">
                    {segment.slice(2, -2)}
                </strong>,
            );
            return;
        }

        const pathParts = segment.split(safeAdminPathPattern);
        pathParts.forEach((part, partIdx) => {
            if (!part) return;
            if (part.startsWith('/') && safeAdminPathPattern.test(part)) {
                safeAdminPathPattern.lastIndex = 0;
                nodes.push(
                    <Link
                        key={`${keyPrefix}-l-${segIdx}-${partIdx}`}
                        href={part}
                        className="inline-flex items-center gap-0.5 rounded-md bg-forest-50 px-1.5 py-0.5 font-medium text-forest-800 underline decoration-forest-400/70 underline-offset-2 transition hover:bg-forest-100 dark:bg-forest-950/70 dark:text-forest-200 dark:hover:bg-forest-900/70"
                    >
                        {part}
                        <ArrowUpRight className="h-3 w-3" />
                    </Link>,
                );
            } else {
                safeAdminPathPattern.lastIndex = 0;
                nodes.push(<Fragment key={`${keyPrefix}-t-${segIdx}-${partIdx}`}>{part}</Fragment>);
            }
        });
    });

    return nodes;
}

function renderSafeMessage(text: string): ReactNode {
    const lines = text.split('\n');
    return (
        <div className="space-y-1.5">
            {lines.map((rawLine, idx) => {
                const line = rawLine.trim();
                if (!line) {
                    return <div key={`sp-${idx}`} className="h-1" />;
                }
                const bulletMatch = line.match(/^(?:[-•*]|\d+\.)\s+(.+)$/);
                if (bulletMatch) {
                    return (
                        <div key={`li-${idx}`} className="flex items-start gap-2">
                            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-forest-600 dark:bg-forest-400" />
                            <span className="min-w-0 flex-1">
                                {renderInlineFormatting(bulletMatch[1], `li-${idx}`)}
                            </span>
                        </div>
                    );
                }
                return (
                    <p key={`p-${idx}`} className="leading-relaxed">
                        {renderInlineFormatting(line, `p-${idx}`)}
                    </p>
                );
            })}
        </div>
    );
}

export default function AdminAiAssistant() {
    const [open, setOpen] = useState(false);
    const [sessionId, setSessionId] = useState<string>(() => createSessionId());
    const [messages, setMessages] = useState<AdminChatMessage[]>([welcomeMessage]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [errorText, setErrorText] = useState<string | null>(null);

    const endRef = useRef<HTMLDivElement | null>(null);
    const textareaRef = useRef<HTMLTextAreaElement | null>(null);

    useEffect(() => {
        try {
            const raw = window.sessionStorage.getItem(STORAGE_KEY);
            if (!raw) return;
            const parsed = JSON.parse(raw) as { sessionId?: string; messages?: AdminChatMessage[] };
            if (parsed.sessionId) setSessionId(parsed.sessionId);
            if (Array.isArray(parsed.messages) && parsed.messages.length > 0) {
                setMessages(parsed.messages.slice(-20));
            }
        } catch {
            // Ignore malformed storage.
        }
    }, []);

    useEffect(() => {
        try {
            window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ sessionId, messages: messages.slice(-20) }));
        } catch {
            // Ignore storage errors.
        }
    }, [sessionId, messages]);

    useEffect(() => {
        if (open) {
            endRef.current?.scrollIntoView({ behavior: 'smooth' });
            const timer = window.setTimeout(() => {
                textareaRef.current?.focus();
            }, 180);
            return () => window.clearTimeout(timer);
        }
        return undefined;
    }, [open, messages, loading]);

    async function sendCommand(rawText: string) {
        const text = rawText.trim();
        if (!text || loading) return;

        setErrorText(null);
        const userItem: AdminChatMessage = {
            id: `au-${Date.now()}`,
            role: 'user',
            content: text,
        };

        const historyPayload = messages
            .filter((m) => m.id !== 'admin-welcome')
            .slice(-8)
            .map((m) => ({ role: m.role, content: m.content }));

        setMessages((prev) => [...prev, userItem]);
        setInput('');
        setLoading(true);

        try {
            const xsrf = readXsrfCookie();
            const response = await fetch('/admin/ai/chat', {
                method: 'POST',
                credentials: 'same-origin',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    ...(xsrf ? { 'X-XSRF-TOKEN': xsrf } : {}),
                },
                body: JSON.stringify({
                    session_id: sessionId,
                    message: text,
                    history: historyPayload,
                }),
            });

            const data = (await response.json().catch(() => ({}))) as {
                reply?: string;
                actions_performed?: string[];
                sources?: string[];
                mutated?: boolean;
                error?: string;
                message?: string;
                session_id?: string;
            };

            if (response.status === 429) {
                setErrorText('Permintaan terlalu cepat. Tunggu sebentar lalu coba lagi.');
                return;
            }
            if (response.status === 419) {
                setErrorText('Sesi halaman diperbarui. Silakan muat ulang halaman lalu coba kembali.');
                return;
            }
            if (!response.ok || !data.reply) {
                setErrorText(data.error || data.message || 'Gagal memproses instruksi. Silakan coba lagi.');
                return;
            }

            if (data.session_id) {
                setSessionId(data.session_id);
            }

            setMessages((prev) => [
                ...prev,
                {
                    id: `aa-${Date.now()}`,
                    role: 'assistant',
                    content: data.reply ?? '',
                    actions: Array.isArray(data.actions_performed) ? data.actions_performed : [],
                    sources: Array.isArray(data.sources) ? data.sources : [],
                    mutated: Boolean(data.mutated),
                },
            ]);

            if (data.mutated) {
                router.reload({ preserveUrl: true });
            }
        } catch {
            setErrorText('Koneksi terputus saat menghubungi Asisten Admin AI.');
        } finally {
            setLoading(false);
        }
    }

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        void sendCommand(input);
    }

    function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            void sendCommand(input);
        }
    }

    function handleReset() {
        setSessionId(createSessionId());
        setMessages([welcomeMessage]);
        setErrorText(null);
        setInput('');
    }

    const showQuickPrompts = messages.length <= 1 && !loading;

    return (
        <div className="fixed right-4 bottom-4 z-50 sm:right-6 sm:bottom-6 print:hidden">
            <AnimatePresence mode="wait">
                {!open ? (
                    <motion.button
                        key="admin-ai-launcher"
                        type="button"
                        onClick={() => setOpen(true)}
                        initial={{ opacity: 0, scale: 0.92, y: 12 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.92, y: 12 }}
                        transition={{ duration: 0.2 }}
                        className="group flex cursor-pointer items-center gap-3 rounded-full border border-forest-600/40 bg-forest-700 py-2.5 pr-4.5 pl-3.5 text-left text-white shadow-xl shadow-forest-950/25 transition hover:bg-forest-800 dark:border-forest-500/40 dark:bg-forest-600 dark:hover:bg-forest-500"
                        aria-label="Buka Asisten Kontrol Admin AI"
                    >
                        <span className="relative flex h-9 w-9 items-center justify-center rounded-full bg-white/15">
                            <Sparkles className="h-4.5 w-4.5" />
                            <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-forest-700 bg-emerald-400 dark:border-forest-600" />
                        </span>
                        <span className="flex flex-col">
                            <span className="text-sm font-semibold leading-tight">Asisten Admin AI</span>
                            <span className="text-[11px] text-forest-100/90">Pantau & Kontrol Panel</span>
                        </span>
                    </motion.button>
                ) : (
                    <motion.section
                        key="admin-ai-panel"
                        aria-label="Asisten Kontrol Admin AI"
                        initial={{ opacity: 0, y: 18, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 18, scale: 0.97 }}
                        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                        className="flex h-[min(80vh,620px)] w-[min(calc(100vw-2rem),420px)] flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xl shadow-stone-950/25 dark:border-stone-800 dark:bg-surface-dark"
                    >
                        <header className="flex items-center justify-between gap-3 border-b border-stone-200 bg-forest-700 px-4 py-3.5 text-white dark:border-stone-800 dark:bg-forest-800">
                            <div className="flex min-w-0 items-center gap-2.5">
                                <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15">
                                    <Bot className="h-5 w-5" />
                                    <span className="absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full border-2 border-forest-700 bg-emerald-400 dark:border-forest-800" />
                                </div>
                                <div className="min-w-0">
                                    <h2 className="truncate text-sm font-semibold">Asisten Kontrol Admin</h2>
                                    <p className="truncate text-[11px] text-forest-100/90">
                                        Bantu cek data & jalankan aksi admin
                                    </p>
                                </div>
                            </div>
                            <div className="flex shrink-0 items-center gap-1">
                                <button
                                    type="button"
                                    onClick={handleReset}
                                    title="Mulai obrolan baru"
                                    className="cursor-pointer rounded-lg p-1.5 text-forest-100 transition hover:bg-white/15 hover:text-white"
                                >
                                    <RotateCcw className="h-4 w-4" />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setOpen(false)}
                                    title="Tutup panel asisten"
                                    className="cursor-pointer rounded-lg p-1.5 text-forest-100 transition hover:bg-white/15 hover:text-white"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>
                        </header>

                        <div className="flex-1 space-y-3.5 overflow-y-auto bg-paper px-4 py-4 dark:bg-ink-dark">
                            {messages.map((msg) => {
                                const isUser = msg.role === 'user';
                                return (
                                    <div
                                        key={msg.id}
                                        className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                                    >
                                        <div
                                            className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-[13px] ${
                                                isUser
                                                    ? 'rounded-br-sm bg-forest-700 text-white dark:bg-forest-600'
                                                    : 'rounded-bl-sm border border-stone-200 bg-white text-stone-700 shadow-2xs dark:border-stone-800 dark:bg-surface-dark dark:text-stone-200'
                                            }`}
                                        >
                                            {isUser ? (
                                                <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                                            ) : (
                                                renderSafeMessage(msg.content)
                                            )}
                                        </div>

                                        {!isUser && msg.actions && msg.actions.length > 0 && (
                                            <div className="mt-1.5 w-[90%] space-y-1 rounded-xl border border-forest-200 bg-forest-50/90 px-3 py-2 text-[11px] text-forest-900 dark:border-forest-800/80 dark:bg-forest-950/60 dark:text-forest-200">
                                                <div className="flex items-center gap-1 font-semibold">
                                                    <CheckCircle2 className="h-3.5 w-3.5 text-forest-700 dark:text-forest-400" />
                                                    Perubahan berhasil diterapkan:
                                                </div>
                                                {msg.actions.map((act, i) => (
                                                    <div key={`${msg.id}-act-${i}`} className="pl-4.5">
                                                        • {act}
                                                    </div>
                                                ))}
                                            </div>
                                        )}

                                        {!isUser && msg.sources && msg.sources.length > 0 && !msg.mutated && (
                                            <div className="mt-1.5 flex flex-wrap items-center gap-1">
                                                {msg.sources.map((src) => (
                                                    <span
                                                        key={`${msg.id}-${src}`}
                                                        className="rounded-full border border-stone-200 bg-white px-2 py-0.5 text-[10px] font-medium text-stone-600 dark:border-stone-700 dark:bg-surface-dark dark:text-stone-300"
                                                    >
                                                        {src}
                                                    </span>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}

                            {showQuickPrompts && (
                                <div className="space-y-1.5 pt-1">
                                    <p className="text-[11px] font-semibold text-stone-500 dark:text-stone-400">
                                        Perintah cepat Admin:
                                    </p>
                                    <div className="flex flex-col gap-1.5">
                                        {quickAdminPrompts.map((prompt) => (
                                            <button
                                                key={prompt}
                                                type="button"
                                                onClick={() => void sendCommand(prompt)}
                                                className="cursor-pointer rounded-xl border border-stone-200 bg-white px-3 py-2 text-left text-xs text-stone-700 transition hover:border-forest-500/60 hover:bg-forest-50/50 hover:text-forest-900 dark:border-stone-800 dark:bg-surface-dark dark:text-stone-300 dark:hover:border-forest-500/60 dark:hover:bg-forest-950/50 dark:hover:text-forest-200"
                                            >
                                                {prompt}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {loading && (
                                <div className="flex items-start">
                                    <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-sm border border-stone-200 bg-white px-3.5 py-2.5 text-xs text-stone-500 shadow-2xs dark:border-stone-800 dark:bg-surface-dark dark:text-stone-400">
                                        <span className="flex gap-1">
                                            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-forest-600 [animation-delay:-0.2s]" />
                                            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-forest-600 [animation-delay:-0.1s]" />
                                            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-forest-600" />
                                        </span>
                                        <span>Memproses perintah Admin…</span>
                                    </div>
                                </div>
                            )}

                            {errorText && (
                                <div
                                    role="alert"
                                    className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/50 dark:text-rose-200"
                                >
                                    {errorText}
                                </div>
                            )}

                            <div ref={endRef} />
                        </div>

                        <div className="border-t border-stone-200 bg-white px-3.5 pt-2.5 pb-3 dark:border-stone-800 dark:bg-surface-dark">
                            <form onSubmit={handleSubmit} className="flex items-end gap-2">
                                <div className="relative flex-1">
                                    <textarea
                                        ref={textareaRef}
                                        rows={1}
                                        maxLength={MAX_MESSAGE_LENGTH}
                                        value={input}
                                        onChange={(e) => setInput(e.target.value)}
                                        onKeyDown={handleKeyDown}
                                        disabled={loading}
                                        placeholder="Tulis perintah, mis. Setujui pendaftaran TC-2026-..."
                                        className="max-h-24 min-h-[40px] w-full resize-none rounded-xl border border-stone-300 bg-paper px-3 py-2.5 text-sm text-ink placeholder:text-stone-400 focus:border-forest-600 focus:bg-white focus:ring-2 focus:ring-forest-600/15 focus:outline-none disabled:opacity-60 dark:border-stone-700 dark:bg-ink-dark dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:border-forest-400 dark:focus:bg-ink-dark"
                                    />
                                    {input.length >= 450 && (
                                        <span className="absolute right-2.5 bottom-1.5 text-[10px] text-stone-400">
                                            {input.length}/{MAX_MESSAGE_LENGTH}
                                        </span>
                                    )}
                                </div>
                                <button
                                    type="submit"
                                    disabled={loading || !input.trim()}
                                    aria-label="Kirim perintah admin"
                                    className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-forest-700 text-white transition hover:bg-forest-800 disabled:cursor-not-allowed disabled:opacity-45 dark:bg-forest-600 dark:hover:bg-forest-500"
                                >
                                    <Send className="h-4 w-4" />
                                </button>
                            </form>
                        </div>
                    </motion.section>
                )}
            </AnimatePresence>
        </div>
    );
}
