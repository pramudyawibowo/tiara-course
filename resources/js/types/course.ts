export interface User {
    id: number;
    name: string;
    email: string;
    role: 'admin' | 'teacher' | 'student' | 'guardian';
    phone: string | null;
    guardian_id: number | null;
    guardian_name?: string;
    classes_count?: number;
}

export interface CourseClass {
    id: number;
    program_id: number;
    teacher_id: number | null;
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
    teacher?: User;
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
    student_phone: string | null;
    student_birth_date: string | null;
    school_or_occupation: string | null;
    english_level: string;
    placement_score: number | null;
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

export interface Attendance {
    id: number;
    class_session_id: number;
    enrollment_id: number;
    student_id: number;
    status: 'present' | 'excused' | 'absent';
    score?: number | null;
    graded_at?: string | null;
    notes: string | null;
    student?: User;
}

export interface ClassSession {
    id: number;
    course_class_id: number;
    teacher_id: number | null;
    session_number: number;
    session_date: string;
    topic: string;
    notes: string | null;
    attendances?: Attendance[];
}

export interface LearningMaterial {
    id: number;
    course_class_id: number;
    teacher_id: number | null;
    title: string;
    category: 'module' | 'assignment' | 'recording' | 'reference';
    description: string | null;
    resource_url: string | null;
    file_path: string | null;
    file_name: string | null;
    file_url?: string;
    class_name?: string;
    created_at: string;
}

export interface ProgressReport {
    id: number;
    course_class_id: number;
    enrollment_id: number;
    student_id: number;
    teacher_id: number | null;
    report_date: string;
    title: string;
    speaking_score: number;
    listening_score: number;
    grammar_score: number;
    vocabulary_score: number;
    summary: string;
    recommendations: string | null;
    student?: User;
    teacher?: User;
    course_class?: CourseClass;
}

export interface Enrollment {
    id: number;
    student_id: number;
    course_class_id: number;
    sessions_quota: number;
    status: 'active' | 'completed' | 'dropped';
    final_score?: number | null;
    final_grade?: string | null;
    final_notes?: string | null;
    final_graded_at?: string | null;
    enrolled_at: string;
    course_class?: CourseClass;
    used_sessions?: number;
    remaining_sessions?: number;
    present_count?: number;
    excused_count?: number;
    absent_count?: number;
    average_score?: number | null;
    graded_count?: number;
    recent_attendances?: {
        id: number;
        session_number: number;
        session_date: string;
        topic: string;
        status: 'present' | 'excused' | 'absent';
        score?: number | null;
        notes: string | null;
    }[];
}

export interface Invoice {
    id: number;
    invoice_number: string;
    student_id: number;
    enrollment_id?: number | null;
    sessions_added?: number;
    title: string;
    amount: number;
    due_date: string | null;
    status: 'unpaid' | 'pending_verification' | 'paid' | 'rejected';
    payment_proof_path: string | null;
    payment_proof_url?: string;
    payment_notes: string | null;
    paid_at: string | null;
    verified_at: string | null;
    created_at?: string;
    student?: User;
    enrollment?: Enrollment;
}

export interface PaymentMethod {
    id: number;
    bank_name: string;
    account_name: string;
    account_number: string;
    instructions: string | null;
    qris_image_path: string | null;
    qris_image_url?: string;
    is_active: boolean;
    sort_order: number;
}

export interface Testimonial {
    id: number;
    author_name: string;
    author_role: string;
    quote: string;
    rating: number;
    is_active: boolean;
    sort_order: number;
}

export interface FAQ {
    id: number;
    question: string;
    answer: string;
    is_active: boolean;
    sort_order: number;
}

export interface WhatsappLog {
    id: number;
    direction: 'outbound' | 'inbound';
    phone: string;
    recipient_name: string | null;
    event_type: string;
    message: string;
    status: 'queued' | 'sent' | 'failed' | 'skipped' | 'received';
    provider_message_id: string | null;
    error_message: string | null;
    created_at: string;
}

export interface AiChatLog {
    id: number;
    session_id: string;
    ip_hash: string | null;
    user_message: string;
    assistant_reply: string;
    provider: string | null;
    model: string | null;
    tools_used: string | null;
    status: 'completed' | 'blocked' | 'fallback' | 'failed';
    latency_ms: number;
    error_message: string | null;
    created_at: string;
}

export interface MCPToolInfo {
    name: string;
    title?: string;
    description: string;
    annotations?: {
        readOnlyHint?: boolean;
        destructiveHint?: boolean;
        idempotentHint?: boolean;
    };
}

export interface MCPResourceInfo {
    uri: string;
    name: string;
    description: string;
    mimeType: string;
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

export interface SupportTicketReply {
    id: number;
    support_ticket_id: number;
    user_id: number;
    message: string;
    is_admin_reply: boolean;
    created_at: string;
    updated_at: string;
    user?: User;
}

export interface SupportTicket {
    id: number;
    ticket_code: string;
    user_id: number;
    type: 'support' | 'feedback';
    category: 'bug' | 'feature' | 'schedule_billing' | 'account' | 'general';
    priority: 'low' | 'normal' | 'high';
    subject: string;
    description: string;
    page_url: string | null;
    rating: number | null;
    status: 'open' | 'in_progress' | 'resolved' | 'closed';
    resolved_at: string | null;
    created_at: string;
    updated_at: string;
    user?: User;
    replies?: SupportTicketReply[];
    replies_count?: number;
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
        openSupportTickets?: number;
    };
    teacherCounts?: {
        pendingGrades: number;
    };
    flash?: {
        toast?: string;
        error?: string;
        aiTestResult?: unknown;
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
