<?php

use App\Models\Subject;
use App\Models\TeacherAssignment;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->admin = User::factory()->admin()->create();
});

test('teachers and students are refused on every subject route', function (string $role) {
    $user = User::factory()->{$role}()->create();
    $subject = Subject::factory()->create();

    $this->actingAs($user)->get(route('admin.subjects.index'))->assertForbidden();
    $this->actingAs($user)->post(route('admin.subjects.store'), ['name' => 'Fisika'])->assertForbidden();
    $this->actingAs($user)->put(route('admin.subjects.update', $subject), ['name' => 'Fisika'])->assertForbidden();
    $this->actingAs($user)->delete(route('admin.subjects.destroy', $subject))->assertForbidden();

    expect(Subject::query()->pluck('name')->all())->toBe([$subject->name]);
})->with(['teacher', 'student']);

test('the subject list is searchable and paginated', function () {
    foreach (range(1, 21) as $number) {
        Subject::factory()->create(['name' => sprintf('Mapel %02d', $number)]);
    }
    Subject::factory()->create(['name' => 'Sejarah']);

    $this->actingAs($this->admin)
        ->get(route('admin.subjects.index', ['q' => 'mapel', 'page' => 2]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/subjects')
            ->has('subjects.data', 1)
            ->where('subjects.data.0.name', 'Mapel 21')
            ->where('subjects.total', 21)
            ->where('filters.q', 'mapel'));

    $this->actingAs($this->admin)
        ->get(route('admin.subjects.index', ['page' => 9]))
        ->assertRedirect(route('admin.subjects.index', ['q' => '', 'page' => 2]));
});

test('an admin can add and rename a subject', function () {
    $this->actingAs($this->admin)
        ->from(route('admin.subjects.index'))
        ->post(route('admin.subjects.store'), ['name' => 'Fisika'])
        ->assertRedirect(route('admin.subjects.index'))
        ->assertInertiaFlash('toast.type', 'success');

    $subject = Subject::query()->firstOrFail();

    $this->actingAs($this->admin)
        ->put(route('admin.subjects.update', $subject), ['name' => 'Fisika Dasar'])
        ->assertSessionHasNoErrors();

    expect($subject->refresh()->name)->toBe('Fisika Dasar');

    // Menyimpan tanpa mengganti nama tidak dianggap duplikat.
    $this->actingAs($this->admin)
        ->put(route('admin.subjects.update', $subject), ['name' => 'Fisika Dasar'])
        ->assertSessionHasNoErrors();
});

test('a duplicate subject name is reported on the name field', function () {
    Subject::factory()->create(['name' => 'Fisika']);

    $this->actingAs($this->admin)
        ->post(route('admin.subjects.store'), ['name' => 'Fisika'])
        ->assertSessionHasErrors('name');

    expect(Subject::query()->count())->toBe(1);
});

test('a subject in use is kept and the reason is shown', function () {
    $assignment = TeacherAssignment::factory()->create();

    $this->actingAs($this->admin)
        ->delete(route('admin.subjects.destroy', $assignment->subject_id))
        ->assertRedirect()
        ->assertInertiaFlash('toast.message', 'Mata pelajaran masih dipakai 1 penugasan.');

    expect(Subject::query()->whereKey($assignment->subject_id)->exists())->toBeTrue();
});

test('an unused subject can be deleted', function () {
    $subject = Subject::factory()->create();

    $this->actingAs($this->admin)
        ->delete(route('admin.subjects.destroy', $subject))
        ->assertInertiaFlash('toast.type', 'success');

    expect(Subject::query()->count())->toBe(0);
});
