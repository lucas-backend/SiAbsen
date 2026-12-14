import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { Download, Loader2, Search, SlidersHorizontal } from 'lucide-react';
import Pagination from '@/components/pagination';
import ReportRowCard, {
    ReportLocation,
    ReportStatusBadge,
} from '@/components/reports/report-row-card';
import { Button } from '@/components/ui/button';
import {
    Collapsible,
    CollapsibleContent,
    CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { ApiError, apiRequest } from '@/lib/api';
import { formatClock, formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import academic from '@/routes/academic';
import attendance from '@/routes/attendance';
import reports from '@/routes/reports';
import type {
    AcademicClassOption,
    AcademicStudentOption,
    ReportFilterOption,
    ReportFilters,
    ReportMeta,
    ReportResult,
    ReportStatusOption,
    TeacherAssignmentOption,
} from '@/types';

type PageProps = {
    educationLevels: ReportFilterOption[];
    statuses: ReportStatusOption[];
    filters: ReportFilters;
};

const EMPTY_FILTERS: ReportFilters = {
    education_level_id: '',
    class_id: '',
    subject_id: '',
    student_id: '',
    date_from: '',
    date_to: '',
    status: '',
};

function toQuery(filters: ReportFilters): Record<string, string> {
    return Object.fromEntries(
        Object.entries(filters).filter(([, value]) => value !== ''),
    );
}

/**
 * Query untuk URL halaman. Tanggal selalu ditulis, juga saat kosong, supaya
 * server tidak mengisinya lagi dengan periode bawaan setelah dimuat ulang.
 */
function pageQuery(
    filters: ReportFilters,
    page: number,
): Record<string, string> {
    return {
        ...toQuery(filters),
        date_from: filters.date_from,
        date_to: filters.date_to,
        ...(page > 1 ? { page: String(page) } : {}),
    };
}

const selectClass =
    'bg-background text-foreground min-h-11 w-full min-w-0 rounded-md border px-2 text-sm disabled:opacity-60';

export default function ReportIndex({
    educationLevels,
    statuses,
    filters,
}: PageProps) {
    const { url } = usePage();
    const [filterState, setFilterState] = useState<ReportFilters>({
        ...EMPTY_FILTERS,
        ...filters,
    });
    const [page, setPage] = useState(
        () => Number(new URLSearchParams(url.split('?')[1]).get('page')) || 1,
    );
    const [classes, setClasses] = useState<AcademicClassOption[]>([]);
    const [students, setStudents] = useState<AcademicStudentOption[]>([]);
    const [assignments, setAssignments] = useState<TeacherAssignmentOption[]>(
        [],
    );
    const [result, setResult] = useState<ReportResult | null>(null);
    const [meta, setMeta] = useState<ReportMeta | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [isFilterOpen, setIsFilterOpen] = useState(false);
    /** Nomor urut permintaan; respons lama diabaikan. */
    const requestSequence = useRef(0);

    const isRangeInvalid =
        filterState.date_from !== '' &&
        filterState.date_to !== '' &&
        filterState.date_to < filterState.date_from;

    // `router.replace` menjaga URL dan props di riwayat Inertia tetap selaras.
    const applyState = (nextFilters: ReportFilters, nextPage: number) => {
        setFilterState(nextFilters);
        setPage(nextPage);
        router.replace({
            url: reports.index.url({
                query: pageQuery(nextFilters, nextPage),
            }),
            props: (current) => ({ ...current, filters: nextFilters }),
            preserveState: true,
            preserveScroll: true,
        });
    };

    const updateFilter = (key: keyof ReportFilters, value: string) => {
        const next = { ...filterState, [key]: value };

        if (key === 'education_level_id') {
            next.class_id = '';
            next.student_id = '';
        }

        if (key === 'class_id') {
            next.student_id = '';
            next.subject_id = '';
        }

        applyState(next, 1);
    };

    useEffect(() => {
        let cancelled = false;

        const load = async () => {
            try {
                const response = await apiRequest<{
                    data: AcademicClassOption[];
                }>(
                    academic.search.url({
                        query: filterState.education_level_id
                            ? {
                                  education_level_id:
                                      filterState.education_level_id,
                              }
                            : {},
                    }),
                );

                if (!cancelled) {
                    setClasses(response.data);
                }
            } catch {
                if (!cancelled) {
                    setClasses([]);
                }
            }
        };

        void load();

        return () => {
            cancelled = true;
        };
    }, [filterState.education_level_id]);

    useEffect(() => {
        let cancelled = false;

        const load = async () => {
            if (!filterState.class_id) {
                setStudents([]);

                return;
            }

            try {
                const response = await apiRequest<{
                    data: AcademicStudentOption[];
                }>(
                    academic.search.url({
                        query: { class_id: filterState.class_id },
                    }),
                );

                if (!cancelled) {
                    setStudents(response.data);
                }
            } catch {
                if (!cancelled) {
                    setStudents([]);
                }
            }
        };

        void load();

        return () => {
            cancelled = true;
        };
    }, [filterState.class_id]);

    useEffect(() => {
        let cancelled = false;

        const load = async () => {
            try {
                const response = await apiRequest<{
                    data: TeacherAssignmentOption[];
                }>(attendance.assignments.index().url);

                if (!cancelled) {
                    setAssignments(response.data);
                }
            } catch {
                if (!cancelled) {
                    setAssignments([]);
                }
            }
        };

        void load();

        return () => {
            cancelled = true;
        };
    }, []);

    const subjects = useMemo(() => {
        const relevant = filterState.class_id
            ? assignments.filter(
                  (assignment) =>
                      String(assignment.class_id) === filterState.class_id,
              )
            : assignments;

        const unique = new Map<number, string>();

        relevant.forEach((assignment) => {
            unique.set(
                assignment.subject_id,
                assignment.subject_name ?? 'Tanpa nama',
            );
        });

        return Array.from(unique, ([id, name]) => ({ id, name }));
    }, [assignments, filterState.class_id]);

    const loadReport = useCallback(async () => {
        const sequence = ++requestSequence.current;

        setIsLoading(true);

        try {
            const response = await apiRequest<{
                data: ReportResult;
                meta: ReportMeta;
            }>(
                reports.data.url({
                    query: { ...toQuery(filterState), page: String(page) },
                }),
            );

            if (sequence !== requestSequence.current) {
                return;
            }

            setResult(response.data);
            setMeta(response.meta);
            setPage(response.meta.page);
            setError(null);
        } catch (requestError) {
            if (sequence !== requestSequence.current) {
                return;
            }

            setError(
                requestError instanceof ApiError
                    ? (requestError.firstError() ?? requestError.message)
                    : 'Gagal memuat rekap absensi.',
            );
        } finally {
            if (sequence === requestSequence.current) {
                setIsLoading(false);
            }
        }
    }, [filterState, page]);

    useEffect(() => {
        if (isRangeInvalid) {
            // Batalkan permintaan yang masih berjalan.
            requestSequence.current += 1;

            return;
        }

        const timer = window.setTimeout(() => void loadReport(), 300);

        return () => window.clearTimeout(timer);
    }, [loadReport, isRangeInvalid]);

    const exportUrl = reports.export.url({ query: toQuery(filterState) });
    const summary = result?.summary;
    const isBusy = isLoading && !isRangeInvalid;
    const activeFilterCount = [
        filterState.education_level_id,
        filterState.class_id,
        filterState.subject_id,
        filterState.student_id,
        filterState.status,
        filterState.date_from || filterState.date_to,
    ].filter(Boolean).length;
    const canExport = !isRangeInvalid && !error && (meta?.total ?? 0) > 0;

    return (
        <>
            <Head title="Rekap Absensi" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="text-brand text-xl font-bold">
                            Rekap Absensi
                        </h1>
                        <p className="text-muted-foreground text-sm">
                            Filter bertingkat: jenjang, kelas, mata pelajaran,
                            periode, siswa, dan status.
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <Button variant="outline" className="min-h-11" asChild>
                            <Link href={reports.search()}>
                                <Search /> Pencarian Bertingkat
                            </Link>
                        </Button>
                        <Button
                            type="button"
                            variant="outline"
                            className="min-h-11"
                            onClick={() => router.visit(reports.index())}
                        >
                            Atur Ulang Filter
                        </Button>
                        {canExport ? (
                            <Button className="min-h-11" asChild>
                                <a href={exportUrl}>
                                    <Download /> Ekspor CSV
                                </a>
                            </Button>
                        ) : (
                            <Button type="button" className="min-h-11" disabled>
                                <Download /> Ekspor CSV
                            </Button>
                        )}
                    </div>
                </div>

                <Collapsible
                    open={isFilterOpen}
                    onOpenChange={setIsFilterOpen}
                    className="flex flex-col gap-3"
                >
                    <CollapsibleTrigger asChild>
                        <Button
                            type="button"
                            variant="outline"
                            className="min-h-11 md:hidden"
                        >
                            <SlidersHorizontal aria-hidden="true" /> Filter (
                            {activeFilterCount} aktif)
                        </Button>
                    </CollapsibleTrigger>
                    <CollapsibleContent
                        forceMount
                        className="bg-card grid gap-3 rounded-xl border p-4 data-[state=closed]:hidden sm:grid-cols-2 md:data-[state=closed]:grid lg:grid-cols-3 2xl:grid-cols-6"
                    >
                        <label className="text-muted-foreground flex flex-col gap-1 text-xs font-semibold">
                            Jenjang
                            <select
                                value={filterState.education_level_id}
                                onChange={(event) =>
                                    updateFilter(
                                        'education_level_id',
                                        event.target.value,
                                    )
                                }
                                className={selectClass}
                            >
                                <option value="">Semua jenjang</option>
                                {educationLevels.map((level) => (
                                    <option key={level.id} value={level.id}>
                                        {level.name}
                                    </option>
                                ))}
                            </select>
                        </label>

                        <label className="text-muted-foreground flex flex-col gap-1 text-xs font-semibold">
                            Kelas
                            <select
                                value={filterState.class_id}
                                onChange={(event) =>
                                    updateFilter('class_id', event.target.value)
                                }
                                className={selectClass}
                            >
                                <option value="">Semua kelas</option>
                                {classes.map((item) => (
                                    <option key={item.id} value={item.id}>
                                        {item.name}
                                    </option>
                                ))}
                            </select>
                        </label>

                        <label className="text-muted-foreground flex flex-col gap-1 text-xs font-semibold">
                            Mata Pelajaran
                            <select
                                value={filterState.subject_id}
                                onChange={(event) =>
                                    updateFilter(
                                        'subject_id',
                                        event.target.value,
                                    )
                                }
                                className={selectClass}
                            >
                                <option value="">Semua mapel</option>
                                {subjects.map((subject) => (
                                    <option key={subject.id} value={subject.id}>
                                        {subject.name}
                                    </option>
                                ))}
                            </select>
                        </label>

                        <label className="text-muted-foreground flex flex-col gap-1 text-xs font-semibold">
                            Siswa
                            <select
                                value={filterState.student_id}
                                onChange={(event) =>
                                    updateFilter(
                                        'student_id',
                                        event.target.value,
                                    )
                                }
                                className={selectClass}
                                disabled={!filterState.class_id}
                            >
                                <option value="">Semua siswa</option>
                                {students.map((student) => (
                                    <option key={student.id} value={student.id}>
                                        {student.name}
                                        {student.student_number
                                            ? ` (${student.student_number})`
                                            : ''}
                                    </option>
                                ))}
                            </select>
                        </label>

                        <label className="text-muted-foreground flex flex-col gap-1 text-xs font-semibold">
                            Status
                            <select
                                value={filterState.status}
                                onChange={(event) =>
                                    updateFilter('status', event.target.value)
                                }
                                className={selectClass}
                            >
                                <option value="">Semua status</option>
                                {statuses.map((status) => (
                                    <option
                                        key={status.value}
                                        value={status.value}
                                    >
                                        {status.label}
                                    </option>
                                ))}
                            </select>
                        </label>

                        <div className="grid grid-cols-2 gap-2 sm:col-span-2 lg:col-span-3 xl:col-span-1">
                            <label className="text-muted-foreground flex flex-col gap-1 text-xs font-semibold">
                                Dari
                                <input
                                    type="date"
                                    value={filterState.date_from}
                                    onChange={(event) =>
                                        updateFilter(
                                            'date_from',
                                            event.target.value,
                                        )
                                    }
                                    className={selectClass}
                                />
                            </label>
                            <label className="text-muted-foreground flex flex-col gap-1 text-xs font-semibold">
                                Sampai
                                <input
                                    type="date"
                                    value={filterState.date_to}
                                    onChange={(event) =>
                                        updateFilter(
                                            'date_to',
                                            event.target.value,
                                        )
                                    }
                                    aria-invalid={isRangeInvalid}
                                    aria-describedby={
                                        isRangeInvalid
                                            ? 'date-to-error'
                                            : undefined
                                    }
                                    className={selectClass}
                                />
                            </label>
                            {isRangeInvalid && (
                                <p
                                    id="date-to-error"
                                    role="alert"
                                    className="text-destructive col-span-2 text-xs"
                                >
                                    Tanggal akhir harus sama dengan atau setelah
                                    tanggal awal.
                                </p>
                            )}
                        </div>
                    </CollapsibleContent>
                </Collapsible>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
                    {[
                        { label: 'Hadir', value: summary?.hadir ?? 0 },
                        { label: 'Terlambat', value: summary?.terlambat ?? 0 },
                        {
                            label: 'Tidak Hadir',
                            value: summary?.tidak_hadir ?? 0,
                        },
                        { label: 'Izin', value: summary?.izin ?? 0 },
                        { label: 'Sakit', value: summary?.sakit ?? 0 },
                        {
                            label: 'Kehadiran',
                            value: `${summary?.persentase_kehadiran ?? 0}%`,
                        },
                    ].map((item) => (
                        <div
                            key={item.label}
                            className="bg-card rounded-xl border p-4"
                        >
                            <p className="text-muted-foreground text-xs font-semibold">
                                {item.label}
                            </p>
                            <p className="text-brand mt-1 text-2xl font-bold">
                                {item.value}
                            </p>
                        </div>
                    ))}
                </div>

                <div
                    className="bg-card overflow-hidden rounded-xl border"
                    aria-busy={isBusy}
                >
                    {error && !isBusy ? (
                        <div role="alert" className="py-16 text-center text-sm">
                            <p className="text-destructive">{error}</p>
                            <Button
                                type="button"
                                variant="outline"
                                className="mt-3 min-h-11"
                                onClick={() => void loadReport()}
                            >
                                Coba lagi
                            </Button>
                        </div>
                    ) : !result ? (
                        <div
                            role="status"
                            className="text-muted-foreground flex items-center justify-center gap-2 py-16 text-sm"
                        >
                            <Loader2
                                className="animate-spin"
                                aria-hidden="true"
                            />{' '}
                            Memuat rekap...
                        </div>
                    ) : result.rows.length > 0 ? (
                        <div
                            className={cn(
                                'transition-opacity',
                                isBusy && 'opacity-60',
                            )}
                        >
                            <ul className="divide-y md:hidden">
                                {result.rows.map((row, index) => (
                                    <ReportRowCard
                                        key={`${row.session_id}-${row.student_id}-${index}`}
                                        row={row}
                                    />
                                ))}
                            </ul>
                            <div className="hidden overflow-x-auto md:block">
                                <table className="w-full text-left text-sm">
                                    <thead className="bg-muted/50 text-muted-foreground text-xs uppercase">
                                        <tr>
                                            <th className="px-4 py-3">
                                                Tanggal
                                            </th>
                                            <th className="px-4 py-3">Kelas</th>
                                            <th className="px-4 py-3">Mapel</th>
                                            <th className="px-4 py-3">NIS</th>
                                            <th className="px-4 py-3">Siswa</th>
                                            <th className="px-4 py-3">
                                                Status
                                            </th>
                                            <th className="px-4 py-3">Waktu</th>
                                            <th className="px-4 py-3">
                                                Lokasi
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y">
                                        {result.rows.map((row, index) => {
                                            return (
                                                <tr
                                                    key={`${row.session_id}-${row.student_id}-${index}`}
                                                    className="hover:bg-muted/30"
                                                >
                                                    <td className="px-4 py-3 whitespace-nowrap">
                                                        {formatDate(
                                                            row.session_date,
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        {row.class_name ?? '-'}
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        {row.subject_name ??
                                                            '-'}
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        {row.student_number ??
                                                            '-'}
                                                    </td>
                                                    <td className="px-4 py-3 font-medium">
                                                        {row.student_name}
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <ReportStatusBadge
                                                            row={row}
                                                        />
                                                    </td>
                                                    <td className="px-4 py-3 whitespace-nowrap">
                                                        {formatClock(
                                                            row.scanned_at,
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <ReportLocation
                                                            row={row}
                                                        />
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    ) : (
                        <p className="text-muted-foreground py-16 text-center text-sm">
                            Tidak ada data untuk filter ini. Coba perluas
                            rentang tanggal.
                        </p>
                    )}
                </div>

                {meta && !error && (
                    <Pagination
                        page={meta.page}
                        lastPage={meta.last_page}
                        disabled={isBusy}
                        onPageChange={(next) => applyState(filterState, next)}
                    />
                )}
            </div>
        </>
    );
}

ReportIndex.layout = {
    breadcrumbs: [{ title: 'Rekap Absensi', href: reports.index() }],
};
