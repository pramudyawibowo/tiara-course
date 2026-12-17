import { Link } from '@inertiajs/react';
import { ArrowUpRight } from 'lucide-react';
import type { Components } from 'react-markdown';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface ChatMarkdownProps {
    content: string;
    allowAdminPaths?: boolean;
}

const publicPathPattern =
    /(^|[\s(])(\/(?:register\/status|register(?:\?program=\d+)?|placement-test|login))(?=$|[\s).,!?:;])/g;
const adminPathPattern =
    /(^|[\s(])(\/(?:admin(?:\/(?:registrations|invoices|programs|users|landing|whatsapp|ai))?|teacher|guide|dashboard|register\/status|register(?:\?program=\d+)?|placement-test|login))(?=$|[\s).,!?:;])/g;

// Protected tokens that should not be rewritten when auto-linking bare paths:
// fenced code blocks, inline code, and existing markdown links.
const protectedTokenPattern = /(```[\s\S]*?```|`[^`\n]+`|\[[^\]]+\]\([^)]+\))/g;

function normalizeMarkdown(raw: string, allowAdminPaths: boolean): string {
    const bulletNormalized = raw.replace(/^(\s*)•\s+/gm, '$1- ');
    const pathRegex = allowAdminPaths ? adminPathPattern : publicPathPattern;

    return bulletNormalized
        .split(protectedTokenPattern)
        .map((segment, idx) => {
            if (idx % 2 === 1) {
                return segment;
            }
            return segment.replace(pathRegex, '$1[$2]($2)');
        })
        .join('');
}

function isSafeExternalHref(href: string): boolean {
    const trimmed = href.trim().toLowerCase();
    return trimmed.startsWith('https://') || trimmed.startsWith('http://') || trimmed.startsWith('mailto:');
}

function isSafeInternalHref(href: string): boolean {
    return href.startsWith('/') && !href.startsWith('//');
}

const markdownComponents: Components = {
    h1: ({ children }) => (
        <h3 className="mt-2.5 mb-1.5 text-sm font-bold text-ink first:mt-0 dark:text-white">{children}</h3>
    ),
    h2: ({ children }) => (
        <h4 className="mt-2.5 mb-1.5 text-[13px] font-bold text-ink first:mt-0 dark:text-white">{children}</h4>
    ),
    h3: ({ children }) => (
        <h5 className="mt-2 mb-1 text-[13px] font-semibold text-ink first:mt-0 dark:text-white">{children}</h5>
    ),
    h4: ({ children }) => (
        <h6 className="mt-2 mb-1 text-xs font-semibold text-ink first:mt-0 dark:text-white">{children}</h6>
    ),
    p: ({ children }) => <p className="mb-2 leading-relaxed last:mb-0">{children}</p>,
    ul: ({ children }) => (
        <ul className="my-1.5 list-disc space-y-1 pl-4.5 marker:text-forest-600 dark:marker:text-forest-400">
            {children}
        </ul>
    ),
    ol: ({ children }) => (
        <ol className="my-1.5 list-decimal space-y-1 pl-5 marker:font-semibold marker:text-forest-700 dark:marker:text-forest-400">
            {children}
        </ol>
    ),
    li: ({ children }) => <li className="leading-relaxed [&>p]:mb-0.5 [&>p:last-child]:mb-0">{children}</li>,
    strong: ({ children }) => <strong className="font-semibold text-ink dark:text-white">{children}</strong>,
    em: ({ children }) => <em className="italic">{children}</em>,
    del: ({ children }) => <del className="line-through opacity-75">{children}</del>,
    blockquote: ({ children }) => (
        <blockquote className="my-2 rounded-r-lg border-l-2 border-forest-500/80 bg-paper py-1.5 pr-2.5 pl-3 text-stone-600 dark:border-forest-400/80 dark:bg-ink-dark/70 dark:text-stone-300">
            {children}
        </blockquote>
    ),
    hr: () => <hr className="my-2.5 border-stone-200 dark:border-stone-700" />,
    table: ({ children }) => (
        <div className="my-2 overflow-x-auto rounded-lg border border-stone-200 dark:border-stone-700">
            <table className="w-full border-collapse text-left text-xs">{children}</table>
        </div>
    ),
    thead: ({ children }) => (
        <thead className="bg-paper text-[11px] font-semibold text-ink dark:bg-ink-dark dark:text-stone-200">
            {children}
        </thead>
    ),
    tbody: ({ children }) => (
        <tbody className="divide-y divide-stone-200/80 dark:divide-stone-700/80">{children}</tbody>
    ),
    tr: ({ children }) => (
        <tr className="border-b border-stone-200/80 last:border-b-0 dark:border-stone-700/80">{children}</tr>
    ),
    th: ({ children }) => <th className="px-2.5 py-1.5 whitespace-nowrap font-semibold">{children}</th>,
    td: ({ children }) => <td className="px-2.5 py-1.5 align-top">{children}</td>,
    pre: ({ children }) => (
        <pre className="my-2 overflow-x-auto rounded-xl border border-stone-200 bg-paper p-2.5 font-mono text-[11px] leading-relaxed text-ink dark:border-stone-700 dark:bg-ink-dark dark:text-stone-200 [&_code]:bg-transparent [&_code]:p-0 [&_code]:text-inherit">
            {children}
        </pre>
    ),
    code: ({ children }) => (
        <code className="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[11px] text-forest-900 dark:bg-stone-800 dark:text-forest-200">
            {children}
        </code>
    ),
    a: ({ href, children }) => {
        if (!href) {
            return <span>{children}</span>;
        }
        if (isSafeInternalHref(href)) {
            return (
                <Link
                    href={href}
                    className="inline-flex items-center gap-0.5 rounded-md bg-forest-50 px-1.5 py-0.5 font-medium text-forest-800 underline decoration-forest-400/70 underline-offset-2 transition hover:bg-forest-100 dark:bg-forest-950/70 dark:text-forest-200 dark:hover:bg-forest-900/70"
                >
                    {children}
                    <ArrowUpRight className="h-3 w-3 shrink-0" />
                </Link>
            );
        }
        if (isSafeExternalHref(href)) {
            return (
                <a
                    href={href}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="inline-flex items-center gap-0.5 font-medium text-forest-700 underline decoration-forest-400/70 underline-offset-2 transition hover:text-forest-900 dark:text-forest-300 dark:hover:text-forest-100"
                >
                    {children}
                    <ArrowUpRight className="h-3 w-3 shrink-0" />
                </a>
            );
        }
        return <span>{children}</span>;
    },
};

export default function ChatMarkdown({ content, allowAdminPaths = false }: ChatMarkdownProps) {
    const normalized = normalizeMarkdown(content, allowAdminPaths);

    return (
        <div className="min-w-0 break-words">
            <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
                {normalized}
            </ReactMarkdown>
        </div>
    );
}
