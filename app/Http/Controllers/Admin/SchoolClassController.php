<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\SchoolClassRequest;
use App\Models\EducationLevel;
use App\Models\SchoolClass;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SchoolClassController extends Controller
{
    public function index(Request $request): Response|RedirectResponse
    {
        $q = trim((string) $request->query('q', ''));
        $levelId = (int) $request->query('education_level_id', 0);

        $classes = SchoolClass::query()
            ->with('educationLevel')
            ->withCount(['classStudents as students_count' => fn ($query) => $query->where('is_active', true)])
            ->when($q !== '', fn ($query) => $query->whereLike('name', "%{$q}%"))
            ->when($levelId > 0, fn ($query) => $query->where('education_level_id', $levelId))
            ->orderBy('education_level_id')
            ->orderBy('name')
            ->paginate(20)
            ->withQueryString();

        $filters = ['q' => $q, 'education_level_id' => $levelId > 0 ? (string) $levelId : ''];

        if ($classes->isEmpty() && $classes->currentPage() > 1) {
            return to_route('admin.classes.index', [...$filters, 'page' => $classes->lastPage()]);
        }

        return Inertia::render('admin/classes/index', [
            'classes' => $classes->through(fn (SchoolClass $class): array => [
                'id' => (int) $class->getKey(),
                'name' => $class->name,
                'education_level_id' => $class->education_level_id,
                'education_level_name' => $class->educationLevel?->name,
                'latitude' => $class->latitude,
                'longitude' => $class->longitude,
                'radius_meters' => $class->radius_meters,
                'students_count' => (int) $class->getAttribute('students_count'),
            ]),
            'filters' => $filters,
            'educationLevels' => EducationLevel::query()->orderBy('name')->get(['id', 'name']),
            'defaultRadius' => (int) config('attendance.default_radius_meters', 50),
        ]);
    }

    public function store(SchoolClassRequest $request): RedirectResponse
    {
        SchoolClass::query()->create($request->validated());

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Kelas ditambahkan.']);

        return back();
    }

    public function update(SchoolClassRequest $request, SchoolClass $schoolClass): RedirectResponse
    {
        $schoolClass->update($request->validated());

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Kelas disimpan.']);

        return back();
    }

    public function destroy(SchoolClass $schoolClass): RedirectResponse
    {
        $usage = match (true) {
            $schoolClass->classStudents()->exists() => 'siswa',
            $schoolClass->teacherAssignments()->exists() => 'penugasan guru',
            $schoolClass->attendanceSessions()->exists() => 'sesi absensi',
            default => null,
        };

        if ($usage !== null) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => "Kelas {$schoolClass->name} tidak bisa dihapus karena masih punya {$usage}.",
            ]);

            return back();
        }

        $schoolClass->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Kelas dihapus.']);

        return back();
    }
}
