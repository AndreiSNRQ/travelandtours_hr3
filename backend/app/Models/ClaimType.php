<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class ClaimType extends Model
{
    protected $table = 'claim_types';
    protected $fillable = [
        'claim_name',
        'eligibility',
        'document',
        'description',
    ];
}