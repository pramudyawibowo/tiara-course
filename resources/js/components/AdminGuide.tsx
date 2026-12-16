import { AnimatePresence, motion } from 'framer-motion';
import { BookOpen, ChevronDown, Info } from 'lucide-react';
import { useEffect, useState } from 'react';

export interface GuideStep {
    title: string;
    detail: string;
}

interface AdminGuideProps {
    storageKey: string;
    title: string;
    summary: string;
    steps: GuideStep[];
    tips?: string[];
}

export default function AdminGuide({ storageKey, title, summary, steps, tips }: AdminGuideProps) {
    const key = `tiara-admin-guide:${storageKey}`;
    const [expanded, setExpanded] = useState(true);

    useEffect(() => {
        try {
            const saved = localStorage.getItem(key);
            if (saved === 'collapsed') {
                setExpanded(false);
            }
        } catch {
            // ignore storage errors
        }
    }, [key]);

    function toggle() {
        const next = !expanded;
        setExpanded(next);
        try {
            localStorage.setItem(key, next ? 'expanded' : 'collapsed');
        } catch {
            // ignore storage errors
        }
    }

    return (
        <section className="overflow-hidden rounded-2xl border border-stone-200/90 bg-paper-muted/70 dark:border-stone-800 dark:bg-surface-dark/90">
            <button
                type="button"
                onClick={toggle}
                aria-expanded={expanded}
                className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-3.5 text-left transition-colors hover:bg-paper-muted dark:hover:bg-stone-800/40"
            >
                <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-forest-700/10 text-forest-700 dark:bg-forest-400/15 dark:text-forest-300">
                        <BookOpen className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                        <div className="text-sm font-semibold text-ink dark:text-stone-100">{title}</div>
                        <p className="truncate text-xs text-stone-600 dark:text-stone-400">{summary}</p>
                    </div>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs font-medium text-stone-600 dark:border-stone-700 dark:bg-ink-dark dark:text-stone-300">
                    <span>{expanded ? 'Sembunyikan' : 'Cara Pakai'}</span>
                    <ChevronDown className={`h-3.5 w-3.5 transition-transform ${expanded ? 'rotate-180' : ''}`} />
                </span>
            </button>

            <AnimatePresence initial={false}>
                {expanded && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.18, ease: 'easeOut' }}
                        className="overflow-hidden"
                    >
                        <div className="border-t border-stone-200/80 px-5 pt-4 pb-5 dark:border-stone-800">
                            <ol className="grid gap-3 md:grid-cols-3">
                                {steps.map((step, index) => (
                                    <li
                                        key={step.title}
                                        className="rounded-xl border border-stone-200/80 bg-white p-3.5 dark:border-stone-800 dark:bg-ink-dark/70"
                                    >
                                        <div className="flex items-center gap-2">
                                            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-forest-700 text-[11px] font-semibold tabular-nums text-white dark:bg-forest-600">
                                                {index + 1}
                                            </span>
                                            <span className="text-xs font-semibold text-ink dark:text-stone-100">
                                                {step.title}
                                            </span>
                                        </div>
                                        <p className="mt-1.5 text-xs leading-relaxed text-stone-600 dark:text-stone-400">
                                            {step.detail}
                                        </p>
                                    </li>
                                ))}
                            </ol>

                            {tips && tips.length > 0 && (
                                <div className="mt-3.5 flex items-start gap-2.5 rounded-xl border border-stone-200/70 bg-white/75 px-3.5 py-2.5 text-xs text-stone-600 dark:border-stone-800 dark:bg-ink-dark/50 dark:text-stone-400">
                                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-terracotta-600 dark:text-terracotta-200" />
                                    <ul className="space-y-1">
                                        {tips.map((tip) => (
                                            <li key={tip}>{tip}</li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </section>
    );
}
