<?php
namespace App\Http\Controllers;
use Illuminate\Http\Request;
use App\Models\ClaimType;
class ClaimTypeController extends Controller
{
    public function index() {
        return response()->json(ClaimType::all());
    }
    public function store(Request $request) {
        $validated = $request->validate([
            'claim_name' => 'required|string',
            'eligibility' => 'required|string',
            'document' => 'nullable|string',
            'description' => 'nullable|string',
        ]);
        $claimType = ClaimType::create($validated);
        return response()->json($claimType, 201);
    }
    public function show($id) {
        return response()->json(ClaimType::findOrFail($id));
    }
    public function update(Request $request, $id) {
        $claimType = ClaimType::findOrFail($id);
        $claimType->update($request->only(['claim_name','eligibility','document','description']));
        return response()->json($claimType);
    }
    public function destroy($id) {
        ClaimType::destroy($id);
        return response()->json(['message' => 'Deleted']);
    }
}