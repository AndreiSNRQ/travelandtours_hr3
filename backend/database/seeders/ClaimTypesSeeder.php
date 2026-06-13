<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class ClaimTypesSeeder extends Seeder
{
    public function run()
    {
        DB::table('claim_types')->insert([
            [
                'id' => 1,
                'claim_name' => 'Local Travel & Transportation',
                'eligibility' => 'Employee',
                'document' => 'Official Receipt (OR) for taxis/Grab; validated transport tickets; for mileage, a log of destinations and kilometers.',
                'description' => 'Public transport (jeepney, bus, MRT, taxi), ride-hailing (Grab), or use of private vehicle (mileage allowance).',
                'created_at' => '2025-10-22 03:24:11',
                'updated_at' => '2025-10-22 03:24:11',
            ],
            [
                'id' => 2,
                'claim_name' => 'Meals & Entertainment',
                'eligibility' => 'Employee',
                'document' => "Original Official Receipt (OR) from the restaurant. The receipt must clearly state the company's TIN. For client entertainment, list the names and companies of the clients.",
                'description' => 'Meals during business meetings or while on official travel. Entertainment of clients.',
                'created_at' => '2025-10-22 03:24:53',
                'updated_at' => '2025-10-22 03:24:53',
            ],
            [
                'id' => 3,
                'claim_name' => 'Accommodation',
                'eligibility' => 'Employee',
                'document' => 'Original Official Receipt (OR) and a copy of the hotel invoice.',
                'description' => 'Hotel stays for business trips.',
                'created_at' => '2025-10-22 03:25:48',
                'updated_at' => '2025-10-22 03:25:48',
            ],
        ]);
    }
}