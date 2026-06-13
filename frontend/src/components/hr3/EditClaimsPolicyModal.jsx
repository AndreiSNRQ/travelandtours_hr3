import React, { useState, useEffect } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import axios from "axios";
import toast from "react-hot-toast";
import { hr3 } from "@/api/hr3";

const backendUri = hr3.backend.uri;

const EditClaimsPolicyModal = ({ open, onOpenChange, policyData, setPolicyData, onSubmit }) => {
  const [form, setForm] = useState({
    policy_name: "",
    description: "",
    date: ""
  });

  useEffect(() => {
    if (policyData) {
      setForm({
        id: policyData.id || policyData.policy_id || "",
        policy_name: policyData.policy_name || "",
        description: policyData.description || "",
        date: policyData.date || ""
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
      await axios.put(`${backendUri}/api/claims_policies/${form.id}`, form);
      await onSubmit(form);
      setPolicyData(form);
      onOpenChange(false);
      toast.success("Claim policy updated successfully.");
    } catch (error) {
      console.error("Error updating claim policy:", error);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={handleSubmit} className="space-y-4 p-4">
          <h2 className="text-lg font-bold mb-2">Edit Claims Policy</h2>
          <label htmlFor="policy_name">Policy Name:</label>
          <Input id="policy_name" name="policy_name" value={form.policy_name} onChange={handleChange} placeholder="Policy Name" className="w-full p-2 border rounded" />
          <label htmlFor="description">Description:</label>
          <Textarea id="description" name="description" value={form.description} onChange={handleChange} placeholder="Description" className="w-full p-2 border rounded" />
          <label htmlFor="date">Date:</label>
          <Input id="date" name="date" value={form.date} onChange={handleChange} placeholder="Date" type="date" className="w-full p-2 border rounded" />
          <div className="flex justify-end space-x-2">
            <Button type="button" onClick={() => onOpenChange(false)} className="bg-gray-300">Cancel</Button>
            <Button type="submit" className="bg-blue-500 text-white">Save</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default EditClaimsPolicyModal;