import React from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function AddClaimsPolicyModal({ open, onOpenChange, onSubmit, policyData, setPolicyData }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Add Claims Policy</DialogTitle>
          <DialogDescription>Fill out the form to add a new claims policy.</DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="font-bold">Policy Name</label>
            <Input type="text" value={policyData.policy_name} onChange={e => setPolicyData({ ...policyData, policy_name: e.target.value })} required />
          </div>
          <div>
            <label className="font-bold">Description</label>
            <Input type="text" value={policyData.description} onChange={e => setPolicyData({ ...policyData, description: e.target.value })} required />
          </div>
          <div>
            <label className="font-bold">Date</label>
            <Input type="date" value={policyData.date} onChange={e => setPolicyData({ ...policyData, date: e.target.value })} required />
          </div>
          <Button type="submit" className="w-full bg-blue-600 text-white">Submit</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}