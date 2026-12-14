<?php

use App\Models\AttendanceSession;
use App\Models\ClassStudent;
use App\Models\SchoolClass;
use App\Models\TeacherAssignment;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->admin = User::factory()->admin()->create();
    $this->student = User::factory()->student()->create(['name' => 'Dewi']);
});

function activePlacements(User $student): int
{
    return ClassStudent::query()->active()->where('student_id', $student->id)->count();
}

test('a newly placed student can scan in that class right away', function () {
    $assignment = TeacherAssignment::factory()->create();

    $this->actingAs($this->admin)
        ->post(route('admin.classes.students.store', $assignment->class_id), [
            'student_ids' => [$this->student->id],
            'academic_year' => '2026/2027',
        ])
        ->assertSessionHasNoErrors();

    $session = AttendanceSession::factory()->create([
        'assignment_id' => $assignment->id,
        'class_id' => $assignment->class_id,
    ]);

    $this->actingAs($this->student)
        ->postJson(route('attendance.scan.store', $session), ['qr_payload' => $session->qr_payload])
        ->assertCreated();
});

test('moving a student needs confirmation and leaves one active placement per year', function () {
    $old = SchoolClass::factory()->create(['name' => '7A']);
    $new = SchoolClass::factory()->create(['name' => '7B']);
    ClassStudent::factory()->create([
        'class_id' => $old->id,
        'student_id' => $this->student->id,
        'academic_year' => '2026/2027',
    ]);

    $payload = ['student_ids' => [$this->student->id], 'academic_year' => '2026/2027'];

    $this->actingAs($this->admin)
        ->post(route('admin.classes.students.store', $new), $payload)
        ->assertSessionHasErrors([
            'student_ids' => 'Dewi masih aktif di kelas 7A pada tahun ajaran 2026/2027.',
        ]);

    expect(ClassStudent::query()->count())->toBe(1);

    $this->actingAs($this->admin)
        ->post(route('admin.classes.students.store', $new), [...$payload, 'move' => true])
        ->assertSessionHasNoErrors();

    expect(activePlacements($this->student))->toBe(1)
        ->and(ClassStudent::query()->active()->value('class_id'))->toBe($new->id)
        ->and(ClassStudent::query()->count())->toBe(2);

    // Menambahkan lagi tidak membuat baris ganda.
    $this->actingAs($this->admin)->post(route('admin.classes.students.store', $new), $payload);

    expect(ClassStudent::query()->count())->toBe(2);
});

test('removing a student keeps the history row', function () {
    $member = ClassStudent::factory()->create(['student_id' => $this->student->id]);

    $this->actingAs($this->admin)
        ->delete(route('admin.classes.students.destroy', [$member->class_id, $member]))
        ->assertInertiaFlash('toast.message', 'Dewi dikeluarkan dari kelas.');

    expect($member->refresh()->is_active)->toBeFalse();
});

test('a membership can only be removed through its own class', function () {
    $member = ClassStudent::factory()->create();
    $other = SchoolClass::factory()->create();

    $this->actingAs($this->admin)
        ->delete(route('admin.classes.students.destroy', [$other, $member]))
        ->assertNotFound();

    expect($member->refresh()->is_active)->toBeTrue();
});

test('the academic year and the student role are validated', function () {
    $class = SchoolClass::factory()->create();
    $teacher = User::factory()->teacher()->create();

    $this->actingAs($this->admin)
        ->post(route('admin.classes.students.store', $class), [
            'student_ids' => [$teacher->id],
            'academic_year' => '2026/2030',
        ])
        ->assertSessionHasErrors(['student_ids.0', 'academic_year']);

    expect(ClassStudent::query()->count())->toBe(0);
});

test('the class page lists members and candidates with their current class', function () {
    $class = SchoolClass::factory()->create(['name' => '8A']);
    $other = SchoolClass::factory()->create(['name' => '8B']);
    ClassStudent::factory()->create(['class_id' => $class->id]);
    ClassStudent::factory()->create(['class_id' => $other->id, 'student_id' => $this->student->id]);

    $this->actingAs($this->admin)
        ->get(route('admin.classes.show', ['schoolClass' => $class, 'q' => 'dew']))
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/classes/show')
            ->has('members', 1)
            ->has('candidates', 1)
            ->where('candidates.0.placements.0.class_name', '8B'));
});

test('teachers and students are refused on placement routes', function (string $role) {
    $actor = User::factory()->{$role}()->create();
    $member = ClassStudent::factory()->create();

    $this->actingAs($actor)->get(route('admin.classes.show', $member->class_id))->assertForbidden();
    $this->actingAs($actor)->post(route('admin.classes.students.store', $member->class_id), [])->assertForbidden();
    $this->actingAs($actor)->delete(route('admin.classes.students.destroy', [$member->class_id, $member]))->assertForbidden();
})->with(['teacher', 'student']);
