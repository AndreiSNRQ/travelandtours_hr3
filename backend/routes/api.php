<?php
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\EmployeeController;
use App\Http\Controllers\AttendanceController;
use App\Http\Controllers\LeaveController;
use App\Http\Controllers\ClaimsController;
use App\Http\Controllers\ScheduleEmployeeController;
use App\Http\Controllers\TimesheetController;
use App\Http\Controllers\TimesheetRequestController;
// use App\Http\Controllers\UnpublishScheduleController;
use App\Http\Controllers\ShiftController;
use App\Http\Controllers\EmployeeScheduleController;
use App\Http\Controllers\AttendanceCorrectionRequestController;
use App\Http\Controllers\LeaveTypeController;
use App\Http\Controllers\LeavePolicyController;
use App\Http\Controllers\ClaimTypeController;
use App\Http\Controllers\ClaimPolicyController;
use App\Http\Controllers\ClaimsRequestController;
use App\Http\Controllers\ReimbursementController;
use App\Http\Controllers\LeaveBalanceController;
use App\Http\Controllers\SyncController;
// use App\Http\Controllers\AuditTrailController;

//EMPLOYEE
Route::resource('employees', EmployeeController::class);
// Attendance
Route::get('/attendance', [AttendanceController::class, 'index']);
Route::post('/attendance', [AttendanceController::class, 'store']);
Route::put('/attendance/{attendance_id}', [AttendanceController::class, 'update']);
Route::get('/attendance/{attendance_id}', [AttendanceController::class, 'show']);
Route::get('/attendance/date/{date}', [AttendanceController::class, 'getAttendanceTotalByDate']);

// Route::delete('/attendance/{id}', [AttendanceController::class, 'destroy']);
// attendnce request
// Route::get('/attendance-correction-request', [AttendanceCorrectionRequestController::class, 'index']);



// TIMESHEET
Route::get('/timesheet', [TimesheetController::class, 'index']);
Route::get('/timesheet/attendance/{attendance_id}', [TimesheetController::class, 'attendanceToTimesheet']);
Route::put('/timesheet/{timesheet_id}', [TimesheetController::class, 'update']);
Route::post('/timesheet', [TimesheetController::class, 'store']);

// TIMESHEET REQUESTS
Route::get('/timesheet-request', [TimesheetRequestController::class, 'index']);
Route::post('/timesheet-request', [TimesheetRequestController::class, 'store']);
Route::get('/timesheet-request/{id}', [TimesheetRequestController::class, 'show']);
Route::put('/timesheet-request/{id}', [TimesheetRequestController::class, 'update']);
Route::delete('/timesheet-request/{id}', [TimesheetRequestController::class, 'destroy']);
Route::post('/timesheet-request/{id}/approve', [TimesheetRequestController::class, 'approve']);
Route::post('/timesheet-request/{id}/reject', [TimesheetRequestController::class, 'reject']);
Route::get('/timesheet-request-statistics', [TimesheetRequestController::class, 'statistics']);


// SHIFT AND SCHEDULE

// Shift API routes
Route::prefix('shift')->group(function () {
    Route::get('/', [ShiftController::class, 'index']);
    Route::post('/', [ShiftController::class, 'store']);
    Route::put('/{id}', [ShiftController::class, 'update']);
    Route::get('/{date}', [ShiftController::class, 'getByDate']);
    Route::get('/data_only', [ShiftController::class, 'shiftDataOnly']);
    Route::delete('/{id}', [ShiftController::class, 'destroy']);
});

