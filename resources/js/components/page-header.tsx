import { Link } from '@inertiajs/react';
import type { InertiaLinkProps } from '@inertiajs/react';
import { ChevronLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

type PageHeaderProps = {
    title: string;
    eyebrow?: string;
    backHref?: NonNullable<InertiaLinkProps['href']>;
    actions?: ReactNode;
    /** Lebar isi header, agar sejajar dengan isi halaman. */
    className?: string;
};

export default function PageHeader({
    title,
    eyebrow,
    backHref,
    actions,
    className,
}: PageHeaderProps) {
    return (
        <header className="bg-brand text-brand-foreground pt-12 pb-6 md:pt-6">
            <div
                className={cn(
                    'mx-auto flex w-full max-w-6xl items-center gap-2 px-4 md:px-6',
                    className,
                )}
            >
                {backHref && (
                    <Link
                        href={backHref}
                        aria-label="Kembali"
                        className="-ml-2 flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-white/10"
                    >
                        <ChevronLeft size={28} aria-hidden="true" />
                    </Link>
                )}
                <div className="min-w-0 flex-1">
                    {eyebrow && <p className="text-xs opacity-80">{eyebrow}</p>}
                    <h1 className="text-xl font-bold tracking-wide">{title}</h1>
                </div>
                {actions}
            </div>
        </header>
    );
}
