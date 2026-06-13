<?php

namespace App\Http\Controllers;

use App\Models\Reimbursement;
use Illuminate\Http\Request;

class ReimbursementController extends Controller
{
    public function index()
    {
        // Eager load claimRequest and employee for each reimbursement
        $reimbursements = Reimbursement::with(['claimRequest.employee' => function($query) {
            $query->select('employee_code','first_name','last_name', 'email','job_title_ref','department_name');

        }])->get(['id','claim_id','amount','status']);
        $reimbursements->transform(function ($reimbursement) {
            $reimbursement->employee_name = $reimbursement->claimRequest->employee->first_name . ' ' . $reimbursement->claimRequest->employee->last_name;
            return $reimbursement;
        });
        return response()->json($reimbursements);
    }

//  show reimbursement by reimbursement id
    public function show($id)
    {
        $reimbursement = Reimbursement::findOrFail($id);
        if (!$reimbursement || !$reimbursement->claimRequest) {
            return response()->json(['error' => 'Reimbursement or Claim Request not found'], 404);

        }
        return response()->json($reimbursement->load(['claimRequest', 'claimRequest.employee' => function($query) { 
            $query->select('employee_code','first_name','last_name', 'email','job_title_ref','department_name');
        },'claimRequest' => function($query) {
            $query->select('id','employee_code','type','date','amount','reason');
        }
        ]));

    }

    /**
     * Update reimbursement status
     */
    public function update(Request $request, $id)
    {
        $reimbursement = Reimbursement::findOrFail($id);
        $reimbursement->update($request->only(['status']));
        return response()->json($reimbursement);
    }

    /**
     * Get all reimbursement requests by employee_code
     */
    public function reimbursementsByEmployeeId(Request $request) {
        $employee_code = $request->route('employee_code');
        if (!$employee_code) {
            return response(['error' => 'No reimbursement found for this employee'], 400);

        }
        $reimbursements = Reimbursement::whereHas('claimRequest', function($query) use ($employee_code) {
            $query->where('employee_code', $employee_code);
        })
        ->get(['id','claim_id','amount','status']);
        return response()->json($reimbursements);
    }
}