import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogHeader, DialogTitle, DialogFooter, DialogPortal } from "@/components/ui/dialog";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { XIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import axios from "axios";
import { hr3 } from "@/api/hr3";
import { HR4 } from "@/api/HR4";
import { toast } from "react-hot-toast";

export default function AddRollOffice({ shift, onClose, onAssigned }) {
  const [availableEmployees, setAvailableEmployees] = useState([]);
  const [departmentList, setDepartmentList] = useState([]);
  const [numDept, setNumDept] = useState({});
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState("");

  /* =====================================================
     FETCH EMPLOYEES ONCE
  ====================================================== */
  useEffect(() => {
    async function fetchEmployees() {
      setInitialLoading(true);
      try {
        const res = await axios.get(HR4.backend.api.employees);
        const employees = Array.isArray(res.data.data) ? res.data.data : [];

        setAvailableEmployees(employees);

        const departments = [
          ...new Set(
            employees
              .filter(emp => emp.job_title_ref !== "Driver")
              .map(emp => emp.department_name || "Other")
          )
        ];

        setDepartmentList(departments);

        const initialCounts = {};
        departments.forEach(dept => {
          initialCounts[dept] = 1;
        });

        setNumDept(initialCounts);
      } catch (err) {
        console.error(err);
        setAvailableEmployees([]);
        setDepartmentList([]);
        toast.error("Failed to load departments");
      } finally {
        setInitialLoading(false);
      }
    }

    fetchEmployees();
  }, []);

  /* =====================================================
     SUBMIT HANDLER (FIXED)
  ====================================================== */
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const assignedIds = new Set();
      const days = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

      if (shift?.shift_id) {
        const res = await axios.get(hr3.backend.api.assigned_employee_today);
        const assignments = Array.isArray(res.data.data) ? res.data.data : [];

        assignments.forEach(item => {
          if (days.includes(item.day)) {
            assignedIds.add(item.employee_code);
          }
        });
      }

      const assignedDept = {};

      for (const dept of departmentList) {
        const availableDept = availableEmployees.filter(
          emp =>
            emp.department_name === dept && 
            emp.job_title_ref !== "Driver" &&
            !assignedIds.has(emp.employee_code)
        );

        if (availableDept.length < Number(numDept[dept])) {
          setError(`Not enough available employees for ${dept}.`);
          setLoading(false);
          return;
        }

        assignedDept[dept] = availableDept
          .sort(() => 0.5 - Math.random())
          .slice(0, Number(numDept[dept]));
      }

      /* ✅ CLEAN POST — NO STRINGIFY, NO SQL HACKS */
      for (const day of days) {
        for (const dept of departmentList) {
          for (const emp of assignedDept[dept]) {
            await axios.post(hr3.backend.api.schedule_employee, {
              shift_id: shift.shift_id,
              employee_code: emp.employee_code,
              day: day, // 🔥 guaranteed plain string
            });
          }
        }
      }

      toast.success("Auto assignment successful!");
      onClose?.();
      onAssigned?.();
    } catch (err) {
      console.error(err);
      toast.error("Auto assignment failed.");
    } finally {
      setLoading(false);
    }
  };

  /* =====================================================
     RENDER
  ====================================================== */
  const deptCounts = departmentList.reduce((acc, dept) => {
    acc[dept] = availableEmployees.filter(e => e.department_name === dept).length;
    if (!acc[dept]) acc[dept] = 0;
    return acc;
  }, {});

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogPortal>
        <DialogPrimitive.Content
          className={cn(
            "bg-background data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 fixed top-[50%] left-[50%] z-50 grid w-full max-w-md translate-x-[-50%] translate-y-[-50%] gap-4 rounded-lg border p-6 shadow-lg duration-200"
          )}
        >
        <DialogHeader>
          <DialogTitle>Random Assign Employees</DialogTitle>
        </DialogHeader>

        {initialLoading ? (
          <div className="items-center justify-center py-12 hidden">
            <div className="flex items-center gap-3">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
              <span className="text-lg">Loading departments...</span>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="font-semibold capitalize">
              Shift: {shift?.name}
            </div>

            <div className="min-h-48">
              <div className="grid grid-cols-2 gap-3">
                {departmentList.map((dept) => (
                  <div key={dept}>
                    <label className="block mb-1 font-medium">
                      {dept}
                      <span className="block text-sm text-gray-500">
                        Total employees: {deptCounts[dept]}
                      </span>
                    </label>
                    <Input
                      type="number"
                      min="0"
                      max={deptCounts[dept]}
                      value={numDept[dept] ?? 0}
                      onChange={(e) =>
                        setNumDept({ ...numDept, [dept]: e.target.value })
                      }
                      required
                    />
                  </div>
                ))}
              </div>
            </div>

            {error && <div className="text-red-600 text-sm">{error}</div>}

            <DialogFooter className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={onClose} disabled={loading}>
                Cancel
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? "Assigning..." : "Random Assign"}
              </Button>
            </DialogFooter>
          </form>
        )}
        <DialogPrimitive.Close
          className="ring-offset-background focus:ring-ring data-[state=open]:bg-accent data-[state=open]:text-muted-foreground absolute top-4 right-4 rounded-xs opacity-70 transition-opacity hover:opacity-100 focus:ring-2 focus:ring-offset-2 focus:outline-hidden disabled:pointer-events-none"
        >
          <XIcon className="size-4" />
          <span className="sr-only">Close</span>
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
      </DialogPortal>
    </Dialog>
  );
}