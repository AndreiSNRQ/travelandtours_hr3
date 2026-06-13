<?php

namespace App\Http\Controllers;

use App\Models\Timesheet;
use App\Models\Attendance;
use Illuminate\Http\Request;

class TimesheetController extends Controller
{
    public function index(Request $request)
    {
        $employee_code = $request->query('employee_code');
        $start_date = $request->query('start_date');
        $end_date = $request->query('end_date');
        
        $query = Timesheet::with(['employee', 'attendance']);
        
        if ($employee_code) {
            $query->where('employee_code', $employee_code);
        }
        
        if ($start_date) {
            $query->where('date', '>=', $start_date);
        }
        
        if ($end_date) {
            $query->where('date', '<=', $end_date);
        }
        
        $records = $query->get();

        $mapped = $records->map(function ($timesheets) {
            // Get the day of week from the timesheet date
            $dayOfWeek = null;
            if ($timesheets->date) {
                $dayOfWeek = strtolower(date('l', strtotime($timesheets->date)));
            }
            // Find schedule assignment for this employee and day
            $schedule = null;
            if ($dayOfWeek) {
                $schedule = \App\Models\ScheduleEmployee::where('employee_code', $timesheets->employee_code)
                    ->where('day', $dayOfWeek)
                    ->with('shift')
                    ->first();
            }
            $time_start = $schedule && $schedule->shift ? date('H:i', strtotime($schedule->shift->time_start)) : null;
            $time_end = $schedule && $schedule->shift ? date('H:i', strtotime($schedule->shift->time_end)) : null;
            return [
                'timesheet_id' => $timesheets->timesheet_id,
                'attendance_id' => $timesheets->attendance_id,
                'employee_code' => $timesheets->employee_code,
                'name' => ($timesheets->employee && $timesheets->employee->first_name && $timesheets->employee->last_name)
                ? ($timesheets->employee->first_name . ' ' . $timesheets->employee->last_name)
                : 'Unknown',
                'department' => ($timesheets->employee && $timesheets->employee->department_name)
                ? $timesheets->employee->department_name
                : 'N/A',
                'date' => $timesheets->date ? date('Y-m-d', strtotime($timesheets->date)) : ($timesheets->created_at?->toDateString() ?? 'N/A'),
                'clock_in' => $timesheets->clock_in ? date('H:i', strtotime($timesheets->clock_in)) : null,
                'clock_out' => $timesheets->clock_out ? date('H:i', strtotime($timesheets->clock_out)) : null,
                'total' => $timesheets->total_hours ? $timesheets->total_hours : '0',
                'over_time' => $timesheets->over_time,
                'total_late' => $timesheets->total_late ?? '0',
                'schedule_time' => ($time_start && $time_end) ? "$time_start - $time_end" : '-',
            ];
        });

        return response()->json($mapped);
    }

    public function attendanceToTimesheet($attendance_id)
    {
        $attendance = Attendance::findOrFail($attendance_id);
        if ($attendance->clock_in && $attendance->clock_out) {
            if (!Timesheet::where('attendance_id', $attendance_id)->exists()) {
                $timesheets = Timesheet::create([
                    'attendance_id' => $attendance->attendance_id,
                    'employee_code' => $attendance->employee_code,
                    'date' => $attendance->date ?? null,
                    'clock_in' => $attendance->clock_in,
                    'clock_out' => $attendance->clock_out,
                    'total_hours' => $attendance->total_hours,
                    'over_time' => $attendance->over_time,
                    'total_late' => $attendance->total_late ?? 0,
                    'status' => $attendance->status ?? 'approved',
                    'remarks' => $attendance->remarks ?? null,
                ]);
                return response()->json($timesheets, 201);
            }
        }
        return response()->json(['message' => 'Attendance fields incomplete or timesheet already exists.'], 400);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'attendance_id' => 'required|exists:attendances,attendance_id',
            'employee_code' => 'required|exists:employees,employee_code',
            'date' => 'date',
            'clock_in' => 'required',
            'clock_out' => 'required',
            'total_hours' => 'required|numeric',
            'over_time' => 'required|numeric',
            'total_late' => 'required|numeric',
            'status' => 'required',
            'remarks' => 'nullable|string',
        ]);
        $timesheets = Timesheet::create($validated);
        return response()->json($timesheets, 201);
    }

    public function update(Request $request, $timesheet_id)
    {
        $timesheets = Timesheet::findOrFail($timesheet_id);
        $timesheets->update($request->only([
            'clock_in', 'clock_out', 'total_hours', 'over_time', 'total_late', 'updated_at', 'remarks'
        ]));
        return response()->json($timesheets);
    }

}