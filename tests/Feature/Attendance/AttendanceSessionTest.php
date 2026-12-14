<?php

use App\Enums\AttendanceRequestStatus;
use App\Enums\AttendanceStatus;
use App\Models\AttendanceRecord;
use App\Models\AttendanceRequest;
use App\Models\AttendanceSession;
use App\Models\ClassStudent;
use App\Models\TeacherAssignment;
use App\Models\User;
use Carbon\CarbonImmutable;

test('a teacher can open a session for their own assignment and the qr payload is unique', function () {
    $teacher = User::factory()->teacher()->create();
    $assignment = TeacherAssignment::factory()->create(['teacher_id' => $teacher->id]);
    $class = $assignment->schoolClass;

    $startAt = now()->addHour();

    $response = $this->actingAs($teacher)->postJson(route('attendance.sessions.store'), [
        'assignment_id' => $assignment->id,
        'start_at' => $startAt->toIso8601String(),
        'end_at' => $startAt->copy()->addHours(2)->toIso8601String(),
    ]);

    $response->assertCreated()
        ->assertJsonPath('data.assignment_id', $assignment->id)
        ->assertJsonPath('data.class_id', $class->id);

    $session = AttendanceSession::query()->firstOrFail();

    expect($session->qr_payload)->not->toBeEmpty()
        ->and($session->created_by)->toBe($teacher->id)
        ->and($session->session_date->toDateString())->toBe($startAt->toDateString())
        ->and($session->latitude)->toBe($class->latitude);

    $this->actingAs($teacher)->postJson(route('attendance.sessions.store'), [
        'assignment_id' => $assignment->id,
        'start_at' => $startAt->copy()->addDay()->toIso8601String(),
        'end_at' => $startAt->copy()->addDay()->addHours(2)->toIso8601String(),
    ])->assertCreated();

    expect(AttendanceSession::query()->pluck('qr_payload')->unique()->count())->toBe(2);
});

test('a teacher can not open a session for another teachers assignment', function () {
    $owner = User::factory()->teacher()->create();
    $intruder = User::factory()->teacher()->create();
    $assignment = TeacherAssignment::factory()->create(['teacher_id' => $owner->id]);

    $startAt = now()->addHour();

    $this->actingAs($intruder)->postJson(route('attendance.sessions.store'), [
        'assignment_id' => $assignment->id,
        'start_at' => $startAt->toIso8601String(),
        'end_at' => $startAt->copy()->addHours(2)->toIso8601String(),
    ])->assertForbidden();

    expect(AttendanceSession::query()->count())->toBe(0);
});

test('a student can not open an attendance session', function () {
    $student = User::factory()->student()->create();
    $assignment = TeacherAssignment::factory()->create();

    $this->actingAs($student)->postJson(route('attendance.sessions.store'), [
        'assignment_id' => $assignment->id,
        'start_at' => now()->toIso8601String(),
    ])->assertForbidden();
});

test('a newly opened session is returned with its class, subject and scan opening time', function () {
    $teacher = User::factory()->teacher()->create();
    $assignment = TeacherAssignment::factory()->create(['teacher_id' => $teacher->id]);
    $startAt = now()->startOfMinute()->addHour();

    $response = $this->actingAs($teacher)->postJson(route('attendance.sessions.store'), [
        'assignment_id' => $assignment->id,
        'start_at' => $startAt->toIso8601String(),
    ])->assertCreated()
        ->assertJsonPath('data.class_name', $assignment->schoolClass->name)
        ->assertJsonPath('data.subject_name', $assignment->subject->name);

    expect(CarbonImmutable::parse($response->json('data.scan_opens_at'))->equalTo($startAt->copy()->subMinutes(15)))
        ->toBeTrue();
});

test('student history can be limited to one date and names the class and subject', function () {
    $assignment = TeacherAssignment::factory()->create();
    $student = User::factory()->student()->create();
    ClassStudent::factory()->create(['class_id' => $assignment->class_id, 'student_id' => $student->id]);

    foreach (['2026-03-02', '2026-03-03'] as $date) {
        AttendanceSession::factory()->create([
            'assignment_id' => $assignment->id,
            'class_id' => $assignment->class_id,
            'session_date' => $date,
            'start_at' => "{$date} 01:00:00",
            'end_at' => "{$date} 03:00:00",
        ]);
    }

    $this->actingAs($student)
        ->getJson(route('attendance.me', ['date' => '2026-03-03']))
        ->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.session_date', '2026-03-03')
        ->assertJsonPath('data.0.class_name', $assignment->schoolClass->name)
        ->assertJsonPath('data.0.subject_name', $assignment->subject->name);

    $this->actingAs($student)->getJson(route('attendance.me'))->assertJsonCount(2, 'data');

    $this->actingAs($student)
        ->getJson(route('attendance.me', ['date' => 'kemarin']))
        ->assertJsonValidationErrors('date');
});

