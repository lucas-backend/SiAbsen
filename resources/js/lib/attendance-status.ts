import type {
    AttendanceRecordStatus,
    AttendanceRequestStatus,
    LocationStatus,
} from '@/types';

export type StatusMeta = {
    label: string;
    className: string;
};

// Label harus sama dengan `label()` pada enum PHP di app/Enums.
const ATTENDANCE: Record<AttendanceRecordStatus, StatusMeta> = {
    HADIR: { label: 'Hadir', className: 'bg-emerald-100 text-emerald-700' },
    TERLAMBAT: { label: 'Terlambat', className: 'bg-amber-100 text-amber-700' },
    IZIN: { label: 'Izin', className: 'bg-sky-100 text-sky-700' },
    SAKIT: { label: 'Sakit', className: 'bg-violet-100 text-violet-700' },
    TIDAK_HADIR: {
        label: 'Tidak Hadir',
        className: 'bg-rose-100 text-rose-700',
    },
};

const REQUEST: Record<AttendanceRequestStatus, StatusMeta> = {
    PENDING: { label: 'Menunggu', className: 'bg-amber-100 text-amber-700' },
    APPROVED: {
        label: 'Disetujui',
        className: 'bg-emerald-100 text-emerald-700',
    },
    REJECTED: { label: 'Ditolak', className: 'bg-rose-100 text-rose-700' },
};

const LOCATION: Record<LocationStatus, StatusMeta> = {
    SESUAI: { label: 'Sesuai', className: 'bg-emerald-100 text-emerald-700' },
    DI_LUAR_RADIUS: {
        label: 'Di Luar Radius',
        className: 'bg-rose-100 text-rose-700',
    },
    TIDAK_TERVERIFIKASI: {
        label: 'Tidak Terverifikasi',
        className: 'bg-gray-200 text-gray-700',
    },
};

/**
 * `ended: false` berarti sesi belum berakhir, sehingga "tidak hadir" masih
 * bisa berubah dan ditampilkan sebagai "Belum Absen".
 */
export function attendanceStatusMeta(
    status: AttendanceRecordStatus,
    { ended = true }: { ended?: boolean } = {},
): StatusMeta {
    if (status === 'TIDAK_HADIR' && !ended) {
        return { label: 'Belum Absen', className: 'bg-gray-200 text-gray-700' };
    }

    return ATTENDANCE[status];
}

export function requestStatusMeta(status: AttendanceRequestStatus): StatusMeta {
    return REQUEST[status];
}

export function locationStatusMeta(status: LocationStatus | null): StatusMeta {
    return status
        ? LOCATION[status]
        : { label: '-', className: 'bg-gray-200 text-gray-700' };
}
