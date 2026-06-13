import React, { useState, useEffect, useMemo } from "react";
import axios from "axios";
import { hr3 } from "@/api/hr3";
import { HR4} from "@/api/HR4";
import ExcelJS from 'exceljs';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Card, CardContent, CardHeader, CardTitle} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { format } from "date-fns";
import { Calendar, dateFnsLocalizer } from 'react-big-calendar';
import "react-big-calendar/lib/css/react-big-calendar.css";
import { parse, startOfWeek, getDay } from 'date-fns';
import TermsDialog from "@/components/hr3/TermsDialog";
import enUS from 'date-fns/locale/en-US';
import AddLeaveModal from "@/components/hr3/AddLeaveModal";
import { toast } from 'react-hot-toast';
import { 
  PencilIcon, 
  SettingsIcon, 
  ArrowUpDownIcon, 
  BadgeCheckIcon, 
  BadgeXIcon, 
  BadgeAlertIcon,
  Plane,
  Clock,
  RefreshCw,
  Users,
  FileText,
  CheckCircle,
  XCircle,
  AlertCircle,
  Download,
  ChevronDown,
  FileSpreadsheet,
  FileText as FilePdf
} from "lucide-react";
import {Badge} from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import LeaveConfig from "@/components/hr3/leave_config";
import LeaveBalanceTabs from "./LeaveBalanceTabs";

const locales = {
  'en-US': enUS,
};

const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek,
  getDay,
  locales,
});

const dummyLeaveBalances = [
  { id: 1, employee: "John Doe", vacation: { total: 15, used: 5, remaining: 10 }, sick: { total: 10, used: 5, remaining: 5 }, emergency: { total: 3, used: 1, remaining: 2 } },
  { id: 2, employee: "Jane Smith", vacation: { total: 15, used: 0, remaining: 15 }, sick: { total: 10, used: 7, remaining: 3 }, emergency: { total: 3, used: 2, remaining: 1 } },
  { id: 3, employee: "Alice Johnson", vacation: { total: 15, used: 5, remaining: 10 }, sick: { total: 10, used: 3, remaining: 7 }, emergency: { total: 3, used: 0, remaining: 3 } },
  { id: 4, employee: "Bob Wilson", vacation: { total: 15, used: 10, remaining: 5 }, sick: { total: 10, used: 2, remaining: 8 }, emergency: { total: 3, used: 1, remaining: 2 } }
];


// AI Analysis Helper
const analyzeLeaveRequest = (reason, leaveTypes) => {
  // Get keywords from leaveTypes
  // console.log('leaveTypes:', leaveTypes);
  let keywordsMap = {};
  if (Array.isArray(leaveTypes)) {
    leaveTypes.forEach(type => {
      if (type.leave_name && Array.isArray(type.keywords)) {
        keywordsMap[type.leave_name.toLowerCase()] = type.keywords;
      }
    });
  }
  // console.log('keywordsMap:', keywordsMap);
  reason = reason.toLowerCase();
  // console.log('reason:', reason);
  for (const [leave_type, words] of Object.entries(keywordsMap)) {
    if (words.some(word => reason.includes(word))) {
      return {
        leave_type: `${leave_type.charAt(0).toUpperCase() + leave_type.slice(1)}`,
        recommendation: 'Approved',
        confidence: 0.85,
        analysis: `Request appears to be a valid ${leave_type} based on the provided reason.`
      };
    }
  }
  return {
    leave_type: 'Unspecified Leave',
    recommendation: 'Review Required',
    confidence: 0.5,
    analysis: 'Unable to determine leave from reason. Manual review recommended.'
  };
};

