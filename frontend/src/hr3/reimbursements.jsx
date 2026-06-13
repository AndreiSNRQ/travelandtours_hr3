import { useState, useEffect, useMemo } from "react";
import axios from "axios";
import { hr3 } from "@/api/hr3";
import ExcelJS from 'exceljs';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose, } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, } from "@/components/ui/table";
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
import { 
  BanknoteArrowDownIcon, 
  BanknoteArrowUpIcon, 
  BanknoteIcon, 
  Wallet, 
  RefreshCw, 
  Download, 
  Clock, 
  DollarSign, 
  FileText, 
  Calendar,
  CheckCircle2,
  Plus,
  Check,
  ChevronDown,
  FileSpreadsheet,
  FileText as FilePdf
} from "lucide-react";

export default function ReimbursementsModule() {
    const [reimbursements, setReimbursements] = useState([]);
    const [loading, setLoading] = useState(false);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [lastUpdated, setLastUpdated] = useState(null);
    const [isExporting, setIsExporting] = useState(false);
    const [newReimbursement, setNewReimbursement] = useState({ employee: "", type: "", date: "", amount: "" });
    const [selectedReimbursement, setSelectedReimbursement] = useState(null);
    const [isAddReimbursementOpen, setIsAddReimbursementOpen] = useState(false);
    
    useEffect(() => {
    const fetchReimbursements = async () => {
      try {
        if (!lastUpdated) setLoading(true);
        const response = await axios.get(hr3.backend.api.reimbursements);
        let records = [];
        if (Array.isArray(response.data)) {
          records = response.data;
        } else if (response.data && Array.isArray(response.data.data)) {
          records = response.data.data;
        }
        setReimbursements(records.map(record => ({
          id: record.id,
          employee_name: record.employee_name,
          date: record.claim_request?.date || '',
          type: record.claim_request?.type || 'Other',
          amount: record.amount || 0,
          status: record.status || 'unpaid',
        })));
        setLastUpdated(new Date().toLocaleString());
        toast.success('Reimbursements loaded successfully');
      } catch (error) {
        console.error("Error fetching reimbursements:", error);
        setReimbursements([]);
        toast.error('Failed to load reimbursements');
      } finally {
        setLoading(false);
        setIsRefreshing(false);
      }
    };
    fetchReimbursements();
    const intervalId = setInterval(fetchReimbursements, 60000); // auto-refresh every 60 seconds
    return () => clearInterval(intervalId);
  }, []);

    // const [newReimbursement, setNewReimbursement] = useState({ employee: "", type: "", date: "", amount: "" });
    // const [selectedReimbursement, setSelectedReimbursement] = useState(null);

    // Calculate statistics
    const statistics = useMemo(() => {
      const totalReimbursements = reimbursements.length;
      const unpaidCount = reimbursements.filter(r => r.status === "unpaid").length;
      const paidCount = reimbursements.filter(r => r.status === "paid").length;
      const totalAmount = reimbursements.reduce((sum, r) => sum + parseFloat(r.amount || 0), 0);
      const paidAmount = reimbursements.filter(r => r.status === "paid").reduce((sum, r) => sum + parseFloat(r.amount || 0), 0);
      const unpaidAmount = reimbursements.filter(r => r.status === "unpaid").reduce((sum, r) => sum + parseFloat(r.amount || 0), 0);
      
      return {
        totalReimbursements,
        unpaidCount,
        paidCount,
        totalAmount: totalAmount.toFixed(2),
        paidAmount: paidAmount.toFixed(2),
        unpaidAmount: unpaidAmount.toFixed(2)
      };
    }, [reimbursements]);

    // Handle refresh
    const handleRefresh = () => {
      setIsRefreshing(true);
      window.location.reload();
    };

    // Export to PDF
    const handleExportPDF = async () => {
      if (reimbursements.length === 0) {
        toast.error('No reimbursements data to export');
        return;
      }

      setIsExporting(true);
      toast.loading('Generating PDF file...', { id: 'pdf-export' });

      try {
        const doc = new jsPDF();
        
        // Title
        doc.setFontSize(18);
        doc.setTextColor(59, 130, 246);
        doc.text('Reimbursements Report', 14, 20);
        
        // Summary Statistics
        doc.setFontSize(12);
        doc.setTextColor(0, 0, 0);
        doc.text('Summary Statistics', 14, 35);
        
        autoTable(doc, {
          startY: 40,
          head: [['Metric', 'Value']],
          body: [
            ['Total Reimbursements', statistics.totalReimbursements.toString()],
            ['Unpaid', statistics.unpaidCount.toString()],
            ['Paid', statistics.paidCount.toString()],
            ['Total Amount', `PHP ${statistics.totalAmount}`],
            ['Unpaid Amount', `PHP ${statistics.unpaidAmount}`],
          ],
          theme: 'grid',
          headStyles: { fillColor: [59, 130, 246] },
        });
        
        // Reimbursements Details
        const finalY = doc.lastAutoTable.finalY + 10;
        doc.setFontSize(12);
        doc.text('Reimbursements Details', 14, finalY);
        
        const tableData = reimbursements.map(reimb => [
          reimb.employee_name || 'N/A',
          reimb.type || 'N/A',
          reimb.date || 'N/A',
          `PHP ${parseFloat(reimb.amount || 0).toFixed(2)}`,
          reimb.status || 'pending',
        ]);
        
        autoTable(doc, {
          startY: finalY + 5,
          head: [['Employee', 'Type', 'Date', 'Amount', 'Status']],
          body: tableData,
          theme: 'striped',
          headStyles: { fillColor: [59, 130, 246] },
          styles: { fontSize: 9 },
        });
        
        doc.save(`reimbursements_${new Date().toISOString().split('T')[0]}.pdf`);
        toast.dismiss('pdf-export');
        toast.success('Reimbursements exported to PDF successfully!');
      } catch (error) {
        console.error('Export error:', error);
        toast.dismiss('pdf-export');
        toast.error('Failed to export reimbursements');
      } finally {
        setIsExporting(false);
      }
    };

    // Export to Excel
    const handleExport = async () => {
      if (reimbursements.length === 0) {
        toast.error('No reimbursements data to export');
        return;
      }

      setIsExporting(true);
      toast.loading('Generating Excel file...', { id: 'excel-export' });

      try {
        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet('Reimbursements');

        let currentRow = 1;

        // ========== TITLE ==========
        worksheet.mergeCells(`A${currentRow}:F${currentRow}`);
        const titleCell = worksheet.getCell(`A${currentRow}`);
        titleCell.value = 'Reimbursements Report';
        titleCell.font = { size: 18, bold: true, color: { argb: 'FFFFFFFF' } };
        titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF059669' } };
        titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
        worksheet.getRow(currentRow).height = 30;
        currentRow += 2;

        // ========== SUMMARY STATISTICS ==========
        worksheet.mergeCells(`A${currentRow}:F${currentRow}`);
        const statsHeaderCell = worksheet.getCell(`A${currentRow}`);
        statsHeaderCell.value = '📊 SUMMARY STATISTICS';
        statsHeaderCell.font = { size: 14, bold: true, color: { argb: 'FF059669' } };
        statsHeaderCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD1FAE5' } };
        statsHeaderCell.alignment = { horizontal: 'left', vertical: 'middle' };
        worksheet.getRow(currentRow).height = 25;
        currentRow++;

        const statsData = [
          ['Metric', 'Value', 'Details'],
          ['Total Reimbursements', statistics.totalReimbursements, 'All records'],
          ['Unpaid Count', statistics.unpaidCount, `₱${statistics.unpaidAmount}`],
          ['Paid Count', statistics.paidCount, `₱${statistics.paidAmount}`],
          ['Total Amount', `₱${statistics.totalAmount}`, 'All reimbursements'],
        ];

        statsData.forEach((rowData, idx) => {
          const row = worksheet.addRow(rowData);
          if (idx === 0) {
            row.font = { bold: true, color: { argb: 'FFFFFFFF' } };
            row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF059669' } };
            row.height = 20;
          } else {
            row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: idx % 2 === 0 ? 'FFFFFFFF' : 'FFF0FDF4' } };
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

        // ========== REIMBURSEMENTS DATA ==========
        worksheet.mergeCells(`A${currentRow}:F${currentRow}`);
        const dataHeaderCell = worksheet.getCell(`A${currentRow}`);
        dataHeaderCell.value = '💰 REIMBURSEMENTS DETAILS';
        dataHeaderCell.font = { size: 14, bold: true, color: { argb: 'FF059669' } };
        dataHeaderCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD1FAE5' } };
        dataHeaderCell.alignment = { horizontal: 'left', vertical: 'middle' };
        worksheet.getRow(currentRow).height = 25;
        currentRow++;

        // Data table header
        const dataHeader = worksheet.addRow(['Employee Name', 'Type', 'Date', 'Amount', 'Status', 'Payment Status']);
        dataHeader.font = { bold: true, color: { argb: 'FFFFFFFF' } };
        dataHeader.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF059669' } };
        dataHeader.alignment = { horizontal: 'center', vertical: 'middle' };
        dataHeader.height = 20;

        // Sort by status (unpaid first) then by date
        const sortedReimbursements = [...reimbursements].sort((a, b) => {
          if (a.status !== b.status) {
            return a.status === 'unpaid' ? -1 : 1;
          }
          return new Date(b.date) - new Date(a.date);
        });

        sortedReimbursements.forEach((reimb, idx) => {
          const statusIcon = reimb.status === 'paid' ? '✓' : '⏳';
          const row = worksheet.addRow([
            reimb.employee_name || 'N/A',
            reimb.type || 'Other',
            reimb.date || 'N/A',
            `₱${parseFloat(reimb.amount || 0).toFixed(2)}`,
            reimb.status || 'unpaid',
            statusIcon
          ]);
          
          row.fill = { 
            type: 'pattern', 
            pattern: 'solid', 
            fgColor: { argb: idx % 2 === 0 ? 'FFFFFFFF' : 'FFF0FDF4' } 
          };
          
          // Highlight unpaid in light orange
          if (reimb.status === 'unpaid') {
            row.getCell(5).fill = { 
              type: 'pattern', 
              pattern: 'solid', 
              fgColor: { argb: 'FFFED7AA' } 
            };
            row.getCell(5).font = { bold: true, color: { argb: 'FFEA580C' } };
          } else {
            row.getCell(5).fill = { 
              type: 'pattern', 
              pattern: 'solid', 
              fgColor: { argb: 'FFD1FAE5' } 
            };
            row.getCell(5).font = { bold: true, color: { argb: 'FF059669' } };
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
          { width: 18 }   // Payment Status
        ];

        // Save file
        const buffer = await workbook.xlsx.writeBuffer();
        const blob = new Blob([buffer], {
          type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `reimbursements_${new Date().toISOString().split('T')[0]}.xlsx`;
        link.click();
        window.URL.revokeObjectURL(url);

        toast.dismiss('excel-export');
        toast.success('Reimbursements exported to Excel successfully!');
      } catch (error) {
        console.error('Export error:', error);
        toast.dismiss('excel-export');
        toast.error('Failed to export reimbursements');
      } finally {
        setIsExporting(false);
      }
    };

    const handleAddReimbursement = (e) => {
        e.preventDefault();
        setReimbursements([
          ...reimbursements,
          {
            id: reimbursements.length + 1,
            employee_name: newReimbursement.employee,
            type: newReimbursement.type,
            date: newReimbursement.date,
            amount: parseFloat(newReimbursement.amount),
            status: "unpaid",
          },
        ]);
        setIsAddReimbursementOpen(false);
        setNewReimbursement({ employee: "", type: "", date: "", amount: ""});
        toast.success("Reimbursement request submitted successfully!");
      };
      return (
      <div className="space-y-6 p-4 -mt-10">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <div>
              <h1 className="text-3xl font-bold">Reimbursements Management</h1>
              <p className="text-sm text-muted-foreground">
                Track and process employee reimbursement payments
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
          </div>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <Card className="shadow-md hover:shadow-lg transition-all">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <BanknoteArrowDownIcon className="w-5 h-5 text-orange-600" />
                    <p className="text-sm font-semibold text-muted-foreground">Unpaid</p>
                  </div>
                  <p className="text-3xl font-bold">{statistics.unpaidCount}</p>
                  <p className="text-xs text-muted-foreground">₱{statistics.unpaidAmount} pending</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-md hover:shadow-lg transition-all">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-green-600" />
                    <p className="text-sm font-semibold text-muted-foreground">Paid</p>
                  </div>
                  <p className="text-3xl font-bold">{statistics.paidCount}</p>
                  <p className="text-xs text-muted-foreground">₱{statistics.paidAmount} processed</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-md hover:shadow-lg transition-all">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <DollarSign className="w-5 h-5 text-blue-600" />
                    <p className="text-sm font-semibold text-muted-foreground">Total Amount</p>
                  </div>
                  <p className="text-3xl font-bold">₱{statistics.paidAmount}</p>
                  <p className="text-xs text-muted-foreground">Paid reimbursements</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Reimbursements Table */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-12">
            <RefreshCw className="w-8 h-8 animate-spin text-blue-600 mb-4" />
            <p className="text-muted-foreground">Loading reimbursements...</p>
          </div>
        ) : reimbursements.length === 0 ? (
          <Card className="shadow-md">
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Wallet className="w-12 h-12 text-muted-foreground mb-4" />
              <p className="text-lg font-medium">No reimbursements found</p>
              <p className="text-sm text-muted-foreground">
                Add new reimbursement requests using the button below
              </p>
            </CardContent>
          </Card>
        ) : (
          <Card className="shadow-md">
            <CardHeader className="">
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div className="flex items-center gap-3">
                  <FileText className="w-5 h-5 text-blue-600" />
                  <CardTitle className="text-lg">
                    All Reimbursements
                    <Badge variant="outline" className="ml-3">
                      {reimbursements.length} total
                    </Badge>
                  </CardTitle>
                </div>
                {/* <Button onClick={() => setIsAddReimbursementOpen(true)} size="sm" className="gap-2">
                  <Plus className="w-4 h-4" /> Add Reimbursement
                </Button> */}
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
                      <TableHead className="font-semibold">Amount</TableHead>
                      <TableHead className="font-semibold">Status</TableHead>
                      <TableHead className="font-semibold">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {reimbursements.map((reimbursement) => (
                      <TableRow key={reimbursement.id}>
                        <TableCell className="font-medium">{reimbursement.employee_name}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{reimbursement.type}</Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Calendar className="w-4 h-4 text-muted-foreground" />
                            {reimbursement.date}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="gap-1">
                            <DollarSign className="w-3 h-3" />
                            ₱{parseFloat(reimbursement.amount).toFixed(2)}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={reimbursement.status === "paid" ? "success" : "destructive"}
                            className={
                              reimbursement.status === "paid"
                                ? "bg-green-100 text-green-800 hover:bg-green-200"
                                : "bg-orange-100 text-orange-800 hover:bg-orange-200"
                            }
                          >
                            {reimbursement.status === "paid" ? "Paid" : "Unpaid"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {reimbursement.status === "unpaid" && (
                            <Button
                              onClick={() => setSelectedReimbursement(reimbursement)}
                              size="sm"
                              variant="outline"
                              className="gap-2 hover:bg-green-50 hover:text-green-700 hover:border-green-300"
                            >
                              <Check className="w-4 h-4" /> Mark as Paid
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        )}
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

        {/* Add Reimbursement Dialog */}
        {/* <Dialog open={isAddReimbursementOpen} onOpenChange={setIsAddReimbursementOpen}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Plus className="w-5 h-5" />
                Add New Reimbursement
              </DialogTitle>
              <DialogDescription>
                Submit a new reimbursement request to the system
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleAddReimbursement} className="space-y-4 mt-4">
              <div className="space-y-2">
                <label htmlFor="employee" className="text-sm font-medium">Employee Name</label>
                <input
                  id="employee"
                  type="text"
                  required
                  className="w-full px-3 py-2 border rounded-md"
                  value={newReimbursement.employee}
                  onChange={(e) => setNewReimbursement({ ...newReimbursement, employee: e.target.value })}
                  placeholder="Enter employee name"
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="type" className="text-sm font-medium">Reimbursement Type</label>
                <input
                  id="type"
                  type="text"
                  required
                  className="w-full px-3 py-2 border rounded-md"
                  value={newReimbursement.type}
                  onChange={(e) => setNewReimbursement({ ...newReimbursement, type: e.target.value })}
                  placeholder="e.g., Travel, Meals, Office Supplies"
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="date" className="text-sm font-medium">Date</label>
                <input
                  id="date"
                  type="date"
                  required
                  className="w-full px-3 py-2 border rounded-md"
                  value={newReimbursement.date}
                  onChange={(e) => setNewReimbursement({ ...newReimbursement, date: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="amount" className="text-sm font-medium">Amount (₱)</label>
                <input
                  id="amount"
                  type="number"
                  step="0.01"
                  required
                  className="w-full px-3 py-2 border rounded-md"
                  value={newReimbursement.amount}
                  onChange={(e) => setNewReimbursement({ ...newReimbursement, amount: e.target.value })}
                  placeholder="0.00"
                />
              </div>
              <DialogFooter className="gap-2 mt-6">
                <Button type="button" variant="outline" onClick={() => setIsAddReimbursementOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" className="gap-2">
                  <Check className="w-4 h-4" />
                  Submit Reimbursement
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog> */}
      </div>
)}