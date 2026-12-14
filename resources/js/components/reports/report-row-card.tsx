import { ExternalLink } from 'lucide-react';
import StatusBadge from '@/components/status-badge';
import {
    attendanceStatusMeta,
    locationStatusMeta,
} from '@/lib/attendance-status';
import { formatClock, formatDate } from '@/lib/format';
import type { ReportRow } from '@/types';

export function ReportStatusBadge({ row }: { row: ReportRow }) {
    return (
        <StatusBadge
            label={
                row.late_minutes
                    ? `${row.status_label} +${row.late_minutes}m`
                    : row.status_label
            }
            className={attendanceStatusMeta(row.status).className}
        />
    );
}

export function ReportLocation({ row }: { row: ReportRow }) {
    const hasCoordinates = row.latitude !== null && row.longitude !== null;

    return (
        <div className="flex flex-wrap items-center gap-2">
            <StatusBadge {...locationStatusMeta(row.location_status)} />
            {row.distance_meters !== null && (
                <span className="text-muted-foreground text-xs">
                    {row.distance_meters}m
                </span>
            )}
            {hasCoordinates && (
                <a
                    href={`https://www.google.com/maps?q=${row.latitude},${row.longitude}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-brand flex size-11 items-center justify-center hover:underline"
                    aria-label={`Lihat lokasi ${row.student_name} di peta`}
                    title="Lihat di peta"
                >
                    <ExternalLink size={14} aria-hidden="true" />
                </a>
            )}
        </div>
    );
}

/** Satu baris rekap sebagai kartu, untuk layar di bawah `md`. */
export default function ReportRowCard({ row }: { row: ReportRow }) {
    const details = [
        { label: 'Kelas', value: row.class_name ?? '-' },
        { label: 'Mapel', value: row.subject_name ?? '-' },
        { label: 'Tanggal', value: formatDate(row.session_date) },
        { label: 'Waktu', value: formatClock(row.scanned_at) },
    ];

    return (
        <li className="space-y-3 p-4">
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <p className="font-semibold break-words">
                        {row.student_name}
                    </p>
                    <p className="text-muted-foreground text-xs">
                        NIS: {row.student_number ?? '-'}
                    </p>
                </div>
                <div className="shrink-0">
                    <ReportStatusBadge row={row} />
                </div>
            </div>

            <dl className="grid grid-cols-2 gap-2 text-sm">
                {details.map((detail) => (
                    <div key={detail.label} className="min-w-0">
                        <dt className="text-muted-foreground text-xs">
                            {detail.label}
                        </dt>
                        <dd className="break-words">{detail.value}</dd>
                    </div>
                ))}
            </dl>

            <div>
                <p className="text-muted-foreground text-xs">Lokasi</p>
                <ReportLocation row={row} />
            </div>
        </li>
    );
}
