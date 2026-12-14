<?php

use App\Http\Controllers\Admin\SubjectController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'verified', 'role:ADMIN'])
    ->prefix('admin')
    ->name('admin.')
    ->group(function () {
        Route::resource('subjects', SubjectController::class)->only(['index', 'store', 'update', 'destroy']);
    });
