import { useState } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import { Search, UserMinus, UserPlus } from 'lucide-react';
import ClassStudentController from '@/actions/App/Http/Controllers/Admin/ClassStudentController';
import ConfirmDialog from '@/components/confirm-dialog';
import FormField from '@/components/form-field';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import classRoutes from '@/routes/admin/classes';
import type { AdminClassCandidate, AdminClassMember } from '@/types';

type PageProps = {
    schoolClass: {
        id: number;
        name: string;
        education_level_name: string | null;
    };
    members: AdminClassMember[];
    candidates: AdminClassCandidate[];
    filters: { q: string };
    currentAcademicYear: string;
};

/** Kelas lain tempat siswa masih aktif pada tahun ajaran tersebut. */
function conflictingClass(
    candidate: AdminClassCandidate,
    academicYear: string,
): string | null {
    const placement = candidate.placements.find(
        (item) =>
            item.academic_year === null || item.academic_year === academicYear,
    );

    return placement?.class_name ?? null;
}

export default function AdminClassShow({
    schoolClass,
    members,
    candidates,
    filters,
    currentAcademicYear,
}: PageProps) {
    const { errors } = usePage().props;
    const [search, setSearch] = useState(filters.q);
    const [academicYear, setAcademicYear] = useState(currentAcademicYear);
    // Pilihan bertahan walau daftar berubah karena pencarian baru.
    const [selected, setSelected] = useState<AdminClassCandidate[]>([]);
    const [confirmMove, setConfirmMove] = useState(false);
    const [removeTarget, setRemoveTarget] = useState<AdminClassMember | null>(
        null,
    );
    const [isProcessing, setIsProcessing] = useState(false);

    const moving = selected.filter((candidate) =>
        conflictingClass(candidate, academicYear),
    );

    const isSelected = (id: number) =>
        selected.some((candidate) => candidate.id === id);

    const toggle = (candidate: AdminClassCandidate) => {
        setSelected((previous) =>
            previous.some((item) => item.id === candidate.id)
                ? previous.filter((item) => item.id !== candidate.id)
                : [...previous, candidate],
        );
    };

    const handleSearch = (event: React.FormEvent) => {
        event.preventDefault();

        const q = search.trim();

        router.get(
            classRoutes.show.url(schoolClass.id, { query: q ? { q } : {} }),
            {},
            { preserveState: true, preserveScroll: true },
        );
    };

    const place = (move: boolean) => {
        router.post(
            ClassStudentController.store.url(schoolClass.id),
            {
                student_ids: selected.map((candidate) => candidate.id),
                academic_year: academicYear,
                move,
            },
            {
                preserveState: true,
                preserveScroll: true,
                onStart: () => setIsProcessing(true),
                onSuccess: () => setSelected([]),
                onFinish: () => {
                    setIsProcessing(false);
                    setConfirmMove(false);
                },
            },
        );
    };

    const handleRemove = () => {
        if (!removeTarget) {
            return;
        }

        router.delete(
            ClassStudentController.destroy.url({
                schoolClass: schoolClass.id,
                classStudent: removeTarget.id,
            }),
            {
                preserveState: true,
                preserveScroll: true,
                onStart: () => setIsProcessing(true),
                onFinish: () => {
                    setIsProcessing(false);
                    setRemoveTarget(null);
                },
            },
        );
    };

    const movingFrom = [
        ...new Set(
            moving.map((candidate) =>
                conflictingClass(candidate, academicYear),
            ),
        ),
    ].join(', ');

    return (
        <>
            <Head title={`Kelas ${schoolClass.name}`} />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div>
                    <h1 className="text-brand text-xl font-bold">
                        Kelas {schoolClass.name}
                    </h1>
                    <p className="text-muted-foreground text-sm">
                        {schoolClass.education_level_name}
                    </p>
                </div>

                <section className="bg-card space-y-4 rounded-xl border p-4">
                    <h2 className="font-bold">Tambah Siswa</h2>

                    <div className="flex flex-wrap items-end gap-3">
                        <FormField
                            id="academic_year"
                            label="Tahun ajaran"
                            error={errors.academic_year}
                        >
                            {(control) => (
                                <Input
                                    {...control}
                                    value={academicYear}
                                    onChange={(event) =>
                                        setAcademicYear(event.target.value)
                                    }
                                    placeholder="2026/2027"
                                    className="min-h-11 w-36"
                                />
                            )}
                        </FormField>
                        <form
                            onSubmit={handleSearch}
                            role="search"
                            className="flex min-w-0 flex-1 gap-2 sm:max-w-md"
                        >
                            <Input
                                type="search"
                                value={search}
                                onChange={(event) =>
                                    setSearch(event.target.value)
                                }
                                placeholder="Cari nama atau NIS"
                                aria-label="Cari siswa"
                                className="min-h-11 min-w-0"
                            />
                            <Button
                                type="submit"
                                variant="outline"
                                className="min-h-11"
                            >
                                <Search aria-hidden="true" /> Cari
                            </Button>
                        </form>
                    </div>

                    {candidates.length === 0 ? (
                        <p className="text-muted-foreground text-sm">
                            Tidak ada siswa yang bisa ditambahkan.
                        </p>
                    ) : (
                        <ul className="divide-y rounded-md border">
                            {candidates.map((candidate) => (
                                <li key={candidate.id}>
                                    <label className="flex min-h-11 cursor-pointer items-center gap-3 px-3 py-2 text-sm">
                                        <input
                                            type="checkbox"
                                            className="size-5 shrink-0"
                                            checked={isSelected(candidate.id)}
                                            onChange={() => toggle(candidate)}
                                        />
                                        <span className="min-w-0">
                                            <span className="font-medium">
                                                {candidate.name}
                                            </span>
                                            <span className="text-muted-foreground block text-xs">
                                                NIS{' '}
                                                {candidate.student_number ??
                                                    '-'}
                                                {candidate.placements.length >
                                                    0 &&
                                                    ` · sekarang di ${candidate.placements
                                                        .map(
                                                            (item) =>
                                                                item.class_name,
                                                        )
                                                        .join(', ')}`}
                                            </span>
                                        </span>
                                    </label>
                                </li>
                            ))}
                        </ul>
                    )}

                    <InputError message={errors.student_ids} />

                    <Button
                        type="button"
                        className="min-h-11"
                        disabled={selected.length === 0 || isProcessing}
                        onClick={() =>
                            moving.length > 0
                                ? setConfirmMove(true)
                                : place(false)
                        }
                    >
                        <UserPlus aria-hidden="true" /> Tambahkan{' '}
                        {selected.length > 0 && `${selected.length} `}Siswa
                    </Button>
                </section>

                <section className="space-y-3">
                    <h2 className="font-bold">
                        Siswa Aktif ({members.length})
                    </h2>

                    {members.length === 0 ? (
                        <p className="bg-card text-muted-foreground rounded-xl border py-12 text-center text-sm">
                            Belum ada siswa di kelas ini.
                        </p>
                    ) : (
                        <ul className="bg-card divide-y rounded-xl border">
                            {members.map((member) => (
                                <li
                                    key={member.id}
                                    className="flex items-center justify-between gap-3 px-4 py-3"
                                >
                                    <div className="min-w-0">
                                        <p className="text-sm font-medium">
                                            {member.name}
                                        </p>
                                        <p className="text-muted-foreground text-xs">
                                            NIS {member.student_number ?? '-'} ·{' '}
                                            {member.academic_year ?? '-'}
                                        </p>
                                    </div>
                                    <Button
                                        variant="outline"
                                        size="icon"
                                        className="text-destructive size-11 shrink-0"
                                        aria-label={`Keluarkan ${member.name} dari kelas`}
                                        title="Keluarkan dari kelas"
                                        onClick={() => setRemoveTarget(member)}
                                    >
                                        <UserMinus aria-hidden="true" />
                                    </Button>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            </div>

            <ConfirmDialog
                open={confirmMove}
                onOpenChange={setConfirmMove}
                title={`Pindahkan dari Kelas ${movingFrom}?`}
                description={`${moving.map((item) => item.name).join(', ')} masih aktif di kelas lain pada tahun ajaran ${academicYear}. Penempatan lama akan dinonaktifkan.`}
                confirmLabel="Pindahkan"
                processing={isProcessing}
                onConfirm={() => place(true)}
            />

            <ConfirmDialog
                open={removeTarget !== null}
                onOpenChange={(open) => {
                    if (!open) {
                        setRemoveTarget(null);
                    }
                }}
                title="Keluarkan dari kelas?"
                description={`${removeTarget?.name ?? ''} tidak lagi bisa absen di kelas ini. Riwayat kehadirannya tetap tersimpan.`}
                confirmLabel="Keluarkan"
                destructive
                processing={isProcessing}
                onConfirm={handleRemove}
            />
        </>
    );
}

AdminClassShow.layout = {
    breadcrumbs: [{ title: 'Kelas', href: classRoutes.index() }],
};
