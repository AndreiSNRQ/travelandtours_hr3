import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import axios from "axios";
import { hr3 } from "@/api/hr3";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, } from "@/components/ui/dialog";
import { toast } from 'react-hot-toast';


export default function LeaveConfig(){
const [isDeleteTypeDialogOpen, setIsDeleteTypeDialogOpen] = useState(false);
const [isDeletePolicyDialogOpen, setIsDeletePolicyDialogOpen] = useState(false);
const [deleteTypeId, setDeleteTypeId] = useState(null);
const [deletePolicyId, setDeletePolicyId] = useState(null);
const [isAddTypeModalOpen, setIsAddTypeModalOpen] = useState(false);
const [editLeaveTypeModalOpen, setEditLeaveTypeModalOpen] = useState(false);
const [editLeaveTypeData, setEditLeaveTypeData] = useState(null);
const [policies, setPolicies] = useState([]);
const [editLeavePolicyModalOpen, setEditLeavePolicyModalOpen] = useState(false);
const [leaveTypes, setLeaveTypes] = useState([]);
const [filterName, setFilterName] = useState("");
const [filterStatus, setFilterStatus] = useState("");
const [isSubmitting, setIsSubmitting] = useState(false);
const [newPolicy, setNewPolicy] = useState({ policy_name: "", date: "", description: "" });
const confirmDeleteType = (leave_id) => {
  setDeleteTypeId(leave_id);
  setIsDeleteTypeDialogOpen(true);
};

const confirmDeletePolicy = (leave_policy_id) => {
  setDeletePolicyId(leave_policy_id);
  setIsDeletePolicyDialogOpen(true);
};

const handleDeleteTypeConfirmed = async () => {
  try {
    await axios.delete(`${hr3.backend.api.leave_type}/${deleteTypeId}`);
    const res = await axios.get(hr3.backend.api.leave_type);
    setLeaveTypes(res.data);
    toast.success("Leave type deleted successfully");
  } catch (err) {
    toast.error("Failed to delete leave type");
  } finally {
    setIsDeleteTypeDialogOpen(false);
    setDeleteTypeId(null);
  }
};

const handleDeletePolicyConfirmed = async () => {
  try {
    await axios.delete(`${hr3.backend.api.leave_policy}/${deletePolicyId}`);
    const res = await axios.get(hr3.backend.api.leave_policy);
    setPolicies(res.data);
    toast.success("Leave policy deleted successfully");
  } catch (err) {
    toast.error("Failed to delete leave policy");
  } finally {
    setIsDeletePolicyDialogOpen(false);
    setDeletePolicyId(null);
  }
};
const [newType, setNewType] = useState({
    leave_name: "",
    type: "",
    eligibility: "",
    annual_allocation: "",
    accrual_type: "",
    max_carry_over: "",
    status: "",
    payable: "",
  });
// Add Leave Type
const handleAddType = async (e) => {
  e.preventDefault();
  if (isSubmitting) return; // Prevent multiple submissions
  setIsSubmitting(true);

  try {
    // Check for duplicate leave type
    const normalizeEligibility = (val) => Array.isArray(val) ? val.join(", ") : (val || "");
    const isDuplicate = leaveTypes.some((type) => {
      const nameMatch = (type.leave_name || "").toLowerCase() === (newType.leave_name || "").toLowerCase();
      const eligibilityMatch = normalizeEligibility(type.eligibility) === normalizeEligibility(newType.eligibility);
      const typeMatch = type.type === newType.type;
      const allocationMatch = String(type.annual_allocation || "") === String(newType.annual_allocation || "");
      const carryOverMatch = String(type.max_carry_over || "") === String(newType.max_carry_over || "");
      const accrualMatch = type.accrual_type === newType.accrual_type;
      const statusMatch = (type.status || "active") === (newType.status || "active");
      if (nameMatch) {
        console.log("Debug: eligibilityMatch=" + eligibilityMatch + ", typeMatch=" + typeMatch + ", allocationMatch=" + allocationMatch + ", accrualMatch=" + accrualMatch + ", carryOverMatch=" + carryOverMatch + ", statusMatch=" + statusMatch);
      }
      return nameMatch && eligibilityMatch && typeMatch && allocationMatch && accrualMatch && carryOverMatch && statusMatch;
    });
    if (isDuplicate) {
      toast.error("Leave type already exists");
      setIsAddTypeModalOpen(false);
      return;
    }

    // Save the new leave type
    const postRes = await axios.post(hr3.backend.api.leave_type, {
      leave_name: newType.leave_name,
      eligibility: Array.isArray(newType.eligibility) ? newType.eligibility.join(", ") : newType.eligibility,
      type: newType.type,
      annual_allocation: newType.annual_allocation,
      accrual_type: newType.accrual_type,
      max_carry_over: newType.max_carry_over,
      status: newType.status || "active",
      payable: newType.payable,
    });
    if (postRes.status !== 201 && postRes.status !== 200) throw new Error("Failed to save leave type");
    toast.success("Leave type added successfully");

    // Refresh leave types from backend
    const getRes = await axios.get(hr3.backend.api.leave_type);
    setLeaveTypes(getRes.data);

    setNewType({
      leave_name: "",
      type: "",
      eligibility: "",
      annual_allocation: "",
      accrual_type: "",
      max_carry_over: "",
      status: "",
    });
    setIsAddTypeModalOpen(false);
  } catch (err) {
    if (err.response && err.response.data && err.response.data.message) {
      toast.error(`Failed to add leave type: ${err.response.data.message}`);
    } else {
      toast.error("Failed to add leave type");
    }
    setIsAddTypeModalOpen(false);
  } finally {
    setIsSubmitting(false); // Reset isSubmitting state
  }
};
useEffect(() => {
  async function fetchLeaveTypes() {
    try {
      const response = await axios.get(hr3.backend.api.leave_type);
      let types = [];
      if (Array.isArray(response.data)) {
        types = response.data;
      } else if (response.data && Array.isArray(response.data.data)) {
        types = response.data.data;
      }
      setLeaveTypes(types);
    } catch (error) {
      toast.error('Failed to fetch leave types:', error);
      setLeaveTypes([]);
    }
  }
  fetchLeaveTypes();
}, []);

useEffect(() => {
  async function fetchLeavePolicies() {
    try {
      const response = await axios.get(hr3.backend.api.leave_policy);
      let policies = [];
      if (Array.isArray(response.data)) {
        policies = response.data;
      } else if (response.data && Array.isArray(response.data.data)) {
        policies = response.data.data;
      }
      setPolicies(policies);
    } catch (error) {
      console.error('Failed to fetch leave policies:', error);
      setPolicies([]);
    }
  }
  fetchLeavePolicies();
}, []);

useEffect(() => {
  async function fetchLeaveTypes() {
    try {
      const response = await axios.get(hr3.backend.api.leave_type);
      let types = [];
      if (Array.isArray(response.data)) {
        types = response.data;
      } else if (response.data && Array.isArray(response.data.data)) {
        types = response.data.data;
      }
      setLeaveTypes(types);
    } catch (error) {
      toast.error('Failed to fetch leave types:', error);
      setLeaveTypes([]);
    }
  }
  fetchLeaveTypes();
}, []);

const filteredTypes = leaveTypes.filter(
  (t) =>
    (filterName === "" ||
      t.name.toLowerCase().includes(filterName.toLowerCase())) &&
    (filterStatus === "" || t.status === filterStatus)
);
const filteredPolicies = policies.filter(
  (p) =>
    (filterName === "" ||
      p.policy_name.toLowerCase().includes(filterName.toLowerCase())) &&
    (filterStatus === "" || p.status === filterStatus)
);

// Add Leave Policy
const handleAddPolicy = async (e) => {
  e.preventDefault();
  if (isSubmitting) return; // Prevent multiple submissions
  setIsSubmitting(true);

  try {
    // Check for duplicate leave policy
    const isDuplicate = policies.some((policy) => {
      const nameMatch = (policy.policy_name || "").toLowerCase() === (newPolicy.policy_name || "").toLowerCase();
      const dateMatch = (policy.date || "") === (newPolicy.date || "");
      const descriptionMatch = (policy.description || "").toLowerCase() === (newPolicy.description || "").toLowerCase();
      return nameMatch && dateMatch && descriptionMatch;
    });

    if (isDuplicate) {
      toast.error("Leave policy already exists");
      return;
    }

    await axios.post(hr3.backend.api.leave_policy, newPolicy);
    toast.success("Leave policy added successfully");
    const res = await axios.get(hr3.backend.api.leave_policy);
    setPolicies(res.data);
  } catch (err) {
    toast.error("Failed to add leave policy");
  } finally {
    setIsSubmitting(false); // Reset isSubmitting state
  }
};

// Delete Leave Policy
const handleDeletePolicy = async (leave_policy_id) => {
  if (confirm("Delete this leave policy?")) {
    try {
      await axios.delete(`${hr3.backend.api.leave_policy}/${leave_policy_id}`);
      const res = await axios.get(hr3.backend.api.leave_policy);
      setPolicies(res.data);
      toast.success("Leave policy deleted successfully");
    } catch (err) {
      toast.error("Failed to delete leave policy");
    }
  }
};

// Delete Leave Type
const handleDeleteType = async (leave_id) => {
  if (confirm("Delete this leave type?")) {
    try {
      await axios.delete(`${hr3.backend.api.leave_type}/${leave_id}`);
      const res = await axios.get(hr3.backend.api.leave_type);
      setLeaveTypes(res.data);
      toast.success("Leave type deleted successfully");
    } catch (err) {
      toast.error("Failed to delete leave type");
    }
  }
};
const handleUpdateType = async (e) => {
  e.preventDefault();
  if (!editLeaveTypeData || !editLeaveTypeData.leave_id) {
    toast.error("Leave Type ID is missing. Cannot update.");
    return;
  }
  // Ensure accrual_type is never null or empty
  const updatedData = {
    ...editLeaveTypeData,
    leave_name: newType.leave_name,
    type: newType.type,
    eligibility: Array.isArray(newType.eligibility) ? newType.eligibility.join(", ") : newType.eligibility,
    annual_allocation: newType.annual_allocation,
    accrual_type: newType.accrual_type || "monthly",
    max_carry_over: newType.max_carry_over,
    status: newType.status,
  };
  try {
    const putRes = await axios.put(`${hr3.backend.api.leave_type}/${editLeaveTypeData.leave_id}`, updatedData);
    if (putRes.status !== 200 && putRes.status !== 201) throw new Error("Failed to update leave type");
    toast.success("Leave type updated successfully");
    // refresh leave types from backend
    const getRes = await axios.get(hr3.backend.api.leave_type);
    setLeaveTypes(getRes.data);
    setEditLeaveTypeModalOpen(false);
    setEditLeaveTypeData(null);
    setNewType({
      leave_name: "",
      type: "",
      eligibility: "",
      annual_allocation: "",
      accrual_type: "",
      max_carry_over: "",
      status: "",
    });
  } catch (err) {
    if (err.response && err.response.data && err.response.data.message) {
      toast.error(`Failed to update leave type: ${err.response.data.message}`);
    } else {
      toast.error("Failed to update leave type");
    }
    setEditLeaveTypeModalOpen(false);
  }
};
useEffect(() => {
  if (editLeaveTypeModalOpen && editLeaveTypeData) {
    setNewType({
      leave_name: editLeaveTypeData.leave_name || "",
      type: editLeaveTypeData.type || "",
      eligibility: editLeaveTypeData.eligibility ? editLeaveTypeData.eligibility.split(", ") : [],
      annual_allocation: editLeaveTypeData.annual_allocation || "",
      accrual_type: editLeaveTypeData.accrual_type || "",
      max_carry_over: editLeaveTypeData.max_carry_over || "",
      status: editLeaveTypeData.status || "",
    });
  }
}, [editLeaveTypeModalOpen, editLeaveTypeData]);
const handleUpdatePolicy = async (e) => {
  e.preventDefault();
  try {
    await axios.put(`${hr3.backend.api.leave_policy}/${newPolicy.leave_policy_id}`, newPolicy);
    toast.success("Leave policy updated successfully");
    const res = await axios.get(hr3.backend.api.leave_policy);
    setPolicies(res.data);
    setEditLeavePolicyModalOpen(false);
  } catch (err) {
    toast.error("Failed to update leave policy");
    setEditLeavePolicyModalOpen(false)
  }
};
return (
<Tabs defaultValue="types">
    <TabsList className="w-full ">
    <TabsTrigger className="hover:border-[#dd06c5] border-2" value="types">Leave Types</TabsTrigger>
    <TabsTrigger className="hover:border-[#dd06c5] border-2" value="policy">Leave Policy</TabsTrigger>
    </TabsList>
    <TabsContent value="types">
    <div className="grid md:grid-rows-2 gap-2 max-h-170 min-h-170 overflow-y-auto mt-2">
        <fieldset className="space-y-2 bg-[#fafafa] p-3 rounded-lg border">
        <legend className="text-md font-semibold">Leave Types and Actions</legend>
        <div className="overflow-x-auto overflow-y-auto rounded-lg max-h-[290px]">
             <Table className="w-full">
             <TableHeader>
                 <TableRow>
                     <TableHead>Name</TableHead>
                     <TableHead>Eligibility</TableHead>
                     <TableHead>Type</TableHead>
                     <TableHead>Annual Allocation</TableHead>
                     <TableHead>Accrual Type</TableHead>
                     <TableHead>Max Carryover</TableHead>
                     <TableHead>Status</TableHead>
                     <TableHead>Payable</TableHead>
                     <TableHead className="text-center">Actions</TableHead>
                 </TableRow>
             </TableHeader>
             <TableBody>
                 {filteredTypes.map((t) => (
                 <TableRow key={t.leave_id}>
                     <TableCell>{t.leave_name}</TableCell>
                     <TableCell className="capitalize">{t.eligibility}</TableCell>
                     <TableCell className="capitalize">{t.type}</TableCell> 
                     <TableCell className="capitalize">{t.annual_allocation}</TableCell>
                     <TableCell className="capitalize">{t.accrual_type}</TableCell>
                     <TableCell className="capitalize">{t.max_carry_over}</TableCell>
                     <TableCell className="capitalize">{t.status}</TableCell>
                     <TableCell className="capitalize">{t.payable}</TableCell>
                     <TableCell className="flex gap-2 justify-center">
                     <Button size="sm" className="rounded-full" onClick={() => confirmDeleteType(t.leave_id)}> Delete </Button>
                     <Button size="sm" className="rounded-full bg-yellow-400 text-black hover:bg-yellow-500" onClick={() => { setEditLeaveTypeData(t); setEditLeaveTypeModalOpen(true); }}>
                         Edit
                     </Button>
                     </TableCell>
                 </TableRow>
                 ))}
                 {filteredTypes.length === 0 && (
                 <TableRow>
                     <TableCell colSpan="7" className="text-center py-4 text-gray-500">
                     No policies found.
                     </TableCell>
                 </TableRow>
                 )}
             </TableBody>
             </Table>
         </div>
         </fieldset>

         <fieldset className="bg-[#fcfcfc] p-3 rounded-lg border">
           <legend className="text-md font-semibold">Leave Type Form</legend>
           <div className="space-x-2">
               <form onSubmit={editLeaveTypeModalOpen ? handleUpdateType : handleAddType} className="space-y-3">
               <div className="grid md:grid-cols-2 gap-5">
                   <div className="">
                       <label htmlFor="">Leave Name:</label>
                       <Input className="" placeholder="Type Name" value={newType.leave_name || ''} onChange={(e) => setNewType({ ...newType, leave_name: e.target.value })} required />
                   </div>
                   <div className="">
                       <label>Eligibility:</label>
                       <div className="flex flex-wrap items-center gap-3 border rounded-sm p-2 px-3 text-sm shadow-xs">
                           <div className="flex gap-2">
                               <input type="checkbox" name="eligibility" value="All" disabled={newType.eligibility && newType.eligibility.length > 0 && !newType.eligibility.includes("All")} checked={newType.eligibility && newType.eligibility.includes("All")} onChange={(e) => {
                                   const value = e.target.value;
                                   setNewType((prev) => ({
                                   ...prev,
                                   eligibility: prev.eligibility.includes(value)
                                       ? prev.eligibility.filter((item) => item !== value)
                                       : (prev.eligibility.length === 0 ? [value] : [value, ...prev.eligibility]),
                                   }));
                                   // If "All" is checked, uncheck others
                                   if (e.target.checked) {
                                       setNewType((prev) => ({
                                           ...prev,
                                           eligibility: ["All","Casual", "Probationary", "Part-Time", "Intern/OJT"],
                                       }));
                                   }
                               }}
                               />
                               <label htmlFor="">All</label>
                           </div>
                           <div className="flex gap-2">
                               <input type="checkbox" name="eligibility" value="Casual" disabled={newType.eligibility && newType.eligibility.includes("All")} checked={newType.eligibility && newType.eligibility.includes("Casual")} onChange={(e) => {
                                   const value = e.target.value;
                                   setNewType((prev) => ({
                                   ...prev,
                                   eligibility: prev.eligibility.includes(value)
                                       ? prev.eligibility.filter((item) => item !== value)
                                       : [...prev.eligibility, value],
                                   }));
                               }}
                               />
                               <label htmlFor="">Casual</label>
                           </div>
                           <div className="flex gap-2">
                               <input type="checkbox" name="eligibility" value="Probationary" disabled={newType.eligibility && newType.eligibility.includes("All")} checked={newType.eligibility && newType.eligibility.includes("Probationary")} onChange={(e) => {
                                   const value = e.target.value;
                                   setNewType((prev) => ({
                                   ...prev,
                                   eligibility: prev.eligibility.includes(value)
                                       ? prev.eligibility.filter((item) => item !== value)
                                       : [...prev.eligibility, value],
                                   }));
                               }}
                               />
                               <label htmlFor="">Probationary</label>
                           </div>
                           <div className="flex gap-2">
                               <input type="checkbox" name="eligibility" value="Part-Time" disabled={newType.eligibility && newType.eligibility.includes("All")} checked={newType.eligibility && newType.eligibility.includes("Part-Time")} onChange={(e) => {
                                   const value = e.target.value;
                                   setNewType((prev) => ({
                                   ...prev,
                                   eligibility: prev.eligibility.includes(value)
                                       ? prev.eligibility.filter((item) => item !== value)
                                       : [...prev.eligibility, value],
                                   }));
                               }}
                               />
                               <label htmlFor="">Part-Time</label>
                           </div>
                           <div className="flex gap-2">
                               <input type="checkbox" name="eligibility" value="Intern/OJT" disabled={newType.eligibility && newType.eligibility.includes("All")} checked={newType.eligibility && newType.eligibility.includes("Intern/OJT")} onChange={(e) => {
                                   const value = e.target.value;
                                   setNewType((prev) => ({
                                   ...prev,
                                   eligibility: prev.eligibility.includes(value)
                                       ? prev.eligibility.filter((item) => item !== value)
                                       : [...prev.eligibility, value],
                                   }));
                               }}
                               />
                               <label htmlFor="">Intern/OJT</label>
                           </div>
                       </div>
                   </div>
               </div>
               <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                   <div className="">
                   <label htmlFor="">Type of Leave:</label>
                   <select value={newType.type} onChange={(e) => setNewType({ ...newType, type: e.target.value })} required className="border rounded-md px-3 py-2 w-full">
                       <option value="">Select if Mandatory or Optional</option>
                       <option value="optional">Optional</option>
                       <option value="mandatory">Mandatory</option>
                   </select>
                   </div>
                   <div>
                   <label htmlFor="">Total Days Allocated Annually: </label>
                   <Input type="number" min="1" max="150"
                   placeholder="Total Days Allocated Annually" value={newType.annual_allocation} onChange={(e) => setNewType({ ...newType, annual_allocation: e.target.value })} required/>
                   </div>
               </div>
               <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                   <div>
                   <label htmlFor="">Accrual Type:</label>
                   <select value={newType.accrual_type || ""} onChange={(e) => setNewType({ ...newType, accrual_type: e.target.value })} required className="border rounded-md px-3 py-2 w-full">
                       <option value="">Select Accrual Type</option>
                       <option value="annual">Annual (Total annual allocation at once)</option>
                       <option value="monthly">Monthly (1 day per month)</option>
                       <option value="semi-monthly">Semi-Monthly (0.5 every cutoff)</option>
                   </select>
                   </div>
                   <div>
                   <label htmlFor="">Max Carry Over Days:</label>
                   <Input type="number" min="1" max="150" placeholder="Max Carry Over Days" value={newType.max_carry_over} onChange={(e) => setNewType({ ...newType, max_carry_over: e.target.value })} required/>
                   </div>
               </div>
               <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                   <div className="">
                       <label htmlFor="">Status:</label>
                       <select value={newType.status || "active"} onChange={(e) => setNewType({ ...newType, status: e.target.value })} required className="border rounded-md px-3 py-2 w-full">
                           <option value="">Select Status</option>
                           <option value="active">Active</option>
                           <option value="inactive">Inactive</option>
                       </select>
                   </div>
                   <div className="">
                       <label htmlFor="">Payable:</label>
                       <select value={newType.payable || ""} onChange={(e) => setNewType({ ...newType, payable: e.target.value })} required className="border rounded-md px-3 py-2 w-full">
                           <option value="">Select if Payable or Not</option>
                           <option value="Payable">Payable</option>
                           <option value="Not Payable">Not Payable</option>
                       </select>
                   </div>
                   {editLeavePolicyModalOpen && (
                       <DialogFooter className="flex justify-end">
                           <Button type="submit" className="bg-blue-500 text-white" disabled={isSubmitting}> {isSubmitting ? "Saving..." : "Save"} </Button>
                       </DialogFooter>
                   )}
                   {!editLeavePolicyModalOpen && (
                       <DialogFooter className="flex justify-end">
                           <Button type="submit" className="bg-blue-500 text-white" disabled={isSubmitting}> {isSubmitting ? "Saving..." : "Save"} </Button>
                       </DialogFooter>
                   )}
               </div>
               </form>
           </div>
         </fieldset>
     </div>
     </TabsContent>
     <TabsContent value="policy">
     <div className="grid md:grid-rows-2 gap-2 max-h-170 min-h-170 overflow-y-auto mt-2">
         <fieldset className="bg-[#fafafa] p-3 rounded-lg border">
           <legend className="text-md font-semibold">Leave Policy</legend>
           <div className="overflow-auto rounded-lg max-h-[298px]">
               <Table className="w-full">
               <TableHeader>
                   <TableRow>
                       <TableHead>Name</TableHead>
                       <TableHead>Date</TableHead>
                       <TableHead>Description</TableHead>
                       <TableHead className="w-1/8 text-center">Actions</TableHead>
                   </TableRow>
               </TableHeader>
               <TableBody>
                   {filteredPolicies.map((p) => (
                   <TableRow key={p.leave_policy_id}>
                       <TableCell>{p.policy_name}</TableCell>
                       <TableCell>{p.date ? p.date.split('T')[0] : ''}</TableCell>
                       <TableCell style={{maxWidth: '390px', width: 'auto', whiteSpace: 'normal', overflowWrap: 'break-word'}} className="text-ellipsis">{p.description}</TableCell>
                       <TableCell className="flex gap-2">
                       <Button size="sm" className="rounded-full" onClick={() => confirmDeletePolicy(p.leave_policy_id)}> Delete </Button>
                       <Button size="sm" className="rounded-full bg-yellow-400 text-black hover:bg-yellow-500" onClick={() => { setNewPolicy(p); setEditLeavePolicyModalOpen(true); }}>
                           Edit
                       </Button>
                       </TableCell>
                   </TableRow>
                   ))}
                   {filteredPolicies.length === 0 && (
                   <TableRow>
                       <TableCell colSpan="6" className="text-center py-4 text-gray-500">
                       No policies found.
                       </TableCell>
                   </TableRow>
                   )}
               </TableBody>
               </Table>
           </div>
         </fieldset>
         <div className="">
           <fieldset className="bg-[#fcfcfc] p-3 rounded-lg border">
             <legend className="text-md font-semibold">Leave Policy Form</legend>
             <div>
                 <form onSubmit={editLeavePolicyModalOpen ? handleUpdatePolicy : handleAddPolicy} className="space-y-3">
                 <div className="grid grid-cols-2 gap-5">
                     <div>
                     <label htmlFor="">Policy Name:</label>
                     <Input placeholder="Policy Name" value={newPolicy.policy_name} onChange={(e) => setNewPolicy({ ...newPolicy, policy_name: e.target.value })} required />
                     </div>
                     <div>
                     <label htmlFor="">Date:</label>
                     <Input min="2025-01-01" type="date" value={newPolicy.date ? newPolicy.date.split('T')[0] : ''} onChange={(e) => setNewPolicy({ ...newPolicy, date: e.target.value })} />
                     </div>
                 </div>
                 <textarea className="border rounded-md px-3 py-2 w-full" placeholder="Description" value={newPolicy.description} onChange={(e) => setNewPolicy({ ...newPolicy, description: e.target.value })} required />
                 <DialogFooter>
                     <Button type="submit" className="bg-blue-500 text-white" disabled={isSubmitting}> {isSubmitting ? "Saving..." : "Save"} </Button>
                 </DialogFooter>
             </form>
             </div>
           </fieldset>
         </div>
     </div>
     </TabsContent>

     {/* Delete Leave Type Dialog */}
     <Dialog open={isDeleteTypeDialogOpen} onOpenChange={setIsDeleteTypeDialogOpen}>
         <DialogContent>
             <DialogHeader>
             <DialogTitle>Confirm Delete</DialogTitle>
             <DialogDescription>Are you sure you want to delete this leave type?</DialogDescription>
             </DialogHeader>
             <DialogFooter>
             <Button onClick={() => setIsDeleteTypeDialogOpen(false)}>Cancel</Button>
             <Button onClick={handleDeleteTypeConfirmed} className="bg-red-500 text-white">Delete</Button>
             </DialogFooter>
         </DialogContent>
         </Dialog>
         {/* Delete Leave Policy Dialog */}
         <Dialog open={isDeletePolicyDialogOpen} onOpenChange={setIsDeletePolicyDialogOpen}>
         <DialogContent>
             <DialogHeader>
             <DialogTitle>Confirm Delete</DialogTitle>
             <DialogDescription>Are you sure you want to delete this leave policy?</DialogDescription>
             </DialogHeader>
             <DialogFooter>
             <Button onClick={() => setIsDeletePolicyDialogOpen(false)}>Cancel</Button>
             <Button onClick={handleDeletePolicyConfirmed} className="bg-red-500 text-white">Delete</Button>
             </DialogFooter>
         </DialogContent>
     </Dialog>
</Tabs>


);}