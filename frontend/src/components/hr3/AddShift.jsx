import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import axios from "axios";
import { hr3 } from "@/api/hr3";

export default function AddShift({ onClose, onCreated }) {
  const [title, setTitle] = useState("");
  const [timeStart, setTimeStart] = useState("");
  const [timeEnd, setTimeEnd] = useState("");
  const [dateStart, setDateStart] = useState("");
  const [dateEnd, setDateEnd] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const validate = () => {
    if (!title.trim()) return "Title is required.";
    if (!timeStart.match(/^\d{2}:\d{2}$/)) return "Time Start must be in HH:mm format.";
    if (!timeEnd.match(/^\d{2}:\d{2}$/)) return "Time End must be in HH:mm format.";
    if (dateStart && !dateStart.match(/^\d{4}-\d{2}-\d{2}$/)) return "Date Start must be in YYYY-MM-DD format.";
    if (dateEnd && !dateEnd.match(/^\d{4}-\d{2}-\d{2}$/)) return "Date End must be in YYYY-MM-DD format.";
    if (dateStart && dateEnd && dateStart > dateEnd) return "Date End must be after or equal to Date Start.";
    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }
    setLoading(true);
    setError("");
    try {
      await axios.post(hr3.backend.api.shift, {
        name: title,
        time_start: timeStart,
        time_end: timeEnd,
        date_start: dateStart || null,
        date_end: dateEnd || null,
      });
      if (onCreated) onCreated();
    } catch (err) {
      setError("Failed to save shift. Please check your input and try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Add New Shift</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block mb-1 font-medium">Title</label>
            <Input value={title} onChange={e => setTitle(e.target.value)} required placeholder="Shift Title" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block mb-1 font-medium">Time Start</label>
              <Input type="time" value={timeStart} onChange={e => setTimeStart(e.target.value)} required />
            </div>
            <div>
              <label className="block mb-1 font-medium">Time End</label>
              <Input type="time" value={timeEnd} onChange={e => setTimeEnd(e.target.value)} required />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block mb-1 font-medium">From</label>
              <Input type="date" value={dateStart} onChange={e => setDateStart(e.target.value)} />
            </div>
            <div>
              <label className="block mb-1 font-medium">To</label>
              <Input type="date" value={dateEnd} onChange={e => setDateEnd(e.target.value)} />
            </div>
          </div>
          {error && <div className="text-red-600 text-sm">{error}</div>}
          <DialogFooter className="flex justify-end gap-2 mt-4">
            <Button type="button" variant="ghost" onClick={onClose} disabled={loading}>Cancel</Button>
            <Button type="submit" disabled={loading}>{loading ? "Saving..." : "Save Shift"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}