import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type PaginationProps = {
    page: number;
    lastPage: number;
    onPageChange: (page: number) => void;
    disabled?: boolean;
    className?: string;
};

export default function Pagination({
    page,
    lastPage,
    onPageChange,
    disabled,
    className,
}: PaginationProps) {
    if (lastPage <= 1) {
        return null;
    }

    return (
        <nav
            aria-label="Halaman data"
            className={cn('flex items-center justify-between gap-3', className)}
        >
            <Button
                type="button"
                variant="outline"
                className="min-h-11"
                disabled={disabled || page <= 1}
                onClick={() => onPageChange(page - 1)}
            >
                <ChevronLeft aria-hidden="true" /> Sebelumnya
            </Button>
            <p className="text-muted-foreground text-sm">
                Halaman {page} dari {lastPage}
            </p>
            <Button
                type="button"
                variant="outline"
                className="min-h-11"
                disabled={disabled || page >= lastPage}
                onClick={() => onPageChange(page + 1)}
            >
                Berikutnya <ChevronRight aria-hidden="true" />
            </Button>
        </nav>
    );
}
