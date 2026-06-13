<?php
namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\LeavePolicy;

class LeavePolicyController extends Controller
{
    // GET: List all leave policies
    public function index()
    {
        return response()->json(LeavePolicy::all());
    }

    // POST: Create a new leave policy
    public function store(Request $request)
    {
        $validated = $request->validate([
            'policy_name' => 'required|string|max:255',
            'description' => 'nullable|string',
            'date' => 'required|date',
            'created_by' => 'nullable|integer',
            'updated_by' => 'nullable|integer'
        ]);
        $policy = LeavePolicy::create($validated);
        return response()->json($policy, 201);
    }

    public function update(Request $request, $id)
    {
        $policy = LeavePolicy::findOrFail($id);
        $policy->update($request->all());
        return response()->json($policy);
    }

    public function destroy($id)
    {
        LeavePolicy::destroy($id);
        return response()->json(['message' => 'Deleted'], 204);
    }
}