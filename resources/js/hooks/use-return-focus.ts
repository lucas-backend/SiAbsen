import { useRef } from 'react';

/**
 * Untuk dialog terkontrol tanpa `DialogTrigger`: Radix tidak tahu elemen
 * pembukanya, jadi fokus dicatat saat dibuka dan dikembalikan saat ditutup.
 */
export function useReturnFocus() {
    const openerRef = useRef<HTMLElement | null>(null);

    return {
        onOpenAutoFocus: () => {
            openerRef.current = document.activeElement as HTMLElement | null;
        },
        onCloseAutoFocus: (event: Event) => {
            if (openerRef.current?.isConnected) {
                event.preventDefault();
                openerRef.current.focus();
            }
        },
    };
}
