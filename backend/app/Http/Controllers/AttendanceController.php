<?php

namespace App\Http\Controllers;

use App\Models\Attendance;
use Illuminate\Http\Request;
use App\Models\Timesheet;
use App\Models\ScheduleEmployee;

class AttendanceController extends Controller
{

    public function index(Request $request)
    {
        $employee_code = $request->query('employee_code');
        $query = Attendance::with('employee');
        if ($employee_code) {
            $query->where('employee_code', $employee_code);
        }
        $records = $query->get();

        $mapped = $records->map(function (Attendance $attendance) {
            // Determine the day of the week from the attendance date
            $date = $attendance->date ?? $attendance->created_at?->toDateString();
            $dayOfWeek = $date ? strtolower(date('l', strtotime($date))) : null;
            $schedule_time = '-';
            if ($attendance->employee_code && $dayOfWeek) {
                $schedule = ScheduleEmployee::where('employee_code', $attendance->employee_code)
                    ->where('day', $dayOfWeek)
                    ->with('shift')
                    ->first();
                if ($schedule && $schedule->shift) {
                    $start = $schedule->shift->time_start ? date('H:i', strtotime($schedule->shift->time_start)) : null;
                    $end = $schedule->shift->time_end ? date('H:i', strtotime($schedule->shift->time_end)) : null;
                    if ($start && $end) {
                        $schedule_time = "$start - $end";
                    }
                }
            }
            return [
                'attendance_id' => $attendance->attendance_id,
                'employee_code' => $attendance->employee_code,
                'name' => $attendance->employee ? $attendance->employee->first_name . ' ' . $attendance->employee->last_name : 'Unknown',
                'date' => $date ?? 'N/A',
                'clock_in' => $attendance->clock_in ? date('H:i', strtotime($attendance->clock_in)) : null,
                'clock_out' => $attendance->clock_out ? date('H:i', strtotime($attendance->clock_out)) : null,
                'total_hours' => $attendance->total_hours ?? '0',
                'over_time' => $attendance->over_time ?? '0',
                'total_late' => $attendance->total_late ?? '0',
                'status' => $attendance->status,
                'remarks' => $attendance->remarks ?? null,
                'schedule_time' => $schedule_time,
                'updated_at' => $attendance->updated_at ? date('Y-m-d H:i:s', strtotime($attendance->updated_at)) : null,
            ];
        });

        return response()->json($mapped);
    }

