import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState, useEffect } from "react";
import axios from "axios";
import { hr3 } from "@/api/hr3";
import toast from "react-hot-toast";
import { format } from "date-fns";
import ExcelJS from 'exceljs';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { 
  CheckCircle, 
  XCircle, 
  AlertCircle, 
  Eye, 
  Download, 
  RefreshCw,
  Search,
  FileText,
  Calendar,
  Clock,
  User,
  ChevronDown,
  FileSpreadsheet,
  FileText as FilePdf
} from "lucide-react";

// Table columns
const columns = [
  { id: "name", label: "Name" },
  { id: "date", label: "Request Date" },
  { id: "type", label: "Type" },
  { id: "propose", label: "Proposed Time" },
  { id: "status", label: "Status" },
  { id: "action", label: "Action" },
];
// Group employees by first record
function getUniqueEmployees(data) {
  return data.reduce((acc, current) => {
    const x = acc.find((item) => item.name === current.name);
    return x ? acc : acc.concat([current]);
  }, []);
}

// Format period type display
function formatPeriodType(periodType, cutoff) {
  if (periodType === 'monthly' || !cutoff) {
    return 'Monthly';
  } else if (cutoff === '1st') {
    return '1st Cut-off';
  } else if (cutoff === '2nd') {
    return '2nd Cut-off';
  }
  return periodType || 'N/A';
}

