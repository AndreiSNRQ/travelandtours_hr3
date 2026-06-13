<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateLeaveBalancesTable extends Migration
{
    public function up()
    {
        Schema::create('leave_balances', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('leave_id');
            $table->string('employee_code');
            $table->json('allocated_days'); // dates as JSON array
            $table->integer('used'); // count of allocated_days
            $table->timestamps();
            $table->foreign('leave_id')->references('leave_id')->on('leave_requests')->onDelete('cascade');
        });
    }

    public function down()
    {
        Schema::dropIfExists('leave_balances');
    }
}