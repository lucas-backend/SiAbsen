<?php

namespace App\Http\Controllers\Admin;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\SchoolClass;
use App\Models\Subject;
use App\Models\TeacherAssignment;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Penugasan mengajar (guru, mata pelajaran, kelas). Tidak pernah dihapus,
 * hanya dinonaktifkan, karena sesi lama merujuk ke penugasan.
 */
class TeacherAssignmentController extends Controller
{
    public function index(Request $request): Response|RedirectResponse
    {
        $teacherId = (int) $request->query('teacher_id', 0);
        $classId = (int) $request->query('class_id', 0);

        $assignments = TeacherAssignment::query()
            ->with(['teacher', 'subject', 'schoolClass.educationLevel'])
            ->when($teacherId > 0, fn ($query) => $query->where('teacher_id', $teacherId))
            ->when($classId > 0, fn ($query) => $query->where('class_id', $classId))
            ->orderByDesc('is_active')
            ->orderBy('class_id')
            ->orderBy('id')
            ->paginate(20)
            ->withQueryString();

        $filters = [
            'teacher_id' => $teacherId > 0 ? (string) $teacherId : '',
            'class_id' => $classId > 0 ? (string) $classId : '',
        ];

        if ($assignments->isEmpty() && $assignments->currentPage() > 1) {
            return to_route('admin.assignments.index', [...$filters, 'page' => $assignments->lastPage()]);
        }

        return Inertia::render('admin/assignments', [
            'assignments' => $assignments->through(fn (TeacherAssignment $assignment): array => [
                'id' => (int) $assignment->getKey(),
                'teacher_name' => $assignment->teacher?->name,
                'subject_name' => $assignment->subject?->name,
                'class_name' => $assignment->schoolClass === null ? null : $this->classLabel($assignment->schoolClass),
                'is_active' => $assignment->is_active,
            ]),
            'filters' => $filters,
            'teachers' => User::query()
                ->where('role', UserRole::Teacher->value)
                ->orderBy('name')
                ->get(['id', 'name']),
            'subjects' => Subject::query()->orderBy('name')->get(['id', 'name']),
            'classes' => SchoolClass::query()
                ->with('educationLevel')
                ->orderBy('education_level_id')
                ->orderBy('name')
                ->get()
                ->map(fn (SchoolClass $class): array => [
                    'id' => (int) $class->getKey(),
                    'name' => $this->classLabel($class),
                ]),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'teacher_id' => ['required', 'integer', Rule::exists('users', 'id')->where('role', UserRole::Teacher->value)],
            'subject_id' => ['required', 'integer', 'exists:subjects,id'],
            'class_id' => ['required', 'integer', 'exists:classes,id'],
        ]);

        $this->ensureNotActive($data);

        TeacherAssignment::query()->create([...$data, 'is_active' => true]);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Penugasan ditambahkan.']);

        return back();
    }

    /**
     * Aktifkan atau nonaktifkan penugasan.
     */
    public function update(Request $request, TeacherAssignment $assignment): RedirectResponse
    {
        $active = (bool) $request->validate(['is_active' => ['required', 'boolean']])['is_active'];

        if ($active && ! $assignment->is_active && $this->isActive($assignment->only(['teacher_id', 'subject_id', 'class_id']))) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => 'Sudah ada penugasan aktif dengan guru, mata pelajaran, dan kelas yang sama.',
            ]);

            return back();
        }

        $assignment->update(['is_active' => $active]);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => $active ? 'Penugasan diaktifkan.' : 'Penugasan dinonaktifkan.',
        ]);

        return back();
    }

    /**
     * @param  array<string, mixed>  $combination
     */
    private function ensureNotActive(array $combination): void
    {
        if ($this->isActive($combination)) {
            throw ValidationException::withMessages([
                'class_id' => 'Guru ini sudah ditugaskan mengajar mata pelajaran tersebut di kelas itu.',
            ]);
        }
    }

    /**
     * @param  array<string, mixed>  $combination
     */
    private function isActive(array $combination): bool
    {
        return TeacherAssignment::query()
            ->active()
            ->where($combination)
            ->exists();
    }

    private function classLabel(SchoolClass $class): string
    {
        $level = $class->educationLevel?->name;

        return $level === null ? $class->name : "{$class->name} ({$level})";
    }
}
