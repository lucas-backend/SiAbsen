<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\SubjectRequest;
use App\Models\Subject;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SubjectController extends Controller
{
    public function index(Request $request): Response|RedirectResponse
    {
        $q = trim((string) $request->query('q', ''));

        $subjects = Subject::query()
            ->withCount('teacherAssignments')
            ->when($q !== '', fn ($query) => $query->whereLike('name', "%{$q}%"))
            ->orderBy('name')
            ->paginate(20)
            ->withQueryString();

        // Menghapus baris terakhir sebuah halaman tidak boleh berakhir di halaman kosong.
        if ($subjects->isEmpty() && $subjects->currentPage() > 1) {
            return to_route('admin.subjects.index', ['q' => $q, 'page' => $subjects->lastPage()]);
        }

        return Inertia::render('admin/subjects', [
            'subjects' => $subjects->through(fn (Subject $subject): array => [
                'id' => (int) $subject->getKey(),
                'name' => $subject->name,
                'assignments_count' => (int) $subject->getAttribute('teacher_assignments_count'),
            ]),
            'filters' => ['q' => $q],
        ]);
    }

    public function store(SubjectRequest $request): RedirectResponse
    {
        Subject::query()->create($request->validated());

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Mata pelajaran ditambahkan.']);

        return back();
    }

    public function update(SubjectRequest $request, Subject $subject): RedirectResponse
    {
        $subject->update($request->validated());

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Mata pelajaran disimpan.']);

        return back();
    }

    public function destroy(Subject $subject): RedirectResponse
    {
        $assignments = $subject->teacherAssignments()->count();

        if ($assignments > 0) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => "Mata pelajaran masih dipakai {$assignments} penugasan.",
            ]);

            return back();
        }

        $subject->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Mata pelajaran dihapus.']);

        return back();
    }
}
