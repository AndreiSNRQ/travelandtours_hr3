<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

class CreateAttendanceTable extends Migration
{
    public function up()
    {
        /* ===============================
           ATTENDANCE TABLE
        ================================ */
        Schema::create('attendance', function (Blueprint $table) {
            $table->id('attendance_id');
            $table->string('employee_code'); // can be duplicated
            $table->date('date')->default(DB::raw('CURRENT_DATE'))->comment('Auto-filled date');
            $table->time('clock_in')->nullable();
            $table->time('clock_out')->nullable();
            $table->decimal('total_hours', 5, 2)->nullable();
            $table->decimal('over_time', 5, 2)->nullable();
            $table->decimal('total_late', 5, 2)->nullable();
            $table->enum('status', ['pending', 'approved'])->default('pending');
            $table->string('remarks')->nullable();
            $table->timestamps();

            $table->index(['status', 'date']);
        });

        /* ===============================
           ENABLE EVENT SCHEDULER
        ================================ */
        DB::statement("SET GLOBAL event_scheduler = ON");

        /* ===============================
           TRIGGER: ATTENDANCE → TIMESHEETS
        ================================ */
        DB::unprepared("
            DROP TRIGGER IF EXISTS trg_attendance_approved_to_timesheet;
            CREATE TRIGGER trg_attendance_approved_to_timesheet
            AFTER UPDATE ON attendance
            FOR EACH ROW
            BEGIN
                IF NEW.status = 'approved' AND OLD.status <> 'approved' THEN
                    IF NOT EXISTS (
                        SELECT 1 FROM timesheets
                        WHERE attendance_id = NEW.attendance_id
                    ) THEN
                        INSERT INTO timesheets (
                            attendance_id,
                            employee_code,
                            `date`,
                            clock_in,
                            clock_out,
                            total_hours,
                            over_time,
                            total_late,
                            remarks,
                            created_at,
                            updated_at
                        ) VALUES (
                            NEW.attendance_id,
                            NEW.employee_code,
                            NEW.`date`,
                            NEW.clock_in,
                            NEW.clock_out,
                            IFNULL(NEW.total_hours, 0),
                            IFNULL(NEW.over_time, 0),
                            IFNULL(NEW.total_late, 0),
                            NEW.remarks,
                            NOW(),
                            NOW()
                        );
                    END IF;
                END IF;
            END
        ");

        /* ===============================
           AUTO DELETE AFTER 1 YEAR
        ================================ */
        DB::unprepared("
            DROP EVENT IF EXISTS ev_cleanup_attendance;
            CREATE EVENT ev_cleanup_attendance
            ON SCHEDULE EVERY 1 DAY
            DO
                DELETE FROM attendance
                WHERE `date` < DATE_SUB(CURDATE(), INTERVAL 1 YEAR);
        ");

        DB::unprepared("
            DROP EVENT IF EXISTS ev_cleanup_timesheets;
            CREATE EVENT ev_cleanup_timesheets
            ON SCHEDULE EVERY 1 DAY
            DO
                DELETE FROM timesheets
                WHERE `date` < DATE_SUB(CURDATE(), INTERVAL 1 YEAR);
        ");
    }

    public function down()
    {
        DB::unprepared("DROP TRIGGER IF EXISTS trg_attendance_approved_to_timesheet");
        DB::unprepared("DROP EVENT IF EXISTS ev_cleanup_attendance");
        DB::unprepared("DROP EVENT IF EXISTS ev_cleanup_timesheets");

        Schema::dropIfExists('timesheets');
        Schema::dropIfExists('attendance');
    }
}
