<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ClaimsRequest extends Model
{
    use HasFactory;
    protected $table = 'claims_requests';

    protected $fillable = [
        'employee_code',
        'type',
        'date',
        'amount',
        'reason',
        'document',
        'status', // Added status field
        'remarks', // Added remarks field
    ];

    public function employee()
    {
        return $this->belongsTo(Employee::class, 'employee_code', 'employee_code');
    }
}