<?php

use App\Http\Controllers\Admin\ClassStudentController;
use App\Http\Controllers\Admin\EducationLevelController;
use App\Http\Controllers\Admin\SchoolClassController;
use App\Http\Controllers\Admin\SchoolSettingController;
use App\Http\Controllers\Admin\SubjectController;
use App\Http\Controllers\Admin\TeacherAssignmentController;
use App\Http\Controllers\Admin\UserController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'verified', 'role:ADMIN'])
    ->prefix('admin')
    ->name('admin.')
    ->group(function () {
        Route::resource('subjects', SubjectController::class)->only(['index', 'store', 'update', 'destroy']);

        Route::resource('classes', SchoolClassController::class)
            ->parameters(['classes' => 'schoolClass'])
            ->only(['index', 'store', 'update', 'destroy']);
        Route::get('classes/{schoolClass}', [ClassStudentController::class, 'show'])->name('classes.show');
        Route::post('classes/{schoolClass}/students', [ClassStudentController::class, 'store'])->name('classes.students.store');
        Route::delete('classes/{schoolClass}/students/{classStudent}', [ClassStudentController::class, 'destroy'])->name('classes.students.destroy');

        Route::resource('education-levels', EducationLevelController::class)->only(['store', 'update', 'destroy']);

        Route::resource('assignments', TeacherAssignmentController::class)->only(['index', 'store', 'update']);
        Route::get('school', [SchoolSettingController::class, 'edit'])->name('school.edit');
        Route::put('school', [SchoolSettingController::class, 'update'])->name('school.update');

        Route::resource('users', UserController::class)->except(['show']);
        Route::put('users/{user}/password', [UserController::class, 'password'])->name('users.password');
    });
