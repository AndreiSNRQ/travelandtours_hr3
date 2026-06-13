<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Models\Shift;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class ShiftController extends Controller
{
    public function index()
    {
        try {
            // Load all shifts only, no employee data
            $records = Shift::all();

            if ($records->isEmpty()) {
                return response()->json([
                    'success' => true,
                    'message' => 'No shifts found',
                    'data' => []
                ]);
            }

            // Shape the response for React
            $mapped = $records->map(function ($shift) {
                return [
                    'shift_id' => $shift->shift_id,
                    'name' => $shift->name,
                    'time_start' => $shift ? date('H:i', strtotime($shift->time_start)) : null,
                    'time_end' => $shift ? date('H:i', strtotime($shift->time_end)) : null,
                    'date_start' => $shift->date_start,
                    'date_end' => $shift->date_end,
                ];
            });

            return response()->json([
                'success' => true,
                'data' => $mapped
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch schedules: ' . $e->getMessage()
            ], 500);
        }
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'string|max:100',
            'time_start' => 'required|date_format:H:i',
            'time_end' => 'required|date_format:H:i',
            'date_start' => 'date',
            'date_end' => 'date|after_or_equal:date_start'
        ]);

        $shift = Shift::create([
            'name' => $validated['name'] ?? null,
            'time_start' => $validated['time_start'] ?? null,
            'time_end' => $validated['time_end'] ?? null,
            'date_start' => $validated['date_start'] ?? null,
            'date_end' => $validated['date_end'] ?? null,
        ]);

        // Do NOT assign employees here. Just save the shift.

        return response()->json($shift, 201);
    }


    public function shiftDataOnly()
    {
        try {
            $records = Shift::all();

            if ($records->isEmpty()) {
                return response()->json([
                    'success' => true,
                    'message' => 'No shifts found',
                    'data' => []
                ]);
            }

            $mapped = $records->map(function ($shift) {
                return [
                    'id' => $shift->shift_id,
                    'name' => $shift->name,
                    'time_start' => $shift->time_start,
                    'time_end' => $shift->time_end,
                    'date_start' => $shift->date_start,
                    'date_end' => $shift->date_end,
                ];
            });

            return response()->json([
                'success' => true,
                'data' => $mapped
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch shift data: ' . $e->getMessage()
            ], 500);
        }
    }
    public function destroy($id)
    {
        $shift = Shift::find($id);
        if (!$shift) {
            return response()->json(['success' => false, 'message' => 'Shift not found'], 404);
        }
        $shift->delete();
        return response()->json(['success' => true, 'message' => 'Shift deleted successfully']);
    }
    public function update(Request $request, $id)
    {
        $validated = $request->validate([
            'name' => 'string|max:100',
            'time_start' => 'required|date_format:H:i',
            'time_end' => 'required|date_format:H:i',
            'date_start' => 'required|date',
            'date_end' => 'required|date|after_or_equal:date_start',
        ]);

        $shift = Shift::find($id);
        if (!$shift) {
            Log::error('Shift not found for update', ['shift_id' => $id, 'request' => $request->all()]);
            return response()->json(['success' => false, 'message' => 'Shift not found'], 404);
        }

        try {
            $shift->update($validated);
            Log::info('Shift updated successfully', ['id' => $id, 'data' => $validated]);
            return response()->json(['success' => true, 'message' => 'Shift updated successfully', 'shift' => $shift]);
        } catch (\Exception $e) {
            Log::error('Error updating shift', ['id' => $id, 'error' => $e->getMessage(), 'request' => $request->all()]);
            return response()->json(['success' => false, 'message' => 'Error updating shift', 'error' => $e->getMessage()], 500);
        }
    }

    public function getByDate($date)
    {
        // Find shifts where date_from <= $date <= date_to
        $shifts = Shift::where('date_from', '<=', $date)
            ->where('date_to', '>=', $date)
            ->get();
    
        if ($shifts->isEmpty()) {
            return response()->json([
                'success' => true,
                'message' => 'No shifts found for this date',
                'data' => []
            ]);
        }
    
        return response()->json([
            'success' => true,
            'data' => $shifts
        ]);
    }
}