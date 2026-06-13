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


export default function ClaimsConfig(){
const [isDeleteTypeDialogOpen, setIsDeleteTypeDialogOpen] = useState(false);
const [isDeletePolicyDialogOpen, setIsDeletePolicyDialogOpen] = useState(false);
const [deletePolicyId, setDeletePolicyId] = useState(null);
const [policies, setPolicies] = useState([]);
const [claimTypes, setClaimTypes] = useState([]); // Added state for claim types
const [editTypeModalOpen, setEditTypeModalOpen] = useState(false); // Added state for edit claim type modal
const [editTypeData, setEditTypeData] = useState(null); // Added state for edit claim type data
const [editPolicyData, setEditPolicyData] = useState(null); // Added state for edit claim policy data
const [policyEditMode, setPolicyEditMode] = useState(false);
const [isSubmitting, setIsSubmitting] = useState(false);
const [newPolicy, setNewPolicy] = useState({ policy_name: "", date: "", description: "" });
const [filterName, setFilterName] = useState("");
const [filterStatus, setFilterStatus] = useState("");
const [isAddPolicyModalOpen, setIsAddPolicyModalOpen] = useState(false);
const [deleteTypeId, setDeleteTypeId] = useState(null);

useEffect(() => {
  async function fetchClaimTypes() {
    try {
      const response = await axios.get(hr3.backend.api.claim_types);
      let records = [];
      if (Array.isArray(response.data)) {
        records = response.data;
      } else if (response.data?.data) {
        records = response.data.data;
      }
      setClaimTypes(records);
    } catch (error) {
      console.error("Error fetching claim types:", error);
      setClaimTypes([]);
    }
  }
  fetchClaimTypes();
}, []);

useEffect(() => {
  async function fetchClaimsPolicies() {
    try {
      const response = await axios.get(hr3.backend.api.claims_policy);
      let records = [];
      if (Array.isArray(response.data)) {
        records = response.data;
      } else if (response.data?.data) {
        records = response.data.data;
      }
      setPolicies(records);
    } catch (error) {
      console.error("Error fetching claims policies:", error);
      setPolicies([]);
    }
  }
  fetchClaimsPolicies();
}, []);

const filteredTypes = claimTypes.filter(
  (t) =>
    (filterName === "" ||
      t.claim_name.toLowerCase().includes(filterName.toLowerCase()))
);
const filteredPolicies = policies.filter(
  (p) =>
    (filterName === "" ||
      p.policy_name.toLowerCase().includes(filterName.toLowerCase()))
);

const confirmDeletePolicy = (policy_id) => {
  setDeletePolicyId(policy_id);
  setIsDeletePolicyDialogOpen(true);
};



// Add Leave Policy
const handleAddPolicy = async (e) => {
  e.preventDefault();
  if (isSubmitting) return; // Prevent multiple submissions
  setIsSubmitting(true);

  // Check for duplicate claim policy
  const isDuplicate = policies.some((policy) => {
    const nameMatch = (policy.policy_name || "").toLowerCase() === (newPolicy.policy_name || "").toLowerCase();
    const dateMatch = (policy.date || "") === (newPolicy.date || "");
    const descriptionMatch = (policy.description || "").toLowerCase() === (newPolicy.description || "").toLowerCase();
    return nameMatch && dateMatch && descriptionMatch;
  });

  if (isDuplicate) {
    toast.error("Claim policy already exists");
    setIsAddPolicyModalOpen(false);
    return;
  }

  try {
    await axios.post(hr3.backend.api.claims_policy, newPolicy);
    toast.success("Claim policy added successfully");
    const res = await axios.get(hr3.backend.api.claims_policy);
    setPolicies(res.data);
    setIsAddPolicyModalOpen(false);
  } catch (err) {
    toast.error("Failed to add claim policy");
  } finally {
    setIsSubmitting(false); // Reset isSubmitting state
  }
};

// Add Claim Type


const [claimTypeData, setClaimTypeData] = useState({
        claim_name: "",
        eligibility: "",
        document: "",
        description: "",
        date: ""
      });
const [editMode, setEditMode] = useState(false);
const handleEditTypeSubmit = async (editTypeData) => {
  console.log("Submitting edit for claim type:", editTypeData);
  if (isSubmitting) return;
  setIsSubmitting(true);
  try {
    // Prepare data to match backend API expectations
    const putData = {
      claim_name: editTypeData.claim_name,
      eligibility: Array.isArray(editTypeData.eligibility) ? editTypeData.eligibility.join(", ") : editTypeData.eligibility,
      document: Array.isArray(editTypeData.document) ? editTypeData.document.join(", ") : editTypeData.document,
      description: editTypeData.description,
      date: editTypeData.date
    };
    await axios.put(`${hr3.backend.api.claim_types}/${editTypeData.id || editTypeData.claim_type_id}`, putData);
    toast.success("Claim type updated successfully");
    // Refresh claim types list
    const response = await axios.get(hr3.backend.api.claim_types);
    setClaimTypes(response.data);
    setClaimTypeData({
            claim_name: "",
            eligibility: "",
            document: "",
            description: "",
            date: ""
          });
    setEditTypeModalOpen(false);
  } catch (error) {
    toast.error("Failed to update claim type");
  } finally {
    setIsSubmitting(false);
  }
};

const [isAddClaimTypeModalOpen, setIsAddClaimTypeModalOpen] = useState(false);
const handleClaimTypeSubmit = async (claimTypeData) => {
        try {
          // Prepare data to match backend API expectations
          const postData = {
            claim_name: claimTypeData.claim_name,
            eligibility: Array.isArray(claimTypeData.eligibility) ? claimTypeData.eligibility.join(", ") : claimTypeData.eligibility,
            document: Array.isArray(claimTypeData.document) ? claimTypeData.document.join(", ") : claimTypeData.document,
            description: claimTypeData.description,
            date: claimTypeData.date
          };
          await axios.post(hr3.backend.api.claim_types, postData);
          toast.success("Claim type added successfully");
          // Refresh claim types list
          const response = await axios.get(hr3.backend.api.claim_types);
          setClaimTypes(response.data);
          setClaimTypeData({
            claim_name: "",
            eligibility: "",
            document: "",
            description: "",
            date: ""
          });
          setIsAddClaimTypeModalOpen(false);
        } catch (error) {
          toast.error("Failed to add claim type");
        }
      };

const handleEditPolicySubmit = async (policyData) => {
  if (isSubmitting) return;
  setIsSubmitting(true);

  try {
    await axios.put(
      `${hr3.backend.api.claims_policy}/${policyData.id}`,
      {
        policy_name: policyData.policy_name,
        description: policyData.description,
        date: policyData.date,
      }
    );

    toast.success("Claim policy updated successfully");

    const res = await axios.get(hr3.backend.api.claims_policy);
    setPolicies(res.data);

    // RESET FORM (IMPORTANT)
    setPolicyData({ policy_name: "", description: "", date: "" });
    setPolicyEditMode(false);
  } catch (err) {
    toast.error("Failed to update claim policy");
  } finally {
    setIsSubmitting(false);
  }
};


const handleDeletePolicyConfirmed = async () => {
  try {
    await axios.delete(`${hr3.backend.api.claims_policy}/${deletePolicyId}`);
    const res = await axios.get(hr3.backend.api.claims_policy);
    setPolicies(res.data);
    toast.success("Claim policy deleted successfully");
  } catch (err) { toast.error("Failed to delete claim policy"); } finally { setIsDeletePolicyDialogOpen(false); setDeletePolicyId(null); }
};
const handleDeleteTypeConfirmed = async () => {
  if (!deleteTypeId) return;
  setIsSubmitting(true);
  try {
    await axios.delete(`${hr3.backend.api.claim_types}/${deleteTypeId}`);
    toast.success("Claim type deleted successfully");
    const response = await axios.get(hr3.backend.api.claim_types);
    setClaimTypes(response.data);
    setDeleteTypeId(null);
    setIsDeleteTypeDialogOpen(false);
  } catch (error) {
    toast.error("Failed to delete claim type");
  } finally {
    setIsSubmitting(false);
  }
};
  const [policyData, setPolicyData] = useState({
    policy_name: "",
    description: "",
    date: ""
  });
  
  const handleClaimsPolicySubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);
    // Validation
    if (!policyData.policy_name) {
      toast.error("Policy name is required.");
      setIsSubmitting(false);
      return;
    }
    // Date format validation (YYYY-MM-DD)
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(policyData.date)) {
      toast.error("Date must be in YYYY-MM-DD format.");
      setIsSubmitting(false);
      return;
    }
    try {
      await axios.post(hr3.backend.api.claims_policy, policyData);
      setIsAddPolicyModalOpen(false);
      setPolicyData({ policy_name: "", description: "", date: "" });
      setEditPolicyData(null);
      toast.success("Claims policy added successfully");
      // Optionally fetch updated list
      const response = await axios.get(hr3.backend.api.claims_policy);
      setPolicies(response.data);
    } catch (error) {
      console.error("Error storing claims policy:", error);
      toast.error("Failed to add claims policy");
    } finally {
      setIsSubmitting(false);
    }
  };

