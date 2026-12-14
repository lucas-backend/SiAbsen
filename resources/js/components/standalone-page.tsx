import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * Pembungkus halaman tanpa sidebar. Desainnya memang terang, jadi class
 * `light` mengembalikan token warna terang walau `html` sedang mode gelap.
 */
export default function StandalonePage({
    className,
    children,
}: {
    className?: string;
    children: ReactNode;
}) {
    return (
        <div
            className={cn(
                'light text-foreground min-h-dvh bg-slate-50',
                className,
            )}
        >
            {children}
        </div>
    );
}
