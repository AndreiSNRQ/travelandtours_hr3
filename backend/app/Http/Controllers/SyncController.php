<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use App\Models\Employee;

class SyncController extends Controller
{
    /**
     * Sync HR3 employees table with HR4 database
     * - Adds new employees from HR4
     * - Updates existing employees
     * - Deletes employees that don't exist in HR4
     */
    public function syncEmployeesFromHR4()
    {
        try {
            // Fetch ALL employees from HR4 API (handle pagination)
            $allEmployees = [];
            $page = 1;
            $lastPage = 1;
            
            do {
                $response = Http::withHeaders([
                    'Cache-Control' => 'no-cache, no-store, must-revalidate',
                    'Pragma' => 'no-cache',
                    'Expires' => '0'
                ])->get('https://back.hr4armai.jampzdev.com/api/employees', [
                    'page' => $page,
                    '_t' => time() . rand(1000, 9999) // Cache buster
                ]);
                
                if (!$response->successful()) {
                    return response()->json([
                        'success' => false,
                        'message' => 'Failed to fetch employees from HR4',
                        'error' => $response->body()
                    ], 500);
                }

                $hr4Data = $response->json();
                $employees = $hr4Data['data'] ?? [];
                
                if (!empty($employees)) {
                    $allEmployees = array_merge($allEmployees, $employees);
                }
                
                // Get pagination info
                $lastPage = $hr4Data['last_page'] ?? 1;
                $page++;
                
            } while ($page <= $lastPage);

            if (empty($allEmployees)) {
                return response()->json([
                    'success' => false,
                    'message' => 'No employees found in HR4'
                ], 404);
            }

            $hr4EmployeeCodes = collect($allEmployees)->pluck('employee_code')->toArray();
            
            $stats = [
                'added' => 0,
                'updated' => 0,
                'deleted' => 0,
                'total_hr4' => count($allEmployees),
            ];

            DB::beginTransaction();

            try {
                // 1. Delete employees in HR3 that don't exist in HR4
                $deletedCount = Employee::whereNotIn('employee_code', $hr4EmployeeCodes)->delete();
                $stats['deleted'] = $deletedCount;

                // 2. Sync each employee from HR4
                foreach ($allEmployees as $hr4Employee) {
                    // Generate unique email to avoid conflicts
                    $email = $hr4Employee['email'] ?? null;
                    if (!$email) {
                        $email = "emp{$hr4Employee['employee_code']}@hr4sync.local";
                    }

                    $employeeData = [
                        'uuid' => $hr4Employee['uuid'] ?? \Illuminate\Support\Str::uuid(),
                        'employee_code' => $hr4Employee['employee_code'],
                        'first_name' => $hr4Employee['first_name'],
                        'last_name' => $hr4Employee['last_name'] ?? '',
                        'middle_name' => $hr4Employee['middle_name'] ?? null,
                        'email' => $email,
                        'phone' => $hr4Employee['phone'] ?? null,
                        'department_name' => $hr4Employee['department_name'] ?? null,
                        'job_title_ref' => $hr4Employee['job_title_ref'] ?? null,
                        'date_of_birth' => $hr4Employee['date_of_birth'] ?? null,
                        'hire_date' => $hr4Employee['hire_date'] ?? null,
                        'gender' => $hr4Employee['gender'] ?? null,
                        'status' => $hr4Employee['status'] ?? 'Active',
                    ];

                    // Check if employee exists in HR3
                    $existingEmployee = Employee::where('employee_code', $hr4Employee['employee_code'])->first();

                    if ($existingEmployee) {
                        // Update existing employee (skip email to avoid unique constraint issues)
                        $updateData = $employeeData;
                        unset($updateData['uuid']); // Don't update UUID
                        
                        // Only update email if it's different and not in use by another employee
                        if ($existingEmployee->email !== $email) {
                            $emailInUse = Employee::where('email', $email)
                                ->where('employee_code', '!=', $hr4Employee['employee_code'])
                                ->exists();
                            if ($emailInUse) {
                                unset($updateData['email']); // Skip email update if conflict
                            }
                        }
                        
                        $existingEmployee->update($updateData);
                        $stats['updated']++;
                    } else {
                        // Create new employee
                        Employee::create($employeeData);
                        $stats['added']++;
                    }
                }

                DB::commit();

                Log::info('HR4 Employee Sync Completed', $stats);

                return response()->json([
                    'success' => true,
                    'message' => 'Employees synced successfully',
                    'stats' => $stats
                ], 200);

            } catch (\Exception $e) {
                DB::rollBack();
                throw $e;
            }

        } catch (\Exception $e) {
            Log::error('HR4 Employee Sync Failed', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to sync employees',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get sync status - compare HR3 vs HR4
     */
    public function getSyncStatus()
    {
        try {
            $hr3Count = Employee::count();
            
            // Fetch total count from HR4 (handle pagination)
            $allEmployees = [];
            $page = 1;
            $lastPage = 1;
            
            do {
                $response = Http::withHeaders([
                    'Cache-Control' => 'no-cache, no-store, must-revalidate',
                    'Pragma' => 'no-cache',
                    'Expires' => '0'
                ])->get('https://back.hr4armai.jampzdev.com/api/employees', [
                    'page' => $page,
                    '_t' => time() . rand(1000, 9999) // Cache buster
                ]);
                
                if (!$response->successful()) {
                    break;
                }
                
                $hr4Data = $response->json();
                $employees = $hr4Data['data'] ?? [];
                
                if (!empty($employees)) {
                    $allEmployees = array_merge($allEmployees, $employees);
                }
                
                // Get pagination info
                $lastPage = $hr4Data['last_page'] ?? 1;
                $page++;
                
            } while ($page <= $lastPage);
            
            $hr4Count = count($allEmployees);

            return response()->json([
                'success' => true,
                'hr3_employee_count' => $hr3Count,
                'hr4_employee_count' => $hr4Count,
                'in_sync' => $hr3Count === $hr4Count,
                'difference' => abs($hr3Count - $hr4Count)
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to get sync status',
                'error' => $e->getMessage()
            ], 500);
        }
    }
}
