import React, { useState, useEffect } from "react";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { hr3 } from "@/api/hr3";
import toast from "react-hot-toast";


export default function EditTimesheet({ isOpen, onClose, timesheetData, onUpdate }) {
  const [formData, setFormData] = useState({
    clock_in: "",
    clock_out: "",
    total_hours: "",
    over_time: "",
    total_late: "",
  });

  useEffect(() => {
    if (timesheetData) {
      setFormData({
        clock_in: timesheetData.clock_in || "",
        clock_out: timesheetData.clock_out || "",
        total_hours: timesheetData.total_hours || "",
        over_time: timesheetData.over_time || "",
        total_late: timesheetData.total_late || "",
      });
    }
  }, [timesheetData]);

  if (!isOpen) {
    return null;
  }

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.put(`${hr3.backend.api.attendance}/${timesheetData.attendance_id}`, formData);
      
      // Assuming the API returns the updated record
      onUpdate(res.data); 
      
      toast.success("Timesheet updated successfully");
      onClose();
    } catch (error) {
      console.error("Failed to update timesheet:", error);
      toast.error("Failed to save changes");
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Timesheet for {timesheetData?.name}</DialogTitle>
        </DialogHeader>
        
        <form id="timesheet-form" onSubmit={handleSave}>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="clock_in" className="text-right">
                Time In
              </Label>
              <Input
                id="clock_in"
                name="clock_in"
                type="time"
                value={formData.clock_in}
                onChange={handleChange}
                className="col-span-3"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="clock_out" className="text-right">
                Time Out
              </Label>
              <Input
                id="clock_out"
                name="clock_out"
                type="time"
                value={formData.clock_out}
                onChange={handleChange}
                className="col-span-3"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="total_hours" className="text-right">
                Total Hours
              </Label>
              <Input
                id="total_hours"
                name="total_hours"
                value={formData.total_hours}
                onChange={handleChange}
                className="col-span-3"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="over_time" className="text-right">
                Overtime
              </Label>
              <Input
                id="over_time"
                name="over_time"
                value={formData.over_time}
                onChange={handleChange}
                className="col-span-3"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="total_late" className="text-right">
                Late
              </Label>
              <Input
                id="total_late"
                name="total_late"
                value={formData.total_late}
                onChange={handleChange}
                className="col-span-3"
              />
            </div>
          </div>
        </form>

        <DialogFooter>
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="timesheet-form">
            Save Changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}