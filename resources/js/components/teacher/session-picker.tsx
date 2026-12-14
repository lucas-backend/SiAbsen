import { formatDate, formatRange, todayInSchool } from '@/lib/format';
import type { AttendanceSession } from '@/types';

function sessionLabel(session: AttendanceSession): string {
    const subject = session.subject_name ?? 'Mata pelajaran';
    const className = session.class_name ?? 'Kelas';

    return `${subject} – ${className}, ${formatDate(session.session_date)} ${formatRange(session.start_at, session.end_at)}`;
}

type SessionPickerProps = {
    sessions: AttendanceSession[];
    value: number | null;
    onChange: (sessionId: number) => void;
    className?: string;
};

export default function SessionPicker({
    sessions,
    value,
    onChange,
    className,
}: SessionPickerProps) {
    const today = todayInSchool();
    const groups = [
        {
            label: 'Hari ini',
            items: sessions.filter((s) => s.session_date === today),
        },
        {
            label: 'Mendatang',
            items: sessions.filter((s) => s.session_date > today),
        },
        {
            label: 'Sebelumnya',
            items: sessions.filter((s) => s.session_date < today),
        },
    ];

    return (
        <div className={className}>
            <label
                htmlFor="session-picker"
                className="mb-1 block text-xs font-bold text-gray-600"
            >
                Sesi
            </label>
            <select
                id="session-picker"
                value={value ?? ''}
                onChange={(event) => onChange(Number(event.target.value))}
                disabled={sessions.length === 0}
                className="focus:ring-brand min-h-11 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-900 focus:ring-2 focus:outline-none"
            >
                {sessions.length === 0 && (
                    <option value="">Belum ada sesi</option>
                )}
                {groups
                    .filter((group) => group.items.length > 0)
                    .map((group) => (
                        <optgroup key={group.label} label={group.label}>
                            {group.items.map((session) => (
                                <option key={session.id} value={session.id}>
                                    {sessionLabel(session)}
                                </option>
                            ))}
                        </optgroup>
                    ))}
            </select>
        </div>
    );
}
