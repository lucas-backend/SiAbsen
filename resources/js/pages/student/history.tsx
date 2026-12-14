import { useCallback, useEffect, useState } from 'react';
import { Head } from '@inertiajs/react';
import PageHeader from '@/components/page-header';
import StandalonePage from '@/components/standalone-page';
import StatusBadge from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ApiError, apiRequest } from '@/lib/api';
import { attendanceStatusMeta } from '@/lib/attendance-status';
import { formatRange, formatWeekdayDate } from '@/lib/format';
import { dashboard } from '@/routes';
import attendance from '@/routes/attendance';
import type {
    AttendanceRecordStatus,
    StudentAttendanceHistoryItem,
} from '@/types';

const PAGE_SIZE = 20;

const SUMMARY: AttendanceRecordStatus[] = [
    'HADIR',
    'TERLAMBAT',
    'IZIN',
    'SAKIT',
    'TIDAK_HADIR',
];

/** "2026-12" menjadi "Desember 2026". */
function monthLabel(month: string): string {
    return new Date(`${month}-01T00:00:00`).toLocaleDateString('id-ID', {
        month: 'long',
        year: 'numeric',
    });
}

export default function StudentHistory() {
    const [items, setItems] = useState<StudentAttendanceHistoryItem[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [month, setMonth] = useState('');
    const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
    const [now, setNow] = useState(() => Date.now());

    const load = useCallback(async () => {
        try {
            const response = await apiRequest<{
                data: StudentAttendanceHistoryItem[];
            }>(attendance.me().url);

            setItems(response.data);
            setNow(Date.now());
            setError(null);
        } catch (requestError) {
            setError(
                requestError instanceof ApiError
                    ? requestError.message
                    : 'Gagal memuat riwayat kehadiran.',
            );
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        void load();
    }, [load]);

    const retry = () => {
        setIsLoading(true);
        setError(null);
        void load();
    };

    const hasEnded = (item: StudentAttendanceHistoryItem) =>
        now > new Date(item.end_at).getTime();

    const months = [
        ...new Set(items.map((item) => item.session_date.slice(0, 7))),
    ];
    const filtered = month
        ? items.filter((item) => item.session_date.startsWith(month))
        : items;

    // Sesi yang belum berakhir belum dihitung sebagai tidak hadir.
    const count = (status: AttendanceRecordStatus) =>
        filtered.filter(
            (item) =>
                item.status === status &&
                (status !== 'TIDAK_HADIR' || hasEnded(item)),
        ).length;

    return (
        <>
            <Head title="Riwayat Kehadiran" />
            <StandalonePage className="pb-8">
                <PageHeader
                    title="Riwayat Kehadiran"
                    backHref={dashboard()}
                    className="max-w-2xl"
                />

                <div className="mx-auto w-full max-w-2xl space-y-4 px-5 pt-6">
                    {isLoading ? (
                        <div className="space-y-3" aria-busy="true">
                            <span className="sr-only">Memuat riwayat...</span>
                            <Skeleton className="h-20 w-full rounded-xl" />
                            <Skeleton className="h-20 w-full rounded-xl" />
                        </div>
                    ) : error ? (
                        <div
                            role="alert"
                            className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
                        >
                            <p>{error}</p>
                            <button
                                type="button"
                                onClick={retry}
                                className="mt-2 min-h-11 font-semibold underline"
                            >
                                Coba lagi
                            </button>
                        </div>
                    ) : items.length === 0 ? (
                        <p className="py-10 text-center text-sm text-gray-600">
                            Belum ada riwayat kehadiran.
                        </p>
                    ) : (
                        <>
                            <div>
                                <label
                                    htmlFor="month"
                                    className="mb-1 block text-xs font-bold text-gray-600"
                                >
                                    Bulan
                                </label>
                                <select
                                    id="month"
                                    value={month}
                                    onChange={(event) => {
                                        setMonth(event.target.value);
                                        setVisibleCount(PAGE_SIZE);
                                    }}
                                    className="focus:ring-brand min-h-11 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-900 focus:ring-2 focus:outline-none"
                                >
                                    <option value="">Semua bulan</option>
                                    {months.map((value) => (
                                        <option key={value} value={value}>
                                            {monthLabel(value)}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <dl className="grid grid-cols-3 gap-3">
                                {SUMMARY.map((status) => (
                                    <div
                                        key={status}
                                        className="rounded-xl border border-gray-100 bg-white p-3 text-center shadow-sm"
                                    >
                                        <dt className="text-xs font-bold text-gray-600">
                                            {attendanceStatusMeta(status).label}
                                        </dt>
                                        <dd className="text-brand mt-1 text-xl font-bold">
                                            {count(status)}
                                        </dd>
                                    </div>
                                ))}
                            </dl>

                            <ul className="space-y-3">
                                {filtered.slice(0, visibleCount).map((item) => (
                                    <li
                                        key={item.session_id}
                                        className="flex items-start justify-between gap-3 rounded-xl border border-gray-100 bg-white p-4 shadow-sm"
                                    >
                                        <div className="min-w-0">
                                            <h2 className="text-sm font-bold text-gray-900">
                                                {item.subject_name ??
                                                    'Sesi Absensi'}
                                            </h2>
                                            <p className="mt-1 text-xs text-gray-600">
                                                {item.class_name ?? '-'}
                                            </p>
                                            <p className="mt-1 text-xs text-gray-600">
                                                {formatWeekdayDate(
                                                    item.session_date,
                                                )}{' '}
                                                ·{' '}
                                                {formatRange(
                                                    item.start_at,
                                                    item.end_at,
                                                )}
                                            </p>
                                        </div>
                                        <StatusBadge
                                            {...attendanceStatusMeta(
                                                item.status,
                                                { ended: hasEnded(item) },
                                            )}
                                        />
                                    </li>
                                ))}
                            </ul>

                            {filtered.length > visibleCount && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    className="min-h-11 w-full"
                                    onClick={() =>
                                        setVisibleCount(
                                            (previous) => previous + PAGE_SIZE,
                                        )
                                    }
                                >
                                    Tampilkan lebih banyak
                                </Button>
                            )}
                        </>
                    )}
                </div>
            </StandalonePage>
        </>
    );
}
