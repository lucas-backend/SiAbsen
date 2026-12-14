import type { StatusMeta } from '@/lib/attendance-status';
import { cn } from '@/lib/utils';

export default function StatusBadge({ label, className }: StatusMeta) {
    return (
        <span
            className={cn(
                'inline-block rounded-md px-2 py-1 text-xs font-bold whitespace-nowrap',
                className,
            )}
        >
            {label}
        </span>
    );
}
