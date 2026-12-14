<?php

namespace App\Http\Requests\Admin;

use App\Models\SchoolClass;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SchoolClassRequest extends FormRequest
{
    /**
     * Otorisasi ditangani middleware `role:ADMIN` pada grup route.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $class = $this->route('schoolClass');

        return [
            'name' => [
                'required',
                'string',
                'max:100',
                // Nama kelas hanya harus unik di dalam satu jenjang.
                Rule::unique('classes', 'name')
                    ->where('education_level_id', (int) $this->input('education_level_id'))
                    ->ignore($class instanceof SchoolClass ? $class->getKey() : null),
            ],
            'education_level_id' => ['required', 'integer', 'exists:education_levels,id'],
            'latitude' => ['nullable', 'required_with:longitude', 'numeric', 'between:-90,90'],
            'longitude' => ['nullable', 'required_with:latitude', 'numeric', 'between:-180,180'],
            'radius_meters' => ['nullable', 'integer', 'min:1', 'max:100000'],
        ];
    }
}
