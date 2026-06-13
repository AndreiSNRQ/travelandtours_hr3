<?php

namespace App\Models;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;


class Shift extends Model
{
    protected $table = 'shift';
    protected $primaryKey = 'shift_id';
    
    protected $fillable = [
        'name',
        'time_start',
        'time_end',
        'date_start',
        'date_end',
    ];

    public function schedules()
    {
        return $this->hasMany(ScheduleEmployee::class, 'shift_id');
    }
}