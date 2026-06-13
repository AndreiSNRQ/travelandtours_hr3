<?php

namespace App\Models;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class Employee extends Model
{
    use HasFactory;

    protected $table = 'employees';

    protected $fillable = [
        'uuid',
        'employee_code',
        'first_name',
        'last_name',
        'middle_name',
        'full_name',
        'email',
        'phone',
        'gender',
        'department_name',
        'job_title_ref',
        'hire_date',
        'status'
    ];
}
