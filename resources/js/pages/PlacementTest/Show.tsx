import { Link } from '@inertiajs/react';
import { ArrowLeft, ArrowRight, Award, CheckCircle2, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import AppLayout from '../../components/AppLayout';

interface QuizQuestion {
    id: number;
    skill: 'Grammar' | 'Vocabulary' | 'Reading' | 'Expression';
    prompt: string;
    context?: string;
    options: string[];
    answerIndex: number;
}

const QUESTIONS: QuizQuestion[] = [
    {
        id: 1,
        skill: 'Grammar',
        prompt: 'She ___ to English class every Tuesday and Thursday.',
        options: ['go', 'goes', 'going', 'gone'],
        answerIndex: 1,
    },
    {
        id: 2,
        skill: 'Vocabulary',
        prompt: 'Choose the best word to complete the sentence: "Could you please ___ the window? It is quite warm in here."',
        options: ['open', 'make', 'do', 'say'],
        answerIndex: 0,
    },
    {
        id: 3,
        skill: 'Grammar',
        prompt: 'They ___ watching a movie when the power suddenly went out.',
        options: ['was', 'are', 'were', 'have been'],
        answerIndex: 2,
    },
    {
        id: 4,
        skill: 'Expression',
        prompt: 'A colleague says, "Thank you so much for helping me prepare the slides." What is the most natural response?',
        options: [
            'Yes, I did it.',
            'My pleasure! Let me know if you need anything else.',
            'Never mind, you owe me.',
            'Of course not.',
        ],
        answerIndex: 1,
    },
    {
        id: 5,
        skill: 'Grammar',
        prompt: 'If I ___ enough time last weekend, I would have joined the speaking workshop.',
        options: ['have', 'had', 'had had', 'would have'],
        answerIndex: 2,
    },
    {
        id: 6,
        skill: 'Vocabulary',
        prompt: 'The committee decided to ___ the meeting until next Monday due to scheduling conflicts.',
        options: ['postpone', 'cancel out', 'resign', 'persist'],
        answerIndex: 0,
    },
    {
        id: 7,
        skill: 'Reading',
        context:
            '"Remote learning allows students across regions to join live discussions with experienced mentors, provided they maintain consistent study habits."',
        prompt: 'According to the sentence, what helps students get the most out of remote learning?',
        options: [
            'Living near the academy',
            'Studying only before exams',
            'Maintaining consistent study habits',
            'Watching recordings without joining discussions',
        ],
        answerIndex: 2,
    },
    {
        id: 8,
        skill: 'Grammar',
        prompt: 'Not only ___ the presentation clearly, but she also answered every question with confidence.',
        options: ['she delivered', 'did she deliver', 'she has delivered', 'was she delivering'],
        answerIndex: 1,
    },
];

interface LevelRecommendation {
    level: 'Beginner' | 'Elementary' | 'Intermediate' | 'Advanced';
    label: string;
    description: string;
    suggestedFocus: string;
}

function getRecommendation(score: number): LevelRecommendation {
    if (score >= 85) {
        return {
            level: 'Advanced',
            label: 'Advanced (Lanjutan)',
            description: 'Pemahaman struktur kompleks, kosakata, dan ekspresi kontekstual Anda sudah sangat kuat.',
            suggestedFocus:
                'Cocok untuk kelas Academic Writing, Business English, atau persiapan intensif IELTS/TOEFL.',
        };
    }
    if (score >= 65) {
        return {
            level: 'Intermediate',
            label: 'Intermediate (Menengah)',
            description:
                'Anda sudah menguasai fondasi tata bahasa dan pemahaman bacaan dengan baik, siap naik ke kelancaran aktif.',
            suggestedFocus:
                'Cocok untuk kelas Active Speaking, diskusi terstruktur, dan pemantapan grammar tingkat lanjut.',
        };
    }
    if (score >= 40) {
        return {
            level: 'Elementary',
            label: 'Elementary (Dasar)',
            description:
                'Anda sudah memahami kalimat sehari-hari dan kosakata umum, tetapi masih perlu memantapkan struktur tenses.',
            suggestedFocus:
                'Cocok untuk membangun kepercayaan diri berbicara serta memperkuat fondasi tata bahasa inti.',
        };
    }
    return {
        level: 'Beginner',
        label: 'Beginner (Pemula)',
        description:
            'Saat yang tepat membangun fondasi bahasa Inggris dari dasar dengan bimbingan bertahap dan terarah.',
        suggestedFocus: 'Cocok untuk kelas pengenalan kosakata inti, pelafalan dasar, dan pola kalimat sederhana.',
    };
}

export default function PlacementTestShow() {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [answers, setAnswers] = useState<Record<number, number>>({});
    const [submitted, setSubmitted] = useState(false);

    const currentQuestion = QUESTIONS[currentIndex];
    const answeredCount = Object.keys(answers).length;
    const allAnswered = answeredCount === QUESTIONS.length;

    const correctCount = QUESTIONS.reduce((sum, q) => {
        return sum + (answers[q.id] === q.answerIndex ? 1 : 0);
    }, 0);
    const score = Math.round((correctCount / QUESTIONS.length) * 100);
    const recommendation = getRecommendation(score);

    function handleSelect(optionIndex: number) {
        setAnswers((prev) => ({ ...prev, [currentQuestion.id]: optionIndex }));
    }

    function handleReset() {
        setAnswers({});
        setCurrentIndex(0);
        setSubmitted(false);
    }

    return (
        <AppLayout title="Placement Test Bahasa Inggris Gratis">
            <div className="mx-auto max-w-3xl">
                <div className="border-b border-stone-200 pb-6 dark:border-stone-800">
                    <span className="text-xs font-semibold uppercase tracking-widest text-forest-700 dark:text-forest-400">
                        Evaluasi Level Gratis • ±3 Menit
                    </span>
                    <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-ink sm:text-3xl dark:text-white">
                        Placement Test Bahasa Inggris
                    </h1>
                    <p className="mt-1.5 text-sm text-stone-600 dark:text-stone-400">
                        Jawab 8 pertanyaan singkat berikut untuk mengetahui perkiraan level Anda. Hasil tes otomatis
                        mengisi rekomendasi level di formulir pendaftaran.
                    </p>
                </div>

                {!submitted ? (
                    <div className="mt-6 rounded-2xl border border-stone-200 bg-white p-6 shadow-xs sm:p-8 dark:border-stone-800 dark:bg-surface-dark">
                        {/* Progress bar */}
                        <div className="flex items-center justify-between text-xs font-medium text-stone-500 dark:text-stone-400">
                            <span>
                                Pertanyaan{' '}
                                <strong className="tabular-nums text-ink dark:text-white">{currentIndex + 1}</strong>{' '}
                                dari {QUESTIONS.length}
                            </span>
                            <span className="rounded-full bg-paper-muted px-2.5 py-0.5 text-[11px] font-semibold text-forest-800 dark:bg-forest-950/70 dark:text-forest-300">
                                {currentQuestion.skill}
                            </span>
                        </div>
                        <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-stone-100 dark:bg-stone-800">
                            <div
                                className="h-full rounded-full bg-forest-700 transition-all duration-300 dark:bg-forest-500"
                                style={{ width: `${((currentIndex + 1) / QUESTIONS.length) * 100}%` }}
                            />
                        </div>

                        {/* Question body */}
                        <div className="mt-6">
                            {currentQuestion.context && (
                                <blockquote className="mb-4 rounded-xl border-l-3 border-forest-600 bg-paper px-4 py-3 text-sm italic text-stone-700 dark:bg-ink-dark dark:text-stone-300">
                                    {currentQuestion.context}
                                </blockquote>
                            )}
                            <h2 className="text-base font-bold leading-relaxed text-ink sm:text-lg dark:text-white">
                                {currentQuestion.prompt}
                            </h2>

                            <div className="mt-5 space-y-2.5">
                                {currentQuestion.options.map((opt, idx) => {
                                    const isSelected = answers[currentQuestion.id] === idx;
                                    const letter = String.fromCharCode(65 + idx);
                                    return (
                                        <button
                                            key={letter}
                                            type="button"
                                            onClick={() => handleSelect(idx)}
                                            className={`flex w-full cursor-pointer items-center gap-3.5 rounded-xl border px-4 py-3.5 text-left text-sm transition ${
                                                isSelected
                                                    ? 'border-forest-600 bg-forest-50/70 font-semibold text-forest-900 dark:border-forest-400 dark:bg-forest-950/60 dark:text-forest-100'
                                                    : 'border-stone-200 bg-white text-stone-700 hover:border-stone-300 hover:bg-paper dark:border-stone-700 dark:bg-ink-dark dark:text-stone-200 dark:hover:border-stone-600 dark:hover:bg-stone-800'
                                            }`}
                                        >
                                            <span
                                                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                                                    isSelected
                                                        ? 'bg-forest-700 text-white dark:bg-forest-500'
                                                        : 'bg-paper-muted text-stone-600 dark:bg-stone-800 dark:text-stone-300'
                                                }`}
                                            >
                                                {letter}
                                            </span>
                                            <span>{opt}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Question quick dots */}
                        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-stone-100 pt-5 dark:border-stone-800">
                            <button
                                type="button"
                                disabled={currentIndex === 0}
                                onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
                                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-stone-200 px-3.5 py-2 text-xs font-semibold text-stone-700 transition hover:bg-paper-muted disabled:cursor-not-allowed disabled:opacity-40 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
                            >
                                <ArrowLeft className="h-3.5 w-3.5" />
                                Sebelumnya
                            </button>

                            <div className="flex items-center gap-1.5">
                                {QUESTIONS.map((q, idx) => (
                                    <button
                                        key={q.id}
                                        type="button"
                                        onClick={() => setCurrentIndex(idx)}
                                        aria-label={`Ke pertanyaan ${idx + 1}`}
                                        className={`h-2.5 w-2.5 cursor-pointer rounded-full transition ${
                                            idx === currentIndex
                                                ? 'w-6 bg-forest-700 dark:bg-forest-400'
                                                : answers[q.id] !== undefined
                                                  ? 'bg-forest-300 dark:bg-forest-700'
                                                  : 'bg-stone-200 dark:bg-stone-700'
                                        }`}
                                    />
                                ))}
                            </div>

                            {currentIndex < QUESTIONS.length - 1 ? (
                                <button
                                    type="button"
                                    disabled={answers[currentQuestion.id] === undefined}
                                    onClick={() => setCurrentIndex((prev) => Math.min(QUESTIONS.length - 1, prev + 1))}
                                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-forest-700 px-4 py-2 text-xs font-semibold text-white transition hover:bg-forest-800 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-forest-600 dark:hover:bg-forest-500"
                                >
                                    Berikutnya
                                    <ArrowRight className="h-3.5 w-3.5" />
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    disabled={!allAnswered}
                                    onClick={() => setSubmitted(true)}
                                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-forest-700 px-5 py-2 text-xs font-semibold text-white transition hover:bg-forest-800 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-forest-600 dark:hover:bg-forest-500"
                                >
                                    Lihat Hasil Tes
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                </button>
                            )}
                        </div>
                    </div>
                ) : (
                    <div className="mt-6 space-y-5">
                        <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs sm:p-8 dark:border-stone-800 dark:bg-surface-dark">
                            <div className="flex flex-wrap items-start justify-between gap-4">
                                <div>
                                    <span className="inline-flex items-center gap-1.5 rounded-full border border-forest-200 bg-forest-50 px-3 py-1 text-xs font-semibold text-forest-800 dark:border-forest-800 dark:bg-forest-950/70 dark:text-forest-200">
                                        <Award className="h-3.5 w-3.5" />
                                        Rekomendasi Level Anda
                                    </span>
                                    <h2 className="mt-3 text-2xl font-bold tracking-tight text-ink sm:text-3xl dark:text-white">
                                        {recommendation.label}
                                    </h2>
                                </div>
                                <div className="rounded-2xl border border-stone-200 bg-paper px-5 py-3 text-center dark:border-stone-700 dark:bg-ink-dark">
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                                        Skor Evaluasi
                                    </p>
                                    <p className="mt-0.5 text-3xl font-bold tabular-nums text-forest-700 dark:text-forest-300">
                                        {score}
                                        <span className="text-sm font-medium text-stone-400">/100</span>
                                    </p>
                                    <p className="text-[11px] text-stone-500">
                                        {correctCount} dari {QUESTIONS.length} benar
                                    </p>
                                </div>
                            </div>

                            <p className="mt-4 text-sm leading-relaxed text-stone-600 dark:text-stone-300">
                                {recommendation.description}
                            </p>
                            <div className="mt-4 rounded-xl border border-stone-200 bg-paper px-4 py-3 text-xs leading-relaxed text-stone-700 dark:border-stone-700 dark:bg-ink-dark dark:text-stone-300">
                                <span className="font-semibold text-ink dark:text-white">Saran Program:</span>{' '}
                                {recommendation.suggestedFocus}
                            </div>

                            <div className="mt-6 flex flex-wrap items-center gap-3">
                                <Link
                                    href={`/register?level=${encodeURIComponent(recommendation.level)}&score=${score}`}
                                    className="inline-flex items-center gap-2 rounded-xl bg-forest-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-forest-800 dark:bg-forest-600 dark:hover:bg-forest-500"
                                >
                                    Lanjut Daftar dengan Level {recommendation.level}
                                    <ArrowRight className="h-4 w-4" />
                                </Link>
                                <button
                                    type="button"
                                    onClick={handleReset}
                                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-stone-200 px-4 py-2.5 text-sm font-semibold text-stone-700 transition hover:bg-paper-muted dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
                                >
                                    <RotateCcw className="h-4 w-4" />
                                    Ulangi Tes
                                </button>
                            </div>
                        </div>

                        {/* Answer Breakdown */}
                        <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs dark:border-stone-800 dark:bg-surface-dark">
                            <h3 className="text-sm font-bold text-ink dark:text-white">Ringkasan Jawaban</h3>
                            <div className="mt-4 divide-y divide-stone-100 dark:divide-stone-800">
                                {QUESTIONS.map((q, idx) => {
                                    const chosen = answers[q.id];
                                    const isCorrect = chosen === q.answerIndex;
                                    return (
                                        <div key={q.id} className="py-3 text-xs">
                                            <div className="flex items-start justify-between gap-3">
                                                <p className="font-medium text-ink dark:text-stone-200">
                                                    {idx + 1}. {q.prompt}
                                                </p>
                                                <span
                                                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                                        isCorrect
                                                            ? 'bg-forest-50 text-forest-800 dark:bg-forest-950/70 dark:text-forest-300'
                                                            : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                                                    }`}
                                                >
                                                    {isCorrect ? 'Benar' : 'Perlu Latihan'}
                                                </span>
                                            </div>
                                            {!isCorrect && (
                                                <p className="mt-1 text-stone-500 dark:text-stone-400">
                                                    Jawaban Anda:{' '}
                                                    <span className="line-through">
                                                        {chosen !== undefined ? q.options[chosen] : '—'}
                                                    </span>{' '}
                                                    • Jawaban tepat:{' '}
                                                    <span className="font-semibold text-forest-700 dark:text-forest-300">
                                                        {q.options[q.answerIndex]}
                                                    </span>
                                                </p>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
