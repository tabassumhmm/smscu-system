<?php

use App\Http\Controllers\Api\Admin\AdmissionController as AdminAdmissionController;
use App\Http\Controllers\Api\Admin\AssignmentController as AdminAssignmentController;
use App\Http\Controllers\Api\Admin\ClassController as AdminClassController;
use App\Http\Controllers\Api\Admin\DashboardController as AdminDashboardController;
use App\Http\Controllers\Api\Admin\EnrollmentController as AdminEnrollmentController;
use App\Http\Controllers\Api\Admin\NoticeController as AdminNoticeController;
use App\Http\Controllers\Api\Admin\OptionsController as AdminOptionsController;
use App\Http\Controllers\Api\Admin\SectionController as AdminSectionController;
use App\Http\Controllers\Api\Admin\StudentController as AdminStudentController;
use App\Http\Controllers\Api\Admin\SubjectController as AdminSubjectController;
use App\Http\Controllers\Api\Admin\TeacherController as AdminTeacherController;
use App\Http\Controllers\Api\AdmissionController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\PaymentCallbackController;
use App\Http\Controllers\Api\Student\AttendanceController;
use App\Http\Controllers\Api\Student\FeeController;
use App\Http\Controllers\Api\Student\NoticeController;
use App\Http\Controllers\Api\Student\OnlinePaymentController;
use App\Http\Controllers\Api\Student\PasswordController;
use App\Http\Controllers\Api\Student\PhotoController;
use App\Http\Controllers\Api\Student\ProfileController;
use App\Http\Controllers\Api\Student\ResultController;
use App\Http\Controllers\Api\Student\RoutineController;
use App\Http\Controllers\Api\Teacher\AttendanceController as TeacherAttendanceController;
use App\Http\Controllers\Api\Teacher\ClassController as TeacherClassController;
use App\Http\Controllers\Api\Teacher\DashboardController as TeacherDashboardController;
use App\Http\Controllers\Api\Teacher\NoticeController as TeacherNoticeController;
use App\Http\Controllers\Api\Teacher\ProfileController as TeacherProfileController;
use App\Http\Controllers\Api\Teacher\RoutineController as TeacherRoutineController;
use App\Http\Controllers\Api\Teacher\StudentController as TeacherStudentController;
use App\Http\Controllers\Api\SchoolInfoController;
use App\Http\Controllers\Api\System\AcademicSessionController as SystemSessionController;
use App\Http\Controllers\Api\System\ActivityLogController as SystemActivityLogController;
use App\Http\Controllers\Api\System\DashboardController as SystemDashboardController;
use App\Http\Controllers\Api\System\SchoolSettingController as SystemSchoolSettingController;
use App\Http\Controllers\Api\System\UserController as SystemUserController;
use Illuminate\Support\Facades\Route;

Route::prefix('auth')->group(function () {
    // At most 10 login attempts per minute
    Route::post('login', [AuthController::class, 'login'])->middleware('throttle:10,1');

    Route::middleware('auth:sanctum')->group(function () {
        Route::get('me', [AuthController::class, 'me']);
        Route::post('logout', [AuthController::class, 'logout']);
    });
});

// ---------- Public website: admission form and admit card (no login) ----------
// Rate-limited per visitor, so the form cannot be flooded and IDs cannot be guessed quickly
Route::post('admissions', [AdmissionController::class, 'store'])->middleware('throttle:5,1');
Route::post('admissions/lookup', [AdmissionController::class, 'lookup'])->middleware('throttle:10,1');

// ---------- Public: school name, logo and contact details (for the website and portals) ----------
Route::get('school-info', [SchoolInfoController::class, 'show'])->middleware('throttle:60,1');

// ---------- Student APIs: valid token AND the student role ----------
Route::middleware(['auth:sanctum', 'role:student'])->prefix('student')->group(function () {
    Route::get('profile', [ProfileController::class, 'show']);
    Route::patch('profile', [ProfileController::class, 'update']);

    // File uploads must use POST (PHP does not read uploads sent with PUT or PATCH)
    Route::post('profile/photo', [PhotoController::class, 'update'])->middleware('throttle:10,1');

    // At most 5 attempts per minute, so the current password cannot be guessed
    Route::put('password', [PasswordController::class, 'update'])->middleware('throttle:5,1');

    Route::get('attendance', [AttendanceController::class, 'index']);
    Route::get('results', [ResultController::class, 'index']);

    Route::get('routine/class', [RoutineController::class, 'classRoutine']);
    Route::get('routine/exam', [RoutineController::class, 'examRoutine']);

    Route::get('notices', [NoticeController::class, 'index']);
    Route::get('notices/{id}/attachment', [NoticeController::class, 'attachment'])->whereNumber('id');

    Route::get('fees', [FeeController::class, 'index']);

    // Online payments belong to the authenticated student and their fees.
    Route::post('fees/{id}/online-payment', [OnlinePaymentController::class, 'initiate'])
        ->whereNumber('id')->middleware('throttle:10,1');
    Route::get('online-payments/{tranId}', [OnlinePaymentController::class, 'show'])
        ->where('tranId', '[A-Za-z0-9]{6,30}');
    Route::post('online-payments/{tranId}/refresh', [OnlinePaymentController::class, 'refresh'])
        ->where('tranId', '[A-Za-z0-9]{6,30}')->middleware('throttle:10,1');
});

