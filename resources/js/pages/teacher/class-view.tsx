import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Head } from '@inertiajs/react';
import { AlertCircle, Clock, Loader2, Plus, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import ConfirmDialog from '@/components/confirm-dialog';
import PageHeader from '@/components/page-header';
import StandalonePage from '@/components/standalone-page';
import SessionPicker from '@/components/teacher/session-picker';
import SessionQrCard from '@/components/teacher/session-qr-card';
import { Button } from '@/components/ui/button';
import { ApiError, apiRequest } from '@/lib/api';
import { formatClock, formatRange } from '@/lib/format';
import { sessionWindow } from '@/lib/session-window';
import { cn } from '@/lib/utils';
import { dashboard } from '@/routes';
import attendance from '@/routes/attendance';
import type {
    AttendanceParticipant,
    AttendanceRecordStatus,
    AttendanceSession,
    TeacherAssignmentOption,
} from '@/types';

type ClassTab = 'qr' | 'monitor';
type ClassFilter = 'semua' | 'hadir' | 'bolos';
type PendingAction = 'close' | 'cancel';

const POLL_INTERVAL_MS = 5000;

function toLocalInput(date: Date): string {
    const offset = date.getTimezoneOffset();
    const local = new Date(date.getTime() - offset * 60 * 1000);

    return local.toISOString().slice(0, 16);
}

/** Sesi yang sedang bisa discan, atau yang paling baru. */
function defaultSessionId(sessions: AttendanceSession[]): number | null {
    const now = Date.now();
    const active = sessions.find(
        (session) => sessionWindow(session, now).active,
    );

    return active?.id ?? sessions[0]?.id ?? null;
}

function statusBadge(status: AttendanceRecordStatus): {
    label: string;
    className: string;
} {
    switch (status) {
        case 'HADIR':
            return {
                label: 'Hadir',
                className: 'bg-emerald-100 text-emerald-700',
            };
        case 'TERLAMBAT':
            return {
                label: 'Terlambat',
                className: 'bg-amber-100 text-amber-700',
            };
        case 'IZIN':
            return { label: 'Izin', className: 'bg-gray-200 text-gray-600' };
        case 'SAKIT':
            return { label: 'Sakit', className: 'bg-gray-200 text-gray-600' };
        default:
            return { label: 'Belum', className: 'bg-rose-100 text-rose-700' };
    }
}

export default function TeacherClassView() {
    const [activeTab, setActiveTab] = useState<ClassTab>('qr');
    const [filter, setFilter] = useState<ClassFilter>('semua');
    const [sessions, setSessions] = useState<AttendanceSession[]>([]);
    const [assignments, setAssignments] = useState<TeacherAssignmentOption[]>(
        [],
    );
    const [selectedSessionId, setSelectedSessionId] = useState<number | null>(
        null,
    );
    const [summary, setSummary] = useState<{
        sessionId: number;
        participants: AttendanceParticipant[];
    } | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [pendingAction, setPendingAction] = useState<PendingAction | null>(
        null,
    );
    const [isActing, setIsActing] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [now, setNow] = useState(() => Date.now());

    const [showCreate, setShowCreate] = useState(false);
    const [assignmentId, setAssignmentId] = useState('');
    const [startAt, setStartAt] = useState(() => toLocalInput(new Date()));
    const [endAt, setEndAt] = useState(() =>
        toLocalInput(new Date(Date.now() + 2 * 60 * 60 * 1000)),
    );
    const [isCreating, setIsCreating] = useState(false);
    const [createError, setCreateError] = useState<string | null>(null);
    const assignmentSelectRef = useRef<HTMLSelectElement>(null);

    const selectedSession = useMemo(
        () =>
            sessions.find((session) => session.id === selectedSessionId) ??
            null,
        [sessions, selectedSessionId],
    );

    // Data monitor hanya dipakai bila memang milik sesi yang sedang dipilih.
    const hasSummary = summary?.sessionId === selectedSessionId;
    const participants = useMemo(
        () => (summary && hasSummary ? summary.participants : []),
        [summary, hasSummary],
    );

    const loadSessions = useCallback(async ({ silent = false } = {}) => {
        if (silent) {
            setIsRefreshing(true);
        } else {
            setIsLoading(true);
        }

        try {
            const [sessionsResponse, assignmentsResponse] = await Promise.all([
                apiRequest<{ data: AttendanceSession[] }>(
                    attendance.sessions.index().url,
                ),
                apiRequest<{ data: TeacherAssignmentOption[] }>(
                    attendance.assignments.index().url,
                ),
            ]);

            setSessions(sessionsResponse.data);
            setAssignments(assignmentsResponse.data);
            setSelectedSessionId((previous) =>
                sessionsResponse.data.some((session) => session.id === previous)
                    ? previous
                    : defaultSessionId(sessionsResponse.data),
            );
            setError(null);
        } catch (requestError) {
            const message =
                requestError instanceof ApiError
                    ? requestError.message
                    : 'Gagal memuat data sesi absensi.';

            // Muat ulang diam-diam tidak boleh menghilangkan QR yang tampil.
            if (silent) {
                toast.error(message);
            } else {
                setError(message);
            }
        } finally {
            setIsLoading(false);
            setIsRefreshing(false);
        }
    }, []);

    const loadSummary = useCallback(async (sessionId: number) => {
        try {
            const response = await apiRequest<{
                data: {
                    session: AttendanceSession;
                    participants: AttendanceParticipant[];
                };
            }>(attendance.sessions.show({ attendanceSession: sessionId }).url);

            setSummary({
                sessionId,
                participants: response.data.participants,
            });
            setSessions((previous) =>
                previous.map((session) =>
                    session.id === sessionId ? response.data.session : session,
                ),
            );
        } catch {
            // Poling berikutnya akan mencoba lagi.
        }
    }, []);

    useEffect(() => {
        void loadSessions();
    }, [loadSessions]);

    useEffect(() => {
        if (!selectedSessionId) {
            return;
        }

        void loadSummary(selectedSessionId);

        const timer = window.setInterval(
            () => void loadSummary(selectedSessionId),
            POLL_INTERVAL_MS,
        );

        return () => window.clearInterval(timer);
    }, [selectedSessionId, loadSummary]);

    useEffect(() => {
        const timer = window.setInterval(() => setNow(Date.now()), 1000);

        return () => window.clearInterval(timer);
    }, []);

    useEffect(() => {
        if (!assignmentId && assignments.length > 0) {
            setAssignmentId(String(assignments[0].id));
        }
    }, [assignments, assignmentId]);

    useEffect(() => {
        if (showCreate) {
            assignmentSelectRef.current?.focus();
        }
    }, [showCreate]);

    const stats = useMemo(() => {
        const hadir = participants.filter(
            (participant) =>
                participant.status === 'HADIR' ||
                participant.status === 'TERLAMBAT',
        ).length;
        const izin = participants.filter(
            (participant) =>
                participant.status === 'IZIN' || participant.status === 'SAKIT',
        ).length;
        const belum = participants.filter(
            (participant) => participant.status === 'TIDAK_HADIR',
        ).length;

        return { hadir, izin, belum, total: participants.length };
    }, [participants]);

    const filteredParticipants = participants.filter((participant) => {
        if (filter === 'hadir') {
            return (
                participant.status === 'HADIR' ||
                participant.status === 'TERLAMBAT'
            );
        }

        if (filter === 'bolos') {
            return participant.status === 'TIDAK_HADIR';
        }

        return true;
    });

    const windowState = sessionWindow(selectedSession, now);
    const canClose = windowState.phase === 'running';
    const canCancel =
        selectedSession !== null &&
        hasSummary &&
        participants.every(
            (participant) => participant.status === 'TIDAK_HADIR',
        );

    const reload = () => {
        void loadSessions({ silent: error === null });

        if (selectedSessionId) {
            void loadSummary(selectedSessionId);
        }
    };

    const handleConfirmAction = async () => {
        if (!selectedSession || !pendingAction) {
            return;
        }

        const target = { attendanceSession: selectedSession.id };

        setIsActing(true);

        try {
            if (pendingAction === 'close') {
                const response = await apiRequest<{ data: AttendanceSession }>(
                    attendance.sessions.close(target).url,
                    { method: 'PATCH' },
                );

                setSessions((previous) =>
                    previous.map((session) =>
                        session.id === response.data.id
                            ? response.data
                            : session,
                    ),
                );
                setNow(Date.now());
                toast.success('Sesi ditutup.');
            } else {
                await apiRequest(attendance.sessions.destroy(target).url, {
                    method: 'DELETE',
                });

                const remaining = sessions.filter(
                    (session) => session.id !== selectedSession.id,
                );

                setSessions(remaining);
                setSelectedSessionId(defaultSessionId(remaining));
                toast.success('Sesi dibatalkan.');
            }
        } catch (requestError) {
            toast.error(
                requestError instanceof ApiError
                    ? requestError.message
                    : 'Tindakan gagal. Coba lagi.',
            );
        } finally {
            setIsActing(false);
            setPendingAction(null);
        }
    };

    const handleCreateSession = async (event: React.FormEvent) => {
        event.preventDefault();

        if (!assignmentId) {
            setCreateError('Pilih mata pelajaran terlebih dahulu.');

            return;
        }

        setIsCreating(true);
        setCreateError(null);

        try {
            const response = await apiRequest<{ data: AttendanceSession }>(
                attendance.sessions.store().url,
                {
                    method: 'POST',
                    body: {
                        assignment_id: Number(assignmentId),
                        start_at: new Date(startAt).toISOString(),
                        end_at: endAt
                            ? new Date(endAt).toISOString()
                            : undefined,
                    },
                },
            );

            setSessions((previous) => [response.data, ...previous]);
            setSelectedSessionId(response.data.id);
            setShowCreate(false);
        } catch (requestError) {
            setCreateError(
                requestError instanceof ApiError
                    ? (requestError.firstError('assignment_id') ??
                          requestError.firstError('start_at') ??
                          requestError.message)
                    : 'Gagal membuka sesi absensi.',
            );
        } finally {
            setIsCreating(false);
        }
    };

    return (
        <>
            <Head title="Kelas & QR" />
            <StandalonePage className="pb-6">
                <PageHeader
                    title={
                        activeTab === 'qr'
                            ? 'QR Code Kelas'
                            : 'Monitor Kehadiran'
                    }
                    eyebrow={
                        activeTab === 'qr' || !selectedSession
                            ? 'Absensi Kelas'
                            : `${selectedSession.class_name ?? 'Kelas'} ${formatRange(selectedSession.start_at, selectedSession.end_at)}`
                    }
                    backHref={dashboard()}
                    actions={
                        <button
                            type="button"
                            onClick={reload}
                            disabled={isRefreshing}
                            aria-label="Muat ulang"
                            className="flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-white/10"
                        >
                            <RefreshCw
                                size={20}
                                aria-hidden="true"
                                className={cn(isRefreshing && 'animate-spin')}
                            />
                        </button>
                    }
                />

                <div className="mx-auto w-full max-w-6xl">
                    {isLoading ? (
                        <div
                            role="status"
                            className="flex flex-col items-center justify-center py-24 text-gray-500"
                        >
                            <Loader2
                                size={32}
                                className="animate-spin"
                                aria-hidden="true"
                            />
                            <p className="mt-3 text-xs">
                                Memuat sesi absensi...
                            </p>
                        </div>
                    ) : error ? (
                        <div
                            role="alert"
                            className="mx-5 mt-6 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
                        >
                            <p>{error}</p>
                            <button
                                type="button"
                                onClick={() => void loadSessions()}
                                className="mt-2 min-h-11 font-semibold underline"
                            >
                                Coba lagi
                            </button>
                        </div>
                    ) : activeTab === 'qr' ? (
                        <div className="mx-auto mt-6 flex w-full max-w-xl flex-col gap-4 px-5 lg:grid lg:max-w-none lg:grid-cols-[minmax(0,1fr)_24rem] lg:grid-rows-[repeat(7,auto)_1fr] lg:items-start lg:gap-x-6 lg:px-6">
                            <SessionPicker
                                sessions={sessions}
                                value={selectedSessionId}
                                onChange={setSelectedSessionId}
                                className="lg:col-start-2"
                            />

                            <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm lg:col-start-2">
                                <div className="flex items-center justify-between gap-3">
                                    <div className="min-w-0">
                                        <h2 className="text-brand font-bold">
                                            {selectedSession?.class_name ??
                                                'Belum ada sesi'}
                                        </h2>
                                        <p className="mt-1 text-xs text-gray-600">
                                            {selectedSession
                                                ? formatRange(
                                                      selectedSession.start_at,
                                                      selectedSession.end_at,
                                                  )
                                                : 'Buka sesi untuk memulai absensi'}
                                        </p>
                                    </div>
                                    <span
                                        className={cn(
                                            'rounded-md px-3 py-1 text-xs font-bold',
                                            windowState.active
                                                ? 'bg-emerald-100 text-emerald-700'
                                                : 'bg-gray-200 text-gray-700',
                                        )}
                                    >
                                        {windowState.active
                                            ? 'Aktif'
                                            : 'Nonaktif'}
                                    </span>
                                </div>
                                {selectedSession && (
                                    <p className="text-brand mt-3 flex items-center gap-2 border-t border-gray-100 pt-3 text-sm font-semibold">
                                        <Clock size={16} aria-hidden="true" />
                                        {windowState.label}
                                    </p>
                                )}
                            </div>

                            <SessionQrCard
                                session={selectedSession}
                                state={windowState}
                                onCreate={() => {
                                    setShowCreate(true);
                                    assignmentSelectRef.current?.focus();
                                }}
                                className="lg:col-start-1 lg:row-span-8 lg:row-start-1"
                            />

                            <div className="rounded-xl border border-gray-200 bg-white p-4 lg:col-start-2">
                                <p className="text-center text-xs font-medium text-gray-800">
                                    QR ini berlaku selama sesi berlangsung, satu
                                    kali per siswa. Periksa status lokasi di
                                    Monitor untuk menemukan absen dari luar
                                    kelas.
                                </p>
                            </div>

                            <div className="grid grid-cols-3 gap-3 pt-2 lg:col-start-2 lg:pt-0">
                                {[
                                    { label: 'Hadir', count: stats.hadir },
                                    {
                                        label: 'Belum Hadir',
                                        count: stats.belum,
                                    },
                                    { label: 'Izin', count: stats.izin },
                                ].map((stat) => (
                                    <div
                                        key={stat.label}
                                        className="flex flex-col items-center justify-center rounded-xl border border-gray-100 bg-white p-4 shadow-sm"
                                    >
                                        <p className="text-brand text-xl font-bold">
                                            {stat.count}
                                        </p>
                                        <p className="text-brand mt-1 text-center text-xs font-bold">
                                            {stat.label}
                                        </p>
                                    </div>
                                ))}
                            </div>

                            <div className="flex gap-4 pt-4 lg:col-start-2 lg:pt-0">
                                <button
                                    type="button"
                                    onClick={() => setActiveTab('monitor')}
                                    className="bg-brand text-brand-foreground flex-1 rounded-xl py-4 font-semibold shadow-md transition-transform active:scale-95"
                                >
                                    Monitor Live
                                </button>
                                <button
                                    type="button"
                                    onClick={() =>
                                        setShowCreate((value) => !value)
                                    }
                                    aria-expanded={showCreate}
                                    className="bg-brand text-brand-foreground flex flex-1 items-center justify-center gap-2 rounded-xl py-4 font-semibold shadow-md transition-transform active:scale-95"
                                >
                                    <Plus size={18} aria-hidden="true" /> Buka
                                    Sesi
                                </button>
                            </div>

                            {(canClose || canCancel) && (
                                <div className="flex gap-4 lg:col-start-2">
                                    {canClose && (
                                        <Button
                                            type="button"
                                            variant="outline"
                                            className="min-h-11 flex-1"
                                            onClick={() =>
                                                setPendingAction('close')
                                            }
                                        >
                                            Tutup Sesi
                                        </Button>
                                    )}
                                    {canCancel && (
                                        <Button
                                            type="button"
                                            variant="outline"
                                            className="min-h-11 flex-1 text-rose-700"
                                            onClick={() =>
                                                setPendingAction('cancel')
                                            }
                                        >
                                            Batalkan Sesi
                                        </Button>
                                    )}
                                </div>
                            )}

                            {showCreate && (
                                <form
                                    onSubmit={handleCreateSession}
                                    className="space-y-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm lg:col-start-2"
                                >
                                    <h2 className="text-brand text-sm font-bold">
                                        Buka Sesi Absensi
                                    </h2>

                                    <div>
                                        <label
                                            htmlFor="assignment"
                                            className="mb-1 block text-xs font-bold text-gray-500"
                                        >
                                            MATA PELAJARAN
                                        </label>
                                        <select
                                            id="assignment"
                                            ref={assignmentSelectRef}
                                            value={assignmentId}
                                            onChange={(event) =>
                                                setAssignmentId(
                                                    event.target.value,
                                                )
                                            }
                                            className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 [color-scheme:light] focus:ring-2 focus:ring-[#1E3A8A] focus:outline-none"
                                        >
                                            {assignments.length === 0 && (
                                                <option value="">
                                                    Tidak ada penugasan
                                                </option>
                                            )}
                                            {assignments.map((assignment) => (
                                                <option
                                                    key={assignment.id}
                                                    value={assignment.id}
                                                >
                                                    {assignment.subject_name} -{' '}
                                                    {assignment.class_name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
                                        <div>
                                            <label
                                                htmlFor="start-at"
                                                className="mb-1 block text-xs font-bold text-gray-500"
                                            >
                                                MULAI
                                            </label>
                                            <input
                                                id="start-at"
                                                type="datetime-local"
                                                value={startAt}
                                                onChange={(event) =>
                                                    setStartAt(
                                                        event.target.value,
                                                    )
                                                }
                                                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 [color-scheme:light] focus:ring-2 focus:ring-[#1E3A8A] focus:outline-none"
                                            />
                                        </div>
                                        <div>
                                            <label
                                                htmlFor="end-at"
                                                className="mb-1 block text-xs font-bold text-gray-500"
                                            >
                                                SELESAI
                                            </label>
                                            <input
                                                id="end-at"
                                                type="datetime-local"
                                                value={endAt}
                                                onChange={(event) =>
                                                    setEndAt(event.target.value)
                                                }
                                                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 [color-scheme:light] focus:ring-2 focus:ring-[#1E3A8A] focus:outline-none"
                                            />
                                        </div>
                                    </div>

                                    {createError && (
                                        <p className="text-xs font-medium text-rose-600">
                                            {createError}
                                        </p>
                                    )}

                                    <button
                                        type="submit"
                                        disabled={isCreating}
                                        className="w-full rounded-lg bg-[#1E3A8A] py-3 font-semibold text-white disabled:opacity-60"
                                    >
                                        {isCreating
                                            ? 'Membuka sesi...'
                                            : 'Buka Sesi Absensi'}
                                    </button>
                                </form>
                            )}
                        </div>
                    ) : (
                        <div>
                            <SessionPicker
                                sessions={sessions}
                                value={selectedSessionId}
                                onChange={setSelectedSessionId}
                                className="px-4 py-4 md:px-6 md:pb-0"
                            />

                            <div className="flex gap-2 overflow-x-auto border-b border-gray-200 bg-white px-4 py-4 md:mx-6 md:mt-6 md:rounded-t-xl md:border-x md:border-t">
                                {(
                                    [
                                        {
                                            key: 'semua',
                                            label: 'Semua',
                                            count: stats.total,
                                        },
                                        {
                                            key: 'hadir',
                                            label: 'Hadir',
                                            count: stats.hadir,
                                        },
                                        {
                                            key: 'bolos',
                                            label: 'Bolos',
                                            count: stats.belum,
                                        },
                                    ] as const
                                ).map((item) => (
                                    <button
                                        key={item.key}
                                        type="button"
                                        onClick={() => setFilter(item.key)}
                                        className={`flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold ${
                                            filter === item.key
                                                ? 'bg-blue-600 text-white'
                                                : 'border border-gray-300 text-gray-600'
                                        }`}
                                    >
                                        {item.label}
                                        <span className="rounded-full bg-black/10 px-1.5 py-0.5 text-[10px]">
                                            {item.count}
                                        </span>
                                    </button>
                                ))}
                                <button
                                    type="button"
                                    onClick={() => setActiveTab('qr')}
                                    className="ml-auto px-2 py-2 text-xs font-semibold text-blue-600"
                                >
                                    &larr; QR Code
                                </button>
                            </div>

                            <div className="flex items-center gap-3 border-b border-gray-200 bg-gray-100 px-4 py-2 text-sm text-gray-500 md:mx-6 md:rounded-b-xl md:border-x">
                                <div className="rounded bg-blue-600 p-1 text-white">
                                    <AlertCircle size={16} />
                                </div>
                                {stats.belum} murid belum absen
                            </div>

                            <div className="grid gap-3 p-4 md:grid-cols-2 md:px-6 xl:grid-cols-3">
                                {selectedSession ? (
                                    filteredParticipants.length > 0 ? (
                                        filteredParticipants.map(
                                            (participant) => {
                                                const badge = statusBadge(
                                                    participant.status,
                                                );

                                                return (
                                                    <div
                                                        key={
                                                            participant.student_id
                                                        }
                                                        className="flex items-center justify-between rounded-xl border-l-4 border-l-gray-200 bg-white p-4 shadow-sm"
                                                    >
                                                        <div>
                                                            <h2 className="text-sm font-bold text-gray-900">
                                                                {
                                                                    participant.name
                                                                }
                                                            </h2>
                                                            <p className="mt-1 text-xs text-gray-500">
                                                                NIS{' '}
                                                                {participant.student_number ??
                                                                    '-'}
                                                            </p>
                                                        </div>
                                                        <div className="flex flex-col items-end gap-1">
                                                            {participant.scanned_at && (
                                                                <p className="text-[10px] text-gray-500">
                                                                    {formatClock(
                                                                        participant.scanned_at,
                                                                    )}
                                                                </p>
                                                            )}
                                                            <div className="flex items-center gap-2">
                                                                {participant.location_status ===
                                                                    'DI_LUAR_RADIUS' && (
                                                                    <AlertCircle
                                                                        size={
                                                                            14
                                                                        }
                                                                        className="text-amber-500"
                                                                    />
                                                                )}
                                                                <span
                                                                    className={`rounded-md px-3 py-1 text-[10px] font-bold ${badge.className}`}
                                                                >
                                                                    {
                                                                        badge.label
                                                                    }
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            },
                                        )
                                    ) : (
                                        <p className="col-span-full py-10 text-center text-sm text-gray-400">
                                            Tidak ada data untuk filter ini.
                                        </p>
                                    )
                                ) : (
                                    <p className="col-span-full py-10 text-center text-sm text-gray-400">
                                        Belum ada sesi absensi yang dipilih.
                                    </p>
                                )}
                            </div>
                        </div>
                    )}
                </div>

                <ConfirmDialog
                    open={pendingAction !== null}
                    onOpenChange={(open) => {
                        if (!open) {
                            setPendingAction(null);
                        }
                    }}
                    title={
                        pendingAction === 'cancel'
                            ? 'Batalkan sesi ini?'
                            : 'Tutup sesi ini?'
                    }
                    description={
                        pendingAction === 'cancel'
                            ? 'Sesi akan dihapus. Hanya bisa bila belum ada yang hadir atau mengajukan izin.'
                            : 'Siswa tidak bisa memindai QR lagi setelah sesi ditutup.'
                    }
                    confirmLabel={
                        pendingAction === 'cancel'
                            ? 'Batalkan Sesi'
                            : 'Tutup Sesi'
                    }
                    destructive={pendingAction === 'cancel'}
                    processing={isActing}
                    onConfirm={() => void handleConfirmAction()}
                />
            </StandalonePage>
        </>
    );
}
