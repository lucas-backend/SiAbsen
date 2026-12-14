import StatusBadge from '@/components/status-badge';
import { Skeleton } from '@/components/ui/skeleton';
import { requestStatusMeta } from '@/lib/attendance-status';
import { formatDate, formatRange } from '@/lib/format';
import type { AttendanceRequestItem } from '@/types';

type MyRequestsListProps = {
    requests: AttendanceRequestItem[];
    isLoading: boolean;
    error: string | null;
    onRetry: () => void;
};

export default function MyRequestsList({
    requests,
    isLoading,
    error,
    onRetry,
}: MyRequestsListProps) {
    return (
        <section aria-labelledby="my-requests-title">
            <h2 id="my-requests-title" className="text-brand mb-3 font-bold">
                Pengajuan Saya
            </h2>

            {isLoading ? (
                <div className="space-y-3" aria-busy="true">
                    <span className="sr-only">Memuat pengajuan...</span>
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
                        onClick={onRetry}
                        className="mt-2 min-h-11 font-semibold underline"
                    >
                        Coba lagi
                    </button>
                </div>
            ) : requests.length === 0 ? (
                <p className="py-4 text-center text-sm text-gray-600">
                    Belum ada pengajuan.
                </p>
            ) : (
                <ul className="space-y-3">
                    {requests.map((request) => (
                        <li
                            key={request.id}
                            className="flex items-start justify-between gap-3 rounded-xl border border-gray-100 bg-white p-4 shadow-sm"
                        >
                            <div className="min-w-0">
                                <p className="text-sm font-bold text-gray-900">
                                    {request.subject_name ?? 'Sesi Absensi'}
                                </p>
                                <p className="mt-1 text-xs text-gray-600">
                                    {formatDate(request.session_date)} ·{' '}
                                    {formatRange(
                                        request.start_at,
                                        request.end_at,
                                    )}
                                </p>
                                <p className="mt-1 text-xs text-gray-600">
                                    {request.requested_status_label}
                                </p>
                            </div>
                            <StatusBadge
                                {...requestStatusMeta(request.status)}
                            />
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}
