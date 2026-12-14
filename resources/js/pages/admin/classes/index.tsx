import { useState } from 'react';
import { Form, Head, Link, router } from '@inertiajs/react';
import { Layers, MapPin, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import EducationLevelController from '@/actions/App/Http/Controllers/Admin/EducationLevelController';
import SchoolClassController from '@/actions/App/Http/Controllers/Admin/SchoolClassController';
import ConfirmDialog from '@/components/confirm-dialog';
import FormField from '@/components/form-field';
import InputError from '@/components/input-error';
import Pagination from '@/components/pagination';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useGeolocation } from '@/hooks/use-geolocation';
import { useReturnFocus } from '@/hooks/use-return-focus';
import classRoutes from '@/routes/admin/classes';
import type { AdminClass, EducationLevelOption, Paginated } from '@/types';

type PageProps = {
    classes: Paginated<AdminClass>;
    filters: { q: string; education_level_id: string };
    educationLevels: EducationLevelOption[];
    defaultRadius: number;
};

type FormTarget = AdminClass | 'new' | null;
type DeleteTarget = {
    kind: 'class' | 'level';
    id: number;
    name: string;
} | null;

const selectClass =
    'bg-background text-foreground aria-invalid:border-destructive min-h-11 rounded-md border px-3 text-sm';

function ClassForm({
    target,
    educationLevels,
    defaultRadius,
    onDone,
}: {
    target: AdminClass | 'new';
    educationLevels: EducationLevelOption[];
    defaultRadius: number;
    onDone: () => void;
}) {
    const current = target === 'new' ? null : target;
    const [latitude, setLatitude] = useState(String(current?.latitude ?? ''));
    const [longitude, setLongitude] = useState(
        String(current?.longitude ?? ''),
    );
    const [locationFailed, setLocationFailed] = useState(false);
    const { getPosition, isLoading: isLocating } = useGeolocation();

    const useMyLocation = async () => {
        const position = await getPosition();

        setLocationFailed(position === null);

        if (position) {
            setLatitude(position.latitude.toFixed(7));
            setLongitude(position.longitude.toFixed(7));
        }
    };

    return (
        <Form
            {...(current
                ? SchoolClassController.update.form(current.id)
                : SchoolClassController.store.form())}
            options={{ preserveScroll: true }}
            onSuccess={onDone}
            className="space-y-4"
        >
            {({ processing, errors }) => (
                <>
                    <FormField
                        id="class-name"
                        label="Nama kelas"
                        required
                        error={errors.name}
                    >
                        {(control) => (
                            <Input
                                {...control}
                                name="name"
                                defaultValue={current?.name}
                                maxLength={100}
                                required
                                autoFocus
                                className="min-h-11"
                            />
                        )}
                    </FormField>

                    <FormField
                        id="education_level_id"
                        label="Jenjang"
                        required
                        error={errors.education_level_id}
                    >
                        {(control) => (
                            <select
                                {...control}
                                name="education_level_id"
                                defaultValue={current?.education_level_id ?? ''}
                                required
                                className={selectClass}
                            >
                                <option value="">Pilih jenjang</option>
                                {educationLevels.map((level) => (
                                    <option key={level.id} value={level.id}>
                                        {level.name}
                                    </option>
                                ))}
                            </select>
                        )}
                    </FormField>

                    <fieldset className="space-y-3">
                        <legend className="text-sm font-medium">
                            Lokasi kelas (opsional)
                        </legend>
                        <p className="text-muted-foreground text-xs">
                            Kosongkan untuk memakai lokasi sekolah.
                        </p>
                        <div className="grid grid-cols-2 gap-3">
                            <FormField
                                id="latitude"
                                label="Lintang"
                                error={errors.latitude}
                            >
                                {(control) => (
                                    <Input
                                        {...control}
                                        type="number"
                                        step="any"
                                        name="latitude"
                                        value={latitude}
                                        onChange={(event) =>
                                            setLatitude(event.target.value)
                                        }
                                        className="min-h-11"
                                    />
                                )}
                            </FormField>
                            <FormField
                                id="longitude"
                                label="Bujur"
                                error={errors.longitude}
                            >
                                {(control) => (
                                    <Input
                                        {...control}
                                        type="number"
                                        step="any"
                                        name="longitude"
                                        value={longitude}
                                        onChange={(event) =>
                                            setLongitude(event.target.value)
                                        }
                                        className="min-h-11"
                                    />
                                )}
                            </FormField>
                        </div>
                        <Button
                            type="button"
                            variant="outline"
                            className="min-h-11"
                            disabled={isLocating}
                            onClick={() => void useMyLocation()}
                        >
                            <MapPin aria-hidden="true" />
                            {isLocating
                                ? 'Mencari lokasi...'
                                : 'Gunakan lokasi saya sekarang'}
                        </Button>
                        {locationFailed && (
                            <InputError message="Lokasi tidak bisa diambil. Periksa izin lokasi, atau isi manual." />
                        )}
                        <FormField
                            id="radius_meters"
                            label="Radius (meter)"
                            hint={`Kosongkan untuk radius bawaan (${defaultRadius} m).`}
                            error={errors.radius_meters}
                        >
                            {(control) => (
                                <Input
                                    {...control}
                                    type="number"
                                    min={1}
                                    name="radius_meters"
                                    defaultValue={current?.radius_meters ?? ''}
                                    className="min-h-11"
                                />
                            )}
                        </FormField>
                    </fieldset>

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            className="min-h-11"
                            onClick={onDone}
                        >
                            Batal
                        </Button>
                        <Button
                            type="submit"
                            className="min-h-11"
                            disabled={processing}
                        >
                            {processing ? 'Menyimpan...' : 'Simpan'}
                        </Button>
                    </DialogFooter>
                </>
            )}
        </Form>
    );
}

