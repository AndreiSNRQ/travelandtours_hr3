<?php
namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class LeaveType extends Model
{
    use HasFactory;

    protected $table = 'leave_type';
    protected $primaryKey = 'leave_id';
    protected $fillable = [
        'leave_name',
        'eligibility',
        'type',
        'annual_allocation',
        'accrual_type',
        'max_carry_over',
        'status',
        'payable',
        'keywords' // <-- add keywords to fillable
    ];
    protected $casts = [
        'keywords' => 'array', // <-- cast keywords as array
    ];
}