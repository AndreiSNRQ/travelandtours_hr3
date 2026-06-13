<?php

namespace App\Http\Controllers;
use App\Models\ClaimsRequest;
use Illuminate\Support\Facades\Storage;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;

class ClaimsController extends Controller
{
    public function index()
    {
        // Return all claims requests with employee name
        $claimsRequests = ClaimsRequest::with('employee')->get();
        $data = $claimsRequests->map(function($claim) {
            return [
                'id' => $claim->id,
                'employee_code' => $claim->employee ? $claim->employee->employee_code : 'Unknown',
                'employee_name' => $claim->employee ? $claim->employee->first_name . ' ' . $claim->employee->last_name : 'Unknown', 
                'type' => $claim->type,
                'date' => $claim->date,
                'amount' => $claim->amount,
                'reason' => $claim->reason,
                'file_path' => $claim->file_path,
                'remarks' => $claim->remarks,
                'status' => $claim->status,
                'created_at' => $claim->created_at,
            ];
        });
        return response()->json($data);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'employee_code' => 'required|exists:employees,employee_code',
            'type' => 'required|string',
            'date' => 'required|date',
            'amount' => 'required|numeric',
            'reason' => 'nullable|string',
            'status' => 'nullable|string',
            'remarks' => 'nullable|string',
            'document' => 'required|file|mimes:jpg,jpeg,png,pdf|max:2048',
        ]);

        $file_path = null;
        if ($request->hasFile('document')) {
            $file = $request->file('document');
            $file_path = $file->store('claims_document', 'private');
        }

        $claim = ClaimsRequest::create([
            'employee_code' => $validated['employee_code'],
            'type' => $validated['type'],
            'date' => $validated['date'],
            'amount' => $validated['amount'],
            'reason' => $validated['reason'] ?? null,
            'file_path' => $file_path,
            'status' => $validated['status'] ?? 'pending',
            'remarks' => $validated['remarks'] ?? null,
        ]);

        return response()->json(['success' => true, 'claim' => $claim], 201);
    }
}