<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

class CreateScheduleEmployeeTable extends Migration
{
    public function up()
    {
        Schema::create('schedule_employee', function (Blueprint $table) {
            $table->bigIncrements('id');
            $table->unsignedBigInteger('shift_id');
            $table->string('employee_code');
            $table->string('day'); // monday, tuesday, etc.
            $table->timestamps();

            $table->foreign('shift_id')
                  ->references('shift_id')
                  ->on('shift')
                  ->onDelete('cascade');
        });

        /* =====================================================
           TRIGGERS (PROTECT AGAINST QUOTES)
        ====================================================== */

        DB::unprepared('
            CREATE TRIGGER remove_quotes_before_insert
            BEFORE INSERT ON schedule_employee
            FOR EACH ROW
            BEGIN
                SET NEW.day = REPLACE(NEW.day, \'"\', \'\');
                SET NEW.employee_code = REPLACE(NEW.employee_code, \'"\', \'\');
            END
        ');

        DB::unprepared('
            CREATE TRIGGER remove_quotes_before_update
            BEFORE UPDATE ON schedule_employee
            FOR EACH ROW
            BEGIN
                SET NEW.day = REPLACE(NEW.day, \'"\', \'\');
                SET NEW.employee_code = REPLACE(NEW.employee_code, \'"\', \'\');
            END
        ');
    }

    public function down()
    {
        // Drop triggers first (VERY IMPORTANT)
        DB::unprepared('DROP TRIGGER IF EXISTS remove_quotes_before_insert');
        DB::unprepared('DROP TRIGGER IF EXISTS remove_quotes_before_update');

        Schema::dropIfExists('schedule_employee');
    }
}
