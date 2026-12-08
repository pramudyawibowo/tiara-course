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
        const stored = localStorage.getItem(STORAGE_KEY);
        const initial: ThemeMode = stored === 'light' || stored === 'dark' || stored === 'system' ? stored : 'system';
        setTheme(initial);
        applyTheme(initial);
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
        localStorage.setItem(STORAGE_KEY, mode);
        applyTheme(mode);
    }

    const options: { value: ThemeMode; label: string; icon: typeof Sun }[] = [
        { value: 'light', label: 'Light', icon: Sun },
        { value: 'dark', label: 'Dark', icon: Moon },
        { value: 'system', label: 'System', icon: Monitor },
    ];

    return (
        <div
            role="group"
            aria-label="Pilih tema tampilan"
            className={`grid grid-cols-3 gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-800/70 ${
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
                        onClick={() => handleSelect(value)}
                        className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg text-xs font-medium transition ${
                            compact ? 'p-1.5' : 'px-2 py-1.5'
                        } ${
                            active
                                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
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
