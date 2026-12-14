<?php

namespace App\Http\Controllers\Admin;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\ClassStudent;
use App\Models\SchoolClass;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Penempatan siswa di sebuah kelas. Riwayat disimpan: siswa yang dipindahkan
 * atau dikeluarkan hanya dinonaktifkan, barisnya tidak dihapus.
 */
class ClassStudentController extends Controller
{
    private const CANDIDATE_LIMIT = 20;

    public function show(Request $request, SchoolClass $schoolClass): Response
    {
        $q = trim((string) $request->query('q', ''));

        $members = $schoolClass->classStudents()
            ->active()
            ->with('student.studentProfile')
            ->get()
            ->map(fn (ClassStudent $member): array => [
                'id' => (int) $member->getKey(),
                'student_id' => $member->student_id,
                'name' => $member->student->name,
                'student_number' => $member->student->studentProfile?->student_number,
                'academic_year' => $member->academic_year,
            ])
            ->sortBy('name', SORT_NATURAL | SORT_FLAG_CASE)
            ->values();

        $candidates = User::query()
            ->where('role', UserRole::Student->value)
            ->whereNotIn('id', $members->pluck('student_id'))
            ->when($q !== '', fn (Builder $query) => $query->where(fn (Builder $match) => $match
                ->whereLike('name', "%{$q}%")
                ->orWhereHas('studentProfile', fn ($profile) => $profile->whereLike('student_number', "%{$q}%"))))
            ->with(['studentProfile', 'classStudents' => fn ($query) => $query->where('is_active', true)->with('schoolClass')])
            ->orderBy('name')
            ->limit(self::CANDIDATE_LIMIT)
            ->get()
            ->map(fn (User $student): array => [
                'id' => (int) $student->getKey(),
                'name' => $student->name,
                'student_number' => $student->studentProfile?->student_number,
                'placements' => $student->classStudents
                    ->map(fn (ClassStudent $placement): array => [
                        'class_name' => $placement->schoolClass->name,
                        'academic_year' => $placement->academic_year,
                    ])
                    ->values(),
            ]);

        return Inertia::render('admin/classes/show', [
            'schoolClass' => [
                'id' => (int) $schoolClass->getKey(),
                'name' => $schoolClass->name,
                'education_level_name' => $schoolClass->educationLevel?->name,
            ],
            'members' => $members,
            'candidates' => $candidates,
            'filters' => ['q' => $q],
            'currentAcademicYear' => $this->currentAcademicYear(),
        ]);
    }

    public function store(Request $request, SchoolClass $schoolClass): RedirectResponse
    {
        $data = $request->validate([
            'student_ids' => ['required', 'array', 'min:1'],
            'student_ids.*' => [
                'integer',
                'distinct',
                Rule::exists('users', 'id')->where('role', UserRole::Student->value),
            ],
            'academic_year' => ['required', 'string', function (string $attribute, mixed $value, \Closure $fail): void {
                if (! preg_match('/^(\d{4})\/(\d{4})$/', (string) $value, $years) || (int) $years[2] !== (int) $years[1] + 1) {
                    $fail('Tahun ajaran harus berformat seperti 2026/2027.');
                }
            }],
            'move' => ['boolean'],
        ]);

        $year = (string) $data['academic_year'];
        $move = (bool) ($data['move'] ?? false);

        DB::transaction(function () use ($schoolClass, $data, $year, $move): void {
            foreach ($data['student_ids'] as $studentId) {
                $this->place($schoolClass, (int) $studentId, $year, $move);
            }
        });

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => count($data['student_ids'])." siswa ditempatkan di kelas {$schoolClass->name}.",
        ]);

        return back();
    }

    public function destroy(SchoolClass $schoolClass, ClassStudent $classStudent): RedirectResponse
    {
        abort_unless($classStudent->class_id === (int) $schoolClass->getKey(), 404);

        $classStudent->update(['is_active' => false]);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "{$classStudent->student->name} dikeluarkan dari kelas.",
        ]);

        return back();
    }

    private function place(SchoolClass $schoolClass, int $studentId, string $year, bool $move): void
    {
        // Baris lama tanpa tahun ajaran dianggap berlaku untuk tahun mana pun.
        $sameYear = ClassStudent::query()
            ->active()
            ->where('student_id', $studentId)
            ->where(fn (Builder $query) => $query->where('academic_year', $year)->orWhereNull('academic_year'))
            ->with(['schoolClass', 'student'])
            ->get();

        if ($sameYear->contains(fn (ClassStudent $row): bool => $row->class_id === (int) $schoolClass->getKey())) {
            return;
        }

        $elsewhere = $sameYear->first();

        if ($elsewhere !== null && ! $move) {
            throw ValidationException::withMessages([
                'student_ids' => "{$elsewhere->student->name} masih aktif di kelas {$elsewhere->schoolClass->name} pada tahun ajaran {$year}.",
            ]);
        }

        // Satu baris aktif per siswa di kelas ini, apa pun tahun ajarannya.
        ClassStudent::query()
            ->active()
            ->where('student_id', $studentId)
            ->where(fn (Builder $query) => $query
                ->whereIn('id', $sameYear->modelKeys())
                ->orWhere('class_id', $schoolClass->getKey()))
            ->update(['is_active' => false]);

        ClassStudent::query()->create([
            'class_id' => $schoolClass->getKey(),
            'student_id' => $studentId,
            'academic_year' => $year,
            'is_active' => true,
        ]);
    }

    /** Tahun ajaran berjalan; tahun ajaran baru dimulai bulan Juli. */
    private function currentAcademicYear(): string
    {
        $today = CarbonImmutable::now((string) config('attendance.timezone'));
        $start = $today->month >= 7 ? $today->year : $today->year - 1;

        return $start.'/'.($start + 1);
    }
}
