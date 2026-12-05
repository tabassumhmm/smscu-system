<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\Student\AttendanceController;
use App\Http\Controllers\Api\Student\FeeController;
use App\Http\Controllers\Api\Student\NoticeController;
use App\Http\Controllers\Api\Student\ProfileController;
use App\Http\Controllers\Api\Student\ResultController;
use App\Http\Controllers\Api\Student\RoutineController;
use Illuminate\Support\Facades\Route;

Route::prefix('auth')->group(function () {
    // At most 10 login attempts per minute
    Route::post('login', [AuthController::class, 'login'])->middleware('throttle:10,1');

    Route::middleware('auth:sanctum')->group(function () {
        Route::get('me', [AuthController::class, 'me']);
        Route::post('logout', [AuthController::class, 'logout']);
    });
});

// Everything under /api/student requires a valid token AND the student role.
Route::middleware(['auth:sanctum', 'role:student'])->prefix('student')->group(function () {
    Route::get('profile', [ProfileController::class, 'show']);
    Route::patch('profile', [ProfileController::class, 'update']);

    Route::get('attendance', [AttendanceController::class, 'index']);
    Route::get('results', [ResultController::class, 'index']);

    Route::get('routine/class', [RoutineController::class, 'classRoutine']);
    Route::get('routine/exam', [RoutineController::class, 'examRoutine']);

    Route::get('notices', [NoticeController::class, 'index']);
    Route::get('notices/{id}/attachment', [NoticeController::class, 'attachment'])->whereNumber('id');

    Route::get('fees', [FeeController::class, 'index']);
});