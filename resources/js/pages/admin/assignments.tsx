import { useState } from 'react';
import { Form, Head, router } from '@inertiajs/react';
import { Plus } from 'lucide-react';
import TeacherAssignmentController from '@/actions/App/Http/Controllers/Admin/TeacherAssignmentController';
import FormField from '@/components/form-field';
import Pagination from '@/components/pagination';
import StatusBadge from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { useReturnFocus } from '@/hooks/use-return-focus';
import assignmentRoutes from '@/routes/admin/assignments';
import type { AdminAssignment, Paginated } from '@/types';

type Option = { id: number; name: string };

type PageProps = {
    assignments: Paginated<AdminAssignment>;
    filters: { teacher_id: string; class_id: string };
    teachers: Option[];
    subjects: Option[];
    classes: Option[];
};

const selectClass =
    'bg-background text-foreground aria-invalid:border-destructive min-h-11 rounded-md border px-3 text-sm';

export default function AdminAssignments({
    assignments,
    filters,
    teachers,
    subjects,
    classes,
}: PageProps) {
    const [formOpen, setFormOpen] = useState(false);
    const focusProps = useReturnFocus();

    const visit = (teacherId: string, classId: string, page = 1) =>
        router.get(
            assignmentRoutes.index.url({
                query: {
                    ...(teacherId ? { teacher_id: teacherId } : {}),
                    ...(classId ? { class_id: classId } : {}),
                    ...(page > 1 ? { page } : {}),
                },
            }),
            {},
            { preserveState: true, preserveScroll: true },
        );

    const setActive = (assignment: AdminAssignment, isActive: boolean) => {
        router.patch(
            TeacherAssignmentController.update.url(assignment.id),
            { is_active: isActive },
            { preserveState: true, preserveScroll: true },
        );
    };

    const addButton = (
        <Button className="min-h-11" onClick={() => setFormOpen(true)}>
            <Plus aria-hidden="true" /> Tambah Penugasan
        </Button>
    );

    const fields = [
        { name: 'teacher_id', label: 'Guru', options: teachers },
        { name: 'subject_id', label: 'Mata Pelajaran', options: subjects },
        { name: 'class_id', label: 'Kelas', options: classes },
    ] as const;

    return (
        <>
            <Head title="Penugasan Mengajar" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h1 className="text-brand text-xl font-bold">
                        Penugasan Mengajar
                    </h1>
                    {addButton}
                </div>

                <div className="flex flex-wrap gap-2">
                    <select
                        value={filters.teacher_id}
                        onChange={(event) =>
                            visit(event.target.value, filters.class_id)
                        }
                        aria-label="Saring menurut guru"
                        className={selectClass}
                    >
                        <option value="">Semua guru</option>
                        {teachers.map((teacher) => (
                            <option key={teacher.id} value={teacher.id}>
                                {teacher.name}
                            </option>
                        ))}
                    </select>
                    <select
                        value={filters.class_id}
                        onChange={(event) =>
                            visit(filters.teacher_id, event.target.value)
                        }
                        aria-label="Saring menurut kelas"
                        className={selectClass}
                    >
                        <option value="">Semua kelas</option>
                        {classes.map((item) => (
                            <option key={item.id} value={item.id}>
                                {item.name}
                            </option>
                        ))}
                    </select>
                </div>

                {assignments.data.length === 0 ? (
                    <div className="bg-card flex flex-col items-center gap-3 rounded-xl border py-12 text-center">
                        <p className="text-muted-foreground text-sm">
                            {filters.teacher_id || filters.class_id
                                ? 'Tidak ada penugasan yang cocok.'
                                : 'Belum ada penugasan mengajar.'}
                        </p>
                        {addButton}
                    </div>
                ) : (
                    <div className="bg-card overflow-x-auto rounded-xl border">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-muted/50 text-muted-foreground text-xs uppercase">
                                <tr>
                                    <th className="px-4 py-3">Guru</th>
                                    <th className="px-4 py-3">
                                        Mata Pelajaran
                                    </th>
                                    <th className="px-4 py-3">Kelas</th>
                                    <th className="px-4 py-3">Status</th>
                                    <th className="px-4 py-3">
                                        <span className="sr-only">Aksi</span>
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {assignments.data.map((assignment) => (
                                    <tr key={assignment.id}>
                                        <td className="px-4 py-3 font-medium">
                                            {assignment.teacher_name ?? '-'}
                                        </td>
                                        <td className="px-4 py-3">
                                            {assignment.subject_name ?? '-'}
                                        </td>
                                        <td className="px-4 py-3">
                                            {assignment.class_name ?? '-'}
                                        </td>
                                        <td className="px-4 py-3">
                                            <StatusBadge
                                                {...(assignment.is_active
                                                    ? {
                                                          label: 'Aktif',
                                                          className:
                                                              'bg-emerald-100 text-emerald-700',
                                                      }
                                                    : {
                                                          label: 'Nonaktif',
                                                          className:
                                                              'bg-gray-200 text-gray-700',
                                                      })}
                                            />
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                            <Button
                                                variant="outline"
                                                className="min-h-11"
                                                onClick={() =>
                                                    setActive(
                                                        assignment,
                                                        !assignment.is_active,
                                                    )
                                                }
                                            >
                                                {assignment.is_active
                                                    ? 'Nonaktifkan'
                                                    : 'Aktifkan'}
                                            </Button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                <Pagination
                    page={assignments.current_page}
                    lastPage={assignments.last_page}
                    onPageChange={(page) =>
                        visit(filters.teacher_id, filters.class_id, page)
                    }
                />
            </div>

            <Dialog open={formOpen} onOpenChange={setFormOpen}>
                <DialogContent className="[&>button]:hidden" {...focusProps}>
                    <DialogHeader>
                        <DialogTitle>Tambah Penugasan</DialogTitle>
                        <DialogDescription>
                            Guru akan bisa membuka sesi absensi untuk mata
                            pelajaran dan kelas ini.
                        </DialogDescription>
                    </DialogHeader>

                    <Form
                        {...TeacherAssignmentController.store.form()}
                        options={{ preserveScroll: true }}
                        onSuccess={() => setFormOpen(false)}
                        className="space-y-4"
                    >
                        {({ processing, errors }) => (
                            <>
                                {fields.map((field) => (
                                    <FormField
                                        key={field.name}
                                        id={field.name}
                                        label={field.label}
                                        required
                                        error={errors[field.name]}
                                    >
                                        {(control) => (
                                            <select
                                                {...control}
                                                name={field.name}
                                                defaultValue=""
                                                required
                                                className={selectClass}
                                            >
                                                <option value="">
                                                    Pilih{' '}
                                                    {field.label.toLowerCase()}
                                                </option>
                                                {field.options.map((option) => (
                                                    <option
                                                        key={option.id}
                                                        value={option.id}
                                                    >
                                                        {option.name}
                                                    </option>
                                                ))}
                                            </select>
                                        )}
                                    </FormField>
                                ))}
                                <DialogFooter>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        className="min-h-11"
                                        onClick={() => setFormOpen(false)}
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
                </DialogContent>
            </Dialog>
        </>
    );
}

AdminAssignments.layout = {
    breadcrumbs: [
        { title: 'Penugasan Mengajar', href: assignmentRoutes.index() },
    ],
};