export default function TimesheetRequest() {
  const [data, setData] = useState([]);
  const [filteredData, setFilteredData] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [statusAction, setStatusAction] = useState("");
  const [remarks, setRemarks] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  
  // Fetch timesheet requests from backend
  const fetchRequests = async () => {
    setLoading(true);
    toast.loading('Loading timesheet requests...', { id: 'fetch-requests' });
    try {
      const response = await axios.get(hr3.backend.api.timesheet_request);
      
      let records = [];
      if (Array.isArray(response.data)) {
        records = response.data;
      } else if (response.data && Array.isArray(response.data.data)) {
        records = response.data.data;
      }
      
      setData(records);
      setFilteredData(records);
      toast.dismiss('fetch-requests');
      toast.success('Requests loaded successfully', { duration: 2000 });
    } catch (error) {
      console.error("Error fetching timesheet requests:", error);
      toast.dismiss('fetch-requests');
      toast.error('Failed to fetch requests');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  // Filter data based on search and status
  useEffect(() => {
    let filtered = data;
    
    // Apply search filter
    if (searchTerm) {
      filtered = filtered.filter(item => 
        (item.name && item.name.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (item.employee_code && item.employee_code.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (item.month && item.month.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }
    
    // Apply status filter
    if (statusFilter !== "all") {
      filtered = filtered.filter(item => item.status === statusFilter);
    }
    
    setFilteredData(filtered);
  }, [searchTerm, statusFilter, data]);

  const handleViewRequest = (request) => {
    setSelectedRequest(request);
    setIsViewModalOpen(true);
    setStatusAction(request.status || "pending");
    setRemarks(request.remarks || "");
  };

  const handleUpdateStatus = async () => {
    if (!selectedRequest) return;
    
    setSubmitting(true);
    toast.loading('Updating request status...', { id: 'update-status' });

    try {
      await axios.put(`${hr3.backend.api.timesheet_request}/${selectedRequest.id}`, {
        status: statusAction,
        remarks: remarks,
        updated_at: new Date().toISOString()
      });

      toast.dismiss('update-status');
      toast.success(`Request ${statusAction} successfully`);
      
      // Update local state
      setData(prev => prev.map(item => 
        item.id === selectedRequest.id 
          ? { ...item, status: statusAction, remarks: remarks }
          : item
      ));
      
      setIsViewModalOpen(false);
      setSelectedRequest(null);
    } catch (error) {
      console.error('Error updating status:', error);
      toast.dismiss('update-status');
      toast.error('Failed to update request status');
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportPDF = async () => {
    if (filteredData.length === 0) {
      toast.error('No timesheet requests to export');
      return;
    }

    toast.loading('Generating PDF file...', { id: 'pdf-export' });

    try {
      const doc = new jsPDF();
      
      // Title
      doc.setFontSize(18);
      doc.setTextColor(30, 64, 175);
      doc.text('Timesheet Request Audit Report', 14, 20);
      
      // Summary Statistics
      const pendingCount = filteredData.filter(r => r.status === 'pending').length;
      const approvedCount = filteredData.filter(r => r.status === 'approved').length;
      const rejectedCount = filteredData.filter(r => r.status === 'rejected').length;
      
      doc.setFontSize(12);
      doc.setTextColor(0, 0, 0);
      doc.text('Summary Statistics', 14, 35);
      
      autoTable(doc, {
        startY: 40,
        head: [['Metric', 'Value']],
        body: [
          ['Total Requests', filteredData.length.toString()],
          ['Pending', pendingCount.toString()],
          ['Approved', approvedCount.toString()],
          ['Rejected', rejectedCount.toString()],
        ],
        theme: 'grid',
        headStyles: { fillColor: [30, 64, 175] },
      });
      
      // Timesheet Request Details
      const finalY = doc.lastAutoTable.finalY + 10;
      doc.setFontSize(12);
      doc.text('Timesheet Request Details', 14, finalY);
      
      const tableData = filteredData.map(req => {
        const dateRange = req.start_date && req.end_date
          ? `${format(new Date(req.start_date), 'MMM d')} - ${format(new Date(req.end_date), 'MMM d, yyyy')}`
          : 'N/A';
        
        return [
          req.id || 'N/A',
          req.name || 'Angelica Reyes',
          formatPeriodType(req.period_type, req.cutoff),
          req.month || 'N/A',
          dateRange,
          req.status || 'pending',
        ];
      });
      
      autoTable(doc, {
        startY: finalY + 5,
        head: [['ID', 'Employee', 'Period Type', 'Month', 'Date Range', 'Status']],
        body: tableData,
        theme: 'striped',
        headStyles: { fillColor: [30, 64, 175] },
        styles: { fontSize: 8 },
      });
      
      doc.save(`timesheet_requests_${new Date().toISOString().split('T')[0]}.pdf`);
      toast.dismiss('pdf-export');
      toast.success('Timesheet requests exported to PDF successfully!');
    } catch (error) {
      console.error('Export error:', error);
      toast.dismiss('pdf-export');
      toast.error('Failed to export timesheet requests');
    }
  };

  const handleExportAudit = async () => {
    if (filteredData.length === 0) {
      toast.error('No timesheet requests to export');
      return;
    }

    toast.loading('Generating Excel file...', { id: 'excel-export' });

    try {
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('Timesheet Requests');

      let currentRow = 1;

      // ========== TITLE ==========
      worksheet.mergeCells(`A${currentRow}:H${currentRow}`);
      const titleCell = worksheet.getCell(`A${currentRow}`);
      titleCell.value = 'Timesheet Request Audit Report';
      titleCell.font = { size: 18, bold: true, color: { argb: 'FFFFFFFF' } };
      titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E40AF' } };
      titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
      worksheet.getRow(currentRow).height = 30;
      currentRow += 2;

      // ========== SUMMARY STATISTICS ==========
      worksheet.mergeCells(`A${currentRow}:H${currentRow}`);
      const statsHeaderCell = worksheet.getCell(`A${currentRow}`);
      statsHeaderCell.value = '📊 SUMMARY STATISTICS';
      statsHeaderCell.font = { size: 14, bold: true, color: { argb: 'FF1E40AF' } };
      statsHeaderCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDBEAFE' } };
      statsHeaderCell.alignment = { horizontal: 'left', vertical: 'middle' };
      worksheet.getRow(currentRow).height = 25;
      currentRow++;

      const pendingCount = filteredData.filter(r => r.status === 'pending').length;
      const approvedCount = filteredData.filter(r => r.status === 'approved').length;
      const rejectedCount = filteredData.filter(r => r.status === 'rejected').length;
      const totalEmployees = filteredData.reduce((sum, r) => sum + (r.employee_count || 0), 0);

      const statsData = [
        ['Metric', 'Value', 'Details'],
        ['Total Requests', filteredData.length, 'All records'],
        ['Pending', pendingCount, 'Awaiting review'],
        ['Approved', approvedCount, 'Processed'],
        ['Rejected', rejectedCount, 'Denied'],
        ['Total Employees', totalEmployees, 'Affected employees'],
      ];

      statsData.forEach((rowData, idx) => {
        const row = worksheet.addRow(rowData);
        if (idx === 0) {
          row.font = { bold: true, color: { argb: 'FFFFFFFF' } };
          row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E40AF' } };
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

      // ========== REQUEST DETAILS ==========
      worksheet.mergeCells(`A${currentRow}:H${currentRow}`);
      const dataHeaderCell = worksheet.getCell(`A${currentRow}`);
      dataHeaderCell.value = '📋 TIMESHEET REQUEST DETAILS';
      dataHeaderCell.font = { size: 14, bold: true, color: { argb: 'FF1E40AF' } };
      dataHeaderCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDBEAFE' } };
      dataHeaderCell.alignment = { horizontal: 'left', vertical: 'middle' };
      worksheet.getRow(currentRow).height = 25;
      currentRow++;

      // Data table header
      const dataHeader = worksheet.addRow([
        'Request ID',
        'Employee Name',
        'Period Type',
        'Month',
        'Date Range',
        'Status',
        'Remarks'
      ]);
      dataHeader.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      dataHeader.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E40AF' } };
      dataHeader.alignment = { horizontal: 'center', vertical: 'middle' };
      dataHeader.height = 20;

      // Sort by status (pending first) then by date
      const sortedData = [...filteredData].sort((a, b) => {
        const statusOrder = { pending: 0, approved: 1, rejected: 2 };
        if (a.status !== b.status) {
          return statusOrder[a.status] - statusOrder[b.status];
        }
        return new Date(b.created_at || 0) - new Date(a.created_at || 0);
      });

      sortedData.forEach((req, idx) => {
        const dateRange = req.start_date && req.end_date
          ? `${format(new Date(req.start_date), 'MMM d, yyyy')} - ${format(new Date(req.end_date), 'MMM d, yyyy')}`
          : 'N/A';

        const row = worksheet.addRow([
          req.id || 'N/A',
          req.name || '	Angelica Reyes',
          formatPeriodType(req.period_type, req.cutoff),
          req.month || 'N/A',
          dateRange,
          req.status || 'pending',
          req.remarks || ''
        ]);
        
        row.fill = { 
          type: 'pattern', 
          pattern: 'solid', 
          fgColor: { argb: idx % 2 === 0 ? 'FFFFFFFF' : 'FFDBEAFE' } 
        };
        
        // Color code status
        const statusCell = row.getCell(6);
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
        { width: 12 },  // Request ID
        { width: 25 },  // Employee Name
        { width: 15 },  // Period Type
        { width: 15 },  // Month
        { width: 30 },  // Date Range
        { width: 15 },  // Status
        { width: 35 }   // Remarks
      ];

      // Save file
      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `timesheet_requests_${new Date().toISOString().split('T')[0]}.xlsx`;
      link.click();
      window.URL.revokeObjectURL(url);

      toast.dismiss('excel-export');
      toast.success('Timesheet requests exported to Excel successfully!');
    } catch (error) {
      console.error('Export error:', error);
      toast.dismiss('excel-export');
      toast.error('Failed to export audit report');
    }
  };

  const getStatusBadge = (status) => {
    switch (status?.toLowerCase()) {
      case 'approved':
        return (
          <Badge className="bg-green-500 flex items-center gap-1">
            <CheckCircle className="h-3 w-3" />
            Approved
          </Badge>
        );
      case 'rejected':
        return (
          <Badge variant="destructive" className="flex items-center gap-1">
            <XCircle className="h-3 w-3" />
            Rejected
          </Badge>
        );
      case 'pending':
      default:
        return (
          <Badge variant="secondary" className="flex items-center gap-1">
            <AlertCircle className="h-3 w-3" />
            Pending
          </Badge>
        );
    }
  };

  return (
    <div className="space-y-6 p-4 -mt-10">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-3">
          <div>
            <h1 className="text-3xl font-bold">Timesheet Requests</h1>
            <p className="text-sm text-muted-foreground">
              View and manage all timesheet requests
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button onClick={fetchRequests} variant="outline" size="sm" disabled={loading}>
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                <Download className="h-4 w-4 mr-2" />
                Export
                <ChevronDown className="h-4 w-4 ml-2" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={handleExportAudit}>
                <FileSpreadsheet className="w-4 h-4 mr-2" />
                Export to Excel
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleExportPDF}>
                <FilePdf className="w-4 h-4 mr-2" />
                Export to PDF
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <Card className="shadow-md hover:shadow-lg transition-all hover:scale-[1.02]">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <FileText className="w-5 h-5 text-blue-600" />
                  <p className="text-sm font-medium text-muted-foreground">Total Requests</p>
                </div>
                <p className="text-3xl font-bold">{data.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-md hover:shadow-lg transition-all hover:scale-[1.02]">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <AlertCircle className="w-5 h-5 text-orange-600" />
                  <p className="text-sm font-medium text-muted-foreground">Pending</p>
                </div>
                <p className="text-3xl font-bold ">
                  {data.filter(l => l.status === 'pending').length}
                </p>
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
                <p className="text-3xl font-bold ">
                  {data.filter(l => l.status === 'approved').length}
                </p>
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
                <p className="text-3xl font-bold ">
                  {data.filter(l => l.status === 'rejected').length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Requests Table */}
      <Card>
        <CardContent className="">
          <div className="border rounded-lg overflow-hidden">
            <div className="max-h-150 overflow-y-auto">
              <Table>
                <TableHeader className="sticky top-0 bg-background z-10">
                  <TableRow>
                    <TableHead>Request ID</TableHead>
                    <TableHead>Employee</TableHead>
                    <TableHead>Period Type</TableHead>
                    <TableHead>Month</TableHead>
                    <TableHead>Date Range</TableHead>
                    <TableHead className="text-right">Employees</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Requested At</TableHead>
                    <TableHead className="text-center">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={10} className="text-center py-8">
                        <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2" />
                        <p>Loading requests...</p>
                      </TableCell>
                    </TableRow>
                  ) : filteredData.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={10} className="text-center py-8">
                        <FileText className="h-6 w-6 mx-auto mb-2 text-muted-foreground" />
                        <p className="text-muted-foreground">No requests found</p>
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredData.map((request) => (
                      <TableRow key={request.id}>
                        <TableCell className="font-mono">#{request.id}</TableCell>
                        <TableCell>
                          <div className="flex flex-col">
                            <span className="font-medium">{request.name || 'Angelica Reyes'}</span>
                            <span className="text-xs text-muted-foreground">{request.employee_code || ''}</span>
                          </div>
                        </TableCell>
                        <TableCell>{formatPeriodType(request.period_type, request.cutoff)}</TableCell>
                        <TableCell>
                          {request.month ? new Date(request.month + '-01').toLocaleDateString('en-US', { year: 'numeric', month: 'long' }) : 'N/A'}
                        </TableCell>
                        <TableCell>
                          {request.start_date && request.end_date 
                            ? `${format(new Date(request.start_date), 'MMM d, yyyy')} - ${format(new Date(request.end_date), 'MMM d, yyyy')}` 
                            : 'N/A'}
                        </TableCell>
                        <TableCell className="text-right">{request.employee_count || 0}</TableCell>

                        <TableCell>{getStatusBadge(request.status)}</TableCell>
                        <TableCell>
                          {request.requested_at 
                            ? format(new Date(request.requested_at), 'MMM d, yyyy h:mm a') 
                            : 'N/A'}
                        </TableCell>
                        <TableCell className="text-center">
                          <Button
                            onClick={() => handleViewRequest(request)}
                            variant="outline"
                            size="sm"
                            className="gap-2"
                          >
                            <Eye className="h-4 w-4" />
                            View
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
          <div className="mt-4 text-sm text-muted-foreground">
            Showing {filteredData.length} of {data.length} requests
          </div>
        </CardContent>
      </Card>

      {/* View/Edit Modal */}
      <Dialog open={isViewModalOpen} onOpenChange={setIsViewModalOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Request Details - #{selectedRequest?.id}
            </DialogTitle>
          </DialogHeader>

          {selectedRequest && (
            <div className="space-y-6">
              {/* Request Information */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-foreground">Employee</label>
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="font-medium">{selectedRequest.name || 'Angelica Reyes'}</p>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-foreground">Period Type</label>
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <p>{formatPeriodType(selectedRequest.period_type, selectedRequest.cutoff)}</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-foreground">Month</label>
                  <p className="font-medium">
                    {selectedRequest.month 
                      ? new Date(selectedRequest.month + '-01').toLocaleDateString('en-US', { year: 'numeric', month: 'long' })
                      : 'N/A'}
                  </p>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-foreground">Cut-off</label>
                  <p>{selectedRequest.cutoff || 'Full Month'}</p>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-foreground">Date Range</label>
                  <p className="font-medium">
                    {selectedRequest.start_date && selectedRequest.end_date
                      ? `${format(new Date(selectedRequest.start_date), 'MMM d, yyyy')} - ${format(new Date(selectedRequest.end_date), 'MMM d, yyyy')}`
                      : 'N/A'}
                  </p>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-foreground">Employee Count</label>
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 text-muted-foreground" />
                    <p className="font-medium">{selectedRequest.employee_count || 0}</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-foreground">Requested At</label>
                  <p className="text-sm">
                    {selectedRequest.requested_at 
                      ? new Date(selectedRequest.requested_at).toLocaleString()
                      : 'N/A'}
                  </p>
                </div>
              </div>

              {/* Status Change Section */}
              <div className="border-t pt-4 space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Update Status</label>
                  <Select 
                    value={statusAction} 
                    onValueChange={setStatusAction}
                    disabled={selectedRequest?.status === 'approved' || selectedRequest?.status === 'rejected'}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="approved">Approved</SelectItem>
                      <SelectItem value="rejected">Rejected</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Remarks</label>
                  <Textarea
                    placeholder="Add remarks or reason for status change..."
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    rows={4}
                    disabled={selectedRequest?.status === 'approved' || selectedRequest?.status === 'rejected'}
                  />
                </div>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button 
              onClick={() => setIsViewModalOpen(false)} 
              variant="outline"
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button 
              onClick={handleUpdateStatus} 
              disabled={submitting || selectedRequest?.status === 'approved' || selectedRequest?.status === 'rejected'}
              className="gap-2"
            >
              {submitting ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  Updating...
                </>
              ) : (
                <>
                  <CheckCircle className="h-4 w-4" />
                  Update Status
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}