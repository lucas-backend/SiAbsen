import { AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
} from '@/components/ui/dialog';
import { useReturnFocus } from '@/hooks/use-return-focus';

export interface AlertModalProps {
    isOpen: boolean;
    onClose: () => void;
    title?: string;
    message: string;
}

export default function OutOfRangeAlertModal({
    isOpen,
    onClose,
    title = 'Peringatan',
    message,
}: AlertModalProps) {
    const focusProps = useReturnFocus();

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
            <DialogContent
                className="justify-items-center rounded-3xl text-center sm:max-w-sm [&>button]:hidden"
                {...focusProps}
            >
                <div className="bg-brand text-brand-foreground rounded-full p-4">
                    <AlertCircle
                        size={48}
                        strokeWidth={2.5}
                        aria-hidden="true"
                    />
                </div>
                <DialogTitle className="text-muted-foreground text-sm font-medium">
                    {title}
                </DialogTitle>
                <DialogDescription className="text-foreground text-[15px] leading-snug font-semibold whitespace-pre-line">
                    {message}
                </DialogDescription>
                <Button
                    type="button"
                    className="min-h-11 w-full"
                    onClick={onClose}
                >
                    Mengerti
                </Button>
            </DialogContent>
        </Dialog>
    );
}
