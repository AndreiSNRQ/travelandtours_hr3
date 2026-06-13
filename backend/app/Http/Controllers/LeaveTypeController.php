<?php
namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\LeaveType;

class LeaveTypeController extends Controller
{
    public function index()
    {
        $leaveTypes = LeaveType::all();
        return response()->json($leaveTypes);
    }
    public function store(Request $request)
    {
        $validated = $request->validate([
            'leave_name' => 'required|string',
            'eligibility' => 'required|string',
            'type' => 'required|in:mandatory,optional',
            'annual_allocation' => 'required|integer',
            'accrual_type' => 'required|in:annual,monthly,semi-monthly,none',
            'max_carry_over' => 'required|integer',
            'status' => 'required|in:active,inactive',
            'payable' => 'required|in:Payable,Not Payable'
        ]);
        $leaveType = LeaveType::create($validated);
        return response()->json($leaveType, 201);
    }
    public function update(Request $request, $id)
    {
        $type = LeaveType::findOrFail($id);
        $type->update($request->all());
        return response()->json($type);
    }

    public function destroy($id)
    {
        LeaveType::destroy($id);
        return response()->json(['message' => 'Deleted'], 204);
    }
}