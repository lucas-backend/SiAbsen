import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { KeyRound, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import UserController from '@/actions/App/Http/Controllers/Admin/UserController';
import ResetPasswordDialog from '@/components/admin/reset-password-dialog';
import ConfirmDialog from '@/components/confirm-dialog';
import Pagination from '@/components/pagination';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import userRoutes from '@/routes/admin/users';
import type { AdminUser, Paginated, SelectOption } from '@/types';

type PageProps = {
    users: Paginated<AdminUser>;
    filters: { q: string; role: string };
    roles: SelectOption[];
    passwordHint: string;
};

export default function AdminUsers({
    users,
    filters,
    roles,
    passwordHint,
}: PageProps) {
    const [search, setSearch] = useState(filters.q);
    const [resetTarget, setResetTarget] = useState<AdminUser | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<AdminUser | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const visit = (q: string, role: string, page = 1) =>
        router.get(
            userRoutes.index.url({
                query: {
                    ...(q ? { q } : {}),
                    ...(role ? { role } : {}),
                    ...(page > 1 ? { page } : {}),
                },
            }),
            {},
            { preserveState: true, preserveScroll: true },
        );

    const handleSearch = (event: React.FormEvent) => {
        event.preventDefault();
        visit(search.trim(), filters.role);
    };

    const handleDelete = () => {
        if (!deleteTarget) {
            return;
        }

        router.delete(UserController.destroy.url(deleteTarget.id), {
            preserveScroll: true,
            onStart: () => setIsDeleting(true),
            onFinish: () => {
                setIsDeleting(false);
                setDeleteTarget(null);
            },
        });
    };

    const actions = (user: AdminUser) => (
        <div className="flex justify-end gap-2">
            <Button variant="outline" size="icon" className="size-11" asChild>
                <Link
                    href={userRoutes.edit(user.id)}
                    aria-label={`Ubah ${user.name}`}
                >
                    <Pencil aria-hidden="true" />
                </Link>
            </Button>
            <Button
                variant="outline"
                size="icon"
                className="size-11"
                aria-label={`Ganti kata sandi ${user.name}`}
                onClick={() => setResetTarget(user)}
            >
                <KeyRound aria-hidden="true" />
            </Button>
            <Button
                variant="outline"
                size="icon"
                className="text-destructive size-11"
                aria-label={`Hapus ${user.name}`}
                onClick={() => setDeleteTarget(user)}
            >
                <Trash2 aria-hidden="true" />
            </Button>
        </div>
    );

    const addButton = (
        <Button className="min-h-11" asChild>
            <Link href={userRoutes.create()}>
                <Plus aria-hidden="true" /> Tambah Pengguna
            </Link>
        </Button>
    );

    return (
        <>
            <Head title="Pengguna" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h1 className="text-brand text-xl font-bold">Pengguna</h1>
                    {addButton}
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
                            placeholder="Cari nama, email, atau NIS"
                            aria-label="Cari pengguna"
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
                        value={filters.role}
                        onChange={(event) =>
                            visit(search.trim(), event.target.value)
                        }
                        aria-label="Saring menurut peran"
                        className="bg-background text-foreground min-h-11 rounded-md border px-2 text-sm"
                    >
                        <option value="">Semua peran</option>
                        {roles.map((role) => (
                            <option key={role.value} value={role.value}>
                                {role.label}
                            </option>
                        ))}
                    </select>
                </div>

                {users.data.length === 0 ? (
                    <div className="bg-card flex flex-col items-center gap-3 rounded-xl border py-12 text-center">
                        <p className="text-muted-foreground text-sm">
                            {filters.q || filters.role
                                ? 'Tidak ada pengguna yang cocok.'
                                : 'Belum ada pengguna.'}
                        </p>
                        {addButton}
                    </div>
                ) : (
                    <>
                        <ul className="space-y-3 md:hidden">
                            {users.data.map((user) => (
                                <li
                                    key={user.id}
                                    className="bg-card space-y-3 rounded-xl border p-4"
                                >
                                    <div className="min-w-0">
                                        <p className="font-bold">{user.name}</p>
                                        <p className="text-muted-foreground text-sm break-all">
                                            {user.email}
                                        </p>
                                        <p className="text-muted-foreground mt-1 text-xs">
                                            {user.role_label}
                                            {user.student_number &&
                                                ` · NIS ${user.student_number}`}
                                        </p>
                                    </div>
                                    {actions(user)}
                                </li>
                            ))}
                        </ul>

                        <div className="bg-card hidden overflow-x-auto rounded-xl border md:block">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-muted/50 text-muted-foreground text-xs uppercase">
                                    <tr>
                                        <th className="px-4 py-3">Nama</th>
                                        <th className="px-4 py-3">Email</th>
                                        <th className="px-4 py-3">Peran</th>
                                        <th className="px-4 py-3">NIS</th>
                                        <th className="px-4 py-3">
                                            <span className="sr-only">
                                                Aksi
                                            </span>
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {users.data.map((user) => (
                                        <tr key={user.id}>
                                            <td className="px-4 py-3 font-medium">
                                                {user.name}
                                            </td>
                                            <td className="px-4 py-3 break-all">
                                                {user.email}
                                            </td>
                                            <td className="px-4 py-3">
                                                {user.role_label}
                                            </td>
                                            <td className="px-4 py-3">
                                                {user.student_number ?? '-'}
                                            </td>
                                            <td className="px-4 py-3">
                                                {actions(user)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </>
                )}

                <Pagination
                    page={users.current_page}
                    lastPage={users.last_page}
                    onPageChange={(page) =>
                        visit(filters.q, filters.role, page)
                    }
                />
            </div>

            <ResetPasswordDialog
                user={resetTarget}
                onClose={() => setResetTarget(null)}
                passwordHint={passwordHint}
            />

            <ConfirmDialog
                open={deleteTarget !== null}
                onOpenChange={(open) => {
                    if (!open) {
                        setDeleteTarget(null);
                    }
                }}
                title="Hapus pengguna?"
                description={`Akun ${deleteTarget?.name ?? ''} akan dihapus permanen.`}
                confirmLabel="Hapus"
                destructive
                processing={isDeleting}
                onConfirm={handleDelete}
            />
        </>
    );
}

AdminUsers.layout = {
    breadcrumbs: [{ title: 'Pengguna', href: userRoutes.index() }],
};
