import type { SupportTicket, User } from '../types/course';

export const ticketTypeMeta: Record<SupportTicket['type'], { label: string; badgeClass: string }> = {
    support: {
        label: 'Tiket Bantuan',
        badgeClass:
            'border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-900 dark:bg-sky-950/60 dark:text-sky-300',
    },
    feedback: {
        label: 'Feedback & Saran',
        badgeClass:
            'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-300',
    },
};

export const ticketCategoryLabels: Record<SupportTicket['category'], string> = {
    bug: 'Kendala Teknis / Bug',
    feature: 'Usulan Fitur / Perbaikan',
    schedule_billing: 'Jadwal & Tagihan',
    account: 'Akun & Akses',
    general: 'Masukan Umum',
};

export const ticketPriorityMeta: Record<SupportTicket['priority'], { label: string; badgeClass: string }> = {
    low: {
        label: 'Rendah',
        badgeClass: 'bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-300',
    },
    normal: {
        label: 'Normal',
        badgeClass: 'bg-paper-muted text-stone-700 dark:bg-stone-800 dark:text-stone-200',
    },
    high: {
        label: 'Prioritas Tinggi',
        badgeClass: 'bg-rose-50 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300',
    },
};

export const ticketStatusMeta: Record<SupportTicket['status'], { label: string; badgeClass: string }> = {
    open: {
        label: 'Baru / Menunggu',
        badgeClass:
            'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-300',
    },
    in_progress: {
        label: 'Sedang Diproses',
        badgeClass:
            'border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-900 dark:bg-sky-950/60 dark:text-sky-300',
    },
    resolved: {
        label: 'Selesai',
        badgeClass:
            'border-forest-200 bg-forest-50 text-forest-800 dark:border-forest-800 dark:bg-forest-950/70 dark:text-forest-200',
    },
    closed: {
        label: 'Ditutup',
        badgeClass:
            'border-stone-200 bg-stone-100 text-stone-600 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-400',
    },
};

export const userRoleLabels: Record<User['role'], string> = {
    admin: 'Admin',
    teacher: 'Guru',
    student: 'Murid',
    guardian: 'Wali Murid',
};
