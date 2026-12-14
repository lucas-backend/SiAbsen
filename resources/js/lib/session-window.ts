import { formatDuration } from '@/lib/format';
import type { AttendanceSession } from '@/types';

export type SessionPhase = 'none' | 'upcoming' | 'open' | 'running' | 'ended';

export type SessionWindow = {
    phase: SessionPhase;
    /** `true` bila server menerima scan saat ini. */
    active: boolean;
    label: string;
};

/** Keadaan jendela scan sebuah sesi, mengikuti aturan `AttendanceService`. */
export function sessionWindow(
    session: AttendanceSession | null,
    now: number,
): SessionWindow {
    if (!session) {
        return { phase: 'none', active: false, label: 'Tidak ada sesi' };
    }

    const opensAt = new Date(session.scan_opens_at).getTime();
    const startAt = new Date(session.start_at).getTime();
    const endAt = new Date(session.end_at).getTime();

    if (now > endAt) {
        return { phase: 'ended', active: false, label: 'Sesi berakhir' };
    }

    if (now < opensAt) {
        return {
            phase: 'upcoming',
            active: false,
            label: `Scan dibuka dalam ${formatDuration(opensAt - now)}`,
        };
    }

    if (now < startAt) {
        return { phase: 'open', active: true, label: 'Scan sudah dibuka' };
    }

    return {
        phase: 'running',
        active: true,
        label: `Sisa waktu ${formatDuration(endAt - now)}`,
    };
}
