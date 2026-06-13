<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('employees', function (Blueprint $table) {
            $table->id(); // local PK

            $table->uuid('uuid')->unique();
            $table->string('employee_code')->unique();

            $table->string('first_name');
            $table->string('last_name');
            $table->string('middle_name')->nullable();
            $table->string('full_name')->nullable();

            $table->string('email')->unique();
            $table->string('phone')->nullable();

            $table->date('date_of_birth')->nullable();
            $table->date('hire_date')->nullable();
            $table->date('probation_end')->nullable();

            $table->unsignedBigInteger('job_id')->nullable();
            $table->unsignedBigInteger('department_id')->nullable();

            $table->decimal('salary', 10, 2)->nullable();

            $table->string('employment_type')->nullable();
            $table->string('employee_type')->nullable();
            $table->string('status')->default('Active');

            $table->text('address')->nullable();
            $table->string('street_address')->nullable();
            $table->string('city')->nullable();
            $table->string('state')->nullable();
            $table->string('zip')->nullable();

            $table->string('emergency_contact_name')->nullable();
            $table->string('emergency_contact_phone')->nullable();
            $table->text('emergency_contact_address')->nullable();

            $table->string('tax_id')->nullable();
            $table->string('sss_number')->nullable();
            $table->string('philhealth_number')->nullable();
            $table->string('pagibig_number')->nullable();

            $table->string('gender')->nullable();
            $table->string('marital_status')->nullable();
            $table->string('nationality')->nullable();

            $table->integer('years_of_experience')->nullable();

            $table->string('university')->nullable();
            $table->string('course')->nullable();
            $table->string('year_level')->nullable();

            $table->string('resume')->nullable();
            $table->string('photo_path')->nullable();

            // derived / API-only fields (optional but useful)
            $table->string('department_name')->nullable();
            $table->string('job_title_ref')->nullable();
            $table->decimal('tenure_years', 8, 4)->nullable();
            $table->integer('days_until_expiry')->nullable();

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('employees');
    }
};
