import React from "react";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

export default function UpdateAttendanceModal({ open, onOpenChange, editRow, setEditRow, onSave }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Update Attendance</DialogTitle>
          <DialogDescription>
            Update the attendance record below.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block mb-2">Clock In</label>
              <Input
                type="time"
                value={toTimeValue(editRow?.clock_in) || ''}
                disabled={true}
                onChange={() => {}}
              />
            </div>
            <div>
              <label className="block mb-2">Clock Out</label>
              <Input
                type="time"
                value={toTimeValue(editRow?.clock_out) || ''}
                onChange={e => setEditRow({ ...editRow, clock_out: e.target.value })}
              />
            </div>
          </div>
          <Button type="submit">Save</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function toTimeValue(val) {
  if (!val) return '';
  // Handles both "HH:mm" and "HH:mm AM/PM" formats
  if (/^\d{1,2}:\d{2} ?(AM|PM)?$/i.test(val)) {
    let [time, ampm] = val.split(' ');
    let [h, m] = time.split(':');
    h = parseInt(h, 10);
    if (ampm) {
      if (ampm.toUpperCase() === 'PM' && h < 12) h += 12;
      if (ampm.toUpperCase() === 'AM' && h === 12) h = 0;
    }
    return `${h.toString().padStart(2, '0')}:${m}`;
  }
  return val;
}