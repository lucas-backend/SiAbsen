<?php

use App\Models\ClassStudent;
use App\Models\EducationLevel;
use App\Models\SchoolClass;
use App\Models\TeacherAssignment;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->admin = User::factory()->admin()->create();
    $this->level = EducationLevel::factory()->create(['name' => 'SMP']);
});

test('a class name only has to be unique within its level', function () {
    SchoolClass::factory()->create(['name' => '7A', 'education_level_id' => $this->level->id]);
    $other = EducationLevel::factory()->create(['name' => 'SMA']);

    $this->actingAs($this->admin)
        ->post(route('admin.classes.store'), ['name' => '7A', 'education_level_id' => $this->level->id])
        ->assertSessionHasErrors('name');

    $this->actingAs($this->admin)
        ->post(route('admin.classes.store'), ['name' => '7A', 'education_level_id' => $other->id])
        ->assertSessionHasNoErrors();

    expect(SchoolClass::query()->count())->toBe(2);
});

test('a class location needs both coordinates or none', function () {
    $payload = ['name' => '8B', 'education_level_id' => $this->level->id];

    $this->actingAs($this->admin)
        ->post(route('admin.classes.store'), [...$payload, 'latitude' => -6.2])
        ->assertSessionHasErrors('longitude');

    $this->actingAs($this->admin)
        ->post(route('admin.classes.store'), [...$payload, 'latitude' => -6.2, 'longitude' => 106.8, 'radius_meters' => 75])
        ->assertSessionHasNoErrors();

    expect(SchoolClass::query()->firstOrFail()->radius_meters)->toBe(75);
});

test('the class list counts active students and can be filtered', function () {
    $class = SchoolClass::factory()->create(['name' => 'Alfa', 'education_level_id' => $this->level->id]);
    ClassStudent::factory()->create(['class_id' => $class->id]);
    ClassStudent::factory()->create(['class_id' => $class->id, 'is_active' => false]);
    SchoolClass::factory()->create(['name' => 'Beta']);

    $this->actingAs($this->admin)
        ->get(route('admin.classes.index', ['education_level_id' => $this->level->id]))
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/classes/index')
            ->has('classes.data', 1)
            ->where('classes.data.0.name', 'Alfa')
            ->where('classes.data.0.students_count', 1));
});

test('a class with students or assignments is kept and the reason is shown', function () {
    $withStudents = SchoolClass::factory()->create(['name' => '9A']);
    ClassStudent::factory()->create(['class_id' => $withStudents->id]);
    $assignment = TeacherAssignment::factory()->create();
    $unused = SchoolClass::factory()->create();

    $this->actingAs($this->admin)
        ->delete(route('admin.classes.destroy', $withStudents))
        ->assertRedirect()
        ->assertInertiaFlash('toast.message', 'Kelas 9A tidak bisa dihapus karena masih punya siswa.');

    $this->actingAs($this->admin)
        ->delete(route('admin.classes.destroy', $assignment->class_id))
        ->assertInertiaFlash('toast.type', 'error');

    $this->actingAs($this->admin)
        ->delete(route('admin.classes.destroy', $unused))
        ->assertInertiaFlash('toast.type', 'success');

    expect(SchoolClass::query()->whereKey($withStudents->id)->exists())->toBeTrue()
        ->and(SchoolClass::query()->whereKey($unused->id)->exists())->toBeFalse();
});

test('education levels can be managed and a used one is kept', function () {
    $this->actingAs($this->admin)
        ->post(route('admin.education-levels.store'), ['name' => 'SMK'])
        ->assertSessionHasNoErrors();

    $level = EducationLevel::query()->where('name', 'SMK')->firstOrFail();

    $this->actingAs($this->admin)
        ->put(route('admin.education-levels.update', $level), ['name' => 'SMP'])
        ->assertSessionHasErrors('name');

    SchoolClass::factory()->create(['education_level_id' => $level->id]);

    $this->actingAs($this->admin)
        ->delete(route('admin.education-levels.destroy', $level))
        ->assertInertiaFlash('toast.type', 'error');

    $this->actingAs($this->admin)
        ->delete(route('admin.education-levels.destroy', $this->level))
        ->assertInertiaFlash('toast.type', 'success');

    expect(EducationLevel::query()->whereKey($level->id)->exists())->toBeTrue()
        ->and(EducationLevel::query()->whereKey($this->level->id)->exists())->toBeFalse();
});

test('teachers and students are refused on class and level routes', function (string $role) {
    $actor = User::factory()->{$role}()->create();
    $class = SchoolClass::factory()->create();

    $this->actingAs($actor)->get(route('admin.classes.index'))->assertForbidden();
    $this->actingAs($actor)->post(route('admin.classes.store'), [])->assertForbidden();
    $this->actingAs($actor)->put(route('admin.classes.update', $class), [])->assertForbidden();
    $this->actingAs($actor)->delete(route('admin.classes.destroy', $class))->assertForbidden();
    $this->actingAs($actor)->post(route('admin.education-levels.store'), [])->assertForbidden();
})->with(['teacher', 'student']);
