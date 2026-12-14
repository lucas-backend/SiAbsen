<?php

namespace App\Http\Controllers;

use App\Http\Requests\Attendance\StoreAttendanceSessionRequest;
use App\Models\AttendanceSession;
use App\Models\TeacherAssignment;
use App\Models\User;
use App\Services\AttendanceService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Gate;

class AttendanceSessionController extends Controller
{
    public function __construct(
        private readonly AttendanceService $attendance,
    ) {}

    /**
     * Daftar sesi absensi milik guru (atau semua sesi untuk admin).
     */
    public function index(Request $request): JsonResponse
    {
        $user = $this->currentUser($request);

        $filters = $request->validate([
            'date' => ['nullable', 'date_format:Y-m-d'],
        ]);

        $sessions = AttendanceSession::query()
            ->with(['schoolClass', 'assignment.subject'])
            ->when(! $user->isAdmin(), function ($query) use ($user) {
                $query->whereHas('assignment', fn ($assignment) => $assignment->where('teacher_id', $user->getKey()));
            })
            ->when($filters['date'] ?? null, fn ($query, string $date) => $query->onDate($date))
            ->orderByDesc('start_at')
            ->get()
            ->map(fn (AttendanceSession $session): array => $this->transform($session));

        return response()->json(['data' => $sessions]);
    }

    /**
     * Buka sesi absensi baru untuk penugasan guru.
     */
    public function store(StoreAttendanceSessionRequest $request): JsonResponse
    {
        $assignment = TeacherAssignment::query()->findOrFail((int) $request->validated('assignment_id'));

        Gate::authorize('view', $assignment);

        $session = $this->attendance->openSession($this->currentUser($request), $request->validated());

        return response()->json([
            'data' => $this->transform($session->load(['schoolClass', 'assignment.subject'])),
        ], 201);
    }

    /**
     * Tampilkan sesi beserta ringkasan kehadiran (termasuk TIDAK_HADIR).
     */
    public function show(Request $request, AttendanceSession $attendanceSession): JsonResponse
    {
        Gate::authorize('view', $attendanceSession);

        return response()->json([
            'data' => [
                'session' => $this->transform($attendanceSession->load(['schoolClass', 'assignment.subject'])),
                'participants' => $this->attendance->sessionSummary($attendanceSession),
            ],
        ]);
    }

    /**
     * Tutup sesi yang sedang berlangsung.
     */
    public function close(AttendanceSession $attendanceSession): JsonResponse
    {
        Gate::authorize('update', $attendanceSession);

        $session = $this->attendance->closeSession($attendanceSession);

        return response()->json([
            'data' => $this->transform($session->load(['schoolClass', 'assignment.subject'])),
        ]);
    }

    /**
     * Batalkan sesi yang belum berisi data.
     */
    public function destroy(AttendanceSession $attendanceSession): Response
    {
        Gate::authorize('delete', $attendanceSession);

        $this->attendance->cancelSession($attendanceSession);

        return response()->noContent();
    }

    private function currentUser(Request $request): User
    {
        $user = $request->user();

        abort_unless($user instanceof User, 403);

        return $user;
    }

    /**
     * @return array<string, mixed>
     */
    private function transform(AttendanceSession $session): array
    {
        $class = $session->relationLoaded('schoolClass') ? $session->schoolClass : null;
        $assignment = $session->relationLoaded('assignment') ? $session->assignment : null;

        return [
            'id' => (int) $session->getKey(),
            'assignment_id' => $session->assignment_id,
            'class_id' => $session->class_id,
            'class_name' => $class?->name,
            'subject_name' => $assignment?->subject?->name,
            'session_date' => $session->session_date->toDateString(),
            'start_at' => $session->start_at->toIso8601String(),
            'end_at' => $session->end_at->toIso8601String(),
            'scan_opens_at' => $this->attendance->scanOpensAt($session)->toIso8601String(),
            'qr_payload' => $session->qr_payload,
            'created_by' => $session->created_by,
            'latitude' => $session->latitude,
            'longitude' => $session->longitude,
        ];
    }
}
