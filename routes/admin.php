<?php

use App\Http\Controllers\Admin\EducationLevelController;
use App\Http\Controllers\Admin\SchoolClassController;
use App\Http\Controllers\Admin\SubjectController;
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
        Route::resource('education-levels', EducationLevelController::class)->only(['store', 'update', 'destroy']);

        Route::resource('users', UserController::class)->except(['show']);
        Route::put('users/{user}/password', [UserController::class, 'password'])->name('users.password');
    });