export default function Leave() {
      // Modal state for Add Type
      const [isAddTypeModalOpen, setIsAddTypeModalOpen] = useState(false);
    // Utility: fetch all employees or by employee_code
    const getEmployeesById = (employee_code = null) => {
      if (!employee_code) return employees;
      return employees.filter(emp => emp.employee_code === employee_code);
    };
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [calendarView, setCalendarView] = useState('month');
  const [openTermsDialog, setOpenTermsDialog] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newLeave, setNewLeave] = useState({ employee: "", leave_type: "", startDate: "", endDate: "", reason: "" });
  const [isEditBalanceOpen, setIsEditBalanceOpen] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [leaveRequests, setLeaveRequests] = useState([]);
  const [leaveTypes, setLeaveTypes] = useState([]);
  const [leaveBalances, setLeaveBalances] = useState(dummyLeaveBalances);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const [editBalance, setEditBalance] = useState({
    vacation: '',
    sick: '',
    emergency: ''
  });
  const [isConfigModalOpen, setIsConfigModalOpen] = useState(false);
  const [zoomedImage, setZoomedImage] = useState(null);
  const [filterName, setFilterName] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const statusOptions = ["", "pending", "approved", "rejected"];
  const [statusFilterIndex, setStatusFilterIndex] = useState(0);
  const handleStatusHeaderClick = () => {
    setStatusFilterIndex((prev) => (prev + 1) % statusOptions.length);
    setFilterStatus(statusOptions[(statusFilterIndex + 1) % statusOptions.length]);
  };
  const [editLeaveTypeData, setEditLeaveTypeData] = React.useState(null);
  const [isRejectDialogOpen, setIsRejectDialogOpen] = useState(false);
  const [remarks, setRemarks] = useState("");
const [claimTypes, setClaimTypes] = useState([]);
const [newPolicy, setNewPolicy] = useState({ policy_name: "", description: "", date: "" });

async function fetchLeaveRequests() {
  setLoading(true);
  toast.loading('Loading leave requests...', { id: 'leave-loading' });
  try {
    const response = await axios.get(`${hr3.backend.api.leave_request}`); 
    setLeaveRequests(response.data);
    setLastUpdated(new Date());
    toast.dismiss('leave-loading');
    toast.success('Leave requests loaded successfully', { duration: 2000 });
  } catch (error) {
    console.error('Failed to fetch leave requests:', error);
    toast.dismiss('leave-loading');
    toast.error('Error loading leave requests');
  } finally {
    setLoading(false);
    setIsRefreshing(false);
  }
}

useEffect(() => {
  fetchLeaveRequests();
}, []); 