    // Calculate Time
    private function calculateHours($clock_in, $clock_out)
    {
        if (!$clock_in || !$clock_out) return 0;
        $start = strtotime($clock_in);
        $end = strtotime($clock_out);

        // Handle overnight shifts
        if ($end < $start) {
            $end += 24 * 3600;
        }

        $workDuration = ($end - $start) / 3600;
        $breakDuration = 1;
        return round($workDuration - $breakDuration, 0);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'employee_code' => 'required',
            'clock_in' => 'required',
            'clock_out' => 'nullable',
            'total_hours' => 'nullable|numeric',
            'over_time' => 'nullable|numeric',
            'total_late' => 'nullable|numeric',
            'date' => 'nullable|date',
            'status' => 'nullable|string',
            'remarks' => 'nullable|string',
        ]);

        $clock_in = $validated['clock_in'];
        $clock_out = $validated['clock_out'] ?? null;
        $employee_code = $validated['employee_code'];
        $date = $validated['date'] ?? now()->toDateString();

        // Calculate total hours worked
        $total_hours = $clock_out ? $this->calculateHours($clock_in, $clock_out) : 0;

        // Get the employee's schedule for the day
        $dayOfWeek = strtolower(date('l', strtotime($date)));
        $schedule = ScheduleEmployee::where('employee_code', $employee_code)
            ->where('day', $dayOfWeek)
            ->with('shift')
            ->first();

        $total_late = 0;
        $over_time = 0;
        $scheduled_hours = 8; // Default

        if ($schedule && $schedule->shift) {
            $schedule_start = $schedule->shift->time_start;
            $schedule_end = $schedule->shift->time_end;

            // Calculate scheduled hours
            if ($schedule_start && $schedule_end) {
                $scheduled_hours = $this->calculateHours($schedule_start, $schedule_end);
            }

            // Calculate late minutes
            if ($schedule_start && $clock_in) {
                $start_time = strtotime($schedule_start);
                $clock_in_time = strtotime($clock_in);
                $late_seconds = $clock_in_time - $start_time;
                
                if ($late_seconds > 0) { // Any time after scheduled start
                    $total_late = round($late_seconds / 60); // minutes
                }
            }

            // Calculate overtime (only if clocked out)
            if ($clock_out && $total_hours > $scheduled_hours) {
                $over_time = round($total_hours - $scheduled_hours, 2);
            }
        }

        // Update validated data with calculations
        $validated['total_hours'] = $total_hours;
        $validated['over_time'] = $over_time;
        $validated['total_late'] = $total_late;
        $validated['date'] = $date;

        $attendance = Attendance::create($validated);

        return response()->json($attendance, 201);
    }

    public function update(Request $request, $attendance_id)
    {
        $attendance = Attendance::findOrFail($attendance_id);
        
        // Prepare data for update
        $updateData = $request->only([
            'clock_in', 'clock_out', 'status', 'remarks'
        ]);

        // Recalculate if clock_in or clock_out is being updated
        if ($request->has('clock_in') || $request->has('clock_out')) {
            $clock_in = $request->input('clock_in', $attendance->clock_in);
            $clock_out = $request->input('clock_out', $attendance->clock_out);
            
            // Calculate total hours
            $total_hours = 0;
            if ($clock_in && $clock_out) {
                $total_hours = $this->calculateHours($clock_in, $clock_out);
            }

            // Get employee's schedule for the day
            $date = $attendance->date;
            $dayOfWeek = strtolower(date('l', strtotime($date)));
            
            $schedule = ScheduleEmployee::where('employee_code', $attendance->employee_code)
                ->where('day', $dayOfWeek)
                ->with('shift')
                ->first();

            $total_late = 0;
            $over_time = 0;
            $scheduled_hours = 8; // Default

            if ($schedule && $schedule->shift) {
                $schedule_start = $schedule->shift->time_start;
                $schedule_end = $schedule->shift->time_end;

                // Calculate scheduled hours
                if ($schedule_start && $schedule_end) {
                    $scheduled_hours = $this->calculateHours($schedule_start, $schedule_end);
                }

                // Calculate late minutes
                if ($schedule_start && $clock_in) {
                    $start_time = strtotime($schedule_start);
                    $clock_in_time = strtotime($clock_in);
                    $late_seconds = $clock_in_time - $start_time;
                    
                    if ($late_seconds > 0) { // Any time after scheduled start
                        $total_late = round($late_seconds / 60); // minutes
                    }
                }

                // Calculate overtime (only if clocked out)
                if ($clock_out && $total_hours > $scheduled_hours) {
                    $over_time = round($total_hours - $scheduled_hours, 2);
                }
            }

            // Add calculated values to update data
            $updateData['total_hours'] = $total_hours;
            $updateData['over_time'] = $over_time;
            $updateData['total_late'] = $total_late;
        }

        $attendance->update($updateData);
        
        // Automatically create a new entry if status is approved
        if ($attendance->status === 'approved') {
            // Remove auto-creation of next day's attendance entry
            // Only create timesheet entry after attendance is approved, omitting status
            if ($attendance->clock_in && $attendance->clock_out) {
                if (!Timesheet::where('attendance_id', $attendance->attendance_id)->exists()) {
                    Timesheet::create([
                        'attendance_id' => $attendance->attendance_id,
                        'employee_code' => $attendance->employee_code,
                        'date' => $attendance->date ?? null,
                        'clock_in' => $attendance->clock_in,
                        'clock_out' => $attendance->clock_out,
                        'total_hours' => $attendance->total_hours ?? 0,
                        'over_time' => $attendance->over_time ?? 0,
                        'total_late' => $attendance->total_late ?? 0,
                        'remarks' => $attendance->remarks ?? null,
                    ]);
                }
            }
        }
        return response()->json($attendance);
    }

    public function getMonthlyAttendanceSummary(Request $request)
    {
        $month = $request->query('month', now()->format('Y-m')); // Default to current month

        $summary = ScheduleEmployee::with(['employee', 'attendance'])
            ->whereHas('attendance', function ($query) use ($month) {
                $query->where('date', 'like', "$month%")
                      ->whereNotNull('clock_in')
                      ->whereNotNull('clock_out');
            })
            ->get()
            ->groupBy('employee_code')
            ->map(function ($records, $employeeCode) {
                $totalHours = $records->sum(function ($record) {
                    return $record->attendance->total_hours ?? 0;
                });

                return [
                    'employee_code' => $employeeCode,
                    'name' => $records->first()->employee->full_name ?? 'Unknown',
                    'total_hours' => $totalHours,
                ];
            });

        return response()->json($summary);
    }

}