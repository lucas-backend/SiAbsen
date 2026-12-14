import { useCallback, useEffect, useMemo, useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    Camera,
    LogOut,
    QrCode,
    Settings,
    UserCheck,
} from 'lucide-react';
import StandalonePage from '@/components/standalone-page';
import StatusBadge from '@/components/status-badge';
import { Skeleton } from '@/components/ui/skeleton';
import { ApiError, apiRequest } from '@/lib/api';
import { attendanceStatusMeta } from '@/lib/attendance-status';
import type { StatusMeta } from '@/lib/attendance-status';
import {
    formatDuration,
    formatLongDate,
    formatRange,
    todayInSchool,
} from '@/lib/format';
import { logout } from '@/routes';
import attendance from '@/routes/attendance';
import { edit as editProfile } from '@/routes/profile';
import reports from '@/routes/reports';
import student from '@/routes/student';
import teacher from '@/routes/teacher';
import type {
    AttendanceSession,
    Auth,
    StudentAttendanceHistoryItem,
} from '@/types';

const RELOAD_INTERVAL_MS = 60_000;

type TodaySession = {
    id: number;
    title: string;
    subtitle: string;
    startAt: string;
    endAt: string;
    opensAt: string;
    /** Hanya untuk siswa. */
    status?: StudentAttendanceHistoryItem['status'];
};

function isActive(session: TodaySession, now: number): boolean {
    return (
        new Date(session.opensAt).getTime() <= now &&
        now <= new Date(session.endAt).getTime()
    );
}

function badgeFor(session: TodaySession, now: number): StatusMeta {
    const ended = now > new Date(session.endAt).getTime();

    if (session.status) {
        return attendanceStatusMeta(session.status, { ended });
    }

    if (isActive(session, now)) {
        return {
            label: 'Aktif',
            className: 'bg-emerald-100 text-emerald-700',
        };
    }

    return {
        label: ended ? 'Selesai' : 'Akan Datang',
        className: 'bg-gray-200 text-gray-700',
    };
}

async function fetchToday(isStudent: boolean): Promise<TodaySession[]> {
    const query = { date: todayInSchool() };

    if (isStudent) {
        const response = await apiRequest<{
            data: StudentAttendanceHistoryItem[];
        }>(attendance.me.url({ query }));

        return response.data.map((item) => ({
            id: item.session_id,
            title: item.subject_name ?? 'Sesi Absensi',
            subtitle: item.class_name ?? '-',
            startAt: item.start_at,
            endAt: item.end_at,
            opensAt: item.scan_opens_at,
            status: item.status,
        }));
    }

    const response = await apiRequest<{ data: AttendanceSession[] }>(
        attendance.sessions.index.url({ query }),
    );

    return response.data.map((session) => ({
        id: session.id,
        title: session.subject_name ?? 'Sesi Absensi',
        subtitle: session.class_name ?? '-',
        startAt: session.start_at,
        endAt: session.end_at,
        opensAt: session.scan_opens_at,
    }));
}

const quickLinkClass =
    'flex min-h-11 items-center justify-between gap-2 rounded-xl border border-gray-100 bg-white p-3 text-xs font-semibold text-brand shadow-xs hover:bg-blue-50/50';

const headerButtonClass =
    'flex size-11 items-center justify-center rounded-full text-blue-100 hover:bg-white/10 hover:text-white';

