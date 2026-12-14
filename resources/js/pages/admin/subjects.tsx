import { useState } from 'react';
import { Form, Head, router } from '@inertiajs/react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import SubjectController from '@/actions/App/Http/Controllers/Admin/SubjectController';
import ConfirmDialog from '@/components/confirm-dialog';
import FormField from '@/components/form-field';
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
import { useReturnFocus } from '@/hooks/use-return-focus';
import subjectRoutes from '@/routes/admin/subjects';
import type { AdminSubject, Paginated } from '@/types';

type PageProps = {
    subjects: Paginated<AdminSubject>;
    filters: { q: string };
};

/** `null` = dialog tertutup, `'new'` = tambah, selain itu = ubah. */
type FormTarget = AdminSubject | 'new' | null;

export default function AdminSubjects({ subjects, filters }: PageProps) {
    const [search, setSearch] = useState(filters.q);
    const [formTarget, setFormTarget] = useState<FormTarget>(null);
    const [deleteTarget, setDeleteTarget] = useState<AdminSubject | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const focusProps = useReturnFocus();

    const visit = (q: string, page = 1) =>
        router.get(
            subjectRoutes.index.url({
                query: {
                    ...(q ? { q } : {}),
                    ...(page > 1 ? { page } : {}),
                },
            }),
            {},
            { preserveState: true, preserveScroll: true },
        );

    const handleSearch = (event: React.FormEvent) => {
        event.preventDefault();
        visit(search.trim());
    };

    const handleDelete = () => {
        if (!deleteTarget) {
            return;
        }

        router.delete(SubjectController.destroy.url(deleteTarget.id), {
            preserveScroll: true,
            onStart: () => setIsDeleting(true),
            onFinish: () => {
                setIsDeleting(false);
                setDeleteTarget(null);
            },
        });
    };

    const addButton = (
        <Button className="min-h-11" onClick={() => setFormTarget('new')}>
            <Plus aria-hidden="true" /> Tambah Mata Pelajaran
        </Button>
    );

    return (
        <>
            <Head title="Mata Pelajaran" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h1 className="text-brand text-xl font-bold">
                        Mata Pelajaran
                    </h1>
                    {addButton}
                </div>

                <form
                    onSubmit={handleSearch}
                    role="search"
                    className="flex max-w-md gap-2"
                >
                    <Input
                        type="search"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Cari nama mata pelajaran"
                        aria-label="Cari mata pelajaran"
                        className="min-h-11"
                    />
                    <Button
                        type="submit"
                        variant="outline"
                        className="min-h-11"
                    >
                        <Search aria-hidden="true" /> Cari
                    </Button>
                </form>

                {subjects.data.length === 0 ? (
                    <div className="bg-card flex flex-col items-center gap-3 rounded-xl border py-12 text-center">
                        <p className="text-muted-foreground text-sm">
                            {filters.q
                                ? `Tidak ada mata pelajaran yang cocok dengan "${filters.q}".`
                                : 'Belum ada mata pelajaran.'}
                        </p>
                        {addButton}
                    </div>
                ) : (
                    <div className="bg-card overflow-x-auto rounded-xl border">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-muted/50 text-muted-foreground text-xs uppercase">
                                <tr>
                                    <th className="px-4 py-3">Nama</th>
                                    <th className="px-4 py-3">Penugasan</th>
                                    <th className="px-4 py-3">
                                        <span className="sr-only">Aksi</span>
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {subjects.data.map((subject) => (
                                    <tr key={subject.id}>
                                        <td className="px-4 py-3 font-medium">
                                            {subject.name}
                                        </td>
                                        <td className="px-4 py-3">
                                            {subject.assignments_count}
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex justify-end gap-2">
                                                <Button
                                                    variant="outline"
                                                    size="icon"
                                                    className="size-11"
                                                    aria-label={`Ubah ${subject.name}`}
                                                    onClick={() =>
                                                        setFormTarget(subject)
                                                    }
                                                >
                                                    <Pencil aria-hidden="true" />
                                                </Button>
                                                <Button
                                                    variant="outline"
                                                    size="icon"
                                                    className="text-destructive size-11"
                                                    aria-label={`Hapus ${subject.name}`}
                                                    onClick={() =>
                                                        setDeleteTarget(subject)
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
                    page={subjects.current_page}
                    lastPage={subjects.last_page}
                    onPageChange={(page) => visit(filters.q, page)}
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
                <DialogContent className="[&>button]:hidden" {...focusProps}>
                    <DialogHeader>
                        <DialogTitle>
                            {formTarget === 'new'
                                ? 'Tambah Mata Pelajaran'
                                : 'Ubah Mata Pelajaran'}
                        </DialogTitle>
                        <DialogDescription>
                            Nama mata pelajaran harus unik.
                        </DialogDescription>
                    </DialogHeader>

                    {formTarget !== null && (
                        <Form
                            {...(formTarget === 'new'
                                ? SubjectController.store.form()
                                : SubjectController.update.form(formTarget.id))}
                            options={{ preserveScroll: true }}
                            onSuccess={() => setFormTarget(null)}
                            className="space-y-4"
                        >
                            {({ processing, errors }) => (
                                <>
                                    <FormField
                                        id="name"
                                        label="Nama"
                                        required
                                        error={errors.name}
                                    >
                                        {(control) => (
                                            <Input
                                                {...control}
                                                name="name"
                                                defaultValue={
                                                    formTarget === 'new'
                                                        ? ''
                                                        : formTarget.name
                                                }
                                                maxLength={150}
                                                required
                                                autoFocus
                                                className="min-h-11"
                                            />
                                        )}
                                    </FormField>
                                    <DialogFooter>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            className="min-h-11"
                                            onClick={() => setFormTarget(null)}
                                        >
                                            Batal
                                        </Button>
                                        <Button
                                            type="submit"
                                            className="min-h-11"
                                            disabled={processing}
                                        >
                                            {processing
                                                ? 'Menyimpan...'
                                                : 'Simpan'}
                                        </Button>
                                    </DialogFooter>
                                </>
                            )}
                        </Form>
                    )}
                </DialogContent>
            </Dialog>

            <ConfirmDialog
                open={deleteTarget !== null}
                onOpenChange={(open) => {
                    if (!open) {
                        setDeleteTarget(null);
                    }
                }}
                title="Hapus mata pelajaran?"
                description={`${deleteTarget?.name ?? ''} akan dihapus permanen.`}
                confirmLabel="Hapus"
                destructive
                processing={isDeleting}
                onConfirm={handleDelete}
            />
        </>
    );
}

AdminSubjects.layout = {
    breadcrumbs: [{ title: 'Mata Pelajaran', href: subjectRoutes.index() }],
};