// Scheduled Employee API routes
Route::prefix('schedule_employee')->group(function () {
    Route::post('/bulk', [ScheduleEmployeeController::class, 'storeBulk']);
    Route::post('/', [ScheduleEmployeeController::class, 'store']);
    Route::delete('/shift/{shift_id}', [ScheduleEmployeeController::class, 'deleteByShift']);
    Route::delete('/{employee_code}/{day}', [ScheduleEmployeeController::class, 'deleteEmployeeSchedule']);

    Route::get('/', [ScheduleEmployeeController::class, 'index']);
    
    // Route::get('/{id}', [ScheduleEmployeeController::class, 'getScheduleEmployee']);
    Route::get('/assigned_with_schedule/{shift_id}/{day}', [ScheduleEmployeeController::class, 'getAssignedEmployeesWithSchedule']);
    Route::get('/assigned_employee_today/{day}', [ScheduleEmployeeController::class, 'assignedEmployeeToday']);
    Route::get('/assigned_with_schedule_by_shift/{shift_id}', [ScheduleEmployeeController::class, 'getAssignedEmployeesSchedule']);
    Route::get('/assigned_by_shift/{shift_id}/{day}', [ScheduleEmployeeController::class, 'getAssignedByShiftIdAndDay']);
    Route::get('/unassigned/{shift_id}/{day}', [ScheduleEmployeeController::class, 'getUnassignedEmployees']);
    Route::get('/assigned_by_day', [ScheduleEmployeeController::class, 'getAllAssignedByDay']);
    Route::get('/assigned/{day}', [ScheduleEmployeeController::class, 'getAssignedExceptShift4ByDay']);
});

// LEAVE
Route::post('leave_request', [LeaveController::class, 'store']);
Route::get('/leave_request', [LeaveController::class, 'getRequests']);
Route::get('/leave_request/{id}/document', [LeaveController::class, 'downloadDocument']);
Route::put('/leave_request/{id}', [LeaveController::class, 'update']);
Route::patch('/leave_request/{id}', [LeaveController::class, 'update']);
Route::delete('/leave_request/{id}', [LeaveController::class, 'destroy']);
Route::get('/leave_policy', [LeavePolicyController::class, 'index']);
Route::post('/leave_policy', [LeavePolicyController::class, 'store']);
Route::put('/leave_policy/{id}', [LeavePolicyController::class, 'update']);
Route::delete('/leave_policy/{id}', [LeavePolicyController::class, 'destroy']);
Route::post('/leave_type', [LeaveTypeController::class, 'store']);
Route::get('/leave_type', [LeaveTypeController::class, 'index']);
Route::put('/leave_type/{id}', [LeaveTypeController::class, 'update']);
Route::delete('/leave_type/{id}', [LeaveTypeController::class, 'destroy']);

Route::post('/leave_request/{id}/approve', [LeaveController::class, 'approve']);
Route::post('/leave_request/{id}/reject', [LeaveController::class, 'reject']);


// Claims
Route::apiResource('claim_types', ClaimTypeController::class);
Route::apiResource('claims_policy', ClaimPolicyController::class);
Route::apiResource('claims_policies', ClaimPolicyController::class);
Route::get('/claims', [ClaimsController::class, 'index']);
Route::post('/claims', [ClaimsController::class, 'store']);
Route::apiResource('claims-requests', ClaimsRequestController::class);
Route::get('claims-requests/{id}/document', [ClaimsRequestController::class, 'downloadDocument']);
Route::get('/reimbursements', [ReimbursementController::class, 'index']);
Route::get('/reimbursements/emp/{employee_id}', [ReimbursementController::class, 'reimbursementsByEmployeeId']);
Route::get('/reimbursements/request/{id}', [ReimbursementController::class, 'show']);
Route::put('/reimbursements/{id}', [ReimbursementController::class, 'update']);

// Leave Balance API
Route::get('/leave_balances', [LeaveBalanceController::class, 'index']);
Route::get('/leave_balances/{employee_code}', [LeaveBalanceController::class, 'show']);


// Monthly Attendance Summary
Route::get('/attendance/monthly-summary', [AttendanceController::class, 'getMonthlyAttendanceSummary']);


// ### Sync ###//
Route::post('sync/employees', [SyncController::class, 'syncEmployeesFromHR4']);
Route::get('sync/status', [SyncController::class, 'getSyncStatus']);
// Sync Status Route
Route::get('/sync/status', [SyncController::class, 'getSyncStatus']);

// ### Audit Trail ###//
// Route::prefix('audit-trail')->group(function () {
//     Route::get('/', [AuditTrailController::class, 'index']);
//     Route::get('/statistics', [AuditTrailController::class, 'statistics']);
//     Route::get('/by-model/{model}', [AuditTrailController::class, 'byModel']);
//     Route::get('/by-user/{userCode}', [AuditTrailController::class, 'byUser']);
//     Route::get('/{id}', [AuditTrailController::class, 'show']);
// });