// ---------- Teacher APIs: valid token AND the teacher role ----------
Route::middleware(['auth:sanctum', 'role:teacher'])->prefix('teacher')->group(function () {
    Route::get('dashboard', [TeacherDashboardController::class, 'index']);

    Route::get('profile', [TeacherProfileController::class, 'show']);
    Route::patch('profile', [TeacherProfileController::class, 'update']);

    Route::get('classes', [TeacherClassController::class, 'index']);

    Route::get('students', [TeacherStudentController::class, 'index']);
    Route::get('students/{code}', [TeacherStudentController::class, 'show']);

    Route::get('attendance/options', [TeacherAttendanceController::class, 'options']);
    Route::get('attendance/history', [TeacherAttendanceController::class, 'history']);
    Route::get('attendance', [TeacherAttendanceController::class, 'show']);
    Route::put('attendance', [TeacherAttendanceController::class, 'store'])->middleware('throttle:30,1');

    Route::get('routine', [TeacherRoutineController::class, 'index']);

    // The same password code serves every role: it only ever uses the logged-in user.
    // At most 5 attempts per minute, so the current password cannot be guessed.
    Route::put('password', [PasswordController::class, 'update'])->middleware('throttle:5,1');

    Route::get('notices', [TeacherNoticeController::class, 'index']);
    Route::get('notices/{id}/attachment', [TeacherNoticeController::class, 'attachment'])->whereNumber('id');
});

// ---------- Admin APIs: valid token AND an admin role ----------
Route::middleware(['auth:sanctum', 'role:school_admin,super_admin'])->prefix('admin')->group(function () {
    Route::get('dashboard', [AdminDashboardController::class, 'index']);

    // Reference data for the forms and filters
    Route::get('options', [AdminOptionsController::class, 'index']);

    // Student management
    Route::get('students', [AdminStudentController::class, 'index']);
    Route::post('students', [AdminStudentController::class, 'store'])->middleware('throttle:30,1');
    Route::get('students/{code}', [AdminStudentController::class, 'show']);
    Route::put('students/{code}', [AdminStudentController::class, 'update']);
    Route::post('students/{code}/photo', [AdminStudentController::class, 'photo'])->middleware('throttle:20,1');
    Route::patch('students/{code}/status', [AdminStudentController::class, 'status']);
    Route::post('students/{code}/reset-password', [AdminStudentController::class, 'resetPassword'])->middleware('throttle:20,1');

    // Teacher management
    Route::get('teachers', [AdminTeacherController::class, 'index']);
    Route::post('teachers', [AdminTeacherController::class, 'store'])->middleware('throttle:30,1');
    Route::get('teachers/{code}', [AdminTeacherController::class, 'show']);
    Route::put('teachers/{code}', [AdminTeacherController::class, 'update']);
    Route::post('teachers/{code}/photo', [AdminTeacherController::class, 'photo'])->middleware('throttle:20,1');
    Route::patch('teachers/{code}/status', [AdminTeacherController::class, 'status']);
    Route::post('teachers/{code}/reset-password', [AdminTeacherController::class, 'resetPassword'])->middleware('throttle:20,1');

    // Teacher assignments
    Route::get('assignments', [AdminAssignmentController::class, 'index']);
    Route::post('assignments', [AdminAssignmentController::class, 'store'])->middleware('throttle:60,1');
    Route::put('assignments/{id}', [AdminAssignmentController::class, 'update'])->whereNumber('id');
    Route::delete('assignments/{id}', [AdminAssignmentController::class, 'destroy'])->whereNumber('id');

    // Classes, sections and subjects (create and edit only: nothing is ever deleted)
    Route::get('classes', [AdminClassController::class, 'index']);
    Route::post('classes', [AdminClassController::class, 'store'])->middleware('throttle:60,1');
    Route::put('classes/{id}', [AdminClassController::class, 'update'])->whereNumber('id');

    Route::get('sections', [AdminSectionController::class, 'index']);
    Route::post('sections', [AdminSectionController::class, 'store'])->middleware('throttle:60,1');
    Route::put('sections/{id}', [AdminSectionController::class, 'update'])->whereNumber('id');

    Route::post('subjects', [AdminSubjectController::class, 'store'])->middleware('throttle:60,1');
    Route::put('subjects/{id}', [AdminSubjectController::class, 'update'])->whereNumber('id');

    // Student enrollments, with history (the route order matters: the fixed path comes first)
    Route::get('enrollments', [AdminEnrollmentController::class, 'index']);
    Route::get('enrollments/available-students', [AdminEnrollmentController::class, 'availableStudents']);
    Route::post('enrollments', [AdminEnrollmentController::class, 'store'])->middleware('throttle:60,1');
    Route::get('enrollments/{id}', [AdminEnrollmentController::class, 'show'])->whereNumber('id');
    Route::put('enrollments/{id}', [AdminEnrollmentController::class, 'update'])->whereNumber('id');

    // School notices
    Route::get('notices', [AdminNoticeController::class, 'index']);
    Route::post('notices', [AdminNoticeController::class, 'store'])->middleware('throttle:60,1');
    Route::get('notices/{id}', [AdminNoticeController::class, 'show'])->whereNumber('id');
    Route::put('notices/{id}', [AdminNoticeController::class, 'update'])->whereNumber('id');
    Route::patch('notices/{id}/status', [AdminNoticeController::class, 'status'])->whereNumber('id');
    Route::delete('notices/{id}', [AdminNoticeController::class, 'destroy'])->whereNumber('id');

    // Admission applications from the website
    Route::get('admissions', [AdminAdmissionController::class, 'index']);
    Route::get('admissions/{id}', [AdminAdmissionController::class, 'show'])->whereNumber('id');
    Route::get('admissions/{id}/photo', [AdminAdmissionController::class, 'photo'])->whereNumber('id');
    Route::patch('admissions/{id}/status', [AdminAdmissionController::class, 'status'])->whereNumber('id');
    Route::delete('admissions/{id}', [AdminAdmissionController::class, 'destroy'])->whereNumber('id');

    Route::put('password', [PasswordController::class, 'update'])->middleware('throttle:5,1');
});

