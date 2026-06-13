<?php

namespace App\Models;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use App\Models\Employee;
use App\Models\Shift;

class ScheduleEmployee extends Model
{
    use HasFactory;
    
    protected $table = 'schedule_employee';
    protected $primaryKey = 'id';
    
    protected $fillable = [
        'uuid',
        'employee_code',
        'shift_id',
        'day',
    ];

    protected $casts = [
        'uuid' => 'array',
        'employee_code' => 'string',
        'day' => 'string',
    ];

    public function shift()
    {
        return $this->belongsTo(Shift::class, 'shift_id', 'shift_id');
    }

    // public function employee()
    // {
    //     return $this->belongsTo(Employee::class, 'employee_code', 'employee_code');
    // }
}