export default function Dashboard() {
    const { auth } = usePage<{ auth?: Auth }>().props;
    const user = auth?.user;
    const role = user?.role ?? 'STUDENT';
    const isStudent = role === 'STUDENT';
    const roleLabel = isStudent
        ? 'Siswa'
        : role === 'TEACHER'
          ? 'Guru'
          : 'Admin';

    const [now, setNow] = useState(() => Date.now());
    const [sessions, setSessions] = useState<TodaySession[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const timer = window.setInterval(() => setNow(Date.now()), 1000);

        return () => window.clearInterval(timer);
    }, []);

    const load = useCallback(async () => {
        try {
            const data = await fetchToday(isStudent);

            setSessions(
                [...data].sort(
                    (a, b) =>
                        new Date(a.startAt).getTime() -
                        new Date(b.startAt).getTime(),
                ),
            );
            setError(null);
        } catch (requestError) {
            setError(
                requestError instanceof ApiError
                    ? requestError.message
                    : 'Gagal memuat jadwal hari ini.',
            );
        } finally {
            setIsLoading(false);
        }
    }, [isStudent]);

    useEffect(() => {
        void load();

        const timer = window.setInterval(() => void load(), RELOAD_INTERVAL_MS);
        const reloadWhenVisible = () => {
            if (document.visibilityState === 'visible') {
                void load();
            }
        };

        document.addEventListener('visibilitychange', reloadWhenVisible);

        return () => {
            window.clearInterval(timer);
            document.removeEventListener('visibilitychange', reloadWhenVisible);
        };
    }, [load]);

    const retry = () => {
        setIsLoading(true);
        void load();
    };

    const activeSession = useMemo(
        () => sessions.find((session) => isActive(session, now)),
        [sessions, now],
    );

    return (
        <>
            <Head title="Beranda" />
            <StandalonePage className="pb-8">
                <div className="bg-brand relative overflow-hidden rounded-br-[80px] pt-12 pb-16 md:pt-8">
                    <div className="absolute top-0 right-0 -mt-20 -mr-20 h-64 w-64 rounded-full bg-white/5" />

                    <div className="mx-auto w-full max-w-6xl px-6 lg:px-8">
                        <div className="relative z-10 mb-4 flex items-center justify-between">
                            <span className="flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white">
                                <UserCheck size={13} aria-hidden="true" />
                                {roleLabel}
                            </span>
                            <div className="-mr-2 flex items-center">
                                <Link
                                    href={editProfile()}
                                    className={headerButtonClass}
                                    aria-label="Pengaturan akun"
                                >
                                    <Settings size={20} aria-hidden="true" />
                                </Link>
                                <Link
                                    href={logout()}
                                    as="button"
                                    className={headerButtonClass}
                                    aria-label="Keluar"
                                    onClick={() => router.flushAll()}
                                >
                                    <LogOut size={20} aria-hidden="true" />
                                </Link>
                            </div>
                        </div>

                        <p className="text-sm font-medium text-blue-100">
                            {formatLongDate(new Date(now))}
                        </p>
                        <h1 className="mt-1 text-2xl font-bold text-white md:text-3xl">
                            Selamat Datang, {user?.name ?? 'Pengguna'}
                        </h1>
                    </div>
                </div>

                <div className="mx-auto w-full max-w-6xl lg:grid lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:items-start lg:gap-4 lg:px-3">
                    <div>
                        <div className="relative z-10 -mt-10 px-5">
                            <div className="bg-brand-surface rounded-2xl border border-blue-800 p-5 shadow-lg">
                                <div className="mb-6 flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                        <p className="text-xs tracking-wider text-blue-100">
                                            {activeSession
                                                ? 'SEDANG BERLANGSUNG'
                                                : 'SAAT INI'}
                                        </p>
                                        <h2 className="mt-1 text-2xl font-bold text-white">
                                            {activeSession?.title ??
                                                (isLoading
                                                    ? 'Memuat...'
                                                    : 'Tidak ada sesi berlangsung')}
                                        </h2>
                                        {activeSession && (
                                            <p className="mt-1 text-sm text-blue-100">
                                                {activeSession.subtitle} ·{' '}
                                                {formatRange(
                                                    activeSession.startAt,
                                                    activeSession.endAt,
                                                )}
                                            </p>
                                        )}
                                    </div>
                                    {activeSession && (
                                        <div className="shrink-0 rounded-lg border border-[#2e5bbd] bg-[#1c3a82] px-3 py-2 text-center">
                                            <p className="text-xs text-blue-100">
                                                Sisa Waktu
                                            </p>
                                            <p className="text-lg font-bold text-teal-300">
                                                {formatDuration(
                                                    new Date(
                                                        activeSession.endAt,
                                                    ).getTime() - now,
                                                )}
                                            </p>
                                        </div>
                                    )}
                                </div>

                                <Link
                                    href={
                                        isStudent
                                            ? student.scan()
                                            : teacher.class()
                                    }
                                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-white py-3.5 font-semibold text-gray-800 shadow-md transition-transform active:scale-95"
                                >
                                    {isStudent ? (
                                        <Camera
                                            size={20}
                                            className="text-gray-600"
                                            aria-hidden="true"
                                        />
                                    ) : (
                                        <QrCode
                                            size={20}
                                            className="text-gray-600"
                                            aria-hidden="true"
                                        />
                                    )}
                                    {isStudent
                                        ? 'Scan QR Absensi'
                                        : 'Buka QR Kelas'}
                                </Link>
                            </div>
                        </div>

                        <div className="mt-4 grid grid-cols-2 gap-3 px-5">
                            {isStudent ? (
                                <>
                                    <Link
                                        href={student.permission()}
                                        className={quickLinkClass}
                                    >
                                        <span>Ajukan Izin</span>
                                        <ArrowRight
                                            size={14}
                                            aria-hidden="true"
                                        />
                                    </Link>
                                    <Link
                                        href={student.history()}
                                        className={quickLinkClass}
                                    >
                                        <span>Riwayat Kehadiran</span>
                                        <ArrowRight
                                            size={14}
                                            aria-hidden="true"
                                        />
                                    </Link>
                                </>
                            ) : (
                                <>
                                    <Link
                                        href={reports.index()}
                                        className={quickLinkClass}
                                    >
                                        <span>Rekap Absensi</span>
                                        <ArrowRight
                                            size={14}
                                            aria-hidden="true"
                                        />
                                    </Link>
                                    <Link
                                        href={attendance.requests.review.page()}
                                        className={quickLinkClass}
                                    >
                                        <span>Persetujuan Izin</span>
                                        <ArrowRight
                                            size={14}
                                            aria-hidden="true"
                                        />
                                    </Link>
                                </>
                            )}
                        </div>
                    </div>

                    <div className="mt-6 px-5">
                        <h3 className="text-brand mb-4 font-bold">
                            Jadwal Hari Ini
                        </h3>

                        {error && (
                            <div
                                role="alert"
                                className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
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
                        )}

                        {isLoading ? (
                            <div className="space-y-3" aria-busy="true">
                                <span className="sr-only">
                                    Memuat jadwal...
                                </span>
                                <Skeleton className="h-20 w-full rounded-xl" />
                                <Skeleton className="h-20 w-full rounded-xl" />
                            </div>
                        ) : sessions.length === 0 ? (
                            !error && (
                                <div className="py-6 text-center text-sm text-gray-600">
                                    <p>
                                        {isStudent
                                            ? 'Belum ada sesi hari ini. Sesi muncul setelah guru membukanya.'
                                            : 'Belum ada sesi hari ini.'}
                                    </p>
                                    {!isStudent && (
                                        <Link
                                            href={teacher.class()}
                                            className="text-brand mt-2 inline-flex min-h-11 items-center font-semibold underline"
                                        >
                                            Buka Sesi
                                        </Link>
                                    )}
                                </div>
                            )
                        ) : (
                            <div className="relative ml-3 space-y-4 border-l-2 border-gray-200 pb-6">
                                {sessions.map((session) => {
                                    const active = isActive(session, now);

                                    return (
                                        <div
                                            key={session.id}
                                            className="relative pl-6"
                                        >
                                            <span
                                                aria-hidden="true"
                                                className={`absolute top-4 -left-[7px] h-3 w-3 rounded-full border-2 border-white ${
                                                    active
                                                        ? 'bg-blue-600'
                                                        : session.status ===
                                                            'HADIR'
                                                          ? 'bg-teal-400'
                                                          : 'bg-gray-300'
                                                }`}
                                            />
                                            <div
                                                className={`flex items-center justify-between gap-3 rounded-xl p-4 ${
                                                    active
                                                        ? 'border border-blue-100 bg-white shadow-sm'
                                                        : 'bg-transparent'
                                                }`}
                                            >
                                                <div className="min-w-0">
                                                    <h4
                                                        className={`font-bold ${
                                                            active
                                                                ? 'text-blue-700'
                                                                : 'text-teal-700'
                                                        }`}
                                                    >
                                                        {session.title}
                                                    </h4>
                                                    <p className="mt-1 text-xs text-gray-600">
                                                        {session.subtitle}
                                                    </p>
                                                </div>
                                                <div className="shrink-0 text-right">
                                                    <p className="mb-1 text-xs text-gray-600">
                                                        {formatRange(
                                                            session.startAt,
                                                            session.endAt,
                                                        )}
                                                    </p>
                                                    <StatusBadge
                                                        {...badgeFor(
                                                            session,
                                                            now,
                                                        )}
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>
            </StandalonePage>
        </>
    );
}
