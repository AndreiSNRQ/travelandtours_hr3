import React, { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { format } from "date-fns";
import { HR3_API } from "@/api/axios";
import axios from "axios";
import { HR4 } from "@/api/HR4";
import { hr3 } from "@/api/hr3";
import { toast } from "react-hot-toast";

export default function AddLeaveModal({ open, onOpenChange, onSubmit, leaveData, setLeaveData, leaveTypes }) {
  const [fetchedLeaveTypes, setFetchedLeaveTypes] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);


  const handleAddLeave = async (formData) => {
    if (isSubmitting) return; // Prevent multiple submissions
    setIsSubmitting(true);
    try {
      await HR3_API.post('/api/leave_request', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setIsAddModalOpen(false);
      // Replace setNewLeave with logic to reset leaveData
      setLeaveData({ employee: "", leave_type: "", startDate: "", endDate: "", reason: "" });
      toast.success("Leave request submitted successfully!");
      onOpenChange(false); // Close the modal after submission
    } catch (error) {
      console.error(error);
      if (error.response?.status === 422) {
        // Validation error
        const errors = error.response.data.errors;
        if (errors) {
          Object.values(errors).forEach(errorArray => {
            errorArray.forEach(msg => toast.error(msg));
          });
        } else {
          toast.error('Validation failed. Please check your inputs.');
        }
      } else {
        toast.error('Failed to submit leave request');
      }
    } finally {
      setIsSubmitting(false); // Reset isSubmitting state
    }
  };

  useEffect(() => {
    const fetchLeaveTypes = async () => {
      try {
        const response = await axios.get(hr3.backend.api.leave_type);
        let types = [];
        if (Array.isArray(response.data)) {
          types = response.data;
        } else if (response.data && Array.isArray(response.data.data)) {
          types = response.data.data;
        }
        setFetchedLeaveTypes(types);
      } catch (error) {
        console.error("Error fetching leave types:", error);
        setFetchedLeaveTypes([]);
      }
    };
    const fetchEmployees = async () => {
      try {
        const allEmployees = [];
        let page = 1;
        let lastPage = 1;

        do {
          const response = await axios.get(HR4.backend.api.employees, {
            params: {
              page: page,
              _t: Date.now(), // Cache buster
            },
          });

          let records = [];
          if (Array.isArray(response.data)) {
            records = response.data;
          } else if (response.data && Array.isArray(response.data.data)) {
            records = response.data.data;
          }

          allEmployees.push(...records);

          // Get pagination info
          lastPage = response.data.last_page || 1;
          page++;
        } while (page <= lastPage);

        // Filter unique by employee_code
        const uniqueRecords = Object.values(
          allEmployees.reduce((acc, emp) => {
            if (emp.employee_code && !acc[emp.employee_code]) {
              acc[emp.employee_code] = emp;
            }
            return acc;
          }, {})
        );
        setEmployees(uniqueRecords);
      } catch (error) {
        console.error("Error fetching employees:", error);
        setEmployees([]);
      }
    };
    fetchLeaveTypes();
    fetchEmployees();
  }, []);

  const typesToShow = fetchedLeaveTypes.length > 0 ? fetchedLeaveTypes : leaveTypes;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Request Leave</DialogTitle>
          <DialogDescription>Fill out the form to request leave.</DialogDescription>
        </DialogHeader>
        <form onSubmit={e => {
          e.preventDefault();
          const formData = new FormData();
          formData.append('employee_code', leaveData.employee);
          formData.append('leave_type', leaveData.leave_type);
          formData.append('start_date', leaveData.startDate);
          formData.append('end_date', leaveData.endDate);
          formData.append('reason', leaveData.reason);
          if (leaveData.document) {
            formData.append('document', leaveData.document);
          }
          handleAddLeave(formData); // Use handleAddLeave here
        }} className="space-y-4">
          <div>
            <label className="font-semibold">Employee Name</label>
          <select className="w-full border text-md px-3 py-1 rounded-md" name="employee" id="employee" value={leaveData.employee} onChange={e => setLeaveData({ ...leaveData, employee: e.target.value })} required>
            <option value="">Select Employee</option>
            {employees && employees.map(emp => (
              <option key={emp.employee_code} value={emp.employee_code}>{emp.first_name + " " + emp.last_name}</option>
            ))} 
          </select>
          </div>
          <div>
            <label className="font-semibold">Leave Type</label>
            <select className="w-full border text-md px-3 py-1 rounded-md" name="leave_type" id="leave_type" onChange={e => setLeaveData({ ...leaveData, leave_type: e.target.value })} required>
              <option value="">Select Type</option>
              {typesToShow && typesToShow.map(type => (
                <option key={type.id || type.leave_name} value={type.leave_name}>{type.leave_name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="font-semibold">Start Date</label>
            <Input type="date" value={leaveData.startDate} onChange={e => setLeaveData({ ...leaveData, startDate: e.target.value })} required />
          </div>
          <div>
            <label className="font-semibold">End Date</label>
            <Input type="date" value={leaveData.endDate} onChange={e => setLeaveData({ ...leaveData, endDate: e.target.value })} required />
          </div>
          <div>
            <label className="font-semibold">Reason</label>
            <Textarea value={leaveData.reason} onChange={e => setLeaveData({ ...leaveData, reason: e.target.value })} required />
          </div>
          <div>
            <label className="font-semibold">Supporting Documents</label>
            <Input type="file" accept="image/*,application/pdf" onChange={e => setLeaveData({ ...leaveData, document: e.target.files[0] })} />
          </div>
          <DialogFooter>
            <Button 
              type="submit" 
              className="rounded-full" 
              onClick={() => setIsAddModalOpen(true)}
              disabled={isSubmitting} // Disable button while submitting
            >
              {isSubmitting ? "Adding..." : "Add Request"} {/* Change text based on isSubmitting */}
            </Button>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}