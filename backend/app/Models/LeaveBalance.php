<?php
namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class LeaveBalance extends Model
{
    use HasFactory;

    protected $table = 'leave_balances';
    protected $primaryKey = 'id';
    public $timestamps = true;

    protected $fillable = [
        'leave_id',
        'employee_code',
        'allocated_days',
        'used',
        'created_by',
        'updated_by'
    ];

    protected $casts = [
        'created_at' => 'datetime',
        'updated_at' => 'datetime'
    ];

    public function employee()
    {
        return $this->belongsTo(Employee::class, 'employee_code', 'employee_code');
    }

    public function leave()
    {
        return $this->belongsTo(Leave::class, 'leave_id', 'leave_id');
    }
}