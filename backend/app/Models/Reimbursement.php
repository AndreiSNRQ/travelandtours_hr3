<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Reimbursement extends Model
{
    use HasFactory;
    protected $table = 'reimbursements';

    protected $fillable = [
        'claim_id',
        'date',
        'amount',
        'status',
    ];

    public function claimRequest()
    {
        return $this->belongsTo(ClaimsRequest::class, 'claim_id');
    }
}