// ---------- System Administration: ONLY super_admin ----------
// School Admins get 403 here. Every rule is also checked inside the controllers.
Route::middleware(['auth:sanctum', 'role:super_admin'])->prefix('system')->group(function () {
    Route::get('dashboard', [SystemDashboardController::class, 'index']);

    // User & Role Management
    Route::get('users', [SystemUserController::class, 'index']);
    Route::post('users', [SystemUserController::class, 'store'])->middleware('throttle:30,1');
    Route::put('users/{id}', [SystemUserController::class, 'update'])->whereNumber('id');
    Route::patch('users/{id}/role', [SystemUserController::class, 'role'])->whereNumber('id')->middleware('throttle:10,1');
    Route::patch('users/{id}/status', [SystemUserController::class, 'status'])->whereNumber('id');
    Route::post('users/{id}/reset-password', [SystemUserController::class, 'resetPassword'])
        ->whereNumber('id')->middleware('throttle:10,1');

    // School Information
    Route::get('school', [SystemSchoolSettingController::class, 'show']);
    Route::put('school', [SystemSchoolSettingController::class, 'update']);
    Route::post('school/logo', [SystemSchoolSettingController::class, 'logo'])->middleware('throttle:10,1');
    Route::delete('school/logo', [SystemSchoolSettingController::class, 'removeLogo']);

    // Academic Sessions (no delete route: history is kept)
    Route::get('sessions', [SystemSessionController::class, 'index']);
    Route::post('sessions', [SystemSessionController::class, 'store'])->middleware('throttle:30,1');
    Route::put('sessions/{id}', [SystemSessionController::class, 'update'])->whereNumber('id');
    Route::patch('sessions/{id}/current', [SystemSessionController::class, 'setCurrent'])->whereNumber('id');

    // System Activity Logs (read-only: no edit or delete route exists)
    Route::get('activity-logs', [SystemActivityLogController::class, 'index']);
});

// ---------- Payment gateway callbacks: no login (the gateway has none), always validated ----------
Route::prefix('payments/sslcommerz')->middleware('throttle:300,1')->group(function () {
    Route::post('ipn', [PaymentCallbackController::class, 'ipn']);
    Route::match(['get', 'post'], 'success', [PaymentCallbackController::class, 'success']);
    Route::match(['get', 'post'], 'fail', [PaymentCallbackController::class, 'fail']);
    Route::match(['get', 'post'], 'cancel', [PaymentCallbackController::class, 'cancel']);
});
