<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\LeaveBalance;
use App\Models\Employee;

class LeaveBalanceController extends Controller
{
    // Fetch all leave balances, aggregated by employee and leave type
    public function index(Request $request)
    {
        $employee_code = $request->query('employee_code');
        
        // Get all leave balances with leave request information
        $query = LeaveBalance::with(['employee:employee_code,first_name,last_name,department_name', 'leave:leave_id,employee_code,leave_type']);
        
        if ($employee_code) {
            $query->where('employee_code', $employee_code);
        }
        
        $leaveBalances = $query->get();
        
        // Group by employee_code and leave_type, summing up the used days
        $aggregated = [];
        
        foreach ($leaveBalances as $balance) {
            $empCode = $balance->employee_code;
            $leaveType = $balance->leave && $balance->leave->leave_type ? $balance->leave->leave_type : 'Unknown';
            
            $key = $empCode . '_' . $leaveType;
            
            if (!isset($aggregated[$key])) {
                $aggregated[$key] = [
                    'employee_code' => $empCode,
                    'leave_type' => $leaveType,
                    'used' => 0,
                    'employee' => [
                        'name' => $balance->employee ? $balance->employee->first_name . ' ' . $balance->employee->last_name : 'N/A',
                        'department' => $balance->employee ? $balance->employee->department_name : 'N/A',
                    ],
                ];
            }
            
            $aggregated[$key]['used'] += $balance->used;
        }
        
        return response()->json(array_values($aggregated));
    }

    // Fetch leave balance for a specific employee
    public function show($employee_code)
    {
        $leaveBalances = LeaveBalance::where('employee_code', $employee_code)->get();
        return response()->json($leaveBalances);
    }
}