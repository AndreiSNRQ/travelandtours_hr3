import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogHeader, DialogTitle, DialogFooter, DialogPortal } from "@/components/ui/dialog";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { XIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import axios from "axios";
import { HR4 } from "@/api/HR4";
import { hr3 } from "@/api/hr3";
import { toast } from "react-hot-toast";

export default function AddRoll({ shift, onClose, onAssigned }) {
  const [numDriver, setNumDriver] = useState(1);
  const [availableEmployees, setAvailableEmployees] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchEmployees() {
      try {
        const res = await axios.get(HR4.backend.api.employees);
        const employees = Array.isArray(res.data.data) ? res.data.data : [];
        setAvailableEmployees(
          employees.filter(emp => emp.job_title_ref === "Driver")
        );
      } catch (err) {
        setAvailableEmployees([]);
      }
    }
    fetchEmployees();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const days = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];

      // ✅ Randomly select drivers
      const selectedDrivers = [...availableEmployees]
        .sort(() => 0.5 - Math.random())
        .slice(0, Number(numDriver));

      if (selectedDrivers.length < Number(numDriver)) {
        setError("Not enough available drivers.");
        setLoading(false);
        return;
      }

      // ✅ POST assignments
      for (const day of days) {
        for (const emp of selectedDrivers) {
          await axios.post(hr3.backend.api.schedule_employee, {
            shift_id: shift.shift_id,
            employee_code: emp.employee_code,
            day, // plain string
          });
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

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogPortal>
        <DialogPrimitive.Content
          className={cn(
            "bg-background data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 fixed top-[50%] left-[50%] z-50 grid w-full max-w-md translate-x-[-50%] translate-y-[-50%] gap-4 rounded-lg border p-6 shadow-lg duration-200"
          )}
        >
        <DialogHeader>
          <DialogTitle>Random Assign Drivers</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="font-semibold capitalize">
            Shift: {shift?.name}
          </div>

          <div>
            <label className="block mb-1 font-medium">
              Number of Drivers
              <span className="block text-sm text-gray-500">
                Total available: {availableEmployees.length}
              </span>
            </label>
            <Input
              type="number"
              min="1"
              max={availableEmployees.length}
              value={numDriver}
              onChange={e => setNumDriver(e.target.value)}
              required
            />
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
