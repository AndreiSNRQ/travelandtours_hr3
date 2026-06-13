<?php

namespace App\Http\Controllers;

use App\Models\ClaimsRequest;
use Illuminate\Http\Request;
use App\Models\Reimbursement;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Log;

class ClaimsRequestController extends Controller
{
    public function index()
    {
        // Eager load employee relationship for each claim request
        $claims = ClaimsRequest::with('employee')->get()->map(function ($claim) {
            $claim->employee_name = $claim->employee->first_name . ' ' . $claim->employee->last_name;

            return $claim;
        });

        return response()->json($claims);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'employee_code' => 'required|exists:employees,employee_code',
            'type' => 'required|string',
            'date' => 'required|date',
            'amount' => 'required|numeric',
            'reason' => 'required|string',
            'document' => 'nullable|file',
            'status' => 'nullable|in:pending,approved,rejected', // Add status validation
            'remarks' => 'nullable|string', // Add remarks validation
        ]);

        // Handle file upload securely
        Log::info('ClaimsRequestController@store: Checking for uploaded document.');
        if ($request->hasFile('document')) {
            $file = $request->file('document');
            Log::info('ClaimsRequestController@store: Document file found.', ['originalName' => $file->getClientOriginalName()]);
            $filePath = $file->store('claims_files', 'private'); // Save to storage/app/claims_files (private disk)
            Log::info('ClaimsRequestController@store: Document stored.', ['filePath' => $filePath]);
            $validated['document'] = $filePath;
        } else {
            Log::warning('ClaimsRequestController@store: No document file uploaded.');
        }

        // Default status to 'pending' if not provided
        if (!isset($validated['status'])) {
            $validated['status'] = 'pending';
        }

        $claim = ClaimsRequest::create($validated);
        return response()->json($claim, 201);
    }

    public function show($id)
    {
        return response()->json(ClaimsRequest::with('employee')->findOrFail($id));
    }

    public function update(Request $request, $id)
    {
        $claim = ClaimsRequest::with('employee')->findOrFail($id);
        $validated = $request->validate([
            'status' => 'required|in:pending,approved,rejected',
            'remarks' => 'nullable|string', // Add remarks validation
        ]);
        $claim->status = $validated['status'];
        if (isset($validated['remarks'])) {
            $claim->remarks = $validated['remarks'];
        }
        $claim->save();

        // If status is approved, create reimbursement if not exists
        if ($claim->status === 'approved') {
            if (!Reimbursement::where('claim_id', $claim->id)->exists()) {
                Reimbursement::create([
                    'claim_id' => $claim->id,
                    'date' => $claim->date,
                    'amount' => $claim->amount,
                    'document' => $claim->document,
                    'status' => 'unpaid',
                    'remarks' => $claim->remarks,
                ]);
            }
        }
        return response()->json($claim);
    }

    public function destroy($id)
    {
        ClaimsRequest::destroy($id);
        return response()->json(['message' => 'Deleted']);
    }

    // Securely serve claim document
    public function downloadDocument($id)
    {
        $claim = ClaimsRequest::findOrFail($id);
        // Check if document exists
        if (!$claim->document || !Storage::disk('private')->exists($claim->document)) {
            return response()->json(['error' => 'File not found.'], 404);
        }
        // Authorization: Only allow owner or admin
        // TODO: Add proper auth check here if needed
        return response()->file(storage_path('app/private/' . $claim->document));
    }
}