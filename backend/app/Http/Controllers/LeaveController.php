<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\LeaveType;
use App\Models\LeavePolicy;
use App\Models\Leave;
// use App\Services\AuditTrailService;
use Illuminate\Support\Facades\Storage;
use App\Models\Employee;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use App\Models\LeaveBalance;
use Carbon\Carbon;

class LeaveController extends Controller
{
    // Only keep index or shared logic if needed
    public function index()
    {
        // Example: return all leave types and policies
        $leaveTypes = LeaveType::all();
        $leavePolicies = LeavePolicy::all();
        return response()->json([
            'leave_types' => $leaveTypes,
            'leave_policies' => $leavePolicies
        ]);

}

    public function approve(Request $request, $id)
    {
        DB::beginTransaction();
        
        try {
            $leave = Leave::where('leave_id', $id)->lockForUpdate()->first();
            
            if (!$leave) {
                DB::rollBack();
                return response()->json([
                    'success' => false,
                    'message' => 'Leave request not found'
                ], 404);
            }

            // Log current status for debugging
            Log::info("Approving leave {$id}, current status: {$leave->status}");

            // Update status using update method to ensure it's saved
            $leave->update(['status' => 'approved']);
            $leave->refresh(); // Reload from database to confirm update
            
            Log::info("Leave {$id} after update, new status: {$leave->status}");

            // Calculate all dates between start_date and end_date
            $start = new \DateTime($leave->start_date);
            $end = new \DateTime($leave->end_date);
            $allocatedDays = [];
            
            for ($date = clone $start; $date <= $end; $date->modify('+1 day')) {
                $allocatedDays[] = $date->format('Y-m-d');
            }
            
            $daysCount = count($allocatedDays);

            // Create or update leave balance record (optional - don't fail if table doesn't exist)
            $leaveBalance = null;
            try {
                $leaveBalance = LeaveBalance::updateOrCreate(
                    [
                        'leave_id' => $leave->leave_id,
                        'employee_code' => $leave->employee_code
                    ],
                    [
                        'allocated_days' => json_encode($allocatedDays),
                        'used' => $daysCount
                    ]
                );
            } catch (\Exception $e) {
                Log::warning("Failed to create leave balance: " . $e->getMessage());
            }

            // Log audit trail - DISABLED
            // try {
            //     // Load relationships if available
            //     $leave->load(['employee', 'leaveType']);
            //     
            //     $employeeName = optional($leave->employee)->first_name && optional($leave->employee)->last_name
            //         ? $leave->employee->first_name . ' ' . $leave->employee->last_name
            //         : ($leave->employee_code ?? 'Unknown');
            //         
            //     $leaveTypeName = optional($leave->leaveType)->leave_name ?? 'Unknown Type';
            //     
            //     AuditTrailService::logApproved(
            //         'Leave',
            //         $leave->leave_id,
            //         "Approved {$leaveTypeName} leave request for {$employeeName} ({$daysCount} days)"
            //     );
            // } catch (\Exception $e) {
            //     // Log error but don't fail the approval
            //     Log::warning('Failed to log audit trail for leave approval: ' . $e->getMessage());
            // }

            DB::commit();
            
            $response = [
                'success' => true,
                'leave' => $leave
            ];
            
            if ($leaveBalance) {
                $response['balance'] = $leaveBalance;
            }
            
            return response()->json($response);
            
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'success' => false,
                'message' => 'Failed to approve leave request',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    public function reject(Request $request, $id)
    {
        DB::beginTransaction();
        
        try {
            $leave = Leave::where('leave_id', $id)->lockForUpdate()->first();
            
            if (!$leave) {
                DB::rollBack();
                return response()->json([
                    'success' => false,
                    'message' => 'Leave request not found'
                ], 404);
            }

            Log::info("Rejecting leave {$id}, current status: {$leave->status}");

            $remarks = $request->input('remarks', null);
            
            // Update both status and remarks using update method
            $leave->update([
                'status' => 'rejected',
                'remarks' => $remarks
            ]);
            
            // Delete leave balance (optional - don't fail if table doesn't exist)
            try {
                LeaveBalance::where('leave_id', $leave->leave_id)->delete();
            } catch (\Exception $e) {
                Log::warning("Failed to delete leave balance: " . $e->getMessage());
            }
            
            Log::info("Leave {$id} after reject, new status: {$leave->status}, remarks: {$remarks}");
            
            // Remove any leave balance record if it was previously approved
            LeaveBalance::where('leave_id', $leave->leave_id)->delete();
            
            // Log audit trail - DISABLED
            // try {
            //     // Load relationships if available
            //     $leave->load(['employee', 'leaveType']);
            //     
            //     $employeeName = optional($leave->employee)->first_name && optional($leave->employee)->last_name
            //         ? $leave->employee->first_name . ' ' . $leave->employee->last_name
            //         : ($leave->employee_code ?? 'Unknown');
            //         
            //     $leaveTypeName = optional($leave->leaveType)->leave_name ?? 'Unknown Type';
            //     
            //     AuditTrailService::logRejected(
            //         'Leave',
            //         $leave->leave_id,
            //         "Rejected {$leaveTypeName} leave request for {$employeeName}",
            //         $remarks
            //     );
            // } catch (\Exception $e) {
            //     // Log error but don't fail the rejection
            //     Log::warning('Failed to log audit trail for leave rejection: ' . $e->getMessage());
            // }

            DB::commit();
            
            return response()->json([
                'success' => true,
                'leave' => $leave
            ]);
            
        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Failed to reject leave: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Failed to reject leave request',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    public function update(Request $request, $id)
    {
        $leave = Leave::where('leave_id', $id)->firstOrFail();
        $leave->update($request->all());
        return response()->json($leave);
    }
    public function destroy($id)
    {
        Leave::destroy($id);
        return response()->json(['message' => 'Deleted'], 204);
    }
    public function getRequests()
    {
        $leaveRequests = Leave::with('employee', 'leaveType')->get();
        $data = $leaveRequests->map(function($leave) {
            return [
                'id' => $leave->leave_id,
                'employee_code' => $leave->employee_code,
                'employee' => ($leave->employee && $leave->employee->first_name && $leave->employee->last_name)
                ? ($leave->employee->first_name . ' ' . $leave->employee->last_name)
                : 'Unknown',
                'department' => ($leave->employee && $leave->employee->department_name)
                ? $leave->employee->department_name
                : 'Unknown',
                'leave_type' => $leave->leave_type,
                'payable' => $leave->leaveType ? $leave->leaveType->payable : 'N/A',
                'start_date' => $leave->start_date,
                'end_date' => $leave->end_date,
                'reason' => $leave->reason,
                'document_path' => $leave->document_path,
                'status' => $leave->status,
                'created_at' => $leave->created_at,
            ];
        });
        return response()->json($data);
    }
    public function store(Request $request)
    {
        $validated = $request->validate([
            'employee_code' => 'required|string',
            'leave_type' => 'required|string',
            'start_date' => 'required|date',
            'end_date' => 'required|date|after_or_equal:start_date',
            'reason' => 'nullable|string',
            'document' => 'nullable|file|mimes:jpg,jpeg,png,pdf|max:2048',
        ]);

        // Calculate requested days
        $startDate = Carbon::parse($validated['start_date']);
        $endDate = Carbon::parse($validated['end_date']);
        $requestedDays = $startDate->diffInDays($endDate) + 1; // +1 to include both start and end date

        // Get the leave type's annual allocation
        $leaveType = LeaveType::where('leave_name', $validated['leave_type'])->first();
        if (!$leaveType) {
            return response()->json([
                'success' => false,
                'message' => 'Invalid leave type'
            ], 400);
        }

        // Calculate used days for this employee and leave type
        $usedDays = LeaveBalance::whereHas('leave', function($query) use ($validated) {
            $query->where('employee_code', $validated['employee_code'])
                  ->where('leave_type', $validated['leave_type'])
                  ->where('status', 'approved');
        })->sum('used');

        // Check if employee has enough balance
        $availableBalance = $leaveType->annual_allocation - $usedDays;
        if ($requestedDays > $availableBalance) {
            return response()->json([
                'success' => false,
                'message' => 'Not enough leave balance. Available: ' . $availableBalance . ' days, Requested: ' . $requestedDays . ' days'
            ], 400);
        }

        $file_path = null;
        if ($request->hasFile('document')) {
            $file = $request->file('document');
            $file_path = $file->store('leave', 'private');
        }

        $leave = Leave::create([
            'employee_code' => $validated['employee_code'],
            'leave_type' => $validated['leave_type'],
            'start_date' => $validated['start_date'],
            'end_date' => $validated['end_date'],
            'reason' => $validated['reason'] ?? null,
            'document_path' => $file_path,
            'status' => 'pending',
        ]);

        return response()->json(['success' => true, 'leave' => $leave], 201);
    }
        // Securely serve claim document
public function downloadDocument($id)
    {
        $leave = Leave::where('leave_id', $id)->firstOrFail();
        // Check if document exists
        if (!$leave->document_path || !Storage::disk('private')->exists($leave->document_path)) {
            return response()->json(['error' => 'File not found.'], 404);
        }
        // Authorization: Only allow owner or admin
        // TODO: Add proper auth check here if needed
        return response()->file(storage_path('app/private/' . $leave->document_path));
    }
}