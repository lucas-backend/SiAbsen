<?php

use App\Enums\LocationStatus;
use App\Models\AttendanceRecord;
use App\Models\AttendanceSession;
use App\Models\ClassStudent;
use App\Models\SchoolClass;
use App\Models\SchoolSetting;
use App\Models\Subject;
use App\Models\TeacherAssignment;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->admin = User::factory()->admin()->create();
    $this->teacher = User::factory()->teacher()->create();
});

test('a new assignment is offered to its teacher and a duplicate is refused', function () {
    $payload = [
        'teacher_id' => $this->teacher->id,
        'subject_id' => Subject::factory()->create()->id,
        'class_id' => SchoolClass::factory()->create()->id,
    ];

    $this->actingAs($this->admin)
        ->post(route('admin.assignments.store'), $payload)
        ->assertSessionHasNoErrors();

    $this->actingAs($this->admin)
        ->post(route('admin.assignments.store'), $payload)
        ->assertSessionHasErrors('class_id');

    $this->actingAs($this->teacher)
        ->getJson(route('attendance.assignments.index'))
        ->assertJsonCount(1, 'data');
});

test('a deactivated assignment is no longer offered but its sessions remain in the report', function () {
    $assignment = TeacherAssignment::factory()->create(['teacher_id' => $this->teacher->id]);
    ClassStudent::factory()->create(['class_id' => $assignment->class_id]);
    AttendanceSession::factory()->onDate('2026-02-10 07:00:00')->create([
        'assignment_id' => $assignment->id,
        'class_id' => $assignment->class_id,
    ]);

    $this->actingAs($this->admin)
        ->patch(route('admin.assignments.update', $assignment), ['is_active' => false])
        ->assertInertiaFlash('toast.type', 'success');

    $this->actingAs($this->teacher)
        ->getJson(route('attendance.assignments.index'))
        ->assertJsonCount(0, 'data');

    $this->actingAs($this->teacher)
        ->getJson(route('reports.data'))
        ->assertJsonCount(1, 'data.rows');
});

test('reactivating can not create a second active copy', function () {
    $old = TeacherAssignment::factory()->create(['teacher_id' => $this->teacher->id, 'is_active' => false]);
    TeacherAssignment::factory()->create($old->only(['teacher_id', 'class_id', 'subject_id']));

    $this->actingAs($this->admin)
        ->patch(route('admin.assignments.update', $old), ['is_active' => true])
        ->assertInertiaFlash('toast.type', 'error');

    expect($old->refresh()->is_active)->toBeFalse();
});

test('the assignment list can be filtered by teacher', function () {
    TeacherAssignment::factory()->create(['teacher_id' => $this->teacher->id]);
    TeacherAssignment::factory()->create();

    $this->actingAs($this->admin)
        ->get(route('admin.assignments.index', ['teacher_id' => $this->teacher->id]))
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/assignments')
            ->has('assignments.data', 1)
            ->where('assignments.data.0.teacher_name', $this->teacher->name));
});

test('a new school radius applies to the next scan in a class without its own location', function () {
    $class = SchoolClass::factory()->create(['latitude' => null, 'longitude' => null, 'radius_meters' => null]);
    $assignment = TeacherAssignment::factory()->create(['class_id' => $class->id]);
    $session = AttendanceSession::factory()->create([
        'assignment_id' => $assignment->id,
        'class_id' => $class->id,
        'latitude' => null,
        'longitude' => null,
    ]);

    $saveSchool = fn (int $radius) => $this->actingAs($this->admin)
        ->put(route('admin.school.update'), [
            'name' => 'SMP Contoh',
            'latitude' => -6.2,
            'longitude' => 106.8,
            'radius_meters' => $radius,
        ])
        ->assertSessionHasNoErrors();

    // Sekitar 111 meter di utara titik sekolah.
    $scan = function () use ($class, $session): ?LocationStatus {
        $student = User::factory()->student()->create();
        ClassStudent::factory()->create(['class_id' => $class->id, 'student_id' => $student->id]);

        $this->actingAs($student)->postJson(route('attendance.scan.store', $session), [
            'qr_payload' => $session->qr_payload,
            'latitude' => -6.199,
            'longitude' => 106.8,
        ])->assertCreated();

        return AttendanceRecord::query()->where('student_id', $student->id)->firstOrFail()->location_status;
    };

    $saveSchool(50);
    expect($scan())->toBe(LocationStatus::DiLuarRadius);

    $saveSchool(200);
    expect($scan())->toBe(LocationStatus::Sesuai)
        ->and(SchoolSetting::query()->count())->toBe(1);
});

test('the school form requires a complete location', function () {
    $this->actingAs($this->admin)
        ->put(route('admin.school.update'), ['name' => 'SMP Contoh'])
        ->assertSessionHasErrors(['latitude', 'longitude', 'radius_meters']);

    $this->actingAs($this->admin)
        ->get(route('admin.school.edit'))
        ->assertInertia(fn (Assert $page) => $page->component('admin/school')->where('school', null));
});

test('teachers and students are refused on assignment and school routes', function (string $role) {
    $actor = User::factory()->{$role}()->create();
    $assignment = TeacherAssignment::factory()->create();

    $this->actingAs($actor)->get(route('admin.assignments.index'))->assertForbidden();
    $this->actingAs($actor)->post(route('admin.assignments.store'), [])->assertForbidden();
    $this->actingAs($actor)->patch(route('admin.assignments.update', $assignment), [])->assertForbidden();
    $this->actingAs($actor)->get(route('admin.school.edit'))->assertForbidden();
    $this->actingAs($actor)->put(route('admin.school.update'), [])->assertForbidden();
})->with(['teacher', 'student']);
