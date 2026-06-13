<?php

namespace App\Http\Controllers;

use App\Models\Attendance;
use Illuminate\Http\Request;
use Carbon\Carbon;

class EmployeesController extends Controller
{

    // Attendance clock in/out
    public function clock(Request $request)
    {
        $request->validate([
            'employee_code' => 'required',
            'type' => 'required|in:in,out',
            'location' => 'required|string',
        ]);

        $attendance = new Attendance();
        $attendance->employee_code = $request->employee_code;
        $attendance->type = $request->type;
        $attendance->location = $request->location;
        $attendance->timestamp = Carbon::now();
        $attendance->save();

        return response()->json([
            'message' => 'Clock ' . $request->type . ' recorded successfully',
            'attendance' => $attendance
        ], 201);
    }
// Attendance Records
    public function getAttendanceHistory(Request $request)
    {
        $id = $request->route('employee_code');
        if (!$id) {
            return response()->json(['error' => 'Employee ID is required'], 400);
        }
        $attendances = Attendance::where('employee_code', $id)
            ->orderBy('timestamp', 'desc')
            ->get();

        return response()->json($attendances);
    }

    public function getEmployeeDetails($employee_code)
    {
        // Only return attendance data - frontend gets employee details from HR4 directly
        $attendances = Attendance::where('employee_code', $employee_code)
            ->orderBy('created_at', 'desc')
            ->limit(5)
            ->get();

        return response()->json([
            'employee_code' => $employee_code,
            'attendances' => $attendances
        ]);
    }
}