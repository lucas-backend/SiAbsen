import type { ReactNode } from 'react';
import InputError from '@/components/input-error';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

export type FieldControlProps = {
    id: string;
    'aria-invalid': boolean;
    'aria-describedby': string | undefined;
};

type FormFieldProps = {
    id: string;
    label: string;
    required?: boolean;
    hint?: ReactNode;
    error?: string;
    className?: string;
    children: (control: FieldControlProps) => ReactNode;
};

export default function FormField({
    id,
    label,
    required,
    hint,
    error,
    className,
    children,
}: FormFieldProps) {
    const hintId = hint ? `${id}-hint` : undefined;
    const errorId = error ? `${id}-error` : undefined;

    return (
        <div className={cn('grid gap-2', className)}>
            <Label htmlFor={id}>
                {label}
                {required && (
                    <>
                        <span aria-hidden="true" className="text-destructive">
                            *
                        </span>
                        <span className="sr-only">(wajib)</span>
                    </>
                )}
            </Label>
            {children({
                id,
                'aria-invalid': Boolean(error),
                'aria-describedby':
                    [hintId, errorId].filter(Boolean).join(' ') || undefined,
            })}
            {hint && (
                <p id={hintId} className="text-muted-foreground text-xs">
                    {hint}
                </p>
            )}
            <InputError id={errorId} message={error} />
        </div>
    );
}
