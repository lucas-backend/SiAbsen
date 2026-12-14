import { useState } from 'react';
import { Form, Head, Link } from '@inertiajs/react';
import UserController from '@/actions/App/Http/Controllers/Admin/UserController';
import FormField from '@/components/form-field';
import PasswordInput from '@/components/password-input';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import userRoutes from '@/routes/admin/users';
import type { AdminUserDetail, SelectOption } from '@/types';

type PageProps = {
    /** `null` saat membuat akun baru. */
    user: AdminUserDetail | null;
    roles: SelectOption[];
    educationLevels: { id: number; name: string }[];
    passwordHint: string;
};

const selectClass =
    'bg-background text-foreground aria-invalid:border-destructive min-h-11 w-full rounded-md border px-3 text-sm';

export default function AdminUserForm({
    user,
    roles,
    educationLevels,
    passwordHint,
}: PageProps) {
    const [role, setRole] = useState(user?.role ?? 'STUDENT');
    const title = user ? 'Ubah Pengguna' : 'Tambah Pengguna';

    return (
        <>
            <Head title={title} />

            <div className="flex w-full max-w-xl flex-1 flex-col gap-6 p-4 md:p-6">
                <h1 className="text-brand text-xl font-bold">{title}</h1>

                <Form
                    {...(user
                        ? UserController.update.form(user.id)
                        : UserController.store.form())}
                    resetOnError={['password', 'password_confirmation']}
                    className="space-y-4"
                >
                    {({ processing, errors }) => (
                        <>
                            <FormField
                                id="role"
                                label="Peran"
                                required={!user}
                                hint={
                                    user
                                        ? 'Peran tidak bisa diubah setelah akun dibuat.'
                                        : undefined
                                }
                                error={errors.role}
                            >
                                {(control) => (
                                    <select
                                        {...control}
                                        name={user ? undefined : 'role'}
                                        value={role}
                                        disabled={Boolean(user)}
                                        onChange={(event) =>
                                            setRole(event.target.value)
                                        }
                                        className={selectClass}
                                    >
                                        {roles.map((option) => (
                                            <option
                                                key={option.value}
                                                value={option.value}
                                            >
                                                {option.label}
                                            </option>
                                        ))}
                                    </select>
                                )}
                            </FormField>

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
                                        defaultValue={user?.name}
                                        required
                                        autoComplete="off"
                                        className="min-h-11"
                                    />
                                )}
                            </FormField>

                            <FormField
                                id="email"
                                label="Email"
                                required
                                error={errors.email}
                            >
                                {(control) => (
                                    <Input
                                        {...control}
                                        type="email"
                                        name="email"
                                        defaultValue={user?.email}
                                        required
                                        autoComplete="off"
                                        className="min-h-11"
                                    />
                                )}
                            </FormField>

                            {role === 'STUDENT' && (
                                <>
                                    <FormField
                                        id="student_number"
                                        label="NIS"
                                        required
                                        error={errors.student_number}
                                    >
                                        {(control) => (
                                            <Input
                                                {...control}
                                                name="student_number"
                                                defaultValue={
                                                    user?.student_number ?? ''
                                                }
                                                required
                                                autoComplete="off"
                                                inputMode="numeric"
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
                                                defaultValue={
                                                    user?.education_level_id ??
                                                    ''
                                                }
                                                required
                                                className={selectClass}
                                            >
                                                <option value="">
                                                    Pilih jenjang
                                                </option>
                                                {educationLevels.map(
                                                    (level) => (
                                                        <option
                                                            key={level.id}
                                                            value={level.id}
                                                        >
                                                            {level.name}
                                                        </option>
                                                    ),
                                                )}
                                            </select>
                                        )}
                                    </FormField>
                                </>
                            )}

                            <FormField
                                id="phone"
                                label="Nomor telepon"
                                error={errors.phone}
                            >
                                {(control) => (
                                    <Input
                                        {...control}
                                        type="tel"
                                        name="phone"
                                        defaultValue={user?.phone ?? ''}
                                        autoComplete="off"
                                        className="min-h-11"
                                    />
                                )}
                            </FormField>

                            <FormField
                                id="birth_date"
                                label="Tanggal lahir"
                                error={errors.birth_date}
                            >
                                {(control) => (
                                    <Input
                                        {...control}
                                        type="date"
                                        name="birth_date"
                                        defaultValue={user?.birth_date ?? ''}
                                        className="min-h-11"
                                    />
                                )}
                            </FormField>

                            {!user && (
                                <>
                                    <FormField
                                        id="password"
                                        label="Kata sandi"
                                        required
                                        hint={passwordHint}
                                        error={errors.password}
                                    >
                                        {(control) => (
                                            <PasswordInput
                                                {...control}
                                                name="password"
                                                autoComplete="new-password"
                                                required
                                                className="min-h-11"
                                            />
                                        )}
                                    </FormField>
                                    <FormField
                                        id="password_confirmation"
                                        label="Ulangi kata sandi"
                                        required
                                    >
                                        {(control) => (
                                            <PasswordInput
                                                {...control}
                                                name="password_confirmation"
                                                autoComplete="new-password"
                                                required
                                                className="min-h-11"
                                            />
                                        )}
                                    </FormField>
                                </>
                            )}

                            <div className="flex gap-3 pt-2">
                                <Button
                                    type="submit"
                                    className="min-h-11"
                                    disabled={processing}
                                >
                                    {processing ? 'Menyimpan...' : 'Simpan'}
                                </Button>
                                <Button
                                    variant="outline"
                                    className="min-h-11"
                                    asChild
                                >
                                    <Link href={userRoutes.index()}>Batal</Link>
                                </Button>
                            </div>
                        </>
                    )}
                </Form>
            </div>
        </>
    );
}

AdminUserForm.layout = {
    breadcrumbs: [{ title: 'Pengguna', href: userRoutes.index() }],
};
