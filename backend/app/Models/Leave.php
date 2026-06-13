<?php

namespace App\Models;
// use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;


class Leave extends Model
{
    protected $table = 'leave_requests';
    protected $primaryKey = 'leave_id';
    protected $fillable = [
        'leave_id',
        'employee_code',
        'leave_type',
        'start_date',
        'end_date',
        'reason',
        'document_path',
        'status',
        'remarks',
        'created_at',
        'updated_at',
    ];

    public function employee()
    {
        return $this->belongsTo(Employee::class, 'employee_code', 'employee_code');
    }

    public function leaveType()
    {
        return $this->belongsTo(LeaveType::class, 'leave_type', 'leave_name');
    }
}