import { Calendar, Clock, RotateCcw } from 'lucide-react';
import { useMemo } from 'react';

const DAYS = [
    { key: 'Senin', short: 'Sen' },
    { key: 'Selasa', short: 'Sel' },
    { key: 'Rabu', short: 'Rab' },
    { key: 'Kamis', short: 'Kam' },
    { key: 'Jumat', short: 'Jum' },
    { key: 'Sabtu', short: 'Sab' },
    { key: 'Minggu', short: 'Min' },
] as const;

type DayKey = (typeof DAYS)[number]['key'];

const HOURS = Array.from({ length: 15 }, (_, idx) => idx + 7); // 07:00 .. 21:00

function padHour(hour: number): string {
    return `${String(hour).padStart(2, '0')}:00`;
}

function joinIndonesian(items: string[]): string {
    if (items.length === 0) return '';
    if (items.length === 1) return items[0];
    if (items.length === 2) return `${items[0]} & ${items[1]}`;
    return `${items.slice(0, -1).join(', ')} & ${items[items.length - 1]}`;
}

function formatHourRanges(hours: number[], compact = false): string {
    if (hours.length === 0) return '';
    const sorted = [...hours].sort((a, b) => a - b);
    const ranges: Array<[number, number]> = [];

    for (const h of sorted) {
        const last = ranges[ranges.length - 1];
        if (last && last[1] === h) {
            last[1] = h + 1;
        } else {
            ranges.push([h, h + 1]);
        }
    }

    const sep = compact ? '-' : ' - ';
    return ranges.map(([start, end]) => `${padHour(start)}${sep}${padHour(end)}`).join(' & ');
}

function formatSchedule(selection: Record<DayKey, number[]>): {
    scheduleDays: string;
    scheduleTime: string;
    totalSlots: number;
} {
    const activeDays = DAYS.filter((d) => selection[d.key].length > 0);
    if (activeDays.length === 0) {
        return { scheduleDays: '', scheduleTime: '', totalSlots: 0 };
    }

    const totalSlots = activeDays.reduce((sum, d) => sum + selection[d.key].length, 0);
    const scheduleDays = joinIndonesian(activeDays.map((d) => d.key));

    const signatures = new Set(activeDays.map((d) => [...selection[d.key]].sort((a, b) => a - b).join(',')));
    if (signatures.size === 1) {
        const firstHours = selection[activeDays[0].key];
        return {
            scheduleDays,
            scheduleTime: `${formatHourRanges(firstHours)} WIB`,
            totalSlots,
        };
    }

    const perDay = activeDays.map((d) => `${d.short} ${formatHourRanges(selection[d.key], true)}`).join(', ');
    return {
        scheduleDays,
        scheduleTime: `${perDay} WIB`,
        totalSlots,
    };
}

function emptySelection(): Record<DayKey, number[]> {
    return {
        Senin: [],
        Selasa: [],
        Rabu: [],
        Kamis: [],
        Jumat: [],
        Sabtu: [],
        Minggu: [],
    };
}

function extractRangeHours(segment: string): { hours: number[]; approximate: boolean } {
    const hours = new Set<number>();
    let approximate = false;

    const rangeRegex = /(\d{1,2})[:.](\d{2})\s*[-–]\s*(\d{1,2})[:.](\d{2})/g;
    let match: RegExpExecArray | null;
    while ((match = rangeRegex.exec(segment)) !== null) {
        const startH = Number(match[1]);
        const startM = Number(match[2]);
        const endH = Number(match[3]);
        const endM = Number(match[4]);
        if (startM !== 0 || endM !== 0) approximate = true;

        const effectiveEnd = endM > 0 ? endH + 1 : endH;
        for (let h = startH; h < effectiveEnd; h++) {
            if (h >= 7 && h <= 21) {
                hours.add(h);
            }
        }
    }

    return { hours: [...hours].sort((a, b) => a - b), approximate };
}

