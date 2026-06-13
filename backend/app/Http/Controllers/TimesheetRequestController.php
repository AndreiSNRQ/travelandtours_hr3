<?php

namespace App\Http\Controllers;

use App\Models\TimesheetRequest;
use App\Services\AuditTrailService;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Log;
use Carbon\Carbon;

class TimesheetRequestController extends Controller
{
    /**
     * Display a listing of timesheet requests.
     *
     * @param  \Illuminate\Http\Request  $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function index(Request $request): JsonResponse
    {
        $query = TimesheetRequest::query()->with('employee');

        // Filter by status
        if ($request->has('status') && $request->status !== 'all') {
            $query->where('status', $request->status);
        }

        // Filter by employee_code
        if ($request->has('employee_code')) {
            $query->where('employee_code', $request->employee_code);
        }

        // Filter by month
        if ($request->has('month')) {
            $query->where('month', $request->month);
        }

        // Filter by period_type
        if ($request->has('period_type')) {
            $query->where('period_type', $request->period_type);
        }

        // Filter by date range
        if ($request->has('start_date') && $request->has('end_date')) {
            $query->whereBetween('start_date', [$request->start_date, $request->end_date]);
        }

        // Order by requested_at descending (most recent first)
        $requests = $query->orderBy('requested_at', 'desc')
            ->orderBy('created_at', 'desc')
            ->get();

        return response()->json($requests);
    }

    /**
     * Store a newly created timesheet request.
     *
     * @param  \Illuminate\Http\Request  $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function store(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'employee_code' => 'nullable|string|max:255',
            'name' => 'nullable|string|max:255',
            'period_type' => 'required|in:monthly,15days',
            'month' => 'required|string', // Format: YYYY-MM
            'cutoff' => 'nullable|in:1st,2nd',
            'start_date' => 'required|date',
            'end_date' => 'required|date|after_or_equal:start_date',
            'employee_count' => 'nullable|integer|min:0',
            'total_hours' => 'nullable|numeric|min:0',
            'status' => 'nullable|in:pending,approved,rejected',
            'remarks' => 'nullable|string',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $data = $validator->validated();
        
        // Set default values
        $data['status'] = $data['status'] ?? 'pending';
        $data['requested_at'] = $data['requested_at'] ?? Carbon::now();

        $timesheetRequest = TimesheetRequest::create($data);

        return response()->json([
            'message' => 'Timesheet request created successfully',
            'data' => $timesheetRequest
        ], 201);
    }

    /**
     * Display the specified timesheet request.
     *
     * @param  int  $id
     * @return \Illuminate\Http\JsonResponse
     */
    public function show($id): JsonResponse
    {
        $request = TimesheetRequest::with('employee')->find($id);

        if (!$request) {
            return response()->json([
                'message' => 'Timesheet request not found'
            ], 404);
        }

        return response()->json($request);
    }

