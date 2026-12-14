const LOCALE = 'id-ID';

type DateValue = string | Date | null | undefined;

function toDate(value: DateValue): Date | null {
    if (!value) {
        return null;
    }

    if (value instanceof Date) {
        return value;
    }

    // Tanggal tanpa jam ("2026-01-31") ditafsirkan sebagai waktu lokal agar
    // tidak bergeser sehari di zona waktu di belakang UTC.
    const date = new Date(
        /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00` : value,
    );

    return Number.isNaN(date.getTime()) ? null : date;
}

/** Contoh: "5 Jan 2026". */
export function formatDate(value: DateValue): string {
    return (
        toDate(value)?.toLocaleDateString(LOCALE, {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
        }) ?? '-'
    );
}

/** Contoh: "Senin, 5 Januari 2026". */
export function formatLongDate(value: DateValue): string {
    return (
        toDate(value)?.toLocaleDateString(LOCALE, {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric',
        }) ?? '-'
    );
}

/** Contoh: "Senin, 5 Jan 2026". */
export function formatWeekdayDate(value: DateValue): string {
    return (
        toDate(value)?.toLocaleDateString(LOCALE, {
            weekday: 'long',
            day: 'numeric',
            month: 'short',
            year: 'numeric',
        }) ?? '-'
    );
}

/** "2026-12" menjadi "Desember 2026". */
export function formatMonth(month: string): string {
    return (
        toDate(`${month}-01`)?.toLocaleDateString(LOCALE, {
            month: 'long',
            year: 'numeric',
        }) ?? '-'
    );
}

/** Contoh: "07.30". */
export function formatClock(value: DateValue): string {
    return (
        toDate(value)?.toLocaleTimeString(LOCALE, {
            hour: '2-digit',
            minute: '2-digit',
        }) ?? '-'
    );
}

export function formatRange(start: DateValue, end: DateValue): string {
    return `${formatClock(start)}-${formatClock(end)}`;
}

/** Hitung mundur: "04:09" atau "01:04:09". */
export function formatDuration(milliseconds: number | null): string {
    if (milliseconds === null) {
        return '-';
    }

    const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000));
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    const pad = (value: number) => String(value).padStart(2, '0');

    return hours > 0
        ? `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
        : `${pad(minutes)}:${pad(seconds)}`;
}

/** Tanggal hari ini menurut zona waktu sekolah, format YYYY-MM-DD. */
export function todayInSchool(): string {
    return new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Jakarta',
    }).format(new Date());
}
