import { CheckCircle2 } from 'lucide-react';
import { useState } from 'react';
import { normalizeWhatsappPhone, validateWhatsappPhone } from '../lib/whatsapp';

interface WhatsappPhoneInputProps {
    id?: string;
    value: string;
    onChange: (value: string) => void;
    required?: boolean;
    placeholder?: string;
    className?: string;
    serverError?: string;
    helperText?: string;
    showValidHint?: boolean;
    autoComplete?: string;
}

export default function WhatsappPhoneInput({
    id,
    value,
    onChange,
    required = true,
    placeholder = '0812-3456-7890',
    className = '',
    serverError,
    helperText,
    showValidHint = true,
    autoComplete = 'tel',
}: WhatsappPhoneInputProps) {
    const [touched, setTouched] = useState(false);

    const clientError = touched ? validateWhatsappPhone(value, required) : null;
    const displayError = serverError || clientError;
    const normalized = value.trim() ? normalizeWhatsappPhone(value) : null;

    const borderOverride = displayError
        ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15 dark:border-rose-500/70'
        : '';

    return (
        <div>
            <input
                id={id}
                type="tel"
                inputMode="tel"
                autoComplete={autoComplete}
                required={required}
                placeholder={placeholder}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                onBlur={() => setTouched(true)}
                aria-invalid={Boolean(displayError)}
                className={`${className} ${borderOverride}`.trim()}
            />

            {displayError ? (
                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{displayError}</p>
            ) : (
                <>
                    {showValidHint && normalized && (
                        <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-forest-700 dark:text-forest-400">
                            <CheckCircle2 className="h-3 w-3 shrink-0" />
                            Format valid ({normalized})
                        </p>
                    )}
                    {helperText && (
                        <p className="mt-1 text-[11px] text-stone-500 dark:text-stone-400">{helperText}</p>
                    )}
                </>
            )}
        </div>
    );
}