    /**
     * Update the specified timesheet request.
     *
     * @param  \Illuminate\Http\Request  $request
     * @param  int  $id
     * @return \Illuminate\Http\JsonResponse
     */
    public function update(Request $request, $id): JsonResponse
    {
        $timesheetRequest = TimesheetRequest::find($id);

        if (!$timesheetRequest) {
            return response()->json([
                'message' => 'Timesheet request not found'
            ], 404);
        }

        $validator = Validator::make($request->all(), [
            'employee_code' => 'nullable|string|max:255',
            'name' => 'nullable|string|max:255',
            'period_type' => 'sometimes|in:monthly,15days',
            'month' => 'sometimes|string',
            'cutoff' => 'nullable|in:1st,2nd',
            'start_date' => 'sometimes|date',
            'end_date' => 'sometimes|date|after_or_equal:start_date',
            'employee_count' => 'nullable|integer|min:0',
            'total_hours' => 'nullable|numeric|min:0',
            'status' => 'sometimes|in:pending,approved,rejected',
            'remarks' => 'nullable|string',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $timesheetRequest->update($validator->validated());

        return response()->json([
            'message' => 'Timesheet request updated successfully',
            'data' => $timesheetRequest
        ]);
    }

    /**
     * Remove the specified timesheet request.
     *
     * @param  int  $id
     * @return \Illuminate\Http\JsonResponse
     */
    public function destroy($id): JsonResponse
    {
        $timesheetRequest = TimesheetRequest::find($id);

        if (!$timesheetRequest) {
            return response()->json([
                'message' => 'Timesheet request not found'
            ], 404);
        }

        $timesheetRequest->delete();

        return response()->json([
            'message' => 'Timesheet request deleted successfully'
        ]);
    }

    /**
     * Approve a timesheet request.
     *
     * @param  \Illuminate\Http\Request  $request
     * @param  int  $id
     * @return \Illuminate\Http\JsonResponse
     */
    public function approve(Request $request, $id): JsonResponse
    {
        $timesheetRequest = TimesheetRequest::find($id);

        if (!$timesheetRequest) {
            return response()->json([
                'message' => 'Timesheet request not found'
            ], 404);
        }

        $timesheetRequest->update([
            'status' => 'approved',
            'remarks' => $request->input('remarks', $timesheetRequest->remarks)
        ]);

        // Log audit trail
        try {
            $timesheetRequest->load('employee');
            
            $employeeName = optional($timesheetRequest->employee)->first_name && optional($timesheetRequest->employee)->last_name
                ? $timesheetRequest->employee->first_name . ' ' . $timesheetRequest->employee->last_name
                : ($timesheetRequest->employee_code ?? 'Unknown');

            AuditTrailService::logApproved(
                'TimesheetRequest',
                $timesheetRequest->id,
                "Approved timesheet request for {$employeeName} on {$timesheetRequest->date}"
            );
        } catch (\Exception $e) {
            // Log error but don't fail the approval
            Log::warning('Failed to log audit trail for timesheet approval: ' . $e->getMessage());
        }

        return response()->json([
            'message' => 'Timesheet request approved successfully',
            'data' => $timesheetRequest
        ]);
    }

    /**
     * Reject a timesheet request.
     *
     * @param  \Illuminate\Http\Request  $request
     * @param  int  $id
     * @return \Illuminate\Http\JsonResponse
     */
    public function reject(Request $request, $id): JsonResponse
    {
        $timesheetRequest = TimesheetRequest::find($id);

        if (!$timesheetRequest) {
            return response()->json([
                'message' => 'Timesheet request not found'
            ], 404);
        }

        $remarks = $request->input('remarks', $timesheetRequest->remarks);

        $timesheetRequest->update([
            'status' => 'rejected',
            'remarks' => $remarks
        ]);

        // Log audit trail
        try {
            $timesheetRequest->load('employee');
            
            $employeeName = optional($timesheetRequest->employee)->first_name && optional($timesheetRequest->employee)->last_name
                ? $timesheetRequest->employee->first_name . ' ' . $timesheetRequest->employee->last_name
                : ($timesheetRequest->employee_code ?? 'Unknown');

            AuditTrailService::logRejected(
                'TimesheetRequest',
                $timesheetRequest->id,
                "Rejected timesheet request for {$employeeName} on {$timesheetRequest->date}",
                $remarks
            );
        } catch (\Exception $e) {
            // Log error but don't fail the rejection
            Log::warning('Failed to log audit trail for timesheet rejection: ' . $e->getMessage());
        }

        return response()->json([
            'message' => 'Timesheet request rejected successfully',
            'data' => $timesheetRequest
        ]);
    }

    /**
     * Get statistics for timesheet requests.
     *
     * @return \Illuminate\Http\JsonResponse
     */
    public function statistics(): JsonResponse
    {
        $stats = [
            'total' => TimesheetRequest::count(),
            'pending' => TimesheetRequest::where('status', 'pending')->count(),
            'approved' => TimesheetRequest::where('status', 'approved')->count(),
            'rejected' => TimesheetRequest::where('status', 'rejected')->count(),
            'monthly' => TimesheetRequest::where('period_type', 'monthly')->count(),
            'fifteen_days' => TimesheetRequest::where('period_type', '15days')->count(),
        ];

        return response()->json($stats);
    }
}
