<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use App\Models\ScheduleEmployee;
use App\Models\Employee;
use App\Models\Shift;
use Illuminate\Support\Facades\DB;

class ScheduleEmployeeController extends Controller
{


    /* ===================== INDEX ===================== */
    public function index(Request $request)
    {
        $day = $request->query('day');
        $query = ScheduleEmployee::query();

        if ($day !== null && $day !== "") {
            $query->where('day', strtolower(trim($day, '" ')));
        }

        $assignments = $query->get();

        return response()->json([
            'success' => true,
            'data' => $assignments->map(fn($a) => [
                'id' => $a->id,
                'shift_id' => $a->shift_id,
                'employee_code' => $a->employee_code,
                'day' => strtolower(trim($a->day, '" ')),
                'created_at' => $a->created_at,
                'updated_at' => $a->updated_at,
            ])
        ]);
    }

    /* ===================== STORE SINGLE ===================== */
public function store(Request $request)
{
    Log::info('ScheduleEmployee@store RAW', $request->all());

    $validDays = [
        'monday','tuesday','wednesday',
        'thursday','friday','saturday','sunday'
    ];

    // 🔥 FORCE CLEAN DAY (works even for "\"monday\"")
    $cleanDay = strtolower(
        trim(
            str_replace('"', '', $request->day)
        )
    );

    // 🔥 Overwrite request value
    $request->merge([
        'day' => $cleanDay
    ]);

    Log::info('CLEAN DAY', ['day' => $cleanDay]);

    // ✅ Validate AFTER cleaning
    $validated = $request->validate([
        'shift_id' => 'required|exists:shift,shift_id',
        'employee_code' => 'required|exists:employees,employee_code',
        'day' => 'required|in:' . implode(',', $validDays),
    ]);

    // 🚫 Prevent duplicates
    if (ScheduleEmployee::where($validated)->exists()) {
        return response()->json([
            'success' => false,
            'error' => 'Employee already assigned to this shift and day.'
        ], 409);
    }

    $assignment = ScheduleEmployee::create($validated);

    return response()->json([
        'success' => true,
        'data' => $assignment
    ], 201);
}


    /* ===================== STORE BULK ===================== */
    public function storeBulk(Request $request)
    {
        $data = $request->input('assignments', []);
        if (!is_array($data) || empty($data)) {
            return response()->json(['success'=>false, 'error'=>'No assignments provided.'], 422);
        }

        $validDays = ['monday','tuesday','wednesday','thursday','friday','saturday','sunday'];

        $bulk = [];
        foreach ($data as $item) {
            $day = strtolower(trim($item['day'] ?? '', '" '));
            if (!isset($item['shift_id'], $item['employee_code']) || !in_array($day, $validDays)) {
                continue; // skip invalid
            }

            if (!ScheduleEmployee::where([
                'shift_id' => $item['shift_id'],
                'employee_code' => $item['employee_code'],
                'day' => $day
            ])->exists()) {
                $bulk[] = [
                    'shift_id' => $item['shift_id'],
                    'employee_code' => $item['employee_code'],
                    'day' => $day,
                    'created_at' => now(),
                    'updated_at' => now()
                ];
            }
        }

        if (!empty($bulk)) {
            DB::table('schedule_employee')->insert($bulk);
        }

        return response()->json(['success'=>true, 'inserted'=>count($bulk)]);
    }

    /* ===================== HELPERS ===================== */
    private function hydrateAssignments($assignments)
    {
        if ($assignments->isEmpty()) return collect();

        $employees = Employee::whereIn('employee_code', $assignments->pluck('employee_code')->unique())->get()->keyBy('employee_code');
        $shifts = Shift::whereIn('shift_id', $assignments->pluck('shift_id')->unique())->get()->keyBy('shift_id');

        return $assignments->map(function($a) use ($employees, $shifts) {
            $emp = $employees->get($a->employee_code);
            $shift = $shifts->get($a->shift_id);
            return [
                'employee_code' => $a->employee_code,
                'name' => $emp ? "{$emp->first_name} {$emp->last_name}" : null,
                'day' => $this->cleanDay($a->day),
                'shift_name' => $shift->name ?? null,
                'time_start' => $shift ? date('H:i', strtotime($shift->time_start)) : null,
                'time_end' => $shift ? date('H:i', strtotime($shift->time_end)) : null,
            ];
        });
    }

    /* ===================== FETCHERS ===================== */
    public function getAssignedEmployeesWithSchedule($shift_id, $days)
    {
        $assignments = ScheduleEmployee::where([
            'shift_id'=>$shift_id,
            'day'=>strtolower(trim($days,'"'))
        ])->get();

        return response()->json([
            'success'=>true,
            'data'=>$this->hydrateAssignments($assignments)
        ]);
    }
    private function cleanDay($days)
    {
        return strtolower(trim($days, '"'));
    }


public function assignedEmployeeToday($day)
{
    // 🔥 CLEAN ROUTE PARAM
    $cleanDay = strtolower(trim(str_replace('"', '', $day)));

    $employees = ScheduleEmployee::where('day', $cleanDay)->with('shift')->get();

    return response()->json([
        'success' => true,
        'day' => $cleanDay,
        'employee' => $employees
    ]);
    
}

// Removed the setDayAttribute method as it is now in the ScheduleEmployee model.


    public function getUnassignedEmployees($shift_id, $day)
    {
        $day = $this->cleanDay($day); // removes " ' spaces + lowercase

        $assigned = ScheduleEmployee::where([
            'shift_id'=>$shift_id,
            'day'=>$day
        ])->pluck('employee_code');

        return response()->json([
            'success'=>true,
            'data'=>Employee::whereNotIn('employee_code',$assigned)->get()
        ]);
    }

    public function deleteByShift($shift_id)
    {
        return response()->json([
            'success'=>true,
            'deleted'=>ScheduleEmployee::where('shift_id',$shift_id)->delete()
        ]);
    }

    public function deleteEmployeeSchedule($employee_code, $day)
    {
        $day = $this->cleanDay($day);
        $deleted = ScheduleEmployee::where('employee_code', $employee_code)
                                    ->where('day', $day)
                                    ->delete();

        if ($deleted) {
            return response()->json(['success' => true, 'message' => 'Schedule deleted successfully.']);
        }

        return response()->json(['success' => false, 'message' => 'Schedule not found.'], 404);
    }
}