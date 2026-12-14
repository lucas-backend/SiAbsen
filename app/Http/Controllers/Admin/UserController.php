<?php

namespace App\Http\Controllers\Admin;

use App\Concerns\PasswordValidationRules;
use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\UserRequest;
use App\Models\EducationLevel;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;

class UserController extends Controller
{
    use PasswordValidationRules;

    public function index(Request $request): Response|RedirectResponse
    {
        $q = trim((string) $request->query('q', ''));
        $role = UserRole::tryFrom((string) $request->query('role', ''));

        $users = User::query()
            ->with('studentProfile')
            ->when($q !== '', fn ($query) => $query->where(fn ($match) => $match
                ->whereLike('name', "%{$q}%")
                ->orWhereLike('email', "%{$q}%")
                ->orWhereHas('studentProfile', fn ($profile) => $profile->whereLike('student_number', "%{$q}%"))))
            ->when($role, fn ($query, UserRole $role) => $query->where('role', $role->value))
            ->orderBy('name')
            ->orderBy('id')
            ->paginate(20)
            ->withQueryString();

        $filters = ['q' => $q, 'role' => $role === null ? '' : $role->value];

        if ($users->isEmpty() && $users->currentPage() > 1) {
            return to_route('admin.users.index', [...$filters, 'page' => $users->lastPage()]);
        }

        return Inertia::render('admin/users/index', [
            'users' => $users->through(fn (User $user): array => [
                'id' => (int) $user->getKey(),
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role->value,
                'role_label' => $user->role->label(),
                'student_number' => $user->studentProfile?->student_number,
            ]),
            'filters' => $filters,
            'roles' => $this->roleOptions(),
            'passwordHint' => $this->passwordHint(),
        ]);
    }

    public function create(): Response
    {
        return $this->form(null);
    }

    public function edit(User $user): Response
    {
        return $this->form($user);
    }

    public function store(UserRequest $request): RedirectResponse
    {
        $data = $request->validated();

        DB::transaction(function () use ($request, $data): void {
            $user = User::query()->create([
                'name' => $data['name'],
                'email' => $data['email'],
                'password' => $data['password'],
                'role' => $data['role'],
                'phone' => $data['phone'] ?? null,
                'birth_date' => $data['birth_date'] ?? null,
            ]);

            $user->forceFill(['email_verified_at' => now()])->save();

            $this->saveProfile($user, $request, $data);
        });

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Pengguna ditambahkan.']);

        return to_route('admin.users.index');
    }

    public function update(UserRequest $request, User $user): RedirectResponse
    {
        $data = $request->validated();

        DB::transaction(function () use ($request, $user, $data): void {
            $user->update([
                'name' => $data['name'],
                'email' => $data['email'],
                'phone' => $data['phone'] ?? null,
                'birth_date' => $data['birth_date'] ?? null,
            ]);

            $this->saveProfile($user, $request, $data);
        });

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Data pengguna disimpan.']);

        return to_route('admin.users.index');
    }

    public function password(Request $request, User $user): RedirectResponse
    {
        $data = $request->validate(['password' => $this->passwordRules()]);

        // Token "ingat saya" diganti agar perangkat lama tidak tetap masuk.
        $user->forceFill([
            'password' => $data['password'],
            'remember_token' => Str::random(60),
        ])->save();

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Kata sandi {$user->name} sudah diganti. Sampaikan langsung kepada pengguna.",
        ]);

        return back();
    }

    public function destroy(Request $request, User $user): RedirectResponse
    {
        $reason = $this->reasonToKeep($user, $request->user());

        if ($reason !== null) {
            Inertia::flash('toast', ['type' => 'error', 'message' => $reason]);

            return back();
        }

        $user->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Pengguna dihapus.']);

        return back();
    }

    /**
     * Alasan akun tidak boleh dihapus, atau `null` bila aman.
     */
    private function reasonToKeep(User $user, ?User $actor): ?string
    {
        if ($user->isAdmin() && User::query()->where('role', UserRole::Admin->value)->count() <= 1) {
            return 'Admin terakhir tidak bisa dihapus.';
        }

        if ($actor !== null && $user->is($actor)) {
            return 'Anda tidak bisa menghapus akun sendiri.';
        }

        $usage = match (true) {
            $user->classStudents()->exists() => 'masih tercatat sebagai anggota kelas',
            $user->teacherAssignments()->exists() => 'masih punya penugasan mengajar',
            $user->attendanceRecords()->exists() => 'punya catatan kehadiran',
            $user->reviewedAttendanceSessions()->exists() => 'pernah membuka sesi absensi',
            default => null,
        };

        return $usage === null ? null : "{$user->name} tidak bisa dihapus karena {$usage}.";
    }

    /**
     * @param  array<string, mixed>  $data
     */
    private function saveProfile(User $user, UserRequest $request, array $data): void
    {
        if ($request->isForStudent()) {
            $user->studentProfile()->updateOrCreate([], [
                'student_number' => $data['student_number'],
                'education_level_id' => $data['education_level_id'],
            ]);

            return;
        }

        if ($user->isTeacher()) {
            $user->teacherProfile()->firstOrCreate([]);
        }
    }

    private function form(?User $user): Response
    {
        return Inertia::render('admin/users/form', [
            'user' => $user === null ? null : [
                'id' => (int) $user->getKey(),
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role->value,
                'role_label' => $user->role->label(),
                'phone' => $user->phone,
                'birth_date' => $user->birth_date?->toDateString(),
                'student_number' => $user->studentProfile?->student_number,
                'education_level_id' => $user->studentProfile?->education_level_id,
            ],
            'roles' => $this->roleOptions(),
            'educationLevels' => EducationLevel::query()->orderBy('name')->get(['id', 'name']),
            'passwordHint' => $this->passwordHint(),
        ]);
    }

    /** Syarat kata sandi yang sedang berlaku, dalam bahasa Indonesia. */
    private function passwordHint(): string
    {
        $rules = Password::defaults()->appliedRules();

        $parts = array_keys(array_filter([
            'huruf besar dan kecil' => $rules['mixedCase'],
            'angka' => $rules['numbers'],
            'simbol' => $rules['symbols'],
        ]));

        return "Minimal {$rules['min']} karakter"
            .($parts === [] ? '' : ', berisi '.implode(', ', $parts))
            .'.';
    }

    /**
     * @return array<int, array{value: string, label: string}>
     */
    private function roleOptions(): array
    {
        return array_map(
            fn (UserRole $role): array => ['value' => $role->value, 'label' => $role->label()],
            UserRole::cases(),
        );
    }
}
