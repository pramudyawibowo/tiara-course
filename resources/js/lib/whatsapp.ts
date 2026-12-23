export function normalizeWhatsappPhone(raw: string): string | null {
    const cleaned = raw.trim();
    if (!cleaned) return null;

    for (let i = 0; i < cleaned.length; i++) {
        const ch = cleaned[i];
        const isDigit = ch >= '0' && ch <= '9';
        const isAllowedPunct = ch === ' ' || ch === '-' || ch === '(' || ch === ')' || ch === '.' || (ch === '+' && i === 0);
        if (!isDigit && !isAllowedPunct) {
            return null;
        }
    }

    let digits = cleaned.replace(/\D/g, '');
    if (!digits || digits.startsWith('00')) return null;

    if (digits.startsWith('0')) {
        digits = `62${digits.slice(1)}`;
    }

    if (digits.startsWith('62')) {
        if (!digits.startsWith('628') || digits.length < 11 || digits.length > 15) {
            return null;
        }
        return digits;
    }

    if (digits.length < 10 || digits.length > 15) {
        return null;
    }

    return digits;
}

export function validateWhatsappPhone(raw: string, required = true): string | null {
    const cleaned = raw.trim();
    if (!cleaned) {
        return required ? 'Nomor WhatsApp wajib diisi.' : null;
    }

    for (let i = 0; i < cleaned.length; i++) {
        const ch = cleaned[i];
        const isDigit = ch >= '0' && ch <= '9';
        const isAllowedPunct = ch === ' ' || ch === '-' || ch === '(' || ch === ')' || ch === '.' || (ch === '+' && i === 0);
        if (!isDigit && !isAllowedPunct) {
            return 'Gunakan hanya angka, spasi, tanda hubung (-), atau awalan + (contoh: 081234567890).';
        }
    }

    let digits = cleaned.replace(/\D/g, '');
    if (!digits) {
        return 'Nomor WhatsApp harus berisi angka (contoh: 081234567890).';
    }

    if (digits.startsWith('00') || digits.startsWith('620')) {
        return 'Setelah kode negara 62, langsung tulis angka 8 tanpa 0 (contoh: 6281234567890).';
    }

    if (digits.startsWith('0')) {
        digits = `62${digits.slice(1)}`;
    }

    if (digits.startsWith('62')) {
        if (!digits.startsWith('628')) {
            return 'Nomor WhatsApp Indonesia harus diawali 08 atau +628 (contoh: 081234567890).';
        }
        if (digits.length < 11) {
            return 'Nomor WhatsApp terlalu pendek (minimal 10 digit, contoh: 081234567890).';
        }
        if (digits.length > 15) {
            return 'Nomor WhatsApp terlalu panjang (maksimal 15 digit).';
        }
        return null;
    }

    if (digits.length < 10) {
        return 'Nomor WhatsApp terlalu pendek (minimal 10 digit).';
    }
    if (digits.length > 15) {
        return 'Nomor WhatsApp terlalu panjang (maksimal 15 digit).';
    }

    return null;
}