return (
<Tabs defaultValue="types">
    <TabsList className="w-full ">
    <TabsTrigger className="hover:border-[#dd06c5] border-2" value="types">Claim Types</TabsTrigger>
    <TabsTrigger className="hover:border-[#dd06c5] border-2" value="policy">Claim Policy</TabsTrigger>
    </TabsList>
    <TabsContent value="types">
    <div className="grid grid-rows-2 gap-2 max-h-180 min-h-180 overflow-y-auto mt-2">
        <fieldset className="space-y-2 bg-[#fafafa] p-3 rounded-lg border">
        <legend className="text-md font-semibold">Claim Types and Actions</legend>
          <div className="overflow-auto rounded-lg max-h-[290px]"> {/* Changed to Claim Types */}
              <Table className="w-full">
                <TableHeader>
                  <TableRow>
                    <TableHead className="">Name</TableHead> {/* Changed to Claim Types */}
                    <TableHead>Eligibility</TableHead> {/* Changed to Claim Types */}
                    <TableHead>Document Required</TableHead> {/* Changed to Claim Types */}
                    <TableHead>Description</TableHead> {/* Changed to Claim Types */}
                    <TableHead>Action</TableHead> {/* Changed to Claim Types */}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {claimTypes.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center">No claim types found.</TableCell>
                    </TableRow>
                  ) : (
                    claimTypes.map((type, idx) => (
                      <TableRow key={type.id || idx}>
                        <TableCell className="w-1/8">{type.claim_name}</TableCell>
                        <TableCell className="text-center">{Array.isArray(type.eligibility) ? type.eligibility.join(", ") : type.eligibility}</TableCell>
                        <TableCell className="max-w-md whitespace-normal wrap-break-word">{type.document}</TableCell>
                        <TableCell className="max-w-md whitespace-normal wrap-break-word">{type.description}</TableCell>
                        <TableCell className="space-x-2">
                          <Button className="rounded-full" onClick={() => { setClaimTypeData({ ...type, eligibility: Array.isArray(type.eligibility) ? type.eligibility : (type.eligibility ? type.eligibility.split(', ') : ""), document: Array.isArray(type.document) ? type.document : (type.document ? type.document.split(', ') : ""), id: type.id || type.claim_type_id }); setEditMode(true); }}>Edit</Button>
                          <Button className="rounded-full" onClick={() => { setDeleteTypeId(type.id); setIsDeleteTypeDialogOpen(true); }}>Delete</Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
          </div> {/* Changed to Claim Types */}
        </fieldset>
        
        <fieldset className="bg-[#fcfcfc] p-3 rounded-lg border">
        <legend className="text-md font-semibold">
            Claim Type Form
        </legend>
        <div className="space-x-2">
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); editMode ? handleEditTypeSubmit(claimTypeData) : handleClaimTypeSubmit(claimTypeData); }}>
            <div className="grid grid-cols-2 gap-5">
                <div>
                <label >Claim Type Name:</label>
                <Input type="text" value={claimTypeData.claim_name || ''} onChange={e => setClaimTypeData({ ...claimTypeData, claim_name: e.target.value })} required placeholder="e.g. Meal Allowance" />
              </div>
              <div className="">
                <label>Eligibility:</label>
                <div className="flex items-center gap-3 border rounded-sm p-2 px-3 text-sm shadow-xs">
                    <div className="flex gap-2">
                        <input type="checkbox" name="eligibility" value="All" checked={claimTypeData.eligibility && claimTypeData.eligibility.includes("All")} onChange={(e) => {
                            const value = e.target.value;
                            let newEligibility = claimTypeData.eligibility || [];
                            if (newEligibility.includes(value)) {
                                newEligibility = newEligibility.filter(item => item !== value);
                            } else {
                                newEligibility = value === "All" ? ["All", "Regular", "Probationary", "Part-Time", "Intern/OJT"] : [...newEligibility, value];
                            }
                            setClaimTypeData({ ...claimTypeData, eligibility: newEligibility });
                        }}
                        />
                        <label htmlFor="">All</label>
                    </div>
                    <div className="flex gap-2">
                        <input type="checkbox" name="eligibility" value="Regular" disabled={claimTypeData.eligibility && claimTypeData.eligibility.includes("All")} checked={claimTypeData.eligibility && claimTypeData.eligibility.includes("Regular")} onChange={(e) => {
                            const value = e.target.value;
                            setClaimTypeData((prev) => ({
                            ...prev,
                            eligibility: prev.eligibility.includes(value)
                                ? prev.eligibility.filter((item) => item !== value)
                                : [...prev.eligibility, value],
                            }));
                        }}
                        />
                        <label htmlFor="">Regular</label>
                    </div>
                    <div className="flex gap-2">
                        <input type="checkbox" name="eligibility" value="Probationary" disabled={claimTypeData.eligibility && claimTypeData.eligibility.includes("All")} checked={claimTypeData.eligibility && claimTypeData.eligibility.includes("Probationary")} onChange={(e) => {
                            const value = e.target.value;
                            setClaimTypeData((prev) => ({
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
                        <input type="checkbox" name="eligibility" value="Part-Time" disabled={claimTypeData.eligibility && claimTypeData.eligibility.includes("All")} checked={claimTypeData.eligibility && claimTypeData.eligibility.includes("Part-Time")} onChange={(e) => {
                            const value = e.target.value;
                            setClaimTypeData((prev) => ({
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
                        <input type="checkbox" name="eligibility" value="Intern/OJT" disabled={claimTypeData.eligibility && claimTypeData.eligibility.includes("All")} checked={claimTypeData.eligibility && claimTypeData.eligibility.includes("Intern/OJT")} onChange={(e) => {
                            const value = e.target.value;
                            setClaimTypeData((prev) => ({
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
            <div className="">
              <label>Documents to be uploaded:</label>
              <div className="flex items-center gap-3 border rounded-sm p-2 px-3 text-sm shadow-xs">
                  <div className="flex gap-2">
                      <input type="checkbox" name="document" value="All" disabled={claimTypeData.document && claimTypeData.document.length > 0 && !claimTypeData.document.includes("All")} checked={claimTypeData.document && claimTypeData.document.includes("All")} onChange={(e) => {
                          const value = e.target.value;
                          setClaimTypeData((prev) => ({
                            ...prev,
                          document: prev.document.includes(value)
                              ? prev.document.filter((item) => item !== value)
                              : (prev.document.length === 0 ? [value] : [value, ...prev.document]),
                          }));
                          // If "All" is checked, uncheck others
                          if (e.target.checked) {
                              setClaimTypeData((prev) => ({
                                  ...prev,
                                  document: ["All", "Medical Certificate", "Receipt", "Others"],
                              }));
                          }
                      }}
                      />
                      <label htmlFor="">All</label>
                  </div>
                  <div className="flex gap-2">
                      <input type="checkbox" name="document" value="Medical Certificate" disabled={claimTypeData.document && claimTypeData.document.includes("All")} checked={claimTypeData.document && claimTypeData.document.includes("Medical Certificate")} onChange={(e) => {
                          const value = e.target.value;
                          setClaimTypeData((prev) => ({
                          ...prev,
                          document: prev.document.includes(value)
                              ? prev.document.filter((item) => item !== value)
                              : [...prev.document, value],
                          }));
                      }}
                      />
                      <label htmlFor="">Medical Certificate</label>
                  </div>
                  <div className="flex gap-2">
                      <input type="checkbox" name="document" value="Receipt" disabled={claimTypeData.document && claimTypeData.document.includes("All")} checked={claimTypeData.document && claimTypeData.document.includes("Receipt")} onChange={(e) => {
                          const value = e.target.value;
                          setClaimTypeData((prev) => ({
                            ...prev,
                          document: prev.document.includes(value)
                              ? prev.document.filter((item) => item !== value)
                              : [...prev.document, value],
                          }));
                      }}
                      />
                      <label htmlFor="">Receipt</label> 
                  </div>
                  <div className="flex gap-2">
                      <input type="checkbox" name="document" value="Others" disabled={claimTypeData.document && claimTypeData.document.includes("All")} checked={claimTypeData.document && claimTypeData.document.includes("Others")} onChange={(e) => {
                          const value = e.target.value;
                          setClaimTypeData((prev) => ({
                            ...prev,
                          document: prev.document.includes(value)
                              ? prev.document.filter((item) => item !== value)
                              : [...prev.document, value],
                          }));
                      }}
                      />
                      <label htmlFor="">Others</label>
                  </div>
              </div>
            </div>
            <div>
              <label className="">Description:</label>
              <textarea className="border rounded-md px-3 py-2 w-full" value={claimTypeData.description || ''} onChange={e => setClaimTypeData({ ...claimTypeData, description: e.target.value })} placeholder="Description of the claim type" required />
            </div>
            {editTypeModalOpen && (
              <DialogFooter>
                <Button type="submit" className="bg-blue-500 text-white" disabled={isSubmitting}> {isSubmitting ? "Saving..." : "Save"} </Button>
              </DialogFooter>
            )}
            {!editTypeModalOpen && (
              <DialogFooter>
                <Button type="submit" className="bg-blue-500 text-white" disabled={isSubmitting}> {isSubmitting ? "Saving..." : "Save"} </Button>
              </DialogFooter>
            )}
          </form>
        </div>
      </fieldset>
    </div>
    </TabsContent>
    <TabsContent value="policy">
    <div className="grid grid-rows-2 gap-2 max-h-180 min-h-180 overflow-y-auto mt-2">
        <fieldset className="bg-[#fafafa] p-3 rounded-lg border">
        <legend className="text-md font-semibold">Claims Policy</legend>
        <div className="overflow-auto rounded-lg max-h-[298px]">
          <Table className="w-full">
            <TableHeader>
              <TableRow>
                <TableHead className="">Policy Name</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {policies.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center">No policies found.</TableCell>
                </TableRow>
              ) : (
                policies.map((policy, idx) => (
                  <TableRow key={policy.id || idx}>
                    <TableCell className="font-medium">{policy.policy_name}</TableCell>
                    <TableCell className="max-w-xs whitespace-normal wrap-break-word">{policy.description}</TableCell>
                    <TableCell className="">{policy.date}</TableCell>
                    <TableCell className="space-x-2 w-1/8">
                      <Button
                        className="rounded-full"
                        onClick={() => {
                          setPolicyData({
                            policy_name: policy.policy_name,
                            description: policy.description,
                            date: policy.date ? policy.date.split("T")[0] : "",
                            id: policy.id || policy.policy_id,
                          });
                          setPolicyEditMode(true);
                        }}
                      >
                        Edit
                      </Button>

                      <Button className="rounded-full" onClick={() => { setDeletePolicyId(policy.id || policy.policy_id); setIsDeletePolicyDialogOpen(true); }}>Delete</Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
        </fieldset>
        <div className="">
        <fieldset className="bg-[#fcfcfc] p-3 rounded-lg border">
            <legend className="text-md font-semibold">Claims Policy Form</legend>
            <div>
              <form onSubmit={(e) => { e.preventDefault(); policyEditMode ? handleEditPolicySubmit(policyData) : handleClaimsPolicySubmit(e); }} >
                <div className="grid grid-cols-2 gap-5 mb-3">
                    <div>
                    <label htmlFor="">Policy Name:</label>
                    <Input type="text" value={policyData.policy_name} onChange={(e) => setPolicyData({ ...policyData, policy_name: e.target.value }) } required placeholder="Enter policy name"/>
                    </div> 
                    <div>
                    <label htmlFor="">Date:</label>
                    <Input min="2025-01-01" type="date" value={editPolicyData ? editPolicyData.date : policyData.date ? policyData.date.split('T')[0] : ''} onChange={e => {
                        if (editPolicyData) {
                          setEditPolicyData({ ...editPolicyData, date: e.target.value });
                        } else {
                          setPolicyData({ ...policyData, date: e.target.value });
                        }
                    }} />
                    </div>
                </div>
                <Input type="text" value={editPolicyData ? editPolicyData.description : policyData.description} onChange={e => {
                        if (editPolicyData) {
                          setEditPolicyData({ ...editPolicyData, description: e.target.value });
                        } else {
                          setPolicyData({ ...policyData, description: e.target.value });
                        }
                    }} required placeholder="Description of the policy" />
                <DialogFooter>
                    <Button type="submit" disabled={isSubmitting}> 
                      {isSubmitting ? "Saving..." : policyEditMode ? "Update" : "Save"}</Button>
                </DialogFooter>
            </form>
            </div>
        </fieldset>
        </div>
    </div>
    </TabsContent>

    {/* Delete Claims Type Dialog */}
    <Dialog open={isDeleteTypeDialogOpen} onOpenChange={setIsDeleteTypeDialogOpen}>
        <DialogContent>
            <DialogHeader>
            <DialogTitle>Confirm Delete</DialogTitle>
            <DialogDescription>Are you sure you want to delete this claim type?</DialogDescription>
            </DialogHeader>
            <DialogFooter>
            <Button onClick={() => setIsDeleteTypeDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleDeleteTypeConfirmed} className="bg-red-500 text-white">Delete</Button>
            </DialogFooter>
        </DialogContent>
        </Dialog>
        {/* Delete Claims Policy Dialog */}
        <Dialog open={isDeletePolicyDialogOpen} onOpenChange={setIsDeletePolicyDialogOpen}>
        <DialogContent>
            <DialogHeader>
            <DialogTitle>Confirm Delete</DialogTitle>
            <DialogDescription>Are you sure you want to delete this claim policy?</DialogDescription>
            </DialogHeader>
            <DialogFooter>
            <Button onClick={() => setIsDeletePolicyDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleDeletePolicyConfirmed} className="bg-red-500 text-white">Delete</Button>
            </DialogFooter>
        </DialogContent>
    </Dialog>
 </Tabs>
 );}