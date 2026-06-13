<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Timesheet extends Model
{
    use HasFactory;

    protected $primaryKey = 'timesheet_id';

    protected $fillable = [
        'timesheet_id',
        'attendance_id',
        'employee_code',
        'date',
        'clock_in',
        'clock_out',
        'total_hours',
        'over_time',
        'total_late',
        'remarks',
        'status',
        'created_at',
        'updated_at',
    ];

    protected $casts = [
        'date' => 'date',
        'clock_in' => 'datetime',
        'clock_out' => 'datetime',
        'total_hours' => 'float',
        'over_time' => 'float',
        'total_late' => 'float',
    ];

    public function employee()
    {
        return $this->belongsTo(Employee::class, 'employee_code', 'employee_code');
    }

    public function attendance()
    {
        return $this->belongsTo(Attendance::class, 'attendance_id', 'attendance_id');
    }
}