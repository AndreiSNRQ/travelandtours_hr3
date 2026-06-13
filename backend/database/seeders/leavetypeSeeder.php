<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class leavetypeSeeder extends Seeder
{
    public function run()
    {
        DB::table('leave_type')->insert([
            ['leave_id' => '1', 'leave_name' => 'Maternity Leave', 'eligibility' => 'Employee Serve over 1 year on the company', 'type' => 'mandatory', 'annual_allocation' => '105', 'accrual_type' => 'none', 'max_carry_over' => '105', 'keywords' => json_encode(['maternity', 'mother', 'pregnancy', 'childbirth']), 'created_at' => '2025-08-31 00:00:00', 'updated_at' => '2025-08-31 00:00:00'],

            ['leave_id' => '2', 'leave_name' => 'Paternity Leave', 'eligibility' => 'For married male employees to assist their spouse after childbirth', 'type' => 'mandatory', 'annual_allocation' => '7', 'accrual_type' => 'none', 'max_carry_over' => '7', 'keywords' => json_encode(['paternity', 'father', 'newborn', 'baby', 'childbirth']), 'created_at' => '2025-08-31 00:00:00', 'updated_at' => '2025-08-31 00:00:00'],

            ['leave_id' => '3', 'leave_name' => 'Sick Leave', 'eligibility' => 'All regular employees', 'type' => 'optional', 'annual_allocation' => '15', 'accrual_type' => 'none', 'max_carry_over' => '15', 'keywords' => json_encode(['sick', 'illness', 'medical', 'doctor', 'health']), 'created_at' => '2025-08-31 00:00:00', 'updated_at' => '2025-08-31 00:00:00'],

            ['leave_id' => '4', 'leave_name' => 'Vacation Leave', 'eligibility' => 'All regular employees', 'type' => 'optional', 'annual_allocation' => '15', 'accrual_type' => 'none', 'max_carry_over' => '15', 'keywords' => json_encode(['vacation', 'holiday', 'travel', 'rest', 'personal']), 'created_at' => '2025-08-31 00:00:00', 'updated_at' => '2025-08-31 00:00:00'],

            ['leave_id' => '5', 'leave_name' => 'Bereavement Leave', 'eligibility' => 'All regular employees', 'type' => 'mandatory', 'annual_allocation' => '5', 'accrual_type' => 'none', 'max_carry_over' => '5',  'keywords' => json_encode(['bereavement', 'death', 'family', 'loss', 'funeral']), 'created_at' => '2025-08-31 00:00:00', 'updated_at' => '2025-08-31 00:00:00'],

            ['leave_id' => '6', 'leave_name' => 'Emergency Leave', 'eligibility' => 'All regular employees', 'type' => 'mandatory', 'annual_allocation' => '5', 'accrual_type' => 'yearly', 'max_carry_over' => '5', 'keywords' => json_encode(['emergency', 'medical', 'health', 'sick', 'illness']), 'created_at' => '2025-08-31 00:00:00', 'updated_at' => '2025-08-31 00:00:00'],
        ]);
    }
}