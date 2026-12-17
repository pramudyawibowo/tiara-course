interface BrandLogoProps {
    size?: 'sm' | 'md' | 'lg';
    showText?: boolean;
    showSubtitle?: boolean;
    className?: string;
}

const sizeMap = {
    sm: 'h-8 w-8 rounded-lg',
    md: 'h-9 w-9 rounded-xl',
    lg: 'h-11 w-11 rounded-xl',
};

export default function BrandLogo({
    size = 'md',
    showText = true,
    showSubtitle = true,
    className = '',
}: BrandLogoProps) {
    return (
        <span className={`inline-flex items-center gap-2.5 ${className}`}>
            <img
                src="/images/logo.png"
                alt="Logo Tiara Course"
                width={44}
                height={44}
                decoding="async"
                className={`${sizeMap[size]} shrink-0 object-cover shadow-xs ring-1 ring-black/5 dark:ring-white/10`}
            />
            {showText && (
                <span>
                    <span className="block text-sm font-bold leading-none tracking-tight text-ink dark:text-white">
                        Tiara Course
                    </span>
                    {showSubtitle && (
                        <span className="mt-0.5 block text-[11px] font-medium tracking-wide text-stone-500 dark:text-stone-400">
                            English Academy
                        </span>
                    )}
                </span>
            )}
        </span>
    );
}
