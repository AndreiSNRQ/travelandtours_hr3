<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class ShiftSeeder extends Seeder
{
    public function run()
    {
        DB::table('shift')->insert([
            ['shift_id' => '1', 'name' => 'morning', 'time_start' => '07:00:00', 'time_end' => '15:00:00', 'date_start' => '2023-09-01', 'date_end' => '2023-09-30'],
            ['shift_id' => '2', 'name' => 'mid day', 'time_start' => '15:00:00', 'time_end' => '23:00:00', 'date_start' => '2023-09-01', 'date_end' => '2023-09-30'],
            ['shift_id' => '3', 'name' => 'graveyard', 'time_start' => '23:00:00', 'time_end' => '07:00:00', 'date_start' => '2023-09-01', 'date_end' => '2023-09-30'],
            ['shift_id' => '4', 'name' => 'on-call', 'time_start' => '00:00:00', 'time_end' => '00:00:00', 'date_start' => '2023-09-01', 'date_end' => '2023-09-30']
        ]);
    }
}