function parseSchedule(
    scheduleDays: string,
    scheduleTime: string,
): { selection: Record<DayKey, number[]>; approximate: boolean; unparsed: boolean } {
    const selection = emptySelection();
    if (!scheduleDays.trim() && !scheduleTime.trim()) {
        return { selection, approximate: false, unparsed: false };
    }

    let approximate = false;

    // Check per-day segments like "Sen 15:00-17:00 & 19:00-20:00, Sab 09:00-11:00 WIB"
    const perDayPattern = /\b(Senin|Selasa|Rabu|Kamis|Jumat|Sabtu|Minggu|Sen|Sel|Rab|Kam|Jum|Sab|Min)\b/gi;
    const perDayMatches = [...scheduleTime.matchAll(perDayPattern)];
    if (perDayMatches.length > 0) {
        for (let i = 0; i < perDayMatches.length; i++) {
            const match = perDayMatches[i];
            const token = match[1].toLowerCase();
            const day = DAYS.find((d) => d.key.toLowerCase() === token || d.short.toLowerCase() === token);
            if (!day) continue;

            const segStart = (match.index ?? 0) + match[0].length;
            const segEnd =
                i + 1 < perDayMatches.length ? (perDayMatches[i + 1].index ?? scheduleTime.length) : scheduleTime.length;
            const segment = scheduleTime.slice(segStart, segEnd);

            const parsed = extractRangeHours(segment);
            if (parsed.approximate) approximate = true;
            if (parsed.hours.length > 0) {
                selection[day.key] = parsed.hours;
            }
        }
        const anyFilled = DAYS.some((d) => selection[d.key].length > 0);
        return { selection, approximate, unparsed: !anyFilled };
    }

    // Shared hours across days
    const matchedDays = DAYS.filter((d) => new RegExp(`\\b${d.key}\\b`, 'i').test(scheduleDays));
    const parsedTime = extractRangeHours(scheduleTime);
    approximate = parsedTime.approximate;

    if (matchedDays.length > 0 && parsedTime.hours.length > 0) {
        for (const d of matchedDays) {
            selection[d.key] = [...parsedTime.hours];
        }
        return { selection, approximate, unparsed: false };
    }

    return { selection, approximate: false, unparsed: true };
}

interface ScheduleGridPickerProps {
    scheduleDays: string;
    scheduleTime: string;
    onChange: (scheduleDays: string, scheduleTime: string) => void;
    error?: string;
}

