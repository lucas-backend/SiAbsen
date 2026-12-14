import { useState } from 'react';
import FormField from '@/components/form-field';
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
import { ApiError, apiRequest } from '@/lib/api';
import attendance from '@/routes/attendance';
import type { AttendanceSession, TeacherAssignmentOption } from '@/types';

const DEFAULT_DURATION_MS = 2 * 60 * 60 * 1000;

type FieldErrors = {
    assignment_id?: string;
    start_at?: string;
    end_at?: string;
    form?: string;
};

type CreateSessionFormProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    assignments: TeacherAssignmentOption[];
    onCreated: (session: AttendanceSession) => void;
};

/** Nilai untuk `datetime-local`, dalam waktu perangkat. */
function toLocalInput(date: Date): string {
    const offset = date.getTimezoneOffset();
    const local = new Date(date.getTime() - offset * 60 * 1000);

    return local.toISOString().slice(0, 16);
}

/** Dipasang saat dialog dibuka, sehingga waktu awal dihitung saat itu. */
function Fields({
    assignments,
    onCancel,
    onCreated,
}: {
    assignments: TeacherAssignmentOption[];
    onCancel: () => void;
    onCreated: (session: AttendanceSession) => void;
}) {
    const [assignmentId, setAssignmentId] = useState(
        assignments.length === 1 ? String(assignments[0].id) : '',
    );
    const [startAt, setStartAt] = useState(() => toLocalInput(new Date()));
    const [endAt, setEndAt] = useState(() =>
        toLocalInput(new Date(Date.now() + DEFAULT_DURATION_MS)),
    );
    const [isCreating, setIsCreating] = useState(false);
    const [errors, setErrors] = useState<FieldErrors>({});

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();

        const invalid: FieldErrors = {};

        if (!assignmentId) {
            invalid.assignment_id = 'Pilih mata pelajaran terlebih dahulu.';
        }

        if (!startAt) {
            invalid.start_at = 'Isi waktu mulai.';
        }

        setErrors(invalid);

        if (Object.keys(invalid).length > 0) {
            return;
        }

        setIsCreating(true);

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

            onCreated(response.data);
        } catch (requestError) {
            if (!(requestError instanceof ApiError)) {
                setErrors({ form: 'Gagal membuka sesi absensi.' });

                return;
            }

            const fieldErrors: FieldErrors = {
                assignment_id: requestError.errors.assignment_id?.[0],
                start_at: requestError.errors.start_at?.[0],
                end_at: requestError.errors.end_at?.[0],
            };

            if (!Object.values(fieldErrors).some(Boolean)) {
                fieldErrors.form = requestError.message;
            }

            setErrors(fieldErrors);
        } finally {
            setIsCreating(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <FormField
                id="assignment_id"
                label="Mata pelajaran"
                required
                error={errors.assignment_id}
            >
                {(control) => (
                    <select
                        {...control}
                        value={assignmentId}
                        onChange={(event) =>
                            setAssignmentId(event.target.value)
                        }
                        className="bg-background text-foreground aria-invalid:border-destructive min-h-11 rounded-md border px-3 text-sm"
                    >
                        <option value="">Pilih mata pelajaran</option>
                        {assignments.map((assignment) => (
                            <option key={assignment.id} value={assignment.id}>
                                {assignment.subject_name} –{' '}
                                {assignment.class_name}
                            </option>
                        ))}
                    </select>
                )}
            </FormField>

            <FormField
                id="start_at"
                label="Mulai"
                required
                error={errors.start_at}
            >
                {(control) => (
                    <Input
                        {...control}
                        type="datetime-local"
                        value={startAt}
                        onChange={(event) => setStartAt(event.target.value)}
                        className="min-h-11"
                    />
                )}
            </FormField>

            <FormField id="end_at" label="Selesai" error={errors.end_at}>
                {(control) => (
                    <Input
                        {...control}
                        type="datetime-local"
                        value={endAt}
                        onChange={(event) => setEndAt(event.target.value)}
                        className="min-h-11"
                    />
                )}
            </FormField>

            {errors.form && (
                <p role="alert" className="text-destructive text-sm">
                    {errors.form}
                </p>
            )}

            <DialogFooter>
                <Button
                    type="button"
                    variant="outline"
                    className="min-h-11"
                    onClick={onCancel}
                >
                    Batal
                </Button>
                <Button
                    type="submit"
                    className="min-h-11"
                    disabled={isCreating}
                >
                    {isCreating ? 'Membuka sesi...' : 'Buka Sesi'}
                </Button>
            </DialogFooter>
        </form>
    );
}

export default function CreateSessionForm({
    open,
    onOpenChange,
    assignments,
    onCreated,
}: CreateSessionFormProps) {
    const focusProps = useReturnFocus();

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent
                className="max-h-[90dvh] overflow-y-auto [&>button]:hidden"
                {...focusProps}
            >
                <DialogHeader>
                    <DialogTitle>Buka Sesi Absensi</DialogTitle>
                    <DialogDescription>
                        {assignments.length === 0
                            ? 'Anda belum punya penugasan mengajar. Hubungi admin sekolah.'
                            : 'Siswa bisa mulai scan 15 menit sebelum waktu mulai.'}
                    </DialogDescription>
                </DialogHeader>

                {assignments.length === 0 ? (
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            className="min-h-11"
                            onClick={() => onOpenChange(false)}
                        >
                            Tutup
                        </Button>
                    </DialogFooter>
                ) : (
                    <Fields
                        assignments={assignments}
                        onCancel={() => onOpenChange(false)}
                        onCreated={onCreated}
                    />
                )}
            </DialogContent>
        </Dialog>
    );
}
