import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, X } from 'lucide-react';
import { useEffect } from 'react';

interface ConfirmModalProps {
    open: boolean;
    title: string;
    description: string;
    confirmLabel?: string;
    processingLabel?: string;
    cancelLabel?: string;
    variant?: 'danger' | 'primary';
    processing?: boolean;
    onConfirm: () => void;
    onCancel: () => void;
}

export default function ConfirmModal({
    open,
    title,
    description,
    confirmLabel = 'Ya, Lanjutkan',
    processingLabel = 'Memproses...',
    cancelLabel = 'Batal',
    variant = 'danger',
    processing = false,
    onConfirm,
    onCancel,
}: ConfirmModalProps) {
    useEffect(() => {
        if (!open) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && !processing) {
                onCancel();
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [open, processing, onCancel]);

    const isDanger = variant === 'danger';

    return (
        <AnimatePresence>
            {open && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="confirm-modal-title"
                    className="fixed inset-0 z-50 flex items-center justify-center p-4"
                >
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.15 }}
                        onClick={() => {
                            if (!processing) onCancel();
                        }}
                        className="fixed inset-0 bg-stone-950/50 backdrop-blur-[2px]"
                    />

                    <motion.div
                        initial={{ opacity: 0, scale: 0.96, y: 6 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.96, y: 6 }}
                        transition={{ duration: 0.16, ease: 'easeOut' }}
                        className="relative z-10 w-full max-w-md rounded-2xl border border-stone-200 bg-white p-6 shadow-2xl dark:border-stone-800 dark:bg-surface-dark"
                    >
                        <button
                            type="button"
                            disabled={processing}
                            onClick={onCancel}
                            aria-label="Tutup dialog"
                            className="absolute top-4 right-4 cursor-pointer rounded-lg p-1.5 text-stone-400 transition hover:bg-stone-100 hover:text-stone-600 disabled:opacity-50 dark:hover:bg-stone-800 dark:hover:text-stone-200"
                        >
                            <X className="h-4 w-4" />
                        </button>

                        <div className="flex items-start gap-4">
                            <div
                                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                                    isDanger
                                        ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400'
                                        : 'bg-forest-50 text-forest-700 dark:bg-forest-950/70 dark:text-forest-300'
                                }`}
                            >
                                {isDanger ? (
                                    <AlertTriangle className="h-5 w-5" />
                                ) : (
                                    <CheckCircle2 className="h-5 w-5" />
                                )}
                            </div>
                            <div className="pr-5">
                                <h3
                                    id="confirm-modal-title"
                                    className="text-base font-semibold text-ink dark:text-stone-100"
                                >
                                    {title}
                                </h3>
                                <p className="mt-1.5 text-sm leading-relaxed text-stone-600 dark:text-stone-400">
                                    {description}
                                </p>
                            </div>
                        </div>

                        <div className="mt-6 flex items-center justify-end gap-2.5">
                            <button
                                type="button"
                                disabled={processing}
                                onClick={onCancel}
                                className="cursor-pointer rounded-xl border border-stone-200 bg-white px-4 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-50 disabled:opacity-50 dark:border-stone-700 dark:bg-ink-dark dark:text-stone-200 dark:hover:bg-stone-800"
                            >
                                {cancelLabel}
                            </button>
                            <button
                                type="button"
                                disabled={processing}
                                onClick={onConfirm}
                                className={`cursor-pointer rounded-xl px-4 py-2 text-sm font-semibold text-white transition disabled:opacity-50 ${
                                    isDanger
                                        ? 'bg-rose-600 hover:bg-rose-700'
                                        : 'bg-forest-700 hover:bg-forest-800 dark:bg-forest-600 dark:hover:bg-forest-500'
                                }`}
                            >
                                {processing ? processingLabel : confirmLabel}
                            </button>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