export default function AdminClasses({
    classes,
    filters,
    educationLevels,
    defaultRadius,
}: PageProps) {
    const [search, setSearch] = useState(filters.q);
    const [formTarget, setFormTarget] = useState<FormTarget>(null);
    const [levelsOpen, setLevelsOpen] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState<DeleteTarget>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const classFocus = useReturnFocus();
    const levelFocus = useReturnFocus();

    const visit = (q: string, levelId: string, page = 1) =>
        router.get(
            classRoutes.index.url({
                query: {
                    ...(q ? { q } : {}),
                    ...(levelId ? { education_level_id: levelId } : {}),
                    ...(page > 1 ? { page } : {}),
                },
            }),
            {},
            { preserveState: true, preserveScroll: true },
        );

    const handleSearch = (event: React.FormEvent) => {
        event.preventDefault();
        visit(search.trim(), filters.education_level_id);
    };

    const handleDelete = () => {
        if (!deleteTarget) {
            return;
        }

        const url =
            deleteTarget.kind === 'class'
                ? SchoolClassController.destroy.url(deleteTarget.id)
                : EducationLevelController.destroy.url(deleteTarget.id);

        router.delete(url, {
            preserveScroll: true,
            preserveState: true,
            onStart: () => setIsDeleting(true),
            onFinish: () => {
                setIsDeleting(false);
                setDeleteTarget(null);
            },
        });
    };

    const addButton = (
        <Button className="min-h-11" onClick={() => setFormTarget('new')}>
            <Plus aria-hidden="true" /> Tambah Kelas
        </Button>
    );

    return (
        <>
            <Head title="Kelas" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h1 className="text-brand text-xl font-bold">Kelas</h1>
                    <div className="flex flex-wrap gap-2">
                        <Button
                            variant="outline"
                            className="min-h-11"
                            onClick={() => setLevelsOpen(true)}
                        >
                            <Layers aria-hidden="true" /> Kelola Jenjang
                        </Button>
                        {addButton}
                    </div>
                </div>

                <div className="flex flex-wrap gap-2">
                    <form
                        onSubmit={handleSearch}
                        role="search"
                        className="flex min-w-0 flex-1 gap-2 sm:max-w-md"
                    >
                        <Input
                            type="search"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Cari nama kelas"
                            aria-label="Cari kelas"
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
                    <select
                        value={filters.education_level_id}
                        onChange={(event) =>
                            visit(search.trim(), event.target.value)
                        }
                        aria-label="Saring menurut jenjang"
                        className={selectClass}
                    >
                        <option value="">Semua jenjang</option>
                        {educationLevels.map((level) => (
                            <option key={level.id} value={level.id}>
                                {level.name}
                            </option>
                        ))}
                    </select>
                </div>

                {classes.data.length === 0 ? (
                    <div className="bg-card flex flex-col items-center gap-3 rounded-xl border py-12 text-center">
                        <p className="text-muted-foreground text-sm">
                            {filters.q || filters.education_level_id
                                ? 'Tidak ada kelas yang cocok.'
                                : 'Belum ada kelas.'}
                        </p>
                        {addButton}
                    </div>
                ) : (
                    <div className="bg-card overflow-x-auto rounded-xl border">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-muted/50 text-muted-foreground text-xs uppercase">
                                <tr>
                                    <th className="px-4 py-3">Kelas</th>
                                    <th className="px-4 py-3">Jenjang</th>
                                    <th className="px-4 py-3">Siswa aktif</th>
                                    <th className="px-4 py-3">Lokasi</th>
                                    <th className="px-4 py-3">
                                        <span className="sr-only">Aksi</span>
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {classes.data.map((item) => (
                                    <tr key={item.id}>
                                        <td className="px-4 py-3 font-medium">
                                            <Link
                                                href={classRoutes.show(item.id)}
                                                className="text-brand inline-flex min-h-11 items-center underline"
                                            >
                                                {item.name}
                                            </Link>
                                        </td>
                                        <td className="px-4 py-3">
                                            {item.education_level_name ?? '-'}
                                        </td>
                                        <td className="px-4 py-3">
                                            {item.students_count}
                                        </td>
                                        <td className="px-4 py-3">
                                            {item.latitude === null
                                                ? 'Lokasi sekolah'
                                                : 'Lokasi sendiri'}
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex justify-end gap-2">
                                                <Button
                                                    variant="outline"
                                                    size="icon"
                                                    className="size-11"
                                                    aria-label={`Ubah ${item.name}`}
                                                    onClick={() =>
                                                        setFormTarget(item)
                                                    }
                                                >
                                                    <Pencil aria-hidden="true" />
                                                </Button>
                                                <Button
                                                    variant="outline"
                                                    size="icon"
                                                    className="text-destructive size-11"
                                                    aria-label={`Hapus ${item.name}`}
                                                    onClick={() =>
                                                        setDeleteTarget({
                                                            kind: 'class',
                                                            id: item.id,
                                                            name: item.name,
                                                        })
                                                    }
                                                >
                                                    <Trash2 aria-hidden="true" />
                                                </Button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                <Pagination
                    page={classes.current_page}
                    lastPage={classes.last_page}
                    onPageChange={(page) =>
                        visit(filters.q, filters.education_level_id, page)
                    }
                />
            </div>

            <Dialog
                open={formTarget !== null}
                onOpenChange={(open) => {
                    if (!open) {
                        setFormTarget(null);
                    }
                }}
            >
                <DialogContent
                    className="max-h-[90dvh] overflow-y-auto [&>button]:hidden"
                    {...classFocus}
                >
                    <DialogHeader>
                        <DialogTitle>
                            {formTarget === 'new'
                                ? 'Tambah Kelas'
                                : 'Ubah Kelas'}
                        </DialogTitle>
                        <DialogDescription>
                            Nama kelas harus unik di dalam satu jenjang.
                        </DialogDescription>
                    </DialogHeader>

                    {formTarget !== null && (
                        <ClassForm
                            key={formTarget === 'new' ? 'new' : formTarget.id}
                            target={formTarget}
                            educationLevels={educationLevels}
                            defaultRadius={defaultRadius}
                            onDone={() => setFormTarget(null)}
                        />
                    )}
                </DialogContent>
            </Dialog>

            <Dialog open={levelsOpen} onOpenChange={setLevelsOpen}>
                <DialogContent
                    className="max-h-[90dvh] overflow-y-auto [&>button]:hidden"
                    {...levelFocus}
                >
                    <DialogHeader>
                        <DialogTitle>Kelola Jenjang</DialogTitle>
                        <DialogDescription>
                            Jenjang yang masih dipakai kelas atau siswa tidak
                            bisa dihapus.
                        </DialogDescription>
                    </DialogHeader>

                    <ul className="space-y-3">
                        {educationLevels.map((level) => (
                            <li key={level.id}>
                                <Form
                                    {...EducationLevelController.update.form(
                                        level.id,
                                    )}
                                    options={{
                                        preserveScroll: true,
                                        preserveState: true,
                                    }}
                                >
                                    {({ processing, errors }) => (
                                        <>
                                            <div className="flex gap-2">
                                                <Input
                                                    name="name"
                                                    defaultValue={level.name}
                                                    aria-label={`Nama jenjang ${level.name}`}
                                                    aria-invalid={Boolean(
                                                        errors.name,
                                                    )}
                                                    maxLength={100}
                                                    required
                                                    className="min-h-11 min-w-0"
                                                />
                                                <Button
                                                    type="submit"
                                                    variant="outline"
                                                    className="min-h-11"
                                                    disabled={processing}
                                                >
                                                    Simpan
                                                </Button>
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="icon"
                                                    className="text-destructive size-11 shrink-0"
                                                    aria-label={`Hapus jenjang ${level.name}`}
                                                    onClick={() =>
                                                        setDeleteTarget({
                                                            kind: 'level',
                                                            id: level.id,
                                                            name: level.name,
                                                        })
                                                    }
                                                >
                                                    <Trash2 aria-hidden="true" />
                                                </Button>
                                            </div>
                                            <InputError message={errors.name} />
                                        </>
                                    )}
                                </Form>
                            </li>
                        ))}
                    </ul>

                    <Form
                        {...EducationLevelController.store.form()}
                        options={{
                            preserveScroll: true,
                            preserveState: true,
                        }}
                        resetOnSuccess
                        className="border-t pt-4"
                    >
                        {({ processing, errors }) => (
                            <FormField
                                id="new-level"
                                label="Jenjang baru"
                                error={errors.name}
                            >
                                {(control) => (
                                    <div className="flex gap-2">
                                        <Input
                                            {...control}
                                            name="name"
                                            maxLength={100}
                                            required
                                            className="min-h-11 min-w-0"
                                        />
                                        <Button
                                            type="submit"
                                            className="min-h-11"
                                            disabled={processing}
                                        >
                                            Tambah
                                        </Button>
                                    </div>
                                )}
                            </FormField>
                        )}
                    </Form>

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            className="min-h-11"
                            onClick={() => setLevelsOpen(false)}
                        >
                            Tutup
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <ConfirmDialog
                open={deleteTarget !== null}
                onOpenChange={(open) => {
                    if (!open) {
                        setDeleteTarget(null);
                    }
                }}
                title={
                    deleteTarget?.kind === 'level'
                        ? 'Hapus jenjang?'
                        : 'Hapus kelas?'
                }
                description={`${deleteTarget?.name ?? ''} akan dihapus permanen.`}
                confirmLabel="Hapus"
                destructive
                processing={isDeleting}
                onConfirm={handleDelete}
            />
        </>
    );
}

AdminClasses.layout = {
    breadcrumbs: [{ title: 'Kelas', href: classRoutes.index() }],
};
