<?php

namespace App\Http\Requests\Admin;

use App\Concerns\PasswordValidationRules;
use App\Concerns\ProfileValidationRules;
use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UserRequest extends FormRequest
{
    use PasswordValidationRules, ProfileValidationRules;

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
        $user = $this->editedUser();
        $userId = $user === null ? null : (int) $user->getKey();

        $rules = [
            ...$this->profileRules($userId),
            'phone' => ['nullable', 'string', 'max:30'],
            'birth_date' => ['nullable', 'date', 'before:today'],
        ];

        if ($user === null) {
            $rules['role'] = ['required', Rule::enum(UserRole::class)];
            $rules['password'] = $this->passwordRules();
        } else {
            // Peran tidak bisa diubah setelah akun dibuat.
            $rules['role'] = ['sometimes', Rule::in([$user->role->value])];
        }

        if ($this->isForStudent()) {
            $rules['student_number'] = [
                'required',
                'string',
                'max:50',
                Rule::unique('student_profiles', 'student_number')->ignore($userId, 'user_id'),
            ];
            $rules['education_level_id'] = ['required', 'integer', 'exists:education_levels,id'];
        }

        return $rules;
    }

    public function isForStudent(): bool
    {
        $user = $this->editedUser();

        return $user === null
            ? $this->input('role') === UserRole::Student->value
            : $user->isStudent();
    }

    private function editedUser(): ?User
    {
        $user = $this->route('user');

        return $user instanceof User ? $user : null;
    }
}
