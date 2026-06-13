<?php
namespace App\Http\Controllers;
use Illuminate\Http\Request;
use App\Models\ClaimPolicy;

class ClaimPolicyController extends Controller
{
    public function index() {
        return response()->json(ClaimPolicy::all());
    }
    public function store(Request $request) {
        $validated = $request->validate([
            'policy_name' => 'required|string',
            'description' => 'nullable|string',
            'date' => 'required|date',
        ]);
        $claimPolicy = ClaimPolicy::create($validated);
        return response()->json($claimPolicy, 201);
    }
    public function show($id) {
        return response()->json(ClaimPolicy::findOrFail($id));
    }
    public function update(Request $request, $id) {
        $claimPolicy = ClaimPolicy::findOrFail($id);
        $claimPolicy->update($request->only(['policy_name','description','date']));
        return response()->json($claimPolicy);
    }
    public function destroy($id) {
        ClaimPolicy::destroy($id);
        return response()->json(['message' => 'Deleted']);
    }
}