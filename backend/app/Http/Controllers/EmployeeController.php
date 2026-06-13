<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use Illuminate\Http\Request;

class EmployeeController extends Controller
{
    /**
     * Display a listing of employees (JSON for API).
     */
    public function index()
    {
        return response()->json(Employee::all());
    }


    /**
     * Store a newly created employee (API).
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'first_name' => 'required|string|max:100',
            'last_name' => 'nullable|string|max:100',
            'full_name' => 'nullable|string|max:200',
            'position' => 'nullable|string|max:50',
            'department_name' => 'nullable|string|max:50',
            'job_title_ref' => 'nullable|string|max:50',
            'email' => 'nullable|email|unique:employees,email',
            'phone' => 'nullable|string|max:20',
            'hire_date' => 'nullable|date',
            'status' => 'nullable|string|max:20',
            'gender' => 'nullable|string|max:10',
        ]);

        $employee = Employee::create($validated);

        return response()->json([
            'message' => 'Employee created successfully!',
            'employee' => $employee
        ], 201);
    }

    /**
     * Show a specific employee.
     */
    public function show(Employee $employee)
    {
        return response()->json($employee);
    }

    /**
     * Update the specified employee.
     */
    public function update(Request $request, Employee $employee)
    {
        $validated = $request->validate([
            'first_name' => 'required|string|max:100',
            'last_name' => 'nullable|string|max:100',
            'full_name' => 'nullable|string|max:200',
            'position' => 'nullable|string|max:50',
            'department_name' => 'nullable|string|max:50',
            'job_title_ref' => 'nullable|string|max:50',
            'email' => 'nullable|email|unique:employees,email,' . $employee->id,
            'phone' => 'nullable|string|max:20',
            'hire_date' => 'nullable|date',
            'status' => 'nullable|string|max:20',
            'gender' => 'nullable|string|max:10',
        ]);

        $employee->update($validated);

        return response()->json([
            'message' => 'Employee updated successfully!',
            'employee' => $employee
        ]);
    }

    /**
     * Remove the specified employee.
     */
    public function destroy(Employee $employee)
    {
        $employee->delete();

        return response()->json([
            'message' => 'Employee deleted successfully!'
        ]);
    }
    /**
     * Clock in or out an employee.
     */
    public function clock(Request $request)
    {
        $validated = $request->validate([
            'employee_code' => 'required|exists:employees,employee_code',
            'clock_type' => 'required|string|max:20',
            'clock_time' => 'required|date',
        ]);
    }
    /**
     * Get the attendance history of an employee.
     */
    public function getAttendanceHistory(Request $request)
    {
        $validated = $request->validate([
            'employee_code' => 'required|exists:employees,employee_code',
            'start_date' => 'required|date',
            'end_date' => 'required|date',
        ]);
    }
    /**
     * Get details of a specific employee.
     */
    public function getEmployeeDetails($id)
    {
        $employee = Employee::find($id);
        if (!$employee) {
            return response()->json(['message' => 'Employee not found'], 404);
        }
        return response()->json($employee);
    }
    /**
     * Update details of a specific employee.
     */
    public function updateEmployee(Request $request, $id)
    {
        $validated = $request->validate([
            'first_name' => 'required|string|max:100',
            'last_name' => 'nullable|string|max:100',
            'full_name' => 'nullable|string|max:200',
            'job_title_ref' => 'nullable|string|max:50',
            'department_name' => 'nullable|string|max:50',
            'email' => 'nullable|email|unique:employees,email,' . $id,
            'phone' => 'nullable|string|max:20',
            'hire_date' => 'nullable|date',
            'status' => 'nullable|string|max:20',
            'gender' => 'nullable|string|max:10',
        ]);
    }
    /**
     * Delete a specific employee.
     */
    public function deleteEmployee(Request $request)
    {
        $validated = $request->validate([
            'employee_code' => 'required|exists:employees,employee_code',
        ]);
    }
    /**
     * Request timesheet for an employee.
     */
    public function requestTimesheet(Request $request)
    {
        $validated = $request->validate([
            'employee_code' => 'required|exists:employees,employee_code',
            'timesheet_data' => 'required|json',
            'request_date' => 'required|date',
        ]);
    }
    /**
     * Request leave for an employee.
     */
    public function requestLeave(Request $request)
    {
        $validated = $request->validate([
            'id' => 'required|exists:employees,id',
            'leave_type' => 'required|string|max:20',
            'start_date' => 'required|date',
            'end_date' => 'required|date',
            'reason' => 'required|string',
        ]);
    }
    /**
     * Request claim for an employee.
     */
    public function requestClaim(Request $request)
    {
        $validated = $request->validate([
            'employee_code' => 'required|exists:employees,employee_code',
            'claim_type' => 'required|string|max:20',
            'amount' => 'required|numeric',
            'reason' => 'required|string',
        ]);
    }
    /**
     * Request swap schedule for an employee.
     */
    public function requestSwap(Request $request)
    {
        $validated = $request->validate([
            'employee_code' => 'required|exists:employees,employee_code',
            'swap_type' => 'required|string|max:20',
            'swap_data' => 'required|json',
            'request_date' => 'required|date',
        ]);
    }

}