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
        Schema::create('claim_types', function (Blueprint $table) {
            $table->id();
            $table->string('claim_name');
            $table->text('eligibility');
            $table->string('document')->nullable();
            $table->text('description')->nullable();
            $table->timestamps();
        });

        Schema::create('claims_policy', function (Blueprint $table) {
            $table->bigIncrements('policy_id');
            $table->string('policy_name');
            $table->text('description');
            $table->date('date');
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('claim_types');
        Schema::dropIfExists('claims_policy');
    }
};