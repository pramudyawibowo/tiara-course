export interface User {
    id: number;
    name: string;
    email: string;
    role: 'admin' | 'student' | 'guardian';
    phone: string | null;
    guardian_id: number | null;
}

export interface CourseClass {
    id: number;
    program_id: number;
    name: string;
    instructor_name: string;
    schedule_days: string;
    schedule_time: string;
    meeting_platform: string;
    meeting_link: string | null;
    room: string;
    capacity: number;
    is_active: boolean;
    enrollments_count?: number;
    program?: Program;
}

export interface Program {
    id: number;
    name: string;
    slug: string;
    level: string;
    description: string;
    fee: number;
    sessions_count: number;
    is_active: boolean;
    registrations_count?: number;
    course_classes?: CourseClass[];
}

export interface Registration {
    id: number;
    registration_code: string;
    program_id: number;
    course_class_id: number | null;
    student_name: string;
    student_email: string;
    student_phone: string;
    student_birth_date: string | null;
    school_or_occupation: string | null;
    english_level: string;
    notes: string | null;
    has_guardian: boolean;
    guardian_name: string | null;
    guardian_email: string | null;
    guardian_phone: string | null;
    status: 'pending' | 'approved' | 'rejected';
    reviewed_at: string | null;
    created_at: string;
    program?: Program;
    course_class?: CourseClass;
}

export interface Enrollment {
    id: number;
    student_id: number;
    course_class_id: number;
    status: 'active' | 'completed' | 'dropped';
    enrolled_at: string;
    course_class?: CourseClass;
}

export interface Invoice {
    id: number;
    invoice_number: string;
    student_id: number;
    title: string;
    amount: number;
    due_date: string | null;
    status: 'unpaid' | 'pending_verification' | 'paid' | 'rejected';
    payment_proof_path: string | null;
    payment_proof_url?: string;
    payment_notes: string | null;
    paid_at: string | null;
    verified_at: string | null;
    student?: User;
}

export interface LandingContent {
    id?: number;
    hero_badge: string;
    hero_title: string;
    hero_subtitle: string;
    hero_cta_primary: string;
    hero_cta_secondary: string;
    hero_image_url: string;
    stat_1_value: string;
    stat_1_label: string;
    stat_2_value: string;
    stat_2_label: string;
    stat_3_value: string;
    stat_3_label: string;
    about_title: string;
    about_description: string;
    about_image_url: string;
    programs_title: string;
    programs_subtitle: string;
    cta_title: string;
    cta_subtitle: string;
    cta_button: string;
    contact_whatsapp: string;
    contact_email: string;
    footer_tagline: string;
}

export interface SharedPageProps {
    [key: string]: unknown;
    name?: string;
    status?: string | null;
    auth?: {
        user: User | null;
    };
    adminCounts?: {
        pendingRegistrations: number;
        pendingInvoices: number;
    };
    flash?: {
        toast?: string;
        error?: string;
    };
}

export function formatRupiah(amount: number): string {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(amount);
}

export function formatDateID(value: string | null | undefined): string {
    if (!value) return '—';
    const parsed = new Date(value.length === 10 ? `${value}T00:00:00` : value);
    if (Number.isNaN(parsed.getTime())) return value;
    return new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    }).format(parsed);
}

export function buildWhatsappHref(phone: string): string {
    const digits = phone.replace(/\D/g, '');
    if (!digits) return '#';
    const normalized = digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
    return `https://wa.me/${normalized}`;
}