useEffect(() => {
  async function fetchLeaveTypes() {
    try {
      const response = await axios.get(`${hr3.backend.api.leave_type}`); 
      let types = [];
      if (Array.isArray(response.data)) {
        types = response.data;
      } else if (response.data && Array.isArray(response.data.data)) {
        types = response.data.data;
      }
      setLeaveTypes(types);
    } catch (error) {
      console.error('Failed to fetch leave types:', error);
      setLeaveTypes([]);
    }
  }
  fetchLeaveTypes();
}, []);


  const handleOpenEditBalance = (employee) => {
    setSelectedEmployee(employee);
    setEditBalance({
      vacation: employee?.vacation?.remaining || '',
      sick: employee?.sick?.remaining || '',
      emergency: employee?.emergency?.remaining || ''
    });
    setIsEditBalanceOpen(true);
  };

  const handleSaveBalance = () => {
    if (isSubmitting) return; // Prevent multiple submissions
    setIsSubmitting(true);
    if (selectedEmployee) {
      const updatedBalances = leaveBalances.map(balance => {
        if (balance.id === selectedEmployee.id) {
          const newVacationRemaining = Number(editBalance.vacation);
          const newSickRemaining = Number(editBalance.sick);
          const newEmergencyRemaining = Number(editBalance.emergency);

          const vacationUsed = balance.vacation.total - newVacationRemaining;
          const sickUsed = balance.sick.total - newSickRemaining;
          const emergencyUsed = balance.emergency.total - newEmergencyRemaining;

          return {
            ...balance,
            vacation: { ...balance.vacation, remaining: newVacationRemaining, used: vacationUsed },
            sick: { ...balance.sick, remaining: newSickRemaining, used: sickUsed },
            emergency: { ...balance.emergency, remaining: newEmergencyRemaining, used: emergencyUsed }
          };
        }
        return balance;
      });
      setLeaveBalances(updatedBalances);
    }
    setIsEditBalanceOpen(false);
    setIsSubmitting(false); // Reset isSubmitting state
  };

  const handleAddLeave = async (formData) => {
  if (isSubmitting) return; // Prevent multiple submissions
  setIsSubmitting(true);
  try {
    const response = await axios.post(`${hr3.backend.api.leave_request}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    setIsAddModalOpen(false);
    fetchLeaveRequests(); // Re-fetch leave requests
    toast.success('Leave request submitted successfully!');
    setNewLeave({ employee: "", leave_type: "", startDate: "", endDate: "", reason: "" });
  } catch (error) {
    console.error(error);
    // Check if it's a balance error
    if (error.response && error.response.status === 400) {
      toast.error(error.response.data.message || 'Not enough leave balance');
    } else {
      toast.error('Failed to submit leave request');
    }
  } finally {
    setIsSubmitting(false); // Reset isSubmitting state
  }
};
  const handleViewRequest = (request) => {
    setSelectedRequest(request);
    setAiAnalysis(analyzeLeaveRequest(request.reason, leaveTypes));
    setIsDialogOpen(true);
  };

  // Removed duplicate handleApprove function to resolve redeclaration error.
const handleApprove = async (requestId) => {
  console.log("handleApprove called with requestId:", requestId);
  console.log("Current leaveRequests:", leaveRequests);

  const request = leaveRequests.find(req => req.id === requestId);
  if (!request || !request.id) {
    console.error("Invalid request or id is undefined. Request:", request);
    toast.error("Unable to approve leave request. Please try again.");
    return;
  }

  try {
    await axios.post(`${hr3.backend.api.leave_request}/${request.id}/approve`); 
    await fetchLeaveRequests(); // Auto-refresh table
    toast.success("Leave request approved successfully!");
    setIsDialogOpen(false);
  } catch (error) {
    console.error("Failed to approve leave request:", error);
    toast.error("Failed to approve leave request. Please try again.");
  }
};

  const handleReject = async (requestId, remarks) => {
    try {
      await axios.post(`${hr3.backend.api.leave_request}/${requestId}/reject`, { remarks });
      await fetchLeaveRequests(); // Auto-refresh table
      toast.success("Leave request rejected.");
      setIsRejectDialogOpen(false);
      setIsDialogOpen(false);
      setRemarks(""); // Reset remarks after success
    } catch (error) {
      console.error("Error rejecting leave request:", error);
      toast.error("Failed to reject leave request.");
    }
  };

  const handleOpenRejectDialog = () => {
    setIsRejectDialogOpen(true);
  };

  const handleCloseRejectDialog = () => {
    setIsRejectDialogOpen(false);
  };

// === FETCH DATA FROM BACKEND ===
useEffect(() => {
  async function fetchLeaveBalances() {
    try {
      const response = await axios.get(`${hr3.backend.api.leave_balances}`); // Correct endpoint
      // Map backend response to expected frontend structure
      const balances = response.data;
      // Extract employees from balances
      const mappedEmployees = balances.map(bal => ({
        employee_code: bal.employee_code,
        name: bal.employee?.name || bal.employee_code,
        department: bal.employee?.department || '',
        // Add other fields as needed
      }));
      setEmployees(mappedEmployees);
      setLeaveBalances(balances);
    } catch (error) {
      console.error('Failed to fetch leave balances:', error);
      setLeaveBalances([]);
    }
  }
  fetchLeaveBalances();
}, []);



// === HANDLERS ===
const handleRefresh = () => {
  setIsRefreshing(true);
  window.location.reload();
};

// Export to PDF
const handleExportPDF = async () => {
  if (leaveRequests.length === 0) {
    toast.error('No leave requests to export');
    return;
  }

  setIsExporting(true);
  toast.loading('Generating PDF file...', { id: 'pdf-export' });

  try {
    const doc = new jsPDF();
    
    // Title
    doc.setFontSize(18);
    doc.setTextColor(59, 130, 246);
    doc.text('Leave Management Report', 14, 20);
    
    // Summary Statistics
    const pendingCount = leaveRequests.filter(r => r.status === 'pending').length;
    const approvedCount = leaveRequests.filter(r => r.status === 'approved').length;
    const rejectedCount = leaveRequests.filter(r => r.status === 'rejected').length;
    
    doc.setFontSize(12);
    doc.setTextColor(0, 0, 0);
    doc.text('Summary Statistics', 14, 35);
    
    autoTable(doc, {
      startY: 40,
      head: [['Metric', 'Value', 'Details']],
      body: [
        ['Total Requests', leaveRequests.length.toString(), 'All records'],
        ['Pending', pendingCount.toString(), 'Awaiting review'],
        ['Approved', approvedCount.toString(), 'Processed'],
        ['Rejected', rejectedCount.toString(), 'Denied'],
      ],
      theme: 'grid',
      headStyles: { fillColor: [59, 130, 246] },
    });
    
    // Leave Request Details
    const finalY = doc.lastAutoTable.finalY + 10;
    doc.setFontSize(12);
    doc.text('Leave Request Details', 14, finalY);
    
    const tableData = leaveRequests.map(req => [
      req.employee_code || 'N/A',
      req.employee || 'N/A',
      req.leave_type || 'N/A',
      req.start_date ? format(new Date(req.start_date), 'MMM d, yyyy') : 'N/A',
      req.end_date ? format(new Date(req.end_date), 'MMM d, yyyy') : 'N/A',
      req.status || 'pending',
    ]);
    
    autoTable(doc, {
      startY: finalY + 5,
      head: [['Emp Code', 'Employee Name', 'Leave Type', 'Start Date', 'End Date', 'Status']],
      body: tableData,
      theme: 'striped',
      headStyles: { fillColor: [59, 130, 246] },
      styles: { fontSize: 8 },
      columnStyles: {
        0: { cellWidth: 20 },
        1: { cellWidth: 35 },
        2: { cellWidth: 30 },
        3: { cellWidth: 28 },
        4: { cellWidth: 28 },
        5: { cellWidth: 25 },
      },
    });
    
    doc.save(`leave_requests_${new Date().toISOString().split('T')[0]}.pdf`);
    toast.dismiss('pdf-export');
    toast.success('Leave requests exported to PDF successfully!');
  } catch (error) {
    console.error('Export error:', error);
    toast.dismiss('pdf-export');
    toast.error('Failed to export leave requests');
  } finally {
    setIsExporting(false);
  }
};

// Export to Excel
const handleExport = async () => {
  if (leaveRequests.length === 0) {
    toast.error('No leave requests to export');
    return;
  }

  setIsExporting(true);
  toast.loading('Generating Excel file...', { id: 'excel-export' });

  try {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Leave Requests');

    let currentRow = 1;

    // ========== TITLE ==========
    worksheet.mergeCells(`A${currentRow}:H${currentRow}`);
    const titleCell = worksheet.getCell(`A${currentRow}`);
    titleCell.value = 'Leave Management Report';
    titleCell.font = { size: 18, bold: true, color: { argb: 'FFFFFFFF' } };
    titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF3B82F6' } };
    titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
    worksheet.getRow(currentRow).height = 30;
    currentRow += 2;

    // ========== SUMMARY STATISTICS ==========
    worksheet.mergeCells(`A${currentRow}:H${currentRow}`);
    const statsHeaderCell = worksheet.getCell(`A${currentRow}`);
    statsHeaderCell.value = '📊 SUMMARY STATISTICS';
    statsHeaderCell.font = { size: 14, bold: true, color: { argb: 'FF3B82F6' } };
    statsHeaderCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDBEAFE' } };
    statsHeaderCell.alignment = { horizontal: 'left', vertical: 'middle' };
    worksheet.getRow(currentRow).height = 25;
    currentRow++;

    const pendingCount = leaveRequests.filter(r => r.status === 'pending').length;
    const approvedCount = leaveRequests.filter(r => r.status === 'approved').length;
    const rejectedCount = leaveRequests.filter(r => r.status === 'rejected').length;

    const statsData = [
      ['Metric', 'Value', 'Details'],
      ['Total Requests', leaveRequests.length, 'All records'],
      ['Pending', pendingCount, 'Awaiting review'],
      ['Approved', approvedCount, 'Processed'],
      ['Rejected', rejectedCount, 'Denied'],
    ];

    statsData.forEach((rowData, idx) => {
      const row = worksheet.addRow(rowData);
      if (idx === 0) {
        row.font = { bold: true, color: { argb: 'FFFFFFFF' } };
        row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF3B82F6' } };
        row.height = 20;
      } else {
        row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: idx % 2 === 0 ? 'FFFFFFFF' : 'FFDBEAFE' } };
      }
      row.alignment = { horizontal: 'left', vertical: 'middle' };
      row.eachCell(cell => {
        cell.border = {
          top: { style: 'thin', color: { argb: 'FFD1D5DB' } },
          left: { style: 'thin', color: { argb: 'FFD1D5DB' } },
          bottom: { style: 'thin', color: { argb: 'FFD1D5DB' } },
          right: { style: 'thin', color: { argb: 'FFD1D5DB' } }
        };
      });
    });
    currentRow = worksheet.lastRow.number + 2;

    // ========== LEAVE REQUEST DETAILS ==========
    worksheet.mergeCells(`A${currentRow}:H${currentRow}`);
    const dataHeaderCell = worksheet.getCell(`A${currentRow}`);
    dataHeaderCell.value = '📋 LEAVE REQUEST DETAILS';
    dataHeaderCell.font = { size: 14, bold: true, color: { argb: 'FF3B82F6' } };
    dataHeaderCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDBEAFE' } };
    dataHeaderCell.alignment = { horizontal: 'left', vertical: 'middle' };
    worksheet.getRow(currentRow).height = 25;
    currentRow++;

    // Data table header
    const dataHeader = worksheet.addRow([
      'Employee Code',
      'Employee Name',
      'Leave Type',
      'Start Date',
      'End Date',
      'Duration',
      'Status',
      'Reason'
    ]);
    dataHeader.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    dataHeader.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF3B82F6' } };
    dataHeader.alignment = { horizontal: 'center', vertical: 'middle' };
    dataHeader.height = 20;

    // Sort by status (pending first) then by date
    const sortedData = [...leaveRequests].sort((a, b) => {
      const statusOrder = { pending: 0, approved: 1, rejected: 2 };
      if (a.status !== b.status) {
        return statusOrder[a.status] - statusOrder[b.status];
      }
      return new Date(b.start_date || 0) - new Date(a.start_date || 0);
    });

    sortedData.forEach((req, idx) => {
      const startDate = req.start_date ? format(new Date(req.start_date), 'MMM d, yyyy') : 'N/A';
      const endDate = req.end_date ? format(new Date(req.end_date), 'MMM d, yyyy') : 'N/A';
      
      // Calculate duration in days
      let duration = 'N/A';
      if (req.start_date && req.end_date) {
        const start = new Date(req.start_date);
        const end = new Date(req.end_date);
        const days = Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1;
        duration = `${days} day${days > 1 ? 's' : ''}`;
      }

      const row = worksheet.addRow([
        req.employee_code || 'N/A',
        req.employee || 'N/A',
        req.leave_type || 'N/A',
        startDate,
        endDate,
        duration,
        req.status || 'pending',
        req.reason || ''
      ]);
      
      row.fill = { 
        type: 'pattern', 
        pattern: 'solid', 
        fgColor: { argb: idx % 2 === 0 ? 'FFFFFFFF' : 'FFDBEAFE' } 
      };
      
      // Color code status
      const statusCell = row.getCell(7);
      if (req.status === 'pending') {
        statusCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } };
        statusCell.font = { bold: true, color: { argb: 'FFF59E0B' } };
      } else if (req.status === 'approved') {
        statusCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD1FAE5' } };
        statusCell.font = { bold: true, color: { argb: 'FF059669' } };
      } else if (req.status === 'rejected') {
        statusCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFECACA' } };
        statusCell.font = { bold: true, color: { argb: 'FFDC2626' } };
      }
      
      row.alignment = { horizontal: 'left', vertical: 'middle' };
      row.eachCell(cell => {
        cell.border = {
          top: { style: 'thin', color: { argb: 'FFD1D5DB' } },
          left: { style: 'thin', color: { argb: 'FFD1D5DB' } },
          bottom: { style: 'thin', color: { argb: 'FFD1D5DB' } },
          right: { style: 'thin', color: { argb: 'FFD1D5DB' } }
        };
      });
    });

    // ========== COLUMN WIDTH ADJUSTMENTS ==========
    worksheet.columns = [
      { width: 15 },  // Employee Code
      { width: 25 },  // Employee Name
      { width: 20 },  // Leave Type
      { width: 15 },  // Start Date
      { width: 15 },  // End Date
      { width: 12 },  // Duration
      { width: 15 },  // Status
      { width: 40 }   // Reason
    ];

    // Save file
    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `leave_requests_${new Date().toISOString().split('T')[0]}.xlsx`;
    link.click();
    window.URL.revokeObjectURL(url);

    toast.dismiss('excel-export');
    toast.success('Leave requests exported to Excel successfully!');
  } catch (error) {
    console.error('Export error:', error);
    toast.dismiss('excel-export');
    toast.error('Failed to export leave requests');
  } finally {
    setIsExporting(false);
  }
};




  return (
    <div className="space-y-6 p-4 -mt-10">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div>
            <h1 className="text-3xl font-bold">Leave Management</h1>
            <p className="text-sm text-muted-foreground">
              Manage leave requests and employee leave balances
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {lastUpdated && (
            <Badge variant="outline" className="hidden md:flex">
              <Clock className="w-3 h-3 mr-1" />
              Updated {lastUpdated.toLocaleTimeString()}
            </Badge>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={isRefreshing || loading}
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                disabled={isExporting || loading || leaveRequests.length === 0}
              >
                <Download className="w-4 h-4 mr-2" />
                Export
                <ChevronDown className="w-4 h-4 ml-2" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={handleExport} disabled={isExporting}>
                <FileSpreadsheet className="w-4 h-4 mr-2" />
                Export to Excel
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleExportPDF} disabled={isExporting}>
                <FilePdf className="w-4 h-4 mr-2" />
                Export to PDF
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsConfigModalOpen(true)}
          >
            <SettingsIcon className="w-4 h-4 mr-2" />
            Configuration
          </Button>
        </div>
      </div>

      {/* Configuration Modal */}
      {isConfigModalOpen && (
          <div className="fixed inset-0 flex items-center justify-center z-50">
            <div className="bg-white z-50 rounded-lg shadow-lg p-6 min-w-7xl relative">
              <button className="absolute top-2 right-2 text-gray-500 hover:text-gray-700" onClick={() => setIsConfigModalOpen(false)}>
                &times;
              </button>
              <h2 className="text-md font-medium mb-2">Leave Configuration</h2>
              <div className="flex flex-col gap-2">
                <LeaveConfig />
              </div>
            </div>
            <div className="fixed inset-0 bg-black opacity-30" onClick={() => setIsConfigModalOpen(false)}></div>
          </div>
        )}

      {/* Tabs */}
      <div className="m-0 p-0">
        <CardContent className="pt-6">
          <Tabs defaultValue="requests" className="space-y-4">
            <TabsList className="grid w-full grid-cols-2 h-auto">
              <TabsTrigger value="requests" className="gap-2 data-[state=active]:bg-blue-50 data-[state=active]:text-blue-700">
                <FileText className="w-4 h-4" />
                Leave Requests
              </TabsTrigger>
              <TabsTrigger value="balances" className="gap-2 data-[state=active]:bg-green-50 data-[state=active]:text-green-700">
                <Users className="w-4 h-4" />
                Leave Balances
              </TabsTrigger>
            </TabsList>

        {/* Requests */}
        <TabsContent value="requests" className="space-y-6">
          {loading ? (
            <div className="flex flex-col items-center gap-3 py-12">
              <RefreshCw className="w-8 h-8 animate-spin text-blue-600" />
              <p className="text-muted-foreground">Loading leave requests...</p>
            </div>
          ) : (
            <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <Card className="shadow-md hover:shadow-lg transition-all hover:scale-[1.02]">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <AlertCircle className="w-5 h-5 text-orange-600" />
                      <p className="text-sm font-medium text-muted-foreground">Pending</p>
                    </div>
                    <div className="flex items-baseline gap-2">
                      <p className="text-3xl font-bold">{leaveRequests.filter(l => l.status === 'pending').length}</p>
                      <p className="text-xs text-muted-foreground">requests</p>
                    </div>
                    <p className="text-xs text-orange-600 mt-2">Awaiting approval</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-md hover:shadow-lg transition-all hover:scale-[1.02]">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <CheckCircle className="w-5 h-5 text-green-600" />
                      <p className="text-sm font-medium text-muted-foreground">Approved</p>
                    </div>
                    <div className="flex items-baseline gap-2">
                      <p className="text-3xl font-bold">{leaveRequests.filter(l => l.status === 'approved').length}</p>
                      <p className="text-xs text-muted-foreground">requests</p>
                    </div>
                    <p className="text-xs text-green-600 mt-2">Successfully approved</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-md hover:shadow-lg transition-all hover:scale-[1.02]">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <XCircle className="w-5 h-5 text-red-600" />
                      <p className="text-sm font-medium text-muted-foreground">Rejected</p>
                    </div>
                    <div className="flex items-baseline gap-2">
                      <p className="text-3xl font-bold">{leaveRequests.filter(l => l.status === 'rejected').length}</p>
                      <p className="text-xs text-muted-foreground">requests</p>
                    </div>
                    <p className="text-xs text-red-600 mt-2">Declined requests</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-blue-700" />
                  Leave Requests Table
                  {leaveRequests.length > 0 && (
                    <Badge variant="outline" className="ml-2">
                      {leaveRequests.length} {leaveRequests.length === 1 ? 'request' : 'requests'}
                    </Badge>
                  )}
                </CardTitle>
                <Button onClick={() => setIsAddModalOpen(true)}>
                  Add Leave Request
                </Button>
              </div>
            </CardHeader>
            <CardContent className="px-6">
              <div className="overflow-auto rounded-lg border max-h-150">
                <Table className="min-w-full">
                  <TableHeader>
                    <TableRow>
                      <TableHead className="font-semibold">Employee</TableHead>
                      <TableHead className="font-semibold">Type</TableHead>
                      <TableHead className="font-semibold">Date</TableHead>
                      <TableHead className="font-semibold">Set Date <span className="text-sm text-gray-500"> (from-to)</span> </TableHead>
                      <TableHead
                        className="text-center font-semibold cursor-pointer select-none"
                        onClick={handleStatusHeaderClick}
                        title="Click to filter by status"
                      >
                        Status <ArrowUpDownIcon className="inline-block w-4 h-4 ml-1" />
                        {filterStatus && (
                          <span className="hidden text-blue-600">[{filterStatus}]</span>
                        )}
                      </TableHead>
                      <TableHead className="text-center font-semibold">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {leaveRequests
                      .slice()
                      .filter(req => !filterStatus || req.status === filterStatus)
                      .sort((a, b) => {
                        const order = { pending: 0, approved: 1, rejected: 2 };
                        return (order[a.status] ?? 99) - (order[b.status] ?? 99);
                      })
                      .map((req, idx, arr) => (
                        <TableRow key={req.id}>
                          <TableCell className="font-medium">{req.employee}</TableCell>
                          <TableCell>
                            <Badge variant="outline">{req.leave_type}</Badge>
                          </TableCell>
                          <TableCell>{req.created_at ? format(new Date(req.created_at), 'MMM dd, yyyy') : 'N/A'}</TableCell>
                          <TableCell>{req.start_date ? format(new Date(req.start_date), 'MMM dd, yyyy') : 'N/A'} - {req.end_date ? format(new Date(req.end_date), 'MMM dd, yyyy') : 'N/A'}</TableCell>
                          <TableCell className="text-center">
                            <Badge className={`${req.status === 'approved' ? 'bg-green-100 text-green-800 hover:bg-green-100' : req.status === 'rejected' ? 'bg-red-100 text-red-800 hover:bg-red-100' : 'bg-orange-100 text-orange-800 hover:bg-orange-100'}`}>
                              {req.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-center">
                            <Button variant="outline" size="sm" onClick={() => handleViewRequest(req)}>View</Button>
                          </TableCell>
                        </TableRow>
                      ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
            </>
          )}
        </TabsContent>

        {/* Balances */}
        <TabsContent value="balances" className="">
          <LeaveBalanceTabs
            leaveTypes={leaveTypes}
            leaveBalances={leaveBalances}
            employees={employees}
            filterName={filterName}
            setFilterName={setFilterName}
            handleOpenEditBalance={handleOpenEditBalance}
          />
        </TabsContent>
      </Tabs>
        </CardContent>
      </div>
      <Dialog open={isEditBalanceOpen} onOpenChange={setIsEditBalanceOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Leave Balances {selectedEmployee ? `for ${selectedEmployee.employee}` : ''}</DialogTitle>
          </DialogHeader>
          <form className="space-y-3" onSubmit={e => { e.preventDefault(); handleSaveBalance(); }}>
            <div>
              <label className="block mb-1 font-medium">Vacation Leave</label>
              <Input type="number" value={editBalance.vacation} min="0" max={selectedEmployee?.vacation?.total || undefined} onChange={e => setEditBalance({ ...editBalance, vacation: e.target.value })} required />
            </div>
            <div>
              <label className="block mb-1 font-medium">Sick Leave</label>
              <Input type="number" value={editBalance.sick} min="0" max={selectedEmployee?.sick?.total || undefined} onChange={e => setEditBalance({ ...editBalance, sick: e.target.value })} required />
            </div>
            <div>
              <label className="block mb-1 font-medium">Emergency Leave</label>
              <Input type="number" value={editBalance.emergency} min="0" max={selectedEmployee?.emergency?.total || undefined} onChange={e => setEditBalance({ ...editBalance, emergency: e.target.value })} required />
            </div>
            <DialogFooter>
              <Button leave_type="submit" className="bg-blue-500 text-white">Save</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={isRejectDialogOpen} onOpenChange={setIsRejectDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Leave Request</DialogTitle>
            <DialogDescription>
              Please provide remarks for rejection.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            placeholder="Enter remarks..."
            value={remarks}
            onChange={e => setRemarks(e.target.value)}
          />
          <DialogFooter>
            <Button
              variant="destructive"
              onClick={() => {
                handleReject(selectedRequest.id, remarks);
              }}
            >
              Confirm Reject
            </Button>
            <Button variant="outline" onClick={() => setIsRejectDialogOpen(false)}>
              Cancel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* Dialog for leave request details and AI analysis - CUT TO HERE */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="min-w-130">
          <DialogHeader>
            <DialogTitle>Leave Request Details</DialogTitle>
          </DialogHeader>
          {selectedRequest && (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-4 border p-3 rounded-xl shadow-2xs">
                <div>
                  <label className="font-bold">Employee Name</label>
                  <p>{selectedRequest.employee || 'Unknown'}</p>
                </div>
                <div> 
                  <label className="font-bold">Leave Type</label> 
                  <p>{selectedRequest.leave_type}</p> 
                </div> 
                <div> 
                  <label className="font-bold">Start Date</label> 
                  <p>{selectedRequest.start_date ? format(new Date(selectedRequest.start_date), 'MMM dd, yyyy') : 'N/A'}</p>
                </div> 
                <div> 
                  <label className="font-bold">End Date</label> 
                  <p>{selectedRequest.end_date && !isNaN(new Date(selectedRequest.end_date))   
                  ? format(new Date(selectedRequest.end_date), 'MMM dd, yyyy') 
                  : 'N/A'}</p>
                </div> 
                <div className="col-span-2"> 
                  <label className="font-bold">Reason</label> 
                  <p className="text-sm">{selectedRequest.reason}</p> 
                </div>
              </div>
              
              <div className="border rounded-xl p-3 bg-muted/30">
                <p className="font-semibold mb-2">Document</p>
                {selectedRequest && selectedRequest.document_path ? (
                    <div className="cursor-pointer relative group" onClick={() => setZoomedImage(`${hr3.backend.uri}/api/leave_request/${selectedRequest.id}/document`)}>
                        <img 
                          src={`${hr3.backend.uri}/api/leave_request/${selectedRequest.id}/document`} 
                          alt="Document" 
                          className="w-full h-auto rounded-lg object-contain max-h-70 blur-sm group-hover:blur-none transition-all duration-300"
                          onError={(e) => {
                            console.error('Image failed to load:', e.target.src);
                            e.target.onerror = null;
                            e.target.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="100" height="100"%3E%3Ctext x="50%25" y="50%25" text-anchor="middle" dy=".3em"%3ENo Image%3C/text%3E%3C/svg%3E';
                          }}
                        />
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                          <span className="text-gray-700 opacity-100 group-hover:opacity-0 text-sm font-medium bg-white/80 px-3 py-1 rounded-full transition-opacity">Click to view clearly</span>
                        </div>
                    </div>
                ) : (
                  <div>
                    <span className="text-gray-500">No document uploaded</span>
                 </div>
                )}
            </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="default" size="sm" onClick={() => handleApprove(selectedRequest?.id)} disabled={selectedRequest?.status !== "pending"}>Approve</Button>
            <Button variant="destructive" size="sm" onClick={handleOpenRejectDialog} disabled={selectedRequest?.status !== "pending"}>Reject</Button>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}> Close </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

       {/* Zoom Image Dialog */}
        <Dialog open={!!zoomedImage} onOpenChange={() => setZoomedImage(null)}>
            <DialogContent className="max-w-4xl p-0 bg-transparent border-0 shadow-none">
                <img src={zoomedImage || ""} alt="Zoomed Receipt" className="w-full h-auto rounded-lg object-contain max-h-[90vh] mx-auto" />
            </DialogContent>
        </Dialog>

      <AddLeaveModal
        open={isAddModalOpen}
        onOpenChange={setIsAddModalOpen}
        onSubmit={handleAddLeave}
        leaveData={newLeave}
        setLeaveData={setNewLeave}
        leaveTypes={leaveTypes} // <-- pass the full array
      />
    </div>
  );  
}