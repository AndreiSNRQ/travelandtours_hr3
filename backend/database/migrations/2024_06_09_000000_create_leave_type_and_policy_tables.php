<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('leave_type', function (Blueprint $table) {
            $table->id('leave_id');
            $table->string('leave_name');
            $table->string('eligibility');
            $table->enum('type', ['mandatory', 'optional']);
            $table->integer('annual_allocation')->default(0) ->max(105);
            $table->enum('accrual_type', ['monthly', 'yearly','lump sum','none']);
            $table->integer('max_carry_over')->default(0)->max(105);
            $table->json('keywords')->nullable();
            $table->enum('status', ['active', 'pending'])->default('active');
            $table->enum('payable', ['Payable', 'Not Payable'])->default('Not Payable');
            $table->timestamps();
        });

        Schema::create('leave_policy', function (Blueprint $table) {
            $table->id('leave_policy_id');
            $table->string('policy_name');
            $table->date('date')->default(DB::raw('CURRENT_DATE'));
            $table->text('description')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('leave_policy');
        Schema::dropIfExists('leave_type');
    }
};