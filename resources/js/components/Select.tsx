import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';

export interface SelectOption<T extends string | number = string> {
    value: T;
    label: string;
    description?: string;
    badge?: string;
    group?: string;
    icon?: ReactNode;
    disabled?: boolean;
}

interface SelectProps<T extends string | number = string> {
    id?: string;
    value: T | '';
    onChange: (value: T) => void;
    options: SelectOption<T>[];
    placeholder?: string;
    searchable?: boolean;
    searchPlaceholder?: string;
    emptyText?: string;
    size?: 'sm' | 'md';
    disabled?: boolean;
    invalid?: boolean;
    className?: string;
    dropdownMinWidth?: number;
    ariaLabel?: string;
}

interface DropdownCoords {
    top: number;
    left: number;
    width: number;
    placement: 'bottom' | 'top';
    maxHeight: number;
}

export default function Select<T extends string | number = string>({
    id,
    value,
    onChange,
    options,
    placeholder = 'Pilih salah satu...',
    searchable,
    searchPlaceholder = 'Cari opsi...',
    emptyText = 'Tidak ada pilihan yang cocok.',
    size = 'md',
    disabled = false,
    invalid = false,
    className = '',
    dropdownMinWidth,
    ariaLabel,
}: SelectProps<T>) {
    const generatedId = useId();
    const triggerId = id ?? generatedId;
    const listboxId = `${triggerId}-listbox`;

    const triggerRef = useRef<HTMLButtonElement | null>(null);
    const popoverRef = useRef<HTMLDivElement | null>(null);
    const searchInputRef = useRef<HTMLInputElement | null>(null);
    const optionRefs = useRef<Record<string, HTMLButtonElement | null>>({});

    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [activeIndex, setActiveIndex] = useState(-1);
    const [coords, setCoords] = useState<DropdownCoords | null>(null);

    const showSearch = searchable ?? options.length > 6;

    const selectedOption = useMemo(
        () => options.find((opt) => String(opt.value) === String(value)) ?? null,
        [options, value],
    );

    const filteredOptions = useMemo(() => {
        const trimmed = query.trim().toLowerCase();
        if (!trimmed) return options;
        return options.filter(
            (opt) =>
                opt.label.toLowerCase().includes(trimmed) ||
                (opt.description?.toLowerCase().includes(trimmed) ?? false) ||
                (opt.group?.toLowerCase().includes(trimmed) ?? false) ||
                (opt.badge?.toLowerCase().includes(trimmed) ?? false),
        );
    }, [options, query]);

    const groupedOptions = useMemo(() => {
        const groups: { name: string | null; items: { option: SelectOption<T>; flatIndex: number }[] }[] = [];
        const groupMap = new Map<string, number>();

        filteredOptions.forEach((option, flatIndex) => {
            const key = option.group ?? '__default__';
            let idx = groupMap.get(key);
            if (idx === undefined) {
                idx = groups.length;
                groupMap.set(key, idx);
                groups.push({ name: option.group ?? null, items: [] });
            }
            groups[idx].items.push({ option, flatIndex });
        });

        return groups;
    }, [filteredOptions]);

    const computeCoords = useCallback(() => {
        const el = triggerRef.current;
        if (!el) return;

        const rect = el.getBoundingClientRect();
        const viewportHeight = window.innerHeight;
        const viewportWidth = window.innerWidth;
        const spaceBelow = viewportHeight - rect.bottom - 12;
        const spaceAbove = rect.top - 12;

        const desiredHeight = 290;
        const placeTop = spaceBelow < 200 && spaceAbove > spaceBelow;
        const availableSpace = placeTop ? spaceAbove : spaceBelow;
        const maxHeight = Math.max(140, Math.min(desiredHeight, availableSpace));

        const width = Math.min(viewportWidth - 24, Math.max(rect.width, dropdownMinWidth ?? rect.width));

        let left = rect.left;
        if (left + width > viewportWidth - 12) {
            left = Math.max(12, viewportWidth - 12 - width);
        }

        setCoords({
            top: placeTop ? rect.top - 6 : rect.bottom + 6,
            left,
            width,
            placement: placeTop ? 'top' : 'bottom',
            maxHeight,
        });
    }, [dropdownMinWidth]);

    const closeDropdown = useCallback(() => {
        setOpen(false);
        setQuery('');
        setActiveIndex(-1);
    }, []);

    const openDropdown = useCallback(() => {
        if (disabled) return;
        computeCoords();
        setOpen(true);
        const currentIdx = options.findIndex((o) => String(o.value) === String(value) && !o.disabled);
        setActiveIndex(currentIdx >= 0 ? currentIdx : options.findIndex((o) => !o.disabled));
    }, [computeCoords, disabled, options, value]);

    useEffect(() => {
        if (!open) return;

        if (showSearch) {
            const frame = requestAnimationFrame(() => searchInputRef.current?.focus());
            return () => cancelAnimationFrame(frame);
        }
    }, [open, showSearch]);

    useEffect(() => {
        if (!open) return;

        function handlePointerDown(event: MouseEvent) {
            const target = event.target as Node;
            if (triggerRef.current?.contains(target) || popoverRef.current?.contains(target)) {
                return;
            }
            closeDropdown();
        }

        function handleScroll(event: Event) {
            if (popoverRef.current?.contains(event.target as Node)) {
                return;
            }
            computeCoords();
        }

        function handleResize() {
            computeCoords();
        }

        document.addEventListener('mousedown', handlePointerDown);
        window.addEventListener('scroll', handleScroll, true);
        window.addEventListener('resize', handleResize);

        return () => {
            document.removeEventListener('mousedown', handlePointerDown);
            window.removeEventListener('scroll', handleScroll, true);
            window.removeEventListener('resize', handleResize);
        };
    }, [open, closeDropdown, computeCoords]);

    useEffect(() => {
        if (!open || activeIndex < 0) return;
        const opt = filteredOptions[activeIndex];
        if (!opt) return;
        optionRefs.current[String(opt.value)]?.scrollIntoView({ block: 'nearest' });
    }, [open, activeIndex, filteredOptions]);

    function moveActive(direction: 1 | -1) {
        if (filteredOptions.length === 0) return;
        let next = activeIndex;
        for (let step = 0; step < filteredOptions.length; step++) {
            next = (next + direction + filteredOptions.length) % filteredOptions.length;
            if (!filteredOptions[next].disabled) {
                setActiveIndex(next);
                return;
            }
        }
    }

    function selectOption(opt: SelectOption<T>) {
        if (opt.disabled) return;
        onChange(opt.value);
        closeDropdown();
        triggerRef.current?.focus();
    }

    function handleKeyDown(e: React.KeyboardEvent) {
        if (disabled) return;

        if (!open) {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                openDropdown();
            }
            return;
        }

        switch (e.key) {
            case 'Escape':
                e.preventDefault();
                closeDropdown();
                triggerRef.current?.focus();
                break;
            case 'ArrowDown':
                e.preventDefault();
                moveActive(1);
                break;
            case 'ArrowUp':
                e.preventDefault();
                moveActive(-1);
                break;
            case 'Home':
                e.preventDefault();
                setActiveIndex(filteredOptions.findIndex((o) => !o.disabled));
                break;
            case 'End': {
                e.preventDefault();
                for (let i = filteredOptions.length - 1; i >= 0; i--) {
                    if (!filteredOptions[i].disabled) {
                        setActiveIndex(i);
                        break;
                    }
                }
                break;
            }
            case 'Enter':
                e.preventDefault();
                if (activeIndex >= 0 && filteredOptions[activeIndex]) {
                    selectOption(filteredOptions[activeIndex]);
                }
                break;
            case 'Tab':
                closeDropdown();
                break;
        }
    }

    const sizeStyles = size === 'sm' ? 'px-3 py-1.5 text-xs min-h-[34px]' : 'px-3.5 py-2.5 text-sm min-h-[42px]';

    const triggerBorder = invalid
        ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20 dark:border-rose-700'
        : open
          ? 'border-forest-600 ring-2 ring-forest-600/15 dark:border-forest-400 dark:ring-forest-400/20'
          : 'border-stone-300 hover:border-stone-400 focus:border-forest-600 focus:ring-2 focus:ring-forest-600/15 dark:border-stone-700 dark:hover:border-stone-600 dark:focus:border-forest-400 dark:focus:ring-forest-400/20';

    const dropdown =
        typeof document !== 'undefined'
            ? createPortal(
                  <AnimatePresence>
                      {open && coords && (
                          <motion.div
                              ref={popoverRef}
                              role="listbox"
                              id={listboxId}
                              aria-labelledby={triggerId}
                              onKeyDown={handleKeyDown}
                              initial={{
                                  opacity: 0,
                                  y: coords.placement === 'top' ? 6 : -6,
                                  scale: 0.985,
                              }}
                              animate={{ opacity: 1, y: 0, scale: 1 }}
                              exit={{
                                  opacity: 0,
                                  y: coords.placement === 'top' ? 4 : -4,
                                  scale: 0.985,
                              }}
                              transition={{ duration: 0.14, ease: 'easeOut' }}
                              style={{
                                  position: 'fixed',
                                  top: coords.placement === 'bottom' ? coords.top : undefined,
                                  bottom: coords.placement === 'top' ? window.innerHeight - coords.top : undefined,
                                  left: coords.left,
                                  width: coords.width,
                              }}
                              className="z-[100] overflow-hidden rounded-xl border border-stone-200/90 bg-white shadow-xl shadow-stone-900/10 ring-1 ring-stone-950/5 dark:border-stone-700/90 dark:bg-surface-dark dark:shadow-black/40 dark:ring-white/5"
                          >
                              {showSearch && (
                                  <div className="border-b border-stone-100 p-2 dark:border-stone-800">
                                      <div className="relative flex items-center">
                                          <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-stone-400" />
                                          <input
                                              ref={searchInputRef}
                                              type="text"
                                              value={query}
                                              onChange={(e) => {
                                                  setQuery(e.target.value);
                                                  setActiveIndex(0);
                                              }}
                                              placeholder={searchPlaceholder}
                                              className="w-full rounded-lg border border-stone-200 bg-paper py-1.5 pr-7 pl-8 text-xs text-ink placeholder:text-stone-400 focus:border-forest-600 focus:bg-white focus:outline-none dark:border-stone-700 dark:bg-ink-dark dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:border-forest-400 dark:focus:bg-ink-dark"
                                          />
                                          {query && (
                                              <button
                                                  type="button"
                                                  onClick={() => {
                                                      setQuery('');
                                                      searchInputRef.current?.focus();
                                                  }}
                                                  aria-label="Hapus pencarian"
                                                  className="absolute right-2 cursor-pointer rounded p-0.5 text-stone-400 hover:text-stone-600 dark:hover:text-stone-200"
                                              >
                                                  <X className="h-3 w-3" />
                                              </button>
                                          )}
                                      </div>
                                  </div>
                              )}

                              <div
                                  style={{ maxHeight: coords.maxHeight - (showSearch ? 48 : 0) }}
                                  className="overflow-y-auto overscroll-contain p-1.5"
                              >
                                  {filteredOptions.length === 0 ? (
                                      <div className="px-3 py-6 text-center text-xs text-stone-500 dark:text-stone-400">
                                          {emptyText}
                                      </div>
                                  ) : (
                                      groupedOptions.map((group, groupIdx) => (
                                          <div
                                              key={group.name ?? `group-${groupIdx}`}
                                              className={
                                                  groupIdx > 0
                                                      ? 'mt-1.5 border-t border-stone-100 pt-1.5 dark:border-stone-800'
                                                      : ''
                                              }
                                          >
                                              {group.name && (
                                                  <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-stone-400 dark:text-stone-500">
                                                      {group.name}
                                                  </div>
                                              )}
                                              <div className="space-y-0.5">
                                                  {group.items.map(({ option, flatIndex }) => {
                                                      const isSelected = String(option.value) === String(value);
                                                      const isActive = flatIndex === activeIndex;
                                                      return (
                                                          <button
                                                              key={String(option.value)}
                                                              ref={(node) => {
                                                                  optionRefs.current[String(option.value)] = node;
                                                              }}
                                                              type="button"
                                                              role="option"
                                                              aria-selected={isSelected}
                                                              disabled={option.disabled}
                                                              onMouseEnter={() => {
                                                                  if (!option.disabled) setActiveIndex(flatIndex);
                                                              }}
                                                              onClick={() => selectOption(option)}
                                                              className={`flex w-full items-start justify-between gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors ${
                                                                  option.disabled
                                                                      ? 'cursor-not-allowed opacity-45'
                                                                      : 'cursor-pointer'
                                                              } ${
                                                                  isSelected
                                                                      ? 'bg-forest-50 text-forest-900 dark:bg-forest-950/80 dark:text-forest-100'
                                                                      : isActive
                                                                        ? 'bg-stone-100 text-ink dark:bg-stone-800/80 dark:text-stone-100'
                                                                        : 'text-stone-700 hover:bg-stone-100/80 dark:text-stone-200 dark:hover:bg-stone-800/60'
                                                              }`}
                                                          >
                                                              <div className="flex min-w-0 items-start gap-2">
                                                                  {option.icon && (
                                                                      <span className="mt-0.5 shrink-0 text-stone-500 dark:text-stone-400">
                                                                          {option.icon}
                                                                      </span>
                                                                  )}
                                                                  <div className="min-w-0">
                                                                      <div className="flex flex-wrap items-center gap-1.5">
                                                                          <span
                                                                              className={`truncate text-xs font-medium sm:text-sm ${
                                                                                  isSelected ? 'font-semibold' : ''
                                                                              }`}
                                                                          >
                                                                              {option.label}
                                                                          </span>
                                                                          {option.badge && (
                                                                              <span className="shrink-0 rounded-md border border-stone-200 bg-paper px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-stone-600 dark:border-stone-700 dark:bg-ink-dark dark:text-stone-300">
                                                                                  {option.badge}
                                                                              </span>
                                                                          )}
                                                                      </div>
                                                                      {option.description && (
                                                                          <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-stone-500 dark:text-stone-400">
                                                                              {option.description}
                                                                          </p>
                                                                      )}
                                                                  </div>
                                                              </div>
                                                              <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center">
                                                                  {isSelected && (
                                                                      <Check className="h-3.5 w-3.5 text-forest-700 dark:text-forest-300" />
                                                                  )}
                                                              </span>
                                                          </button>
                                                      );
                                                  })}
                                              </div>
                                          </div>
                                      ))
                                  )}
                              </div>
                          </motion.div>
                      )}
                  </AnimatePresence>,
                  document.body,
              )
            : null;

    return (
        <div className={`relative ${className}`}>
            <button
                ref={triggerRef}
                id={triggerId}
                type="button"
                role="combobox"
                disabled={disabled}
                aria-label={ariaLabel}
                aria-expanded={open}
                aria-haspopup="listbox"
                aria-controls={listboxId}
                onClick={() => (open ? closeDropdown() : openDropdown())}
                onKeyDown={handleKeyDown}
                className={`flex w-full items-center justify-between gap-2 rounded-xl border bg-white text-left transition-all focus:outline-none dark:bg-ink-dark ${sizeStyles} ${triggerBorder} ${
                    disabled ? 'cursor-not-allowed opacity-55' : 'cursor-pointer'
                }`}
            >
                <span className="flex min-w-0 items-center gap-2">
                    {selectedOption?.icon && (
                        <span className="shrink-0 text-stone-500 dark:text-stone-400">{selectedOption.icon}</span>
                    )}
                    <span
                        className={`truncate ${
                            selectedOption
                                ? 'font-medium text-ink dark:text-stone-100'
                                : 'text-stone-400 dark:text-stone-500'
                        }`}
                    >
                        {selectedOption ? selectedOption.label : placeholder}
                    </span>
                    {selectedOption?.badge && size === 'md' && (
                        <span className="hidden shrink-0 rounded-md bg-paper-muted px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-stone-600 sm:inline-block dark:bg-stone-800 dark:text-stone-300">
                            {selectedOption.badge}
                        </span>
                    )}
                </span>
                <ChevronDown
                    className={`h-4 w-4 shrink-0 text-stone-400 transition-transform duration-150 dark:text-stone-500 ${
                        open ? 'rotate-180 text-forest-600 dark:text-forest-400' : ''
                    }`}
                />
            </button>
            {dropdown}
        </div>
    );
}
