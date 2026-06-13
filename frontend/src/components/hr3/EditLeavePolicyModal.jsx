import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import axios from "axios";
import { toast } from "react-hot-toast";
import { hr3 } from "@/api/hr3";

const backendUri = hr3.backend.uri;


const EditLeavePolicyModal = ({ open, onOpenChange, policyData, onSubmit }) => {
  const [form, setForm] = useState({
    policy_name: "",
    description: "",
    date: ""
  });

  useEffect(() => {
    if (policyData) {
      setForm({
        id: policyData.id || policyData.leave_policy_id || "",
        policy_name: policyData.policy_name || "",
        description: policyData.description || "",
        date: policyData.date ? policyData.date.split('T')[0] : ""
      });
    }
  }, [policyData]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.id) {
      toast.error("Policy ID is missing. Cannot update.");
      return;
    } else if (!form.policy_name || !form.description || !form.date) {
      toast.error("Please fill in all required fields.");
      return;
    }
    try {
      await axios.put(`/api/leavepolicies/${form.id}`, form);
      if (onSubmit) await onSubmit(form);
      onOpenChange(false);
      toast.success("Leave policy updated successfully");
    } catch (error) {
      toast.error("Failed to update leave policy.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit Leave Policy</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 p-4">
          <label htmlFor="policy_name">Policy Name:</label>
          <Input id="policy_name" name="policy_name" value={form.policy_name} onChange={handleChange} placeholder="Policy Name" className="w-full p-2 border rounded" />
          <label htmlFor="description">Description:</label>
          <Textarea id="description" name="description" value={form.description} onChange={handleChange} placeholder="Description" className="w-full p-2 border rounded" />
          <label htmlFor="date">Date:</label>
          <Input id="date" name="date" value={form.date} onChange={handleChange} placeholder="Date" type="date" className="w-full p-2 border rounded" />
          <DialogFooter>
            <Button type="button" onClick={() => onOpenChange(false)} className="bg-gray-300">Cancel</Button>
            <Button type="submit" className="bg-blue-500 text-white">Save</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default EditLeavePolicyModal;