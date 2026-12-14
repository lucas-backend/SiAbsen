import { useCallback, useEffect, useState } from 'react';
import { Head } from '@inertiajs/react';
import { Check, Loader2, X } from 'lucide-react';
import { toast } from 'sonner';
import ConfirmDialog from '@/components/confirm-dialog';
import StatusBadge from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { ApiError, apiRequest } from '@/lib/api';
import {
    attendanceStatusMeta,
    requestStatusMeta,
} from '@/lib/attendance-status';
import { formatRange, formatWeekdayDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import attendance from '@/routes/attendance';
import type { AttendanceRequestItem, AttendanceRequestStatus } from '@/types';

type StatusFilter = 'ALL' | AttendanceRequestStatus;
type Decision = 'APPROVED' | 'REJECTED';
type StatusCounts = Record<AttendanceRequestStatus, number>;

const FILTERS: { key: StatusFilter; label: string }[] = [
    { key: 'ALL', label: 'Semua' },
    { key: 'PENDING', label: 'Menunggu' },
    { key: 'APPROVED', label: 'Disetujui' },
    { key: 'REJECTED', label: 'Ditolak' },
];

function sessionDetails(item: AttendanceRequestItem): string {
    return [
        item.class_name ?? '-',
        item.subject_name ?? '-',
        formatWeekdayDate(item.session_date),
        formatRange(item.start_at, item.end_at),
    ].join(' · ');
}

export default function AttendanceRequestsPage() {
    const [requests, setRequests] = useState<AttendanceRequestItem[]>([]);
    const [counts, setCounts] = useState<StatusCounts>({
        PENDING: 0,
        APPROVED: 0,
        REJECTED: 0,
    });
    const [filter, setFilter] = useState<StatusFilter>('PENDING');
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [decision, setDecision] = useState<{
        item: AttendanceRequestItem;
        status: Decision;
    } | null>(null);
    const [isReviewing, setIsReviewing] = useState(false);

    const load = useCallback(async () => {
        setIsLoading(true);

        try {
            const response = await apiRequest<{
                data: AttendanceRequestItem[];
                meta: { counts: StatusCounts };
            }>(
                attendance.requests.index.url({
                    query: filter === 'ALL' ? {} : { status: filter },
                }),
            );

            setRequests(response.data);
            setCounts(response.meta.counts);
            setError(null);
        } catch (requestError) {
            setError(
                requestError instanceof ApiError
                    ? requestError.message
                    : 'Gagal memuat daftar pengajuan izin.',
            );
        } finally {
            setIsLoading(false);
        }
    }, [filter]);

    useEffect(() => {
        void load();
    }, [load]);

    const handleReview = async () => {
        if (!decision) {
            return;
        }

        const { item, status } = decision;

        setIsReviewing(true);

        try {
            const response = await apiRequest<{ data: AttendanceRequestItem }>(
                attendance.requests.review({
                    attendanceRequest: item.id,
                }).url,
                { method: 'PATCH', body: { status } },
            );

            setRequests((previous) => {
                const updated = previous.map((request) =>
                    request.id === item.id ? response.data : request,
                );

                return filter === 'PENDING'
                    ? updated.filter((request) => request.status === 'PENDING')
                    : updated;
            });
            setCounts((previous) => ({
                ...previous,
                PENDING: Math.max(0, previous.PENDING - 1),
                [status]: previous[status] + 1,
            }));

            toast.success(
                status === 'APPROVED'
                    ? 'Pengajuan disetujui.'
                    : 'Pengajuan ditolak.',
            );
        } catch (requestError) {
            toast.error(
                requestError instanceof ApiError
                    ? requestError.message
                    : 'Gagal meninjau pengajuan.',
            );

            // Mungkin sudah ditinjau orang lain; ambil keadaan terbaru.
            void load();
        } finally {
            setIsReviewing(false);
            setDecision(null);
        }
    };

    const countFor = (key: StatusFilter) =>
        key === 'ALL'
            ? counts.PENDING + counts.APPROVED + counts.REJECTED
            : counts[key];

    const dialogDescription = decision
        ? [
              `${decision.item.student_name ?? 'Siswa'} · ${decision.item.requested_status_label} · ${decision.item.subject_name ?? '-'} · ${formatWeekdayDate(decision.item.session_date)}.`,
              'Keputusan ini tidak bisa diubah.',
              decision.status === 'APPROVED'
                  ? `Status kehadiran siswa akan menjadi ${decision.item.requested_status_label}.`
                  : 'Status kehadiran siswa tidak berubah.',
          ].join(' ')
        : '';

    return (
        <>
            <Head title="Persetujuan Izin" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div>
                    <h1 className="text-brand text-xl font-bold">
                        Persetujuan Izin & Sakit
                    </h1>
                    <p className="text-muted-foreground text-sm">
                        Tinjau pengajuan izin dan sakit dari siswa.
                    </p>
                </div>

                <div className="flex flex-wrap gap-2">
                    {FILTERS.map((item) => (
                        <button
                            key={item.key}
                            type="button"
                            aria-pressed={filter === item.key}
                            onClick={() => setFilter(item.key)}
                            className={cn(
                                'flex min-h-11 items-center gap-2 rounded-full px-4 text-xs font-bold transition-colors',
                                filter === item.key
                                    ? 'bg-brand text-brand-foreground'
                                    : 'border-input text-muted-foreground hover:bg-accent border',
                            )}
                        >
                            {item.label}
                            <span className="rounded-full bg-black/10 px-1.5 py-0.5 text-xs">
                                {countFor(item.key)}
                            </span>
                        </button>
                    ))}
                </div>

                {isLoading ? (
                    <div
                        role="status"
                        className="text-muted-foreground flex items-center justify-center gap-2 py-16 text-sm"
                    >
                        <Loader2 className="animate-spin" aria-hidden="true" />{' '}
                        Memuat pengajuan...
                    </div>
                ) : error ? (
                    <div role="alert" className="py-16 text-center text-sm">
                        <p className="text-destructive">{error}</p>
                        <Button
                            variant="outline"
                            className="mt-3 min-h-11"
                            onClick={() => void load()}
                        >
                            Coba lagi
                        </Button>
                    </div>
                ) : requests.length === 0 ? (
                    <p className="text-muted-foreground py-16 text-center text-sm">
                        {filter === 'PENDING'
                            ? 'Tidak ada pengajuan yang perlu ditinjau.'
                            : 'Tidak ada pengajuan untuk filter ini.'}
                    </p>
                ) : (
                    <div className="space-y-3">
                        {requests.map((item) => (
                            <div
                                key={item.id}
                                className="bg-card flex flex-col gap-3 rounded-xl border p-4 shadow-sm md:flex-row md:items-center md:justify-between"
                            >
                                <div className="space-y-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <h2 className="text-foreground font-bold">
                                            {item.student_name ?? 'Siswa'}
                                        </h2>
                                        <StatusBadge
                                            {...attendanceStatusMeta(
                                                item.requested_status,
                                            )}
                                        />
                                        <StatusBadge
                                            {...requestStatusMeta(item.status)}
                                        />
                                    </div>
                                    <p className="text-muted-foreground text-xs">
                                        {sessionDetails(item)}
                                    </p>
                                    {item.reason && (
                                        <p className="text-muted-foreground text-sm">
                                            {item.reason}
                                        </p>
                                    )}
                                    {item.reviewer_name && (
                                        <p className="text-muted-foreground text-xs">
                                            Ditinjau oleh {item.reviewer_name}
                                        </p>
                                    )}
                                </div>

                                {item.status === 'PENDING' && (
                                    <div className="flex gap-2">
                                        <Button
                                            variant="outline"
                                            className="min-h-11"
                                            onClick={() =>
                                                setDecision({
                                                    item,
                                                    status: 'REJECTED',
                                                })
                                            }
                                        >
                                            <X aria-hidden="true" /> Tolak
                                        </Button>
                                        <Button
                                            className="min-h-11"
                                            onClick={() =>
                                                setDecision({
                                                    item,
                                                    status: 'APPROVED',
                                                })
                                            }
                                        >
                                            <Check aria-hidden="true" /> Setujui
                                        </Button>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <ConfirmDialog
                open={decision !== null}
                onOpenChange={(open) => {
                    if (!open) {
                        setDecision(null);
                    }
                }}
                title={
                    decision?.status === 'REJECTED'
                        ? 'Tolak pengajuan?'
                        : 'Setujui pengajuan?'
                }
                description={dialogDescription}
                confirmLabel={
                    decision?.status === 'REJECTED' ? 'Tolak' : 'Setujui'
                }
                destructive={decision?.status === 'REJECTED'}
                processing={isReviewing}
                onConfirm={() => void handleReview()}
            />
        </>
    );
}

AttendanceRequestsPage.layout = {
    breadcrumbs: [
        {
            title: 'Persetujuan Izin',
            href: attendance.requests.review.page(),
        },
    ],
};
