import { useState, useEffect, useMemo } from "react";
import axios from "axios";
import { hr3 } from "@/api/hr3";
import { HR4 } from "@/api/HR4";
import ExcelJS from 'exceljs';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose,
} from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "react-hot-toast";
import UpdateClaims from "@/components/hr3/UpdateClaims.jsx";
import ClaimsConfig from "@/components/hr3/claims_config.jsx";
import { 
  SettingsIcon, 
  BadgeAlertIcon, 
  BadgeCheckIcon, 
  BadgeXIcon, 
  Receipt, 
  RefreshCw, 
  Download, 
  HandCoins,
  Clock, 
  DollarSign, 
  FileText, 
  TrendingUp,
  Calendar,
  ChevronDown,
  FileSpreadsheet,
  FileText as FilePdf
} from "lucide-react";


export default function ClaimsModule() {
  const [claims, setClaims] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [claimTypes, setClaimTypes] = useState([]);
  const [editRow, setEditRow] = useState(null);
  const [isConfigModalOpen, setIsConfigModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [isExporting, setIsExporting] = useState(false);
  

  useEffect(() => {
    axios.get(HR4.backend.api.employees)
      .then(res => {
        if (Array.isArray(res.data)) {
          setEmployees(res.data);
        } else if (res.data && Array.isArray(res.data.data)) {
          setEmployees(res.data.data);
        }
      })
      .catch(() => setEmployees([]));
  }, []);
  useEffect(() => {
    axios.get(hr3.backend.api.claim_types)
      .then(res => {
        if (Array.isArray(res.data)) {
          setClaimTypes(res.data);
        } else if (res.data && Array.isArray(res.data.data)) {
          setClaimTypes(res.data.data);
        }
      })
      .catch(() => setClaimTypes([]));
  }, []);
  useEffect(() => {
    let intervalId;
    const fetchClaims = async () => {
      try {
        if (!lastUpdated) setLoading(true);
        const response = await axios.get(`${hr3.backend.uri}/api/claims-requests`);
        let records = [];
        if (Array.isArray(response.data)) {
          records = response.data;
        } else if (response.data && Array.isArray(response.data.data)) {
          records = response.data.data;
        }
        setClaims(records.map(record => ({
          id: record.id,
          employee_name: record.employee?.first_name+ " "+ record.employee?.last_name,
          type: record.type || record.claim_type || 'Other',
          date: record.date || '',
          amount: record.amount || 0,
          remarks: record.remarks || '',
          status: record.status || 'pending',
          reason: record.reason || '',
          img: record.document ? `${hr3.backend.uri}/api/claims-requests/${record.id}/document` : '',
        })));
        setLastUpdated(new Date().toLocaleString());
        toast.success('Claims loaded successfully');
      } catch (error) {
        console.error("Error fetching claims:", error);
        setClaims([]);
        toast.error('Failed to load claims');
      } finally {
        setLoading(false);
        setIsRefreshing(false);
      }
    };
    fetchClaims();
    intervalId = setInterval(fetchClaims, 60000); // auto-refresh every 10 seconds
    return () => clearInterval(intervalId);
  }, []);

  const [selectedClaim, setSelectedClaim] = useState(null);
  const [tempStatus, setTempStatus] = useState("pending");
  const [openTermsDialog, setOpenTermsDialog] = useState(false);
  // Add missing state for modals and form data
  const [isAddClaimOpen, setIsAddClaimOpen] = useState(false);
  const [isAddReimbursementOpen, setIsAddReimbursementOpen] = useState(false);
  const [newClaim, setNewClaim] = useState({ employee: "", type: "", date: "", amount: "" });
  const [newReimbursement, setNewReimbursement] = useState({ employee: "", type: "", date: "", amount: "" });
  const [selectedReimbursement, setSelectedReimbursement] = useState(null);

  // Calculate statistics
  const statistics = useMemo(() => {
    const totalClaims = claims.length;
    const pendingCount = claims.filter(c => c.status === "pending").length;
    const approvedCount = claims.filter(c => c.status === "approved").length;
    const rejectedCount = claims.filter(c => c.status === "rejected").length;
    const totalAmount = claims.reduce((sum, c) => sum + parseFloat(c.amount || 0), 0);
    const approvedAmount = claims.filter(c => c.status === "approved").reduce((sum, c) => sum + parseFloat(c.amount || 0), 0);
    
    return {
      totalClaims,
      pendingCount,
      approvedCount,
      rejectedCount,
      totalAmount: totalAmount.toFixed(2),
      approvedAmount: approvedAmount.toFixed(2)
    };
  }, [claims]);

  // Handle refresh
  const handleRefresh = () => {
    setIsRefreshing(true);
    window.location.reload();
  };

  // Export to PDF
  const handleExportPDF = async () => {
    if (claims.length === 0) {
      toast.error('No claims data to export');
      return;
    }

    setIsExporting(true);
    toast.loading('Generating PDF file...', { id: 'pdf-export' });

    try {
      const doc = new jsPDF();
      
      // Title
      doc.setFontSize(18);
      doc.setTextColor(59, 130, 246);
      doc.text('Claims and Reimbursements Management Report', 14, 20);
      
      // Summary Statistics
      doc.setFontSize(12);
      doc.setTextColor(0, 0, 0);
      doc.text('Summary Statistics', 14, 35);
      
      autoTable(doc, {
        startY: 40,
        head: [['Metric', 'Value']],
        body: [
          ['Total Claims', statistics.totalClaims.toString()],
          ['Pending', statistics.pendingCount.toString()],
          ['Approved', statistics.approvedCount.toString()],
          ['Rejected', statistics.rejectedCount.toString()],
          ['Total Amount', `PHP ${statistics.totalAmount}`],
          ['Approved Amount', `PHP ${statistics.approvedAmount}`],
        ],
        theme: 'grid',
        headStyles: { fillColor: [59, 130, 246] },
      });
      
      // Claims Details
      const finalY = doc.lastAutoTable.finalY + 10;
      doc.setFontSize(12);
      doc.text('Claims and Reimbursements Details', 14, finalY);
      
      const tableData = claims.map(claim => [
        claim.employee_name || 'N/A',
        claim.type || 'N/A',
        claim.date || 'N/A',
        `PHP ${parseFloat(claim.amount || 0).toFixed(2)}`,
        claim.status || 'pending',
      ]);
      
      autoTable(doc, {
        startY: finalY + 5,
        head: [['Employee Name', 'Type', 'Date', 'Amount', 'Status']],
        body: tableData,
        theme: 'striped',
        headStyles: { fillColor: [59, 130, 246] },
        styles: { fontSize: 9 },
      });
      
      doc.save(`claims_${new Date().toISOString().split('T')[0]}.pdf`);
      toast.dismiss('pdf-export');
      toast.success('Claims exported to PDF successfully!');
    } catch (error) {
      console.error('Export error:', error);
      toast.dismiss('pdf-export');
      toast.error('Failed to export claims');
    } finally {
      setIsExporting(false);
    }
  };

  // Export to Excel
  const handleExport = async () => {
    if (claims.length === 0) {
      toast.error('No claims data to export');
      return;
    }

    setIsExporting(true);
    toast.loading('Generating Excel file...', { id: 'excel-export' });

    try {
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('Claims');

      let currentRow = 1;

      // ========== TITLE ==========
      worksheet.mergeCells(`A${currentRow}:G${currentRow}`);
      const titleCell = worksheet.getCell(`A${currentRow}`);
      titleCell.value = 'Claims and Reimbursements Management Report';
      titleCell.font = { size: 18, bold: true, color: { argb: 'FFFFFFFF' } };
      titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF7C3AED' } };
      titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
      worksheet.getRow(currentRow).height = 30;
      currentRow += 2;

      // ========== SUMMARY STATISTICS ==========
      worksheet.mergeCells(`A${currentRow}:G${currentRow}`);
      const statsHeaderCell = worksheet.getCell(`A${currentRow}`);
      statsHeaderCell.value = '📊 SUMMARY STATISTICS';
      statsHeaderCell.font = { size: 14, bold: true, color: { argb: 'FF7C3AED' } };
      statsHeaderCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3E8FF' } };
      statsHeaderCell.alignment = { horizontal: 'left', vertical: 'middle' };
      worksheet.getRow(currentRow).height = 25;
      currentRow++;

      const statsData = [
        ['Metric', 'Value', 'Details'],
        ['Total Claims', statistics.totalClaims, 'All records'],
        ['Pending', statistics.pendingCount, 'Awaiting approval'],
        ['Approved', statistics.approvedCount, `₱${statistics.approvedAmount}`],
        ['Rejected', statistics.rejectedCount, 'Denied requests'],
        ['Total Amount', `₱${statistics.totalAmount}`, 'All claims'],
      ];

      statsData.forEach((rowData, idx) => {
        const row = worksheet.addRow(rowData);
        if (idx === 0) {
          row.font = { bold: true, color: { argb: 'FFFFFFFF' } };
          row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF7C3AED' } };
          row.height = 20;
        } else {
          row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: idx % 2 === 0 ? 'FFFFFFFF' : 'FFF3E8FF' } };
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

      // ========== CLAIMS DATA ==========
      worksheet.mergeCells(`A${currentRow}:G${currentRow}`);
      const dataHeaderCell = worksheet.getCell(`A${currentRow}`);
      dataHeaderCell.value = '📋 CLAIMS DETAILS';
      dataHeaderCell.font = { size: 14, bold: true, color: { argb: 'FF7C3AED' } };
      dataHeaderCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3E8FF' } };
      dataHeaderCell.alignment = { horizontal: 'left', vertical: 'middle' };
      worksheet.getRow(currentRow).height = 25;
      currentRow++;

      // Data table header
      const dataHeader = worksheet.addRow(['Employee Name', 'Type', 'Date', 'Amount', 'Status', 'Reason', 'Remarks']);
      dataHeader.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      dataHeader.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF7C3AED' } };
      dataHeader.alignment = { horizontal: 'center', vertical: 'middle' };
      dataHeader.height = 20;

      // Sort by status (pending first) then by date
      const sortedClaims = [...claims].sort((a, b) => {
        const statusOrder = { pending: 0, approved: 1, rejected: 2 };
        if (a.status !== b.status) {
          return statusOrder[a.status] - statusOrder[b.status];
        }
        return new Date(b.date) - new Date(a.date);
      });

      sortedClaims.forEach((claim, idx) => {
        const row = worksheet.addRow([
          claim.employee_name || 'N/A',
          claim.type || 'Other',
          claim.date || 'N/A',
          `₱${parseFloat(claim.amount || 0).toFixed(2)}`,
          claim.status || 'pending',
          claim.reason || '',
          claim.remarks || ''
        ]);
        
        row.fill = { 
          type: 'pattern', 
          pattern: 'solid', 
          fgColor: { argb: idx % 2 === 0 ? 'FFFFFFFF' : 'FFF3E8FF' } 
        };
        
        // Color code status
        const statusCell = row.getCell(5);
        if (claim.status === 'pending') {
          statusCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } };
          statusCell.font = { bold: true, color: { argb: 'FFF59E0B' } };
        } else if (claim.status === 'approved') {
          statusCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD1FAE5' } };
          statusCell.font = { bold: true, color: { argb: 'FF059669' } };
        } else if (claim.status === 'rejected') {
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
        { width: 25 },  // Employee Name
        { width: 20 },  // Type
        { width: 15 },  // Date
        { width: 15 },  // Amount
        { width: 15 },  // Status
        { width: 30 },  // Reason
        { width: 30 }   // Remarks
      ];

      // Save file
      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `claims_${new Date().toISOString().split('T')[0]}.xlsx`;
      link.click();
      window.URL.revokeObjectURL(url);

      toast.dismiss('excel-export');
      toast.success('Report exported to Excel successfully!');
    } catch (error) {
      console.error('Export error:', error);
      toast.dismiss('excel-export');
      toast.error('Failed to export report');
    } finally {
      setIsExporting(false);
    }
  };

  const handleViewClick = (claim) => {
    setEditRow(claim);
    setSelectedClaim(claim);
    setTempStatus(claim.status);
  };



  const handleAddClaim = async (e) => {
    e.preventDefault();
    try {
      console.log('Submitting claim with:', {
        employee_code: newClaim.employee_code,
        type: newClaim.type,
        date: newClaim.date,
        amount: newClaim.amount,
        reason: newClaim.reason,
        // remarks: newClaim.remarks,
        img: newClaim.img
      });
      const formData = new FormData();
      formData.append('employee_code', newClaim.employee_code);
      formData.append('type', newClaim.type);
      formData.append('date', newClaim.date);
      formData.append('amount', newClaim.amount);
      formData.append('reason', newClaim.reason);
      // formData.append('remarks', newClaim.remarks);
      formData.append('document', newClaim.img);
      // Add other fields if needed (e.g., date)
      const response = await axios.post(hr3.backend.api.claims_requests, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      // Add the new claim to the UI
      setClaims(prev => [
        ...prev,
        {
          id: response.data.id,
          employee: employees.find(emp => emp.employee_code == newClaim.employee_code)?.name || 'Unknown',
          type: newClaim.type || 'Other',
          category: newClaim.type || 'Other',
          date: newClaim.date || '',
          amount: newClaim.amount || 0,
          status: newClaim.status || 'pending',
          // remarks: newClaim.remarks || '',
          img: newClaim.img || '',
          reason: newClaim.reason || '',
        },
      ]);
      setIsAddClaimOpen(false);
      setNewClaim({ employee_code: '', type: '', date: '', amount: '', reason: '', img: null });
      toast.success("Claim submitted successfully!");
    } catch (error) {
      console.error('Error submitting claim:', error);
      toast.error('Failed to submit claim. Please try again.');
    }
  };


  return (
      <div className="space-y-6 p-4 -mt-10">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <div>
              <h1 className="text-3xl font-bold">Claims and Reimbursements Management</h1>
              <p className="text-sm text-muted-foreground">
                Track and manage employee expense claims
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            {lastUpdated && (
              <Badge variant="outline" className="gap-2">
                <Clock className="w-3 h-3" />
                Last updated: {lastUpdated}
              </Badge>
            )}
            <Button
              onClick={handleRefresh}
              disabled={isRefreshing}
              variant="outline"
              size="sm"
              className="gap-2"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  disabled={isExporting}
                  variant="outline"
                  size="sm"
                  className="gap-2"
                >
                  <Download className="w-4 h-4" />
                  {isExporting ? 'Exporting...' : 'Export'}
                  <ChevronDown className="w-4 h-4" />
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
              onClick={() => setIsConfigModalOpen(true)}
              variant="outline"
              size="sm"
              className="gap-2"
            >
              <SettingsIcon className="w-4 h-4" />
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
                <h2 className="text-md font-medium mb-2">Claims Configuration</h2>
                <div className="flex flex-col gap-2">
                  <ClaimsConfig />
                </div>
              </div>
              <div className="fixed inset-0 bg-black opacity-30" onClick={() => setIsConfigModalOpen(false)}></div>
            </div>
          )}

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="shadow-md hover:shadow-lg transition-all">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 ">
                    <BadgeAlertIcon className="w-5 h-5 text-orange-600" />
                    <p className="text-sm text-muted-foreground">Pending</p>
                  </div>
                  <p className="text-3xl font-bold">{statistics.pendingCount}</p>
                  <p className="text-xs text-muted-foreground">Awaiting review</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-md hover:shadow-lg transition-all">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="space-y-1">              
                  <div className="flex items-center gap-2">
                    <BadgeCheckIcon className="w-5 h-5 text-green-600" />
                    <p className="text-sm text-muted-foreground">Approved</p>
                  </div>
                  <p className="text-3xl font-bold">{statistics.approvedCount}</p>
                  <p className="text-xs text-muted-foreground">Successfully approved</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-md hover:shadow-lg transition-all">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <BadgeXIcon className="w-5 h-5 text-red-600" />
                    <p className="text-sm text-muted-foreground">Rejected</p>
                  </div>
                  <p className="text-3xl font-bold">{statistics.rejectedCount}</p>
                  <p className="text-xs text-muted-foreground">Declined requests</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-md hover:shadow-lg transition-all">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <HandCoins className="w-5 h-5 text-blue-600" />
                    <p className="text-sm text-muted-foreground">Total Amount</p>
                  </div>
                  <p className="text-3xl font-bold">₱{statistics.approvedAmount}</p>
                  <p className="text-xs text-muted-foreground">Approved claims</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Claims Table */}
        <Card className="shadow-md">
          <CardHeader>
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-blue-600" />
                <CardTitle>Claims Requests</CardTitle>
                <Badge variant="outline">{statistics.totalClaims} Claims</Badge>
              </div>
              <Button onClick={() => setIsAddClaimOpen(true)} className="gap-2">
                <Receipt className="w-4 h-4" />
                Request Claim
              </Button>
            </div>
          </CardHeader>
          <CardContent className="px-6">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <RefreshCw className="w-8 h-8 animate-spin text-blue-600" />
                <span className="ml-3 text-lg">Loading claims...</span>
              </div>
            ) : claims.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <Receipt className="w-12 h-12 text-gray-300 mb-3" />
                <p className="text-lg font-medium text-gray-600">No claims found</p>
                <p className="text-sm text-gray-400 mt-1">
                  Claims will appear here once submitted
                </p>
              </div>
            ) : (
              <div className="overflow-auto rounded-lg border max-h-150">
                <Table className="min-w-full">
                  <TableHeader>
                    <TableRow>
                      <TableHead className="font-semibold">Employee</TableHead>
                      <TableHead className="font-semibold">Type</TableHead>
                      <TableHead className="font-semibold">Date</TableHead>
                      <TableHead className="font-semibold">Amount</TableHead>
                      <TableHead className="font-semibold">Status</TableHead>
                      <TableHead className="font-semibold">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {claims
                      .slice() // create a copy
                      .sort((a, b) => {
                        const statusOrder = { pending: 0, approved: 1, rejected: 2 };
                        return statusOrder[a.status] - statusOrder[b.status];
                      })
                      .map(claim => (
                        <TableRow key={claim.id}>
                          <TableCell className="font-medium">{claim.employee_name}</TableCell>
                          <TableCell>
                            <Badge variant="outline">{claim.type}</Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              <Calendar className="w-3 h-3 text-gray-500" />
                              {claim.date}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="secondary" className="gap-1">
                              ₱{claim.amount}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge 
                              className={`${
                                claim.status === 'pending' ? 'bg-orange-100 text-orange-800 hover:bg-orange-200' :
                                claim.status === 'approved' ? 'bg-green-100 text-green-800 hover:bg-green-200' :
                                claim.status === 'rejected' ? 'bg-red-100 text-red-800 hover:bg-red-200' : ''
                              }`}
                            >
                              {claim.status}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Button 
                              size="sm" 
                              variant="outline"
                              onClick={() => handleViewClick(claim)}
                            >
                              View
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
            <UpdateClaims
              open={!!editRow}
              onOpenChange={() => setEditRow(null)}
              editRow={editRow}
              setEditRow={setEditRow}
            />

        {/* Add Claim Dialog */}
        <Dialog open={isAddClaimOpen} onOpenChange={setIsAddClaimOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader><DialogTitle>Request Claim</DialogTitle></DialogHeader>
            <form className="space-y-3" onSubmit={handleAddClaim}>
              <div>
                <label className="block mb-1 font-medium">Employee Name</label>
                <select className="w-full border rounded px-2 py-1" value={newClaim.employee_code || ''} onChange={e => setNewClaim({ ...newClaim, employee_code: e.target.value })} required>
                  <option value="">Select Employee</option>
                  {employees.map(emp => (
                    <option key={emp.employee_code} value={emp.employee_code}>{emp.name || emp.first_name + ' ' + emp.last_name + (emp.middle_name ? ' ' + emp.middle_name : '')}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block mb-1 font-medium">Claim Type</label>
                <select name="type" id="type" value={newClaim.type} className="text-md border w-full rounded px-2 py-1"
                    onChange={(e) => setNewClaim({ ...newClaim, type: e.target.value })} required>
                  <option value="">Select Claim Type</option>
                  {claimTypes.map(type => (
                    <option key={type.id} value={type.claim_name}>{type.claim_name}</option>
                  ))}
                </select>
              </div>
              <div><label className="block mb-1 font-medium">Date of Expense</label><input type="date" className="w-full border rounded px-2 py-1" value={newClaim.date} onChange={e => setNewClaim({ ...newClaim, date: e.target.value })} required /></div>
              <div><label className="block mb-1 font-medium">Amount (₱)</label><input type="number" min="50" max="5000" className="w-full border rounded px-2 py-1" value={newClaim.amount} onChange={e => setNewClaim({ ...newClaim, amount: e.target.value })} required /></div>
              <div>
                <label className="block mb-1 font-medium">Reason</label><textarea id="reason" name="reason" rows="4" className="w-full border rounded px-2 py-1" value={newClaim.reason} onChange={e => setNewClaim({ ...newClaim, reason: e.target.value })} required></textarea>
              </div>
              <div>
                <label className="block mb-1 font-medium">Supporting Document</label>
                <input type="file" accept="image/*" max="1000000" className="w-full border rounded px-2 py-1" onChange={e => setNewClaim({ ...newClaim, img: e.target.files[0] })} required />
              </div>
              <DialogFooter><Button type="submit" className="bg-blue-500 text-white">Submit</Button></DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
        {/* Reimbursement Confirmation Dialog */}
        <Dialog open={!!selectedReimbursement} onOpenChange={() => setSelectedReimbursement(null)}>
          <DialogContent className="min-w-md rounded-2xl shadow-lg">
            <DialogHeader>
              <DialogTitle className="text-lg font-bold">Mark as Paid</DialogTitle>
              <DialogDescription>Are you sure you want to mark this reimbursement as paid?</DialogDescription>
            </DialogHeader>

            <DialogFooter className="mt-6">
              <Button variant="outline" onClick={async () => {
                if (selectedReimbursement) {
                  try {
                    await axios.put(`${hr3.backend.api.reimbursements}/${selectedReimbursement.id}`, { status: 'paid' });
                    setReimbursements(prev => prev.map(r => r.id === selectedReimbursement.id ? { ...r, status: 'paid' } : r));
                    toast.success('Reimbursement marked as paid!');
                    setSelectedReimbursement(null);
                  } catch (error) {
                    toast.error('Failed to update reimbursement status.');
                  }
                }
              }}>Mark as Paid</Button>
              <Button variant="outline" onClick={() => setSelectedReimbursement(null)}>Cancel</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

)}