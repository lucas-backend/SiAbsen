<?php

use App\Http\Controllers\AcademicSearchController;
use App\Http\Controllers\AttendanceAssignmentController;
use App\Http\Controllers\AttendanceReportController;
use App\Http\Controllers\AttendanceRequestController;
use App\Http\Controllers\AttendanceScanController;
use App\Http\Controllers\AttendanceSessionController;
use App\Http\Controllers\StudentAttendanceController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function (Request $request) {
    return $request->user()
        ? to_route('dashboard')
        : Inertia::render('auth/login', ['status' => $request->session()->get('status')]);
})->name('home');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::inertia('dashboard', 'dashboard')->name('dashboard');

    Route::middleware(['role:TEACHER,ADMIN'])->group(function () {
        Route::inertia('teacher/class', 'teacher/class-view')->name('teacher.class');

        Route::get('attendance/sessions', [AttendanceSessionController::class, 'index'])->name('attendance.sessions.index');
        Route::post('attendance/sessions', [AttendanceSessionController::class, 'store'])->name('attendance.sessions.store');
        Route::get('attendance/sessions/{attendanceSession}', [AttendanceSessionController::class, 'show'])->name('attendance.sessions.show');
        Route::patch('attendance/sessions/{attendanceSession}/close', [AttendanceSessionController::class, 'close'])->name('attendance.sessions.close');
        Route::delete('attendance/sessions/{attendanceSession}', [AttendanceSessionController::class, 'destroy'])->name('attendance.sessions.destroy');
        Route::get('attendance/assignments', AttendanceAssignmentController::class)->name('attendance.assignments.index');

        Route::get('attendance/requests', [AttendanceRequestController::class, 'index'])->name('attendance.requests.index');
        Route::patch('attendance/requests/{attendanceRequest}', [AttendanceRequestController::class, 'review'])->name('attendance.requests.review');
        Route::inertia('attendance/requests/review', 'attendance/requests')->name('attendance.requests.review.page');

        Route::get('academic/search', AcademicSearchController::class)->name('academic.search');

        Route::get('reports', [AttendanceReportController::class, 'index'])->name('reports.index');
        Route::get('reports/search', [AttendanceReportController::class, 'search'])->name('reports.search');
        Route::get('reports/data', [AttendanceReportController::class, 'data'])->name('reports.data');
        Route::get('reports/export', [AttendanceReportController::class, 'export'])->name('reports.export');
    });

    Route::middleware(['role:STUDENT'])->group(function () {
        Route::inertia('student/scan', 'student/scanner')->name('student.scan');
        Route::inertia('student/permission', 'student/permission')->name('student.permission');
        Route::inertia('student/history', 'student/history')->name('student.history');

        Route::post('attendance/sessions/{attendanceSession}/scan', [AttendanceScanController::class, 'store'])->name('attendance.scan.store');
        Route::get('attendance/me', [StudentAttendanceController::class, 'index'])->name('attendance.me');
        Route::get('attendance/requests/me', [AttendanceRequestController::class, 'mine'])->name('attendance.requests.mine');
        Route::post('attendance/requests', [AttendanceRequestController::class, 'store'])->name('attendance.requests.store');
    });
});

require __DIR__.'/admin.php';
require __DIR__.'/settings.php';