export default function ScheduleGridPicker({ scheduleDays, scheduleTime, onChange, error }: ScheduleGridPickerProps) {
    const parsed = useMemo(() => parseSchedule(scheduleDays, scheduleTime), [scheduleDays, scheduleTime]);
    const summary = useMemo(() => formatSchedule(parsed.selection), [parsed.selection]);

    function toggleSlot(day: DayKey, hour: number) {
        const current = parsed.selection[day];
        const exists = current.includes(hour);
        const nextHours = exists ? current.filter((h) => h !== hour) : [...current, hour].sort((a, b) => a - b);

        const nextSelection: Record<DayKey, number[]> = {
            ...parsed.selection,
            [day]: nextHours,
        };
        const formatted = formatSchedule(nextSelection);
        onChange(formatted.scheduleDays, formatted.scheduleTime);
    }

    function handleReset() {
        onChange('', '');
    }

    const hasValue = Boolean(scheduleDays.trim() || scheduleTime.trim());

    return (
        <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-200 bg-paper px-3.5 py-2.5 dark:border-stone-800 dark:bg-ink-dark">
                <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="inline-flex items-center gap-1 font-semibold text-forest-700 dark:text-forest-400">
                            <Calendar className="h-3.5 w-3.5" />
                            {scheduleDays || 'Belum memilih hari'}
                        </span>
                        {scheduleTime && (
                            <span className="inline-flex items-center gap-1 font-medium text-ink dark:text-stone-200">
                                <Clock className="h-3.5 w-3.5 text-stone-400" />
                                {scheduleTime}
                            </span>
                        )}
                    </div>
                    <p className="text-[11px] text-stone-500 dark:text-stone-400">
                        {summary.totalSlots > 0
                            ? `${summary.totalSlots} slot dipilih (1 tombol = 1 jam belajar, klik lagi untuk batal)`
                            : 'Klik slot jam pada baris hari untuk memilih jadwal (1 tombol = 1 jam belajar).'}
                    </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                    <span className="text-[10px] font-medium text-stone-400 xl:hidden">Geser jam &rarr;</span>
                    {hasValue && (
                        <button
                            type="button"
                            onClick={handleReset}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-stone-600 transition hover:bg-paper-muted hover:text-ink dark:border-stone-700 dark:bg-surface-dark dark:text-stone-300 dark:hover:bg-stone-800"
                        >
                            <RotateCcw className="h-3 w-3" />
                            Reset
                        </button>
                    )}
                </div>
            </div>

            {(parsed.unparsed || parsed.approximate) && hasValue && (
                <p className="rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-1.5 text-[11px] text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
                    Jadwal tersimpan saat ini: <strong>{scheduleDays}</strong> ({scheduleTime}). Klik tombol slot di
                    bawah jika ingin menyesuaikan per 1 jam.
                </p>
            )}

            <div
                className={`overflow-x-auto rounded-xl border bg-white dark:bg-surface-dark ${
                    error ? 'border-rose-400 dark:border-rose-500/70' : 'border-stone-200 dark:border-stone-800'
                }`}
            >
                <div className="min-w-max divide-y divide-stone-100 dark:divide-stone-800/80">
                    {DAYS.map((day) => {
                        const selectedHours = parsed.selection[day.key];
                        return (
                            <div key={day.key} className="flex items-center gap-2 pr-2.5">
                                <div className="sticky left-0 z-10 flex w-14 shrink-0 items-center justify-between border-r border-stone-100 bg-white/95 px-2.5 py-2 backdrop-blur-xs sm:w-20 sm:px-3 dark:border-stone-800 dark:bg-surface-dark/95">
                                    <span className="text-xs font-semibold text-ink sm:hidden dark:text-stone-200">
                                        {day.short}
                                    </span>
                                    <span className="hidden text-xs font-semibold text-ink sm:inline dark:text-stone-200">
                                        {day.key}
                                    </span>
                                    {selectedHours.length > 0 && (
                                        <span className="h-1.5 w-1.5 rounded-full bg-forest-600 dark:bg-forest-400" />
                                    )}
                                </div>

                                <div className="flex items-center gap-1.5 py-1.5">
                                    {HOURS.map((hour) => {
                                        const isSelected = selectedHours.includes(hour);
                                        const slotRange = `${padHour(hour)} - ${padHour(hour + 1)} WIB`;
                                        return (
                                            <button
                                                key={hour}
                                                type="button"
                                                aria-pressed={isSelected}
                                                title={`${day.key}, ${slotRange}`}
                                                onClick={() => toggleSlot(day.key, hour)}
                                                className={`min-h-9 cursor-pointer rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold tabular-nums transition active:scale-[0.97] sm:min-h-0 sm:px-2 ${
                                                    isSelected
                                                        ? 'border-forest-700 bg-forest-700 text-white shadow-xs hover:bg-forest-800 dark:border-forest-500 dark:bg-forest-600 dark:hover:bg-forest-500'
                                                        : 'border-stone-200 bg-paper text-stone-600 hover:border-forest-400 hover:bg-forest-50/70 hover:text-forest-800 dark:border-stone-700 dark:bg-ink-dark dark:text-stone-300 dark:hover:border-forest-500 dark:hover:bg-forest-950/60 dark:hover:text-forest-200'
                                                }`}
                                            >
                                                {padHour(hour)}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {error && <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}
        </div>
    );
}
