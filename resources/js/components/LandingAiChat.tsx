import { Link } from '@inertiajs/react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Bot, Database, MessageCircle, RotateCcw, Send, ShieldCheck, X } from 'lucide-react';
import { Fragment, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';

interface LandingAiChatProps {
    whatsappHref: string;
    contactWhatsapp: string;
}

interface ChatMessageItem {
    id: string;
    role: 'user' | 'assistant';
    content: string;
    sources?: string[];
    blocked?: boolean;
    fallback?: boolean;
}

const STORAGE_KEY = 'tiara_ai_chat_v1';
const MAX_MESSAGE_LENGTH = 600;

const quickPrompts = [
    'Program bahasa Inggris apa saja yang tersedia dan berapa biayanya?',
    'Jadwal kelas apa saja yang masih tersedia kursinya?',
    'Bagaimana cara daftar dan aturan nomor WhatsApp?',
    'Saya belum tahu level saya, bagaimana ikut Placement Test?',
];

const welcomeMessage: ChatMessageItem = {
    id: 'welcome',
    role: 'assistant',
    content:
        'Halo! Saya Asisten Virtual Tiara Course. Saya terhubung langsung ke data program, jadwal kelas, FAQ, metode pembayaran, dan cek status pendaftaran Tiara Course.\n\nSilakan tanyakan apa saja seputar kursus bahasa Inggris kami atau pilih pertanyaan cepat di bawah.',
};

const safeInternalPathPattern = /(\/(?:register\/status|register(?:\?program=\d+)?|placement-test|login))\b/g;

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

        const pathParts = segment.split(safeInternalPathPattern);
        pathParts.forEach((part, partIdx) => {
            if (!part) return;
            if (part.startsWith('/') && safeInternalPathPattern.test(part)) {
                safeInternalPathPattern.lastIndex = 0;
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
                safeInternalPathPattern.lastIndex = 0;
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

function createSessionId(): string {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return `web-${crypto.randomUUID().slice(0, 12)}`;
    }
    return `web-${Date.now().toString(36)}`;
}

export default function LandingAiChat({ whatsappHref, contactWhatsapp }: LandingAiChatProps) {
    const [open, setOpen] = useState(false);
    const [sessionId, setSessionId] = useState<string>(() => createSessionId());
    const [messages, setMessages] = useState<ChatMessageItem[]>([welcomeMessage]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [errorText, setErrorText] = useState<string | null>(null);

    const endRef = useRef<HTMLDivElement | null>(null);
    const textareaRef = useRef<HTMLTextAreaElement | null>(null);

    useEffect(() => {
        try {
            const raw = window.sessionStorage.getItem(STORAGE_KEY);
            if (!raw) return;
            const parsed = JSON.parse(raw) as { sessionId?: string; messages?: ChatMessageItem[] };
            if (parsed.sessionId) {
                setSessionId(parsed.sessionId);
            }
            if (Array.isArray(parsed.messages) && parsed.messages.length > 0) {
                setMessages(parsed.messages.slice(-16));
            }
        } catch {
            // Ignore malformed browser storage.
        }
    }, []);

    useEffect(() => {
        try {
            window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ sessionId, messages: messages.slice(-16) }));
        } catch {
            // Ignore storage quota issues.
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

    async function sendMessage(rawText: string) {
        const text = rawText.trim();
        if (!text || loading) return;

        setErrorText(null);
        const userItem: ChatMessageItem = {
            id: `u-${Date.now()}`,
            role: 'user',
            content: text,
        };

        const historyPayload = messages
            .filter((m) => m.id !== 'welcome')
            .slice(-8)
            .map((m) => ({ role: m.role, content: m.content }));

        setMessages((prev) => [...prev, userItem]);
        setInput('');
        setLoading(true);

        try {
            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                },
                body: JSON.stringify({
                    session_id: sessionId,
                    message: text,
                    history: historyPayload,
                }),
            });

            const data = (await response.json().catch(() => ({}))) as {
                reply?: string;
                sources?: string[];
                blocked?: boolean;
                fallback?: boolean;
                error?: string;
                message?: string;
                session_id?: string;
            };

            if (response.status === 429) {
                setErrorText('Anda mengirim pesan terlalu cepat. Mohon tunggu sebentar sebelum bertanya kembali.');
                return;
            }

            if (!response.ok || !data.reply) {
                setErrorText(
                    data.error ||
                        data.message ||
                        'Asisten AI sedang sibuk. Silakan coba lagi atau hubungi Admin via WhatsApp.',
                );
                return;
            }

            if (data.session_id) {
                setSessionId(data.session_id);
            }

            setMessages((prev) => [
                ...prev,
                {
                    id: `a-${Date.now()}`,
                    role: 'assistant',
                    content: data.reply ?? '',
                    sources: Array.isArray(data.sources) ? data.sources : [],
                    blocked: Boolean(data.blocked),
                    fallback: Boolean(data.fallback),
                },
            ]);
        } catch {
            setErrorText('Koneksi terputus saat menghubungi Asisten AI. Periksa internet Anda dan coba lagi.');
        } finally {
            setLoading(false);
        }
    }

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        void sendMessage(input);
    }

    function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            void sendMessage(input);
        }
    }

    function handleReset() {
        const nextSession = createSessionId();
        setSessionId(nextSession);
        setMessages([welcomeMessage]);
        setErrorText(null);
        setInput('');
    }

    const showQuickPrompts = messages.length <= 1 && !loading;

    return (
        <div className="fixed right-4 bottom-4 z-50 sm:right-6 sm:bottom-6">
            <AnimatePresence mode="wait">
                {!open ? (
                    <motion.button
                        key="chat-launcher"
                        type="button"
                        onClick={() => setOpen(true)}
                        initial={{ opacity: 0, scale: 0.92, y: 12 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.92, y: 12 }}
                        transition={{ duration: 0.2 }}
                        className="group flex cursor-pointer items-center gap-3 rounded-full border border-forest-600/30 bg-forest-700 py-3 pr-5 pl-4 text-left text-white shadow-xl shadow-forest-950/25 transition hover:bg-forest-800 dark:border-forest-500/40 dark:bg-forest-600 dark:hover:bg-forest-500"
                        aria-label="Buka Live Chat Asisten AI Tiara Course"
                    >
                        <span className="relative flex h-9 w-9 items-center justify-center rounded-full bg-white/15">
                            <Bot className="h-5 w-5" />
                            <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-forest-700 bg-emerald-400 dark:border-forest-600" />
                        </span>
                        <span className="flex flex-col">
                            <span className="text-sm font-semibold leading-tight">Tanya Asisten Tiara</span>
                            <span className="text-[11px] text-forest-100/90">Live Chat AI • Info Kursus</span>
                        </span>
                    </motion.button>
                ) : (
                    <motion.section
                        key="chat-panel"
                        aria-label="Live Chat Asisten AI Tiara Course"
                        initial={{ opacity: 0, y: 18, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 18, scale: 0.97 }}
                        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                        className="flex h-[min(78vh,600px)] w-[min(calc(100vw-2rem),400px)] flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xl shadow-stone-950/20 dark:border-stone-800 dark:bg-surface-dark"
                    >
                        <header className="flex items-center justify-between gap-3 border-b border-stone-200 bg-forest-700 px-4 py-3.5 text-white dark:border-stone-800 dark:bg-forest-800">
                            <div className="flex min-w-0 items-center gap-2.5">
                                <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15">
                                    <Bot className="h-5 w-5" />
                                    <span className="absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full border-2 border-forest-700 bg-emerald-400 dark:border-forest-800" />
                                </div>
                                <div className="min-w-0">
                                    <h2 className="truncate text-sm font-semibold">Asisten Tiara Course</h2>
                                    <p className="flex items-center gap-1 truncate text-[11px] text-forest-100/90">
                                        <ShieldCheck className="h-3 w-3 shrink-0" />
                                        Info Resmi & Terkini • Aman & Terjaga
                                    </p>
                                </div>
                            </div>
                            <div className="flex shrink-0 items-center gap-1">
                                <button
                                    type="button"
                                    onClick={handleReset}
                                    title="Mulai percakapan baru"
                                    className="cursor-pointer rounded-lg p-1.5 text-forest-100 transition hover:bg-white/15 hover:text-white"
                                >
                                    <RotateCcw className="h-4 w-4" />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setOpen(false)}
                                    title="Tutup chat"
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
                                            className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-[13px] ${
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

                                        {!isUser && msg.sources && msg.sources.length > 0 && (
                                            <div className="mt-1.5 flex flex-wrap items-center gap-1">
                                                <span className="inline-flex items-center gap-1 text-[10px] font-medium text-stone-500 dark:text-stone-400">
                                                    <Database className="h-2.5 w-2.5 text-forest-600 dark:text-forest-400" />
                                                    Sumber:
                                                </span>
                                                {msg.sources.map((src) => (
                                                    <span
                                                        key={`${msg.id}-${src}`}
                                                        className="rounded-full border border-forest-200 bg-forest-50/80 px-2 py-0.5 text-[10px] font-medium text-forest-800 dark:border-forest-800/80 dark:bg-forest-950/60 dark:text-forest-300"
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
                                        Pertanyaan populer:
                                    </p>
                                    <div className="flex flex-col gap-1.5">
                                        {quickPrompts.map((prompt) => (
                                            <button
                                                key={prompt}
                                                type="button"
                                                onClick={() => void sendMessage(prompt)}
                                                className="cursor-pointer rounded-xl border border-stone-200 bg-white px-3 py-2 text-left text-xs text-stone-700 transition hover:border-forest-500/60 hover:bg-forest-50/50 hover:text-forest-900 dark:border-stone-800 dark:bg-surface-dark dark:text-stone-300 dark:hover:border-forest-600/60 dark:hover:bg-forest-950/40 dark:hover:text-forest-200"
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
                                        <span>Mengecek data Tiara Course…</span>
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
                            <div className="mb-2 flex items-center justify-between gap-2 text-[11px] text-stone-500 dark:text-stone-400">
                                <span>Butuh bantuan admin langsung?</span>
                                <a
                                    href={whatsappHref}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 font-semibold text-forest-700 hover:underline dark:text-forest-400"
                                >
                                    <MessageCircle className="h-3 w-3" />
                                    WhatsApp {contactWhatsapp}
                                </a>
                            </div>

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
                                        placeholder="Tulis pertanyaan tentang program, biaya, atau jadwal..."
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
                                    aria-label="Kirim pesan"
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
