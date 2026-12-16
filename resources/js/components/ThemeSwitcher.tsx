import { Monitor, Moon, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';

export type ThemeMode = 'light' | 'dark' | 'system';

const STORAGE_KEY = 'tiara-theme';

function applyTheme(mode: ThemeMode) {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const isDark = mode === 'dark' || (mode === 'system' && prefersDark);
    document.documentElement.classList.toggle('dark', isDark);
}

interface ThemeSwitcherProps {
    compact?: boolean;
}

export default function ThemeSwitcher({ compact = false }: ThemeSwitcherProps) {
    const [theme, setTheme] = useState<ThemeMode>('system');

    useEffect(() => {
        try {
            const stored = localStorage.getItem(STORAGE_KEY);
            const initial: ThemeMode =
                stored === 'light' || stored === 'dark' || stored === 'system' ? stored : 'system';
            setTheme(initial);
            applyTheme(initial);
        } catch {
            // ignore storage errors
        }
    }, []);

    useEffect(() => {
        if (theme !== 'system') {
            return;
        }
        const media = window.matchMedia('(prefers-color-scheme: dark)');
        const onChange = () => applyTheme('system');
        media.addEventListener('change', onChange);
        return () => media.removeEventListener('change', onChange);
    }, [theme]);

    function handleSelect(mode: ThemeMode) {
        setTheme(mode);
        try {
            localStorage.setItem(STORAGE_KEY, mode);
        } catch {
            // ignore storage errors
        }
        applyTheme(mode);
    }

    const options: { value: ThemeMode; label: string; icon: typeof Sun }[] = [
        { value: 'light', label: 'Terang', icon: Sun },
        { value: 'dark', label: 'Gelap', icon: Moon },
        { value: 'system', label: 'Sistem', icon: Monitor },
    ];

    return (
        <div
            role="group"
            aria-label="Pilih tema tampilan"
            className={`grid grid-cols-3 gap-0.5 rounded-xl border border-stone-200 bg-paper-muted p-0.5 dark:border-stone-800 dark:bg-ink-dark ${
                compact ? 'w-fit' : ''
            }`}
        >
            {options.map(({ value, label, icon: Icon }) => {
                const active = theme === value;
                return (
                    <button
                        key={value}
                        type="button"
                        title={label}
                        aria-label={`Tema ${label}`}
                        aria-pressed={active}
                        onClick={() => handleSelect(value)}
                        className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg text-xs font-medium transition ${
                            compact ? 'p-1.5' : 'px-2 py-1.5'
                        } ${
                            active
                                ? 'bg-white text-ink shadow-xs dark:bg-surface-dark dark:text-stone-100'
                                : 'text-stone-500 hover:text-ink dark:text-stone-400 dark:hover:text-stone-200'
                        }`}
                    >
                        <Icon className="h-3.5 w-3.5" />
                        {!compact && <span>{label}</span>}
                    </button>
                );
            })}
        </div>
    );
}
