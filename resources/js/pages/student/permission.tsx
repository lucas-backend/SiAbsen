import { useCallback, useEffect, useState } from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import { CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import FormField from '@/components/form-field';
import PageHeader from '@/components/page-header';
import StandalonePage from '@/components/standalone-page';
import MyRequestsList from '@/components/student/my-requests-list';
import { ApiError, apiRequest } from '@/lib/api';
import { formatRange, formatWeekdayDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import { dashboard } from '@/routes';
import attendance from '@/routes/attendance';
import type {
    AttendanceRequestItem,
    Auth,
    StudentAttendanceHistoryItem,
} from '@/types';

type RequestedStatus = 'IZIN' | 'SAKIT';

type FieldErrors = {
    session_id?: string;
    reason?: string;
    form?: string;
};

const REASON_MAX_LENGTH = 1000;

const controlClass =
    'focus:ring-brand aria-invalid:border-rose-500 w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-900 focus:ring-2 focus:outline-none disabled:opacity-60';

function sessionLabel(session: StudentAttendanceHistoryItem): string {
    return [
        formatWeekdayDate(session.session_date),
        formatRange(session.start_at, session.end_at),
        session.subject_name ?? 'Sesi Absensi',
    ].join(' · ');
}

export default function PermissionForm() {
    const { auth } = usePage<{ auth?: Auth }>().props;
    const user = auth?.user;

    const [sessions, setSessions] = useState<StudentAttendanceHistoryItem[]>(
        [],
    );
    const [requests, setRequests] = useState<AttendanceRequestItem[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);

    const [sessionId, setSessionId] = useState('');
    const [requestedStatus, setRequestedStatus] =
        useState<RequestedStatus>('IZIN');
    const [reason, setReason] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isSubmitted, setIsSubmitted] = useState(false);
    const [errors, setErrors] = useState<FieldErrors>({});

    const load = useCallback(async () => {
        try {
            const [history, mine] = await Promise.all([
                apiRequest<{ data: StudentAttendanceHistoryItem[] }>(
                    attendance.me().url,
                ),
                apiRequest<{ data: AttendanceRequestItem[] }>(
                    attendance.requests.mine().url,
                ),
            ]);

            setSessions(history.data);
            setRequests(mine.data);
            setLoadError(null);
        } catch (requestError) {
            setLoadError(
                requestError instanceof ApiError
                    ? requestError.message
                    : 'Gagal memuat data.',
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
        void load();
    };

    // Sesi yang sudah dihadiri atau sudah punya pengajuan aktif tidak ditawarkan.
    const requestedSessionIds = new Set(
        requests
            .filter((request) => request.status !== 'REJECTED')
            .map((request) => request.session_id),
    );
    const availableSessions = sessions.filter(
        (session) =>
            session.status === 'TIDAK_HADIR' &&
            !requestedSessionIds.has(session.session_id),
    );

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();

        const invalid: FieldErrors = {};

        if (!sessionId) {
            invalid.session_id = 'Pilih sesi terlebih dahulu.';
        }

        if (!reason.trim()) {
            invalid.reason = 'Tuliskan alasan pengajuan.';
        }

        setErrors(invalid);

        if (Object.keys(invalid).length > 0) {
            return;
        }

        setIsSubmitting(true);

        try {
            const response = await apiRequest<{ data: AttendanceRequestItem }>(
                attendance.requests.store().url,
                {
                    method: 'POST',
                    body: {
                        session_id: Number(sessionId),
                        requested_status: requestedStatus,
                        reason: reason.trim(),
                    },
                },
            );

            setRequests((previous) => [response.data, ...previous]);
            setIsSubmitted(true);
            toast.success('Pengajuan izin berhasil dikirim.');
        } catch (requestError) {
            if (!(requestError instanceof ApiError)) {
                setErrors({ form: 'Gagal mengirim pengajuan.' });

                return;
            }

            const fieldErrors: FieldErrors = {
                session_id: requestError.errors.session_id?.[0],
                reason: requestError.errors.reason?.[0],
            };

            if (!fieldErrors.session_id && !fieldErrors.reason) {
                fieldErrors.form = requestError.message;
            }

            setErrors(fieldErrors);

            // Daftar sesi kemungkinan sudah usang.
            if (fieldErrors.session_id) {
                void load();
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <>
            <Head title="Ajukan Izin" />
            <StandalonePage className="pb-8">
                <PageHeader
                    title="Ajukan Izin"
                    eyebrow={user?.name ?? 'Siswa'}
                    backHref={dashboard()}
                    className="max-w-2xl"
                />

                <div className="mx-auto w-full max-w-2xl space-y-6 px-5 pt-6">
                    {isSubmitted ? (
                        <div
                            role="status"
                            className="flex flex-col items-center rounded-2xl border border-gray-100 bg-white p-6 text-center shadow-sm"
                        >
                            <CheckCircle2
                                size={64}
                                className="mb-4 text-emerald-500"
                                strokeWidth={1.5}
                                aria-hidden="true"
                            />
                            <h2 className="text-xl font-bold text-gray-900">
                                Pengajuan Terkirim
                            </h2>
                            <p className="mt-2 text-sm text-gray-600">
                                Pengajuan Anda menunggu persetujuan guru.
                                Serahkan surat izin atau surat dokter ke
                                sekolah.
                            </p>
                            <Link
                                href={dashboard()}
                                className="bg-brand text-brand-foreground mt-4 w-full rounded-xl py-4 font-semibold shadow-md"
                            >
                                Kembali ke Beranda
                            </Link>
                        </div>
                    ) : (
                        <form
                            onSubmit={handleSubmit}
                            noValidate
                            className="space-y-5 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm md:p-6"
                        >
                            <FormField
                                id="session_id"
                                label="Sesi"
                                required
                                error={errors.session_id}
                                hint={
                                    !isLoading &&
                                    !loadError &&
                                    availableSessions.length === 0
                                        ? 'Tidak ada sesi yang bisa diajukan izin.'
                                        : undefined
                                }
                            >
                                {(control) => (
                                    <select
                                        {...control}
                                        value={sessionId}
                                        onChange={(event) =>
                                            setSessionId(event.target.value)
                                        }
                                        disabled={
                                            isLoading ||
                                            availableSessions.length === 0
                                        }
                                        className={controlClass}
                                    >
                                        <option value="">
                                            {isLoading
                                                ? 'Memuat sesi...'
                                                : 'Pilih sesi'}
                                        </option>
                                        {availableSessions.map((session) => (
                                            <option
                                                key={session.session_id}
                                                value={session.session_id}
                                            >
                                                {sessionLabel(session)}
                                            </option>
                                        ))}
                                    </select>
                                )}
                            </FormField>

                            <fieldset>
                                <legend className="mb-2 text-sm font-medium">
                                    Jenis pengajuan
                                </legend>
                                <div className="flex gap-3">
                                    {(['IZIN', 'SAKIT'] as const).map(
                                        (status) => (
                                            <button
                                                key={status}
                                                type="button"
                                                aria-pressed={
                                                    requestedStatus === status
                                                }
                                                onClick={() =>
                                                    setRequestedStatus(status)
                                                }
                                                className={cn(
                                                    'min-h-11 flex-1 rounded-xl text-sm font-semibold transition-colors',
                                                    requestedStatus === status
                                                        ? 'bg-brand text-brand-foreground'
                                                        : 'border border-gray-200 bg-white text-gray-700',
                                                )}
                                            >
                                                {status === 'IZIN'
                                                    ? 'Izin'
                                                    : 'Sakit'}
                                            </button>
                                        ),
                                    )}
                                </div>
                            </fieldset>

                            <FormField
                                id="reason"
                                label="Alasan"
                                required
                                error={errors.reason}
                                hint={`${reason.length}/${REASON_MAX_LENGTH} karakter`}
                            >
                                {(control) => (
                                    <textarea
                                        {...control}
                                        value={reason}
                                        onChange={(event) =>
                                            setReason(event.target.value)
                                        }
                                        maxLength={REASON_MAX_LENGTH}
                                        placeholder="Tulis alasan pengajuan"
                                        rows={6}
                                        className={cn(
                                            controlClass,
                                            'resize-y placeholder:text-gray-500',
                                        )}
                                    />
                                )}
                            </FormField>

                            {errors.form && (
                                <p
                                    role="alert"
                                    className="text-sm font-medium text-rose-700"
                                >
                                    {errors.form}
                                </p>
                            )}

                            <p className="rounded-xl border border-gray-200 bg-slate-50 p-4 text-center text-xs font-medium text-gray-800">
                                Serahkan surat izin atau surat dokter ke
                                sekolah.
                            </p>

                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="bg-brand-surface w-full rounded-xl py-4 font-semibold text-white shadow-md transition-transform active:scale-95 disabled:opacity-60"
                            >
                                {isSubmitting
                                    ? 'Mengirim...'
                                    : 'Kirim Pengajuan'}
                            </button>
                        </form>
                    )}

                    <MyRequestsList
                        requests={requests}
                        isLoading={isLoading}
                        error={loadError}
                        onRetry={retry}
                    />
                </div>
            </StandalonePage>
        </>
    );
}
