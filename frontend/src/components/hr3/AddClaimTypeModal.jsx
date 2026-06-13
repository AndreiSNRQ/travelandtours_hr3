import React from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function AddClaimTypeModal({ open, onOpenChange, onSubmit, claimTypeData, setClaimTypeData }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Add Claim Type</DialogTitle>
          <DialogDescription>Fill out the form to add a new claim type.</DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="font-bold">Claim Name</label>
            <Input type="text" value={claimTypeData.claim_name} onChange={e => setClaimTypeData({ ...claimTypeData, claim_name: e.target.value })} required />
          </div>
          <div>
            <label className="font-bold">Eligibility</label>
            <Input type="text" value={claimTypeData.eligibility} onChange={e => setClaimTypeData({ ...claimTypeData, eligibility: e.target.value })} required />
          </div>
          <div>
            <label className="font-bold">Document</label>
            <Input type="text" value={claimTypeData.document} onChange={e => setClaimTypeData({ ...claimTypeData, document: e.target.value })} />
          </div>
          <div>
            <label className="font-bold">Description</label>
            <Input type="text" value={claimTypeData.description} onChange={e => setClaimTypeData({ ...claimTypeData, description: e.target.value })} />
          </div>
          <Button type="submit" className="w-full bg-blue-600 text-white">Submit</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}