import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import axios from "axios";
import { toast } from "react-hot-toast";
import { hr3 } from "@/api/hr3";

const backendUri = hr3.backend.uri;

const EditLeaveTypeModal = ({ open, onOpenChange, leaveTypeData, onSubmit }) => {
  const [form, setForm] = useState({
    name: "",
    description: "",
    maxDays: ""
  });

  useEffect(() => {
    if (leaveTypeData) {
      setForm({
        id: leaveTypeData.id || leaveTypeData.leave_type_id || "",
        name: leaveTypeData.name || "",
        description: leaveTypeData.description || "",
        maxDays: leaveTypeData.maxDays || ""
      });
    }
  }, [leaveTypeData]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.id) {
      toast.error("Leave Type ID is missing. Cannot update.");
      return;
    } else if (!form.name || !form.description || !form.maxDays) {
      toast.error("Please fill in all required fields.");
      return;
    }
    try {
      await axios.put(`/api/leavetypes/${form.id}`, form);
      if (onSubmit) await onSubmit(form);
      onOpenChange(false);
      toast.success("Leave type updated successfully");
    } catch (error) {
      toast.error("Failed to update leave type.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit Leave Type</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 p-4">
          <label htmlFor="name">Name:</label>
          <Input id="name" name="name" value={form.name} onChange={handleChange} placeholder="Leave Type Name" className="w-full p-2 border rounded" />
          <label htmlFor="description">Description:</label>
          <Textarea id="description" name="description" value={form.description} onChange={handleChange} placeholder="Description" className="w-full p-2 border rounded" />
          <label htmlFor="maxDays">Max Days:</label>
          <Input id="maxDays" name="maxDays" value={form.maxDays} onChange={handleChange} placeholder="Max Days" type="number" className="w-full p-2 border rounded" />
          <DialogFooter>
            <Button type="button" onClick={() => onOpenChange(false)} className="bg-gray-300">Cancel</Button>
            <Button type="submit" className="bg-blue-500 text-white">Save</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default EditLeaveTypeModal;