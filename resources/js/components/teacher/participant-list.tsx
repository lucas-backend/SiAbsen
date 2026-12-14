import { useState } from 'react';
import { AlertCircle, MapPin } from 'lucide-react';
import StatusBadge from '@/components/status-badge';
import { attendanceStatusMeta } from '@/lib/attendance-status';
import { formatClock } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { AttendanceParticipant } from '@/types';

type ClassFilter = 'semua' | 'hadir' | 'belum';

type ParticipantListProps = {
    /** `null` bila belum ada sesi yang dipilih. */
    participants: AttendanceParticipant[] | null;
    /** Sesi sudah berakhir, sehingga "belum absen" berarti tidak hadir. */
    ended: boolean;
    onShowQr: () => void;
};

const isPresent = (participant: AttendanceParticipant) =>
    participant.status === 'HADIR' || participant.status === 'TERLAMBAT';

export default function ParticipantList({
    participants,
    ended,
    onShowQr,
}: ParticipantListProps) {
    const [filter, setFilter] = useState<ClassFilter>('semua');
    const all = participants ?? [];
    const present = all.filter(isPresent);
    const missing = all.filter(
        (participant) => participant.status === 'TIDAK_HADIR',
    );
    const visible = { semua: all, hadir: present, belum: missing }[filter];
    const missingLabel = ended ? 'Tidak Hadir' : 'Belum Absen';

    const filters = [
        { key: 'semua', label: 'Semua', count: all.length },
        { key: 'hadir', label: 'Hadir', count: present.length },
        { key: 'belum', label: missingLabel, count: missing.length },
    ] as const;

    return (
        <div>
            <div className="flex gap-2 overflow-x-auto border-b border-gray-200 bg-white px-4 py-4 md:mx-6 md:mt-6 md:rounded-t-xl md:border-x md:border-t">
                {filters.map((item) => (
                    <button
                        key={item.key}
                        type="button"
                        aria-pressed={filter === item.key}
                        onClick={() => setFilter(item.key)}
                        className={cn(
                            'flex min-h-11 shrink-0 items-center gap-2 rounded-full px-4 text-xs font-bold',
                            filter === item.key
                                ? 'bg-brand text-brand-foreground'
                                : 'border border-gray-300 text-gray-700',
                        )}
                    >
                        {item.label}
                        <span className="rounded-full bg-black/10 px-1.5 py-0.5 text-xs">
                            {item.count}
                        </span>
                    </button>
                ))}
                <button
                    type="button"
                    onClick={onShowQr}
                    className="text-brand ml-auto min-h-11 shrink-0 px-2 text-xs font-semibold"
                >
                    &larr; QR Code
                </button>
            </div>

            <div className="flex items-center gap-3 border-b border-gray-200 bg-gray-100 px-4 py-2 text-sm text-gray-700 md:mx-6 md:rounded-b-xl md:border-x">
                <div className="bg-brand text-brand-foreground rounded p-1">
                    <AlertCircle size={16} aria-hidden="true" />
                </div>
                {missing.length} siswa {missingLabel.toLowerCase()}
            </div>

            {participants === null ? (
                <p className="py-10 text-center text-sm text-gray-600">
                    Belum ada sesi absensi yang dipilih.
                </p>
            ) : visible.length === 0 ? (
                <p className="py-10 text-center text-sm text-gray-600">
                    Tidak ada data untuk filter ini.
                </p>
            ) : (
                <ul className="grid gap-3 p-4 md:grid-cols-2 md:px-6 xl:grid-cols-3">
                    {visible.map((participant) => (
                        <li
                            key={participant.student_id}
                            className="flex items-center justify-between gap-3 rounded-xl border-l-4 border-l-gray-200 bg-white p-4 shadow-sm"
                        >
                            <div className="min-w-0">
                                <h2 className="text-sm font-bold text-gray-900">
                                    {participant.name}
                                </h2>
                                <p className="mt-1 text-xs text-gray-600">
                                    NIS {participant.student_number ?? '-'}
                                </p>
                                {participant.location_status ===
                                    'DI_LUAR_RADIUS' && (
                                    <p className="mt-1 flex items-center gap-1 text-xs font-medium text-amber-800">
                                        <MapPin size={12} aria-hidden="true" />
                                        Di luar radius
                                        {participant.distance_meters !== null &&
                                            `, ±${participant.distance_meters} m`}
                                    </p>
                                )}
                            </div>
                            <div className="flex shrink-0 flex-col items-end gap-1">
                                {participant.scanned_at && (
                                    <p className="text-xs text-gray-600">
                                        {formatClock(participant.scanned_at)}
                                    </p>
                                )}
                                <StatusBadge
                                    {...attendanceStatusMeta(
                                        participant.status,
                                        { ended },
                                    )}
                                />
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