/**
 * @return array{teacher: User, assignment: TeacherAssignment, session: AttendanceSession}
 */
function runningSessionFixture(): array
{
    $teacher = User::factory()->teacher()->create();
    $assignment = TeacherAssignment::factory()->create(['teacher_id' => $teacher->id]);
    $session = AttendanceSession::factory()->create([
        'assignment_id' => $assignment->id,
        'class_id' => $assignment->class_id,
        'created_by' => $teacher->id,
        'start_at' => now()->subMinutes(30),
        'end_at' => now()->addHour(),
    ]);

    return compact('teacher', 'assignment', 'session');
}

test('a session that overlaps another one of the same assignment is rejected', function () {
    ['teacher' => $teacher, 'assignment' => $assignment] = runningSessionFixture();

    // Offset +07:00 menunjuk rentang yang sama, ditulis sebagai jam Jakarta.
    $this->actingAs($teacher)->postJson(route('attendance.sessions.store'), [
        'assignment_id' => $assignment->id,
        'start_at' => now()->setTimezone('Asia/Jakarta')->toIso8601String(),
        'end_at' => now()->setTimezone('Asia/Jakarta')->addHours(2)->toIso8601String(),
    ])->assertStatus(422)->assertJsonValidationErrors([
        'start_at' => 'Sudah ada sesi untuk mata pelajaran ini pada rentang waktu tersebut.',
    ]);

    expect(AttendanceSession::query()->count())->toBe(1);

    $this->actingAs($teacher)->postJson(route('attendance.sessions.store'), [
        'assignment_id' => $assignment->id,
        'start_at' => now()->addHours(3)->toIso8601String(),
    ])->assertCreated();
});

test('a running session can be closed once', function () {
    $this->freezeSecond();
    ['teacher' => $teacher, 'session' => $session] = runningSessionFixture();

    $this->travel(1)->seconds();

    $this->actingAs($teacher)
        ->patchJson(route('attendance.sessions.close', $session))
        ->assertOk()
        ->assertJsonPath('data.end_at', now()->toIso8601String());

    expect($session->refresh()->end_at->equalTo(now()))->toBeTrue();

    $this->travel(1)->seconds();

    $this->actingAs($teacher)
        ->patchJson(route('attendance.sessions.close', $session))
        ->assertStatus(422)
        ->assertJsonValidationErrors('session');
});

test('an empty session can be cancelled', function () {
    ['teacher' => $teacher, 'session' => $session] = runningSessionFixture();

    $this->actingAs($teacher)
        ->deleteJson(route('attendance.sessions.destroy', $session))
        ->assertNoContent();

    expect(AttendanceSession::query()->count())->toBe(0);
});

test('a session with a record or a request can not be cancelled', function (string $kind) {
    ['teacher' => $teacher, 'session' => $session] = runningSessionFixture();
    $student = User::factory()->student()->create();

    if ($kind === 'record') {
        AttendanceRecord::query()->create([
            'session_id' => $session->id,
            'student_id' => $student->id,
            'scanned_at' => now(),
            'status' => AttendanceStatus::Hadir,
        ]);
    } else {
        AttendanceRequest::query()->create([
            'session_id' => $session->id,
            'student_id' => $student->id,
            'requested_status' => AttendanceStatus::Izin,
            'status' => AttendanceRequestStatus::Pending,
            'reason' => 'Keperluan keluarga',
        ]);
    }

    $this->actingAs($teacher)
        ->deleteJson(route('attendance.sessions.destroy', $session))
        ->assertStatus(422)
        ->assertJsonValidationErrors([
            'session' => 'Sesi sudah berisi data kehadiran atau izin dan tidak bisa dibatalkan. Tutup sesi sebagai gantinya.',
        ]);

    expect(AttendanceSession::query()->count())->toBe(1);
})->with(['record', 'request']);

test('another teacher can not close or cancel a session', function () {
    ['session' => $session] = runningSessionFixture();
    $intruder = User::factory()->teacher()->create();

    $this->actingAs($intruder)->patchJson(route('attendance.sessions.close', $session))->assertForbidden();
    $this->actingAs($intruder)->deleteJson(route('attendance.sessions.destroy', $session))->assertForbidden();

    expect(AttendanceSession::query()->count())->toBe(1);
});
