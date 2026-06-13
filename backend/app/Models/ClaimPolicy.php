<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;

class ClaimPolicy extends Model
{
    protected $table = 'claims_policy';
    protected $primaryKey = 'policy_id';
    
    protected $fillable = [
        'policy_name',
        'description',
        'date',
    ];
}
class ClaimType extends Model
{
    protected $table = 'claim_types';
    protected $fillable = [
        'claim_name',
        'eligibility',
        'limit',
        'document',
        'description',
    ];
}