<?php

namespace App\Http\Controllers;

use App\Enums\AttendanceRequestStatus;
use App\Enums\AttendanceStatus;
use App\Http\Requests\Attendance\ReviewAttendanceRequestRequest;
use App\Http\Requests\Attendance\StoreAttendanceRequestRequest;
use App\Models\AttendanceRecord;
use App\Models\AttendanceRequest;
use App\Models\AttendanceSession;
use App\Models\ClassStudent;
use App\Models\User;
use App\Services\AttendanceService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

class AttendanceRequestController extends Controller
{
    /** Relasi yang dibutuhkan `transform()`. */
    private const RELATIONS = [
        'student.studentProfile',
        'session.schoolClass',
        'session.assignment.subject',
        'reviewer',
    ];

    public function __construct(
        private readonly AttendanceService $attendance,
    ) {}

    /**
     * Daftar pengajuan izin/sakit untuk ditinjau guru (atau semua untuk admin).
     */
    public function index(Request $request): JsonResponse
    {
        Gate::authorize('viewAny', AttendanceRequest::class);

        $user = $this->currentUser($request);

        $visible = AttendanceRequest::query()
            ->when(! $user->isAdmin(), function ($query) use ($user): void {
                $query->whereHas('session', function ($session) use ($user): void {
                    $session->where('created_by', $user->getKey())
                        ->orWhereHas('assignment', fn ($assignment) => $assignment->where('teacher_id', $user->getKey()));
                });
            });

        // Dihitung sebelum filter status agar angka di semua tab tetap benar.
        $counts = $this->countsByStatus($visible->clone());

        $requests = $visible
            ->with(self::RELATIONS)
            ->when($request->filled('status'), fn ($query) => $query->where('status', strtoupper((string) $request->query('status'))))
            ->orderByDesc('created_at')
            ->get()
            ->map(fn (AttendanceRequest $attendanceRequest): array => $this->transform($attendanceRequest));

        return response()->json(['data' => $requests, 'meta' => ['counts' => $counts]]);
    }

    /**
     * Daftar pengajuan milik siswa yang sedang masuk, terbaru dulu.
     */
    public function mine(Request $request): JsonResponse
    {
        $requests = AttendanceRequest::query()
            ->with(self::RELATIONS)
            ->where('student_id', $this->currentUser($request)->getKey())
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->get()
            ->map(fn (AttendanceRequest $attendanceRequest): array => $this->transform($attendanceRequest));

        return response()->json(['data' => $requests]);
    }

    /**
     * Setujui atau tolak pengajuan izin/sakit.
     */
    public function review(ReviewAttendanceRequestRequest $request, AttendanceRequest $attendanceRequest): JsonResponse
    {
        Gate::authorize('review', $attendanceRequest);

        $status = AttendanceRequestStatus::from((string) $request->validated('status'));

        $reviewed = $this->attendance->reviewRequest(
            $this->currentUser($request),
            $attendanceRequest,
            $status,
        );

        $reviewed->load(self::RELATIONS);

        return response()->json(['data' => $this->transform($reviewed)]);
    }

    /**
     * Ajukan izin/sakit untuk sebuah sesi absensi.
     */
    public function store(StoreAttendanceRequestRequest $request): JsonResponse
    {
        $user = $this->currentUser($request);

        $session = AttendanceSession::query()->findOrFail((int) $request->validated('session_id'));

        $isInClass = ClassStudent::query()
            ->where('class_id', $session->class_id)
            ->where('student_id', $user->getKey())
            ->where('is_active', true)
            ->exists();

        abort_unless($isInClass, 403);

        $this->ensureCanRequest($user, $session);

        $attendanceRequest = AttendanceRequest::query()->create([
            'session_id' => $session->getKey(),
            'student_id' => $user->getKey(),
            'requested_status' => $request->validated('requested_status'),
            'reason' => $request->validated('reason'),
            'status' => AttendanceRequestStatus::Pending,
        ]);

        $attendanceRequest->load(self::RELATIONS);

        return response()->json(['data' => $this->transform($attendanceRequest)], 201);
    }

    /**
     * Tolak pengajuan ganda dan pengajuan untuk sesi yang sudah dihadiri.
     * Pengajuan yang ditolak guru boleh diajukan ulang.
     */
    private function ensureCanRequest(User $student, AttendanceSession $session): void
    {
        $hasRequest = AttendanceRequest::query()
            ->where('session_id', $session->getKey())
            ->where('student_id', $student->getKey())
            ->whereIn('status', [AttendanceRequestStatus::Pending, AttendanceRequestStatus::Approved])
            ->exists();

        if ($hasRequest) {
            throw ValidationException::withMessages([
                'session_id' => __('Anda sudah mengajukan izin untuk sesi ini.'),
            ]);
        }

        $isPresent = AttendanceRecord::query()
            ->where('session_id', $session->getKey())
            ->where('student_id', $student->getKey())
            ->whereIn('status', [AttendanceStatus::Hadir, AttendanceStatus::Terlambat])
            ->exists();

        if ($isPresent) {
            throw ValidationException::withMessages([
                'session_id' => __('Anda sudah tercatat hadir di sesi ini.'),
            ]);
        }
    }

    /**
     * @param  Builder<AttendanceRequest>  $query
     * @return array<string, int>
     */
    private function countsByStatus(Builder $query): array
    {
        $totals = $query->toBase()
            ->selectRaw('status, count(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status');

        $counts = [];

        foreach (AttendanceRequestStatus::cases() as $status) {
            $counts[$status->value] = (int) $totals->get($status->value, 0);
        }

        return $counts;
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
    private function transform(AttendanceRequest $attendanceRequest): array
    {
        $session = $attendanceRequest->relationLoaded('session') ? $attendanceRequest->session : null;
        $class = $session?->relationLoaded('schoolClass') ? $session->schoolClass : null;
        $student = $attendanceRequest->relationLoaded('student') ? $attendanceRequest->student : null;

        return [
            'id' => (int) $attendanceRequest->getKey(),
            'session_id' => $attendanceRequest->session_id,
            'student_id' => $attendanceRequest->student_id,
            'student_name' => $student?->name,
            'student_number' => $student?->studentProfile?->student_number,
            'class_name' => $class?->name,
            'subject_name' => $session?->assignment?->subject?->name,
            'session_date' => $session?->session_date?->toDateString(),
            'start_at' => $session?->start_at?->toIso8601String(),
            'end_at' => $session?->end_at?->toIso8601String(),
            'requested_status' => $attendanceRequest->requested_status->value,
            'requested_status_label' => $attendanceRequest->requested_status->label(),
            'reason' => $attendanceRequest->reason,
            'status' => $attendanceRequest->status->value,
            'status_label' => $attendanceRequest->status->label(),
            'reviewed_by' => $attendanceRequest->reviewed_by,
            'reviewer_name' => $attendanceRequest->reviewer?->name,
            'reviewed_at' => $attendanceRequest->reviewed_at?->toIso8601String(),
            'created_at' => $attendanceRequest->created_at?->toIso8601String(),
        ];
    }
}
