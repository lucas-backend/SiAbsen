<?php

use App\Models\ClassStudent;
use App\Models\EducationLevel;
use App\Models\StudentProfile;
use App\Models\TeacherProfile;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->admin = User::factory()->admin()->create(['name' => 'Admin Utama']);
    $this->level = EducationLevel::factory()->create();
});

/**
 * @return array<string, mixed>
 */
function studentPayload(int $levelId, array $overrides = []): array
{
    return [
        'name' => 'Budi Santoso',
        'email' => 'budi@example.test',
        'role' => 'STUDENT',
        'student_number' => '2026001',
        'education_level_id' => $levelId,
        'password' => 'rahasia-kuat-123',
        'password_confirmation' => 'rahasia-kuat-123',
        ...$overrides,
    ];
}

test('creating a student writes both the user and the student profile', function () {
    $this->actingAs($this->admin)
        ->post(route('admin.users.store'), studentPayload($this->level->id))
        ->assertRedirect(route('admin.users.index'))
        ->assertSessionHasNoErrors();

    $user = User::query()->where('email', 'budi@example.test')->firstOrFail();

    expect($user->isStudent())->toBeTrue()
        ->and($user->email_verified_at)->not->toBeNull()
        ->and($user->studentProfile?->student_number)->toBe('2026001')
        ->and($user->studentProfile?->education_level_id)->toBe($this->level->id);
});

test('creating a teacher writes a teacher profile and ignores student fields', function () {
    $this->actingAs($this->admin)
        ->post(route('admin.users.store'), studentPayload($this->level->id, ['role' => 'TEACHER']))
        ->assertSessionHasNoErrors();

    $user = User::query()->where('email', 'budi@example.test')->firstOrFail();

    expect(TeacherProfile::query()->whereKey($user->id)->exists())->toBeTrue()
        ->and(StudentProfile::query()->count())->toBe(0);
});

test('a failing profile rolls back the user as well', function () {
    StudentProfile::creating(function (): void {
        throw new RuntimeException('gagal menulis profil');
    });

    $this->actingAs($this->admin)
        ->post(route('admin.users.store'), studentPayload($this->level->id))
        ->assertServerError();

    expect(User::query()->where('email', 'budi@example.test')->exists())->toBeFalse();
});

test('a student needs a unique student number and a level', function () {
    StudentProfile::factory()->create(['student_number' => '2026001']);

    $this->actingAs($this->admin)
        ->post(route('admin.users.store'), studentPayload($this->level->id))
        ->assertSessionHasErrors('student_number');

    $this->actingAs($this->admin)
        ->post(route('admin.users.store'), studentPayload($this->level->id, [
            'student_number' => '',
            'education_level_id' => '',
        ]))
        ->assertSessionHasErrors(['student_number', 'education_level_id']);
});

test('an admin can edit a user but not their role', function () {
    $student = User::factory()->student()->create();
    StudentProfile::factory()->create(['user_id' => $student->id, 'student_number' => 'A1']);

    $this->actingAs($this->admin)
        ->put(route('admin.users.update', $student), [
            'name' => 'Nama Baru',
            'email' => $student->email,
            'student_number' => 'A1',
            'education_level_id' => $this->level->id,
        ])
        ->assertSessionHasNoErrors();

    expect($student->refresh()->name)->toBe('Nama Baru')
        ->and($student->studentProfile->education_level_id)->toBe($this->level->id);

    $this->actingAs($this->admin)
        ->put(route('admin.users.update', $student), [
            'name' => 'Nama Baru',
            'email' => $student->email,
            'role' => 'ADMIN',
            'student_number' => 'A1',
            'education_level_id' => $this->level->id,
        ])
        ->assertSessionHasErrors('role');

    expect($student->refresh()->isStudent())->toBeTrue();
});

