import { useEffect, useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, BarChart3, Loader2, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { apiRequest } from '@/lib/api';
import academic from '@/routes/academic';
import reports from '@/routes/reports';
import type {
    AcademicClassOption,
    AcademicStudentOption,
    ReportFilterOption,
} from '@/types';

type PageProps = {
    educationLevels: ReportFilterOption[];
};

const fieldClass =
    'bg-background text-foreground min-h-11 w-full min-w-0 rounded-md border px-2 text-sm';

export default function ReportSearch({ educationLevels }: PageProps) {
    const [educationLevelId, setEducationLevelId] = useState('');
    const [classId, setClassId] = useState('');
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo, setDateTo] = useState('');
    const [classes, setClasses] = useState<AcademicClassOption[]>([]);
    const [students, setStudents] = useState<AcademicStudentOption[]>([]);
    const [isLoadingClasses, setIsLoadingClasses] = useState(false);
    const [isLoadingStudents, setIsLoadingStudents] = useState(false);
    const [nameQuery, setNameQuery] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [classError, setClassError] = useState(false);
    const [studentError, setStudentError] = useState(false);
    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
        const timer = window.setTimeout(
            () => setSearchTerm(nameQuery.trim()),
            300,
        );

        return () => window.clearTimeout(timer);
    }, [nameQuery]);

    const resetNameQuery = () => {
        setNameQuery('');
        setSearchTerm('');
    };

    useEffect(() => {
        let cancelled = false;

        const load = async () => {
            setIsLoadingClasses(true);

            try {
                const response = await apiRequest<{
                    data: AcademicClassOption[];
                }>(
                    academic.search.url({
                        query: educationLevelId
                            ? { education_level_id: educationLevelId }
                            : {},
                    }),
                );

                if (!cancelled) {
                    setClasses(response.data);
                    setClassError(false);
                }
            } catch {
                if (!cancelled) {
                    setClasses([]);
                    setClassError(true);
                }
            } finally {
                if (!cancelled) {
                    setIsLoadingClasses(false);
                }
            }
        };

        void load();

        return () => {
            cancelled = true;
        };
    }, [educationLevelId, reloadKey]);

    useEffect(() => {
        let cancelled = false;

        const load = async () => {
            if (!classId) {
                setStudents([]);
                setStudentError(false);

                return;
            }

            setIsLoadingStudents(true);

            try {
                const response = await apiRequest<{
                    data: AcademicStudentOption[];
                }>(
                    academic.search.url({
                        query: {
                            class_id: classId,
                            ...(searchTerm ? { q: searchTerm } : {}),
                        },
                    }),
                );

                if (!cancelled) {
                    setStudents(response.data);
                    setStudentError(false);
                }
            } catch {
                if (!cancelled) {
                    setStudents([]);
                    setStudentError(true);
                }
            } finally {
                if (!cancelled) {
                    setIsLoadingStudents(false);
                }
            }
        };

        void load();

        return () => {
            cancelled = true;
        };
    }, [classId, searchTerm, reloadKey]);

    const periodQuery = {
        ...(dateFrom ? { date_from: dateFrom } : {}),
        ...(dateTo ? { date_to: dateTo } : {}),
    };

    return (
        <>
            <Head title="Pencarian Absensi" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="text-brand text-xl font-bold">
                            Pencarian Bertingkat
                        </h1>
                        <p className="text-muted-foreground text-sm">
                            Telusuri jenjang, kelas, hingga siswa untuk melihat
                            rekap kehadirannya.
                        </p>
                    </div>
                    <Button variant="outline" className="min-h-11" asChild>
                        <Link href={reports.index()}>
                            <ArrowLeft /> Kembali ke Rekap
                        </Link>
                    </Button>
                </div>

                <div className="bg-card grid gap-3 rounded-xl border p-4 sm:grid-cols-2 xl:grid-cols-4">
                    <label className="text-muted-foreground flex flex-col gap-1 text-xs font-semibold">
                        Jenjang
                        <select
                            value={educationLevelId}
                            onChange={(event) => {
                                setEducationLevelId(event.target.value);
                                setClassId('');
                                resetNameQuery();
                            }}
                            className={fieldClass}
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
                            value={classId}
                            onChange={(event) => {
                                setClassId(event.target.value);
                                setStudents([]);
                                resetNameQuery();
                            }}
                            className={fieldClass}
                        >
                            <option value="">Pilih kelas</option>
                            {classes.map((item) => (
                                <option key={item.id} value={item.id}>
                                    {item.name}
                                </option>
                            ))}
                        </select>
                    </label>

                    <label className="text-muted-foreground flex flex-col gap-1 text-xs font-semibold">
                        Dari
                        <input
                            type="date"
                            value={dateFrom}
                            onChange={(event) =>
                                setDateFrom(event.target.value)
                            }
                            className={fieldClass}
                        />
                    </label>

                    <label className="text-muted-foreground flex flex-col gap-1 text-xs font-semibold">
                        Sampai
                        <input
                            type="date"
                            value={dateTo}
                            onChange={(event) => setDateTo(event.target.value)}
                            className={fieldClass}
                        />
                    </label>
                </div>

                {classError && (
                    <div
                        role="alert"
                        className="text-destructive flex flex-wrap items-center gap-3 text-sm"
                    >
                        Gagal memuat daftar kelas.
                        <Button
                            type="button"
                            variant="outline"
                            className="min-h-11"
                            onClick={() => setReloadKey((key) => key + 1)}
                        >
                            Coba lagi
                        </Button>
                    </div>
                )}

                {classId && (
                    <div className="flex flex-wrap gap-2">
                        <Button className="min-h-11" asChild>
                            <Link
                                href={reports.index({
                                    query: {
                                        class_id: classId,
                                        ...periodQuery,
                                    },
                                })}
                            >
                                <BarChart3 /> Rekap Kelas
                            </Link>
                        </Button>
                    </div>
                )}

                <div className="bg-card overflow-hidden rounded-xl border">
                    <div className="bg-muted/40 text-brand flex items-center gap-2 border-b px-4 py-3 text-sm font-semibold">
                        <Users size={16} />
                        Daftar Siswa
                        {students.length > 0 && (
                            <span className="text-muted-foreground">
                                ({students.length})
                            </span>
                        )}
                    </div>

                    {classId && (
                        <div className="border-b px-4 py-3">
                            <label className="text-muted-foreground flex flex-col gap-1 text-xs font-semibold">
                                Cari nama siswa
                                <input
                                    type="search"
                                    value={nameQuery}
                                    onChange={(event) =>
                                        setNameQuery(event.target.value)
                                    }
                                    placeholder="Ketik nama siswa"
                                    className={fieldClass}
                                />
                            </label>
                        </div>
                    )}

                    {!classId ? (
                        <p className="text-muted-foreground py-16 text-center text-sm">
                            Pilih jenjang dan kelas terlebih dahulu.
                        </p>
                    ) : studentError && !isLoadingStudents ? (
                        <div role="alert" className="py-16 text-center text-sm">
                            <p className="text-destructive">
                                Gagal memuat daftar siswa.
                            </p>
                            <Button
                                type="button"
                                variant="outline"
                                className="mt-3 min-h-11"
                                onClick={() => setReloadKey((key) => key + 1)}
                            >
                                Coba lagi
                            </Button>
                        </div>
                    ) : isLoadingClasses || isLoadingStudents ? (
                        <div
                            role="status"
                            className="text-muted-foreground flex items-center justify-center gap-2 py-16 text-sm"
                        >
                            <Loader2 className="animate-spin" /> Memuat data...
                        </div>
                    ) : students.length > 0 ? (
                        <ul className="divide-y">
                            {students.map((student) => (
                                <li
                                    key={student.id}
                                    className="hover:bg-muted/30 flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                                >
                                    <div>
                                        <p className="font-medium">
                                            {student.name}
                                        </p>
                                        <p className="text-muted-foreground text-xs">
                                            NIS: {student.student_number ?? '-'}{' '}
                                            - {student.class_name}
                                        </p>
                                    </div>
                                    <Button
                                        variant="outline"
                                        className="min-h-11"
                                        asChild
                                    >
                                        <Link
                                            href={reports.index({
                                                query: {
                                                    class_id: classId,
                                                    student_id: student.id,
                                                    ...periodQuery,
                                                },
                                            })}
                                        >
                                            <BarChart3 /> Rekap Siswa
                                        </Link>
                                    </Button>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="text-muted-foreground py-16 text-center text-sm">
                            {searchTerm
                                ? `Tidak ada siswa bernama "${searchTerm}" di kelas ini.`
                                : 'Tidak ada siswa aktif di kelas ini.'}
                        </p>
                    )}
                </div>
            </div>
        </>
    );
}

ReportSearch.layout = {
    breadcrumbs: [
        { title: 'Rekap Absensi', href: reports.index() },
        { title: 'Pencarian', href: reports.search() },
    ],
};
