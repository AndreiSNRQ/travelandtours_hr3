<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class AttendanceSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $employees = ['EMP-0001', 'EMP-0002'];
        
        // Generate attendance for multiple months (Nov 2025 - Feb 2026)
        $startDate = Carbon::create(2025, 11, 1);
        $endDate = Carbon::create(2026, 2, 18);
        
        $attendanceRecords = [];
        
        foreach ($employees as $employeeCode) {
            $currentDate = $startDate->copy();
            
            while ($currentDate->lte($endDate)) {
                // Skip weekends
                if ($currentDate->isWeekend()) {
                    $currentDate->addDay();
                    continue;
                }
                
                // Random chance of absence (5% chance)
                if (rand(1, 100) <= 5) {
                    $currentDate->addDay();
                    continue;
                }
                
                // Generate varied attendance scenarios
                $scenario = rand(1, 100);
                
                if ($scenario <= 60) {
                    // On-time (60%)
                    $clockIn = '07:00:00';
                    $totalLate = 0;
                } elseif ($scenario <= 80) {
                    // Slightly late (20%)
                    $lateMinutes = rand(5, 30);
                    $clockIn = Carbon::parse('07:00:00')->addMinutes($lateMinutes)->format('H:i:s');
                    $totalLate = round($lateMinutes / 60, 2);
                } else {
                    // Very late (20%)
                    $lateMinutes = rand(31, 120);
                    $clockIn = Carbon::parse('07:00:00')->addMinutes($lateMinutes)->format('H:i:s');
                    $totalLate = round($lateMinutes / 60, 2);
                }
                
                // Determine clock out time
                $overtimeChance = rand(1, 100);
                if ($overtimeChance <= 30) {
                    // Overtime (30%)
                    $overtimeHours = rand(1, 4);
                    $clockOut = Carbon::parse('15:00:00')->addHours($overtimeHours)->format('H:i:s');
                    $overTime = $overtimeHours;
                } else {
                    // Regular time (70%)
                    $clockOut = '15:00:00';
                    $overTime = 0;
                }
                
                // Calculate total hours (excluding break, typically 1 hour)
                $startTime = Carbon::parse($clockIn);
                $endTime = Carbon::parse($clockOut);
                $totalHours = $endTime->diffInMinutes($startTime) / 60 - 1; // Subtract 1 hour break
                $totalHours = round($totalHours, 2);
                
                // Determine status (80% approved, 20% pending)
                $status = 'pending';
                
                // Add remarks for late or overtime
                $remarks = null;
                if ($totalLate > 0.5 && $overTime > 0) {
                    $remarks = 'Late arrival with overtime';
                } elseif ($totalLate > 0.5) {
                    $remarks = 'Late arrival';
                } elseif ($overTime > 0) {
                    $remarks = 'Overtime work';
                }
                
                $attendanceRecords[] = [
                    'employee_code' => $employeeCode,
                    'date' => $currentDate->format('Y-m-d'),
                    'clock_in' => $clockIn,
                    'clock_out' => $clockOut,
                    'total_hours' => $totalHours,
                    'over_time' => $overTime,
                    'total_late' => $totalLate,
                    'status' => $status,
                    'remarks' => $remarks,
                    'created_at' => now(),
                    'updated_at' => now(),
                ];
                
                $currentDate->addDay();
            }
        }
        
        // Insert in chunks to avoid memory issues
        $chunks = array_chunk($attendanceRecords, 500);
        foreach ($chunks as $chunk) {
            DB::table('attendance')->insert($chunk);
        }
    }
}