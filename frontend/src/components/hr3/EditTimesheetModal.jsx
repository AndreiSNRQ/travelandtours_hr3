import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useState } from "react";

export default function EditTimesheetModal({ open, onOpenChange, employee, onSave }) {
  const [formData, setFormData] = useState(employee);

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = () => {
    onSave(formData);
    onOpenChange(false);
  };

  if (!formData) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm md:max-w-md lg:max-w-md xl:max-w-[50%] ">
        <DialogHeader>
          <DialogTitle><span className="text-gray-600">{formData.name}</span> Timesheet</DialogTitle>
        </DialogHeader>

        <div className="space-y-3 py-3">
          <div className="flex justify-between">
            <label className="font-medium">Department:</label>
            <input
              type="text"
              className="border rounded-md px-2 py-1 w-40"
              value={formData.department}
              onChange={(e) => handleChange("department", e.target.value)}
              disabled={true}
            />
          </div>
          <div className="flex justify-between">
            <label className="font-medium">Time In:</label>
            <input
              type="time"
              className="border rounded-md px-2 py-1 w-40"
              value={formData.clock_in}
              onChange={(e) => handleChange("clock_in", e.target.value)}
            />
          </div>
          <div className="flex justify-between">
            <label className="font-medium">Time Out:</label>
            <input
              type="time"
              className="border rounded-md px-2 py-1 w-40"
              value={formData.clock_out}
              onChange={(e) => handleChange("clock_out", e.target.value)}
            />
          </div>
          <div className="flex justify-between">
            <label className="font-medium">Total Hours:</label>
            <input
              type="text"
              className="border rounded-md px-2 py-1 w-40"
              value={formData.total_hours}
              onChange={(e) => handleChange("total_hours", e.target.value)}
            />
          </div>
          <div className="flex justify-between">
            <label className="font-medium">Over Time:</label>
            <input
              type="text"
              className="border rounded-md px-2 py-1 w-40"
              value={formData.over_time}
              onChange={(e) => handleChange("over_time", e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="schedule">Schedule Time:</label>
            <input type="text" value={formData.schedule_time} onChange={(e) => handleChange("schedule_time", e.target.value)}/>
          </div>
          <div className="flex justify-between">
            <label className="font-medium">Remarks:</label>
            <input
              type="text"
              className="border rounded-md px-2 py-1 w-40"
              value={formData.remarks}
              placeholder="Add Remarks Here"
              onChange={(e) => handleChange("remarks", e.target.value)}
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 mt-4">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button className="bg-blue-500 text-white" onClick={handleSave}>
            Save
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
