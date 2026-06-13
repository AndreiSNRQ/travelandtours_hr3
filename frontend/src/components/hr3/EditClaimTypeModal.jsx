import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogTitle, } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";  
import axios from "axios";
import toast from "react-hot-toast";
import { hr3 } from "@/api/hr3";

const backendUri = hr3.backend.uri;

const EditClaimTypeModal = ({ open, onOpenChange, claimTypeData, onSubmit }) => {
  const [form, setForm] = useState({
    claim_name: "",
    eligibility: "",
    document: "",
    description: ""
  });

  useEffect(() => {
    if (claimTypeData) {
      setForm({
        id: claimTypeData.id || claimTypeData.claim_type_id || "",
        claim_name: claimTypeData.claim_name || "",
        eligibility: claimTypeData.eligibility || "",
        document: claimTypeData.document || "",
        description: claimTypeData.description || "",
        date: claimTypeData.date || ""
      });
    }
  }, [claimTypeData]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      // Save changes to DB using correct RESTful endpoint
      await axios.put(`${backendUri}/api/claim_types/${form.id}`, form);
      toast.success("Claim type updated successfully.");
      await onSubmit(form);
      setForm(form);
      onOpenChange(false);
    } catch (error) {
      toast.error("Failed to update claim type. " + error.message);
      console.log("Failed to update claim type. " + error.message);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle className="text-lg font-bold mb-2">Edit Claim Type</DialogTitle>
        <form onSubmit={handleSubmit} className="space-y-4 p-4">
          <Input name="claim_name" value={form.claim_name} onChange={handleChange} placeholder="Claim Name" className="w-full p-2 border rounded" />
          <Input name="eligibility" value={form.eligibility} onChange={handleChange} placeholder="Eligibility" className="w-full p-2 border rounded" />
          <Input name="document" value={form.document} onChange={handleChange} placeholder="Document" className="w-full p-2 border rounded" />
          <Textarea name="description" value={form.description} onChange={handleChange} placeholder="Description" className="w-full p-2 border rounded" />
          <div className="flex justify-end space-x-2">
            <Button type="button" onClick={() => onOpenChange(false)} className="bg-gray-300">Cancel</Button>
            <Button type="submit" className="bg-blue-500 text-white">Save</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default EditClaimTypeModal;