test('a user can log in with the password the admin set', function () {
    $student = User::factory()->student()->create(['name' => 'Siti']);

    $this->actingAs($this->admin)
        ->put(route('admin.users.password', $student), [
            'password' => 'sandi-baru-456',
            'password_confirmation' => 'sandi-baru-456',
        ])
        ->assertSessionHasNoErrors()
        ->assertInertiaFlash('toast.message', 'Kata sandi Siti sudah diganti. Sampaikan langsung kepada pengguna.');

    auth()->logout();

    $this->post(route('login.store'), ['email' => $student->email, 'password' => 'sandi-baru-456']);

    $this->assertAuthenticatedAs($student);
});

test('the last admin can not be deleted', function () {
    $this->actingAs($this->admin)
        ->delete(route('admin.users.destroy', $this->admin))
        ->assertInertiaFlash('toast.message', 'Admin terakhir tidak bisa dihapus.');

    expect(User::query()->whereKey($this->admin->id)->exists())->toBeTrue();
});

test('an admin can not delete their own account', function () {
    User::factory()->admin()->create();

    $this->actingAs($this->admin)
        ->delete(route('admin.users.destroy', $this->admin))
        ->assertInertiaFlash('toast.message', 'Anda tidak bisa menghapus akun sendiri.');

    expect(User::query()->whereKey($this->admin->id)->exists())->toBeTrue();
});

test('a user with history is kept and an unused one is deleted', function () {
    $member = User::factory()->student()->create(['name' => 'Anggota']);
    ClassStudent::factory()->create(['student_id' => $member->id]);
    $unused = User::factory()->student()->create();

    $this->actingAs($this->admin)
        ->delete(route('admin.users.destroy', $member))
        ->assertInertiaFlash('toast.message', 'Anggota tidak bisa dihapus karena masih tercatat sebagai anggota kelas.');

    $this->actingAs($this->admin)
        ->delete(route('admin.users.destroy', $unused))
        ->assertInertiaFlash('toast.type', 'success');

    expect(User::query()->whereKey($member->id)->exists())->toBeTrue()
        ->and(User::query()->whereKey($unused->id)->exists())->toBeFalse();
});

test('the user list can be searched by student number and filtered by role', function () {
    $student = User::factory()->student()->create(['name' => 'Zainal']);
    StudentProfile::factory()->create(['user_id' => $student->id, 'student_number' => 'NIS-777']);
    User::factory()->teacher()->create();

    $this->actingAs($this->admin)
        ->get(route('admin.users.index', ['q' => 'nis-777']))
        ->assertInertia(fn (Assert $page) => $page
            ->has('users.data', 1)
            ->where('users.data.0.student_number', 'NIS-777'));

    $this->actingAs($this->admin)
        ->get(route('admin.users.index', ['role' => 'TEACHER']))
        ->assertInertia(fn (Assert $page) => $page
            ->has('users.data', 1)
            ->where('users.data.0.role', 'TEACHER')
            ->where('filters.role', 'TEACHER'));
});

test('teachers and students are refused on the user routes', function (string $role) {
    $actor = User::factory()->{$role}()->create();
    $target = User::factory()->student()->create();

    $this->actingAs($actor)->get(route('admin.users.index'))->assertForbidden();
    $this->actingAs($actor)->post(route('admin.users.store'), [])->assertForbidden();
    $this->actingAs($actor)->put(route('admin.users.update', $target), [])->assertForbidden();
    $this->actingAs($actor)->put(route('admin.users.password', $target), [])->assertForbidden();
    $this->actingAs($actor)->delete(route('admin.users.destroy', $target))->assertForbidden();
})->with(['teacher', 'student']);

test('the create and edit forms receive their options', function () {
    $student = User::factory()->student()->create();
    StudentProfile::factory()->create([
        'user_id' => $student->id,
        'student_number' => 'B-9',
        'education_level_id' => $this->level->id,
    ]);

    $this->actingAs($this->admin)
        ->get(route('admin.users.create'))
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/users/form')
            ->where('user', null)
            ->has('roles', 3)
            ->has('educationLevels')
            ->where('passwordHint', 'Minimal 8 karakter.'));

    $this->actingAs($this->admin)
        ->get(route('admin.users.edit', $student))
        ->assertInertia(fn (Assert $page) => $page
            ->where('user.student_number', 'B-9')
            ->where('user.education_level_id', $this->level->id));
});
