<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\SchoolSetting;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Lokasi sekolah: titik pusat geofence untuk kelas tanpa lokasi sendiri.
 */
class SchoolSettingController extends Controller
{
    public function edit(): Response
    {
        return Inertia::render('admin/school', [
            'school' => SchoolSetting::query()->first()?->only(['name', 'latitude', 'longitude', 'radius_meters']),
            'defaultRadius' => (int) config('attendance.default_radius_meters', 50),
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'latitude' => ['required', 'numeric', 'between:-90,90'],
            'longitude' => ['required', 'numeric', 'between:-180,180'],
            'radius_meters' => ['required', 'integer', 'min:1', 'max:100000'],
        ]);

        // Hanya ada satu baris pengaturan: yang pertama.
        $school = SchoolSetting::query()->first() ?? new SchoolSetting;
        $school->fill($data)->save();

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Lokasi sekolah disimpan.']);

        return back();
    }
}
