<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\EducationLevel;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

/**
 * Jenjang dikelola dari dialog di halaman Kelas.
 */
class EducationLevelController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        EducationLevel::query()->create($this->validated($request));

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Jenjang ditambahkan.']);

        return back();
    }

    public function update(Request $request, EducationLevel $educationLevel): RedirectResponse
    {
        $educationLevel->update($this->validated($request, $educationLevel));

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Jenjang disimpan.']);

        return back();
    }

    public function destroy(EducationLevel $educationLevel): RedirectResponse
    {
        if ($educationLevel->classes()->exists() || $educationLevel->studentProfiles()->exists()) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => "Jenjang {$educationLevel->name} masih dipakai oleh kelas atau siswa.",
            ]);

            return back();
        }

        $educationLevel->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Jenjang dihapus.']);

        return back();
    }

    /**
     * @return array<string, mixed>
     */
    private function validated(Request $request, ?EducationLevel $ignore = null): array
    {
        return $request->validate([
            'name' => [
                'required',
                'string',
                'max:100',
                Rule::unique('education_levels', 'name')->ignore($ignore?->getKey()),
            ],
        ]);
    }
}
