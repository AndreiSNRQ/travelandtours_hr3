<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateTimesheetRequestsTable extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        Schema::create('timesheet_requests', function (Blueprint $table) {
            $table->id();
            $table->string('employee_code')->nullable();
            $table->string('name')->nullable();
            $table->enum('period_type', ['monthly', '15days'])->default('monthly');
            $table->string('month'); // Format: YYYY-MM
            $table->enum('cutoff', ['1st', '2nd'])->nullable(); // 1st or 2nd cutoff for 15days period
            $table->date('start_date');
            $table->date('end_date');
            $table->integer('employee_count')->default(0);
            $table->decimal('total_hours', 10, 2)->default(0);
            $table->enum('status', ['pending', 'approved', 'rejected'])->default('pending');
            $table->text('remarks')->nullable();
            $table->timestamp('requested_at')->nullable();
            $table->timestamps();

            // Indexes for better query performance
            $table->index('employee_code');
            $table->index('status');
            $table->index('month');
            $table->index('requested_at');
        });
    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down()
    {
        Schema::dropIfExists('timesheet_requests');
    }
}
