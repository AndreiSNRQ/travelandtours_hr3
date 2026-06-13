import { useState, useEffect } from "react";
import { HR3_API } from "@/api/axios";
import { hr3 } from "@/api/hr3";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import toast from "react-hot-toast";
import { format } from "date-fns";
import { Calendar, FileText, Users, Clock, RefreshCw, Search, Send, CheckCircle, XCircle, AlertCircle } from "lucide-react";

export default function RequestTimesheet() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [periodType, setPeriodType] = useState("monthly"); // monthly or 15days
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });
  const [selectedCutoff, setSelectedCutoff] = useState("1st"); // 1st or 2nd cutoff
  const [timesheetData, setTimesheetData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [employees, setEmployees] = useState([]);
  const [requests, setRequests] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [requestSearchTerm, setRequestSearchTerm] = useState("");

  // Generate month options for the past year
  const getMonthOptions = () => {
    const options = [];
    const today = new Date();
    for (let i = 0; i < 12; i++) {
      const date = new Date(today.getFullYear(), today.getMonth() - i, 1);
      const value = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      const label = date.toLocaleDateString('en-US', { year: 'numeric', month: 'long' });
      options.push({ value, label });
    }
    return options;
  };

  // Fetch all timesheet requests
  const fetchRequests = async () => {
    try {
      const response = await HR3_API.get(hr3.backend.api.timesheet_request, {
        params: { _t: Date.now() }
      });
      setRequests(response.data || []);
    } catch (error) {
      console.error('Error fetching requests:', error);
      toast.error('Failed to fetch timesheet requests');
    }
  };

  // Load requests on component mount
  useEffect(() => {
    fetchRequests();
  }, []);

  // Calculate date range based on period type
  const getDateRange = () => {
    const [year, month] = selectedMonth.split('-').map(Number);
    
    if (periodType === "monthly") {
      const startDate = new Date(year, month - 1, 1);
      const endDate = new Date(year, month, 0);
      return {
        start: startDate.toISOString().split('T')[0],
        end: endDate.toISOString().split('T')[0]
      };
    } else {
      // 15 days period
      if (selectedCutoff === "1st") {
        return {
          start: `${year}-${String(month).padStart(2, '0')}-01`,
          end: `${year}-${String(month).padStart(2, '0')}-15`
        };
      } else {
        const lastDay = new Date(year, month, 0).getDate();
        return {
          start: `${year}-${String(month).padStart(2, '0')}-16`,
          end: `${year}-${String(month).padStart(2, '0')}-${lastDay}`
        };
      }
    }
  };

  const fetchTimesheetData = async () => {
    setLoading(true);
    toast.loading('Fetching timesheet data...', { id: 'fetch-timesheet' });

    try {
      const dateRange = getDateRange();
      
      // Fetch all employees
      const employeeResponse = await HR3_API.get(hr3.backend.api.employees, {
        params: { _t: Date.now() }
      });
      
      const allEmployees = employeeResponse.data.data || [];
      setEmployees(allEmployees);

      // Fetch timesheet data
      const timesheetResponse = await HR3_API.get(hr3.backend.api.timesheet, {
        params: {
          start_date: dateRange.start,
          end_date: dateRange.end,
          _t: Date.now()
        }
      });

      const timesheets = timesheetResponse.data;

      // Group timesheet data by employee
      const employeeTimesheetMap = {};
      timesheets.forEach(ts => {
        if (!employeeTimesheetMap[ts.employee_code]) {
          employeeTimesheetMap[ts.employee_code] = {
            entries: [],
            totalHours: 0,
            uniqueDates: new Set()
          };
        }
        employeeTimesheetMap[ts.employee_code].entries.push(ts);
        employeeTimesheetMap[ts.employee_code].totalHours += parseFloat(ts.total || 0);
        // Track unique dates
        if (ts.date) {
          employeeTimesheetMap[ts.employee_code].uniqueDates.add(ts.date);
        }
      });
      
      // Convert uniqueDates Set to totalDays count
      Object.keys(employeeTimesheetMap).forEach(empCode => {
        employeeTimesheetMap[empCode].totalDays = employeeTimesheetMap[empCode].uniqueDates.size;
        delete employeeTimesheetMap[empCode].uniqueDates; // Clean up
      });

      // Combine employee info with timesheet data
      const combinedData = allEmployees.map(emp => ({
        employee_code: emp.employee_code,
        name: `${emp.first_name} ${emp.last_name}`,
        department: emp.department_name || 'N/A',
        position: emp.job_title_ref || 'N/A',
        timesheet: employeeTimesheetMap[emp.employee_code] || {
          entries: [],
          totalHours: 0,
          totalDays: 0
        }
      }));

      setTimesheetData(combinedData);
      toast.dismiss('fetch-timesheet');
      toast.success('Timesheet data loaded successfully', { duration: 2000 });
    } catch (error) {
      console.error('Error fetching timesheet data:', error);
      toast.dismiss('fetch-timesheet');
      toast.error('Failed to fetch timesheet data');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestTimesheet = () => {
    setIsModalOpen(true);
    fetchTimesheetData();
  };

  const handleSubmitRequest = async () => {
    setSubmitting(true);
    toast.loading('Submitting timesheet request...', { id: 'submit-request' });

    try {
      const dateRange = getDateRange();
      const requestData = {
        period_type: periodType,
        month: selectedMonth,
        cutoff: periodType === '15days' ? selectedCutoff : null,
        start_date: dateRange.start,
        end_date: dateRange.end,
        employee_count: filteredData.length,
        total_hours: filteredData.reduce((sum, emp) => sum + emp.timesheet.totalHours, 0),
        status: 'pending'
      };

      await HR3_API.post(hr3.backend.api.timesheet_request, requestData);
      
      toast.dismiss('submit-request');
      toast.success('Timesheet request submitted successfully');
      
      // Refresh the requests list
      await fetchRequests();
      
      // Close modal
      setIsModalOpen(false);
    } catch (error) {
      console.error('Error submitting request:', error);
      toast.dismiss('submit-request');
      toast.error('Failed to submit timesheet request');
    } finally {
      setSubmitting(false);
    }
  };

  // Filter data based on search term
  const filteredData = timesheetData.filter(emp => 
    emp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    emp.employee_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
    emp.department.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Filter requests based on search term
  const filteredRequests = requests.filter(req => 
    (req.month && req.month.toLowerCase().includes(requestSearchTerm.toLowerCase())) ||
    (req.period_type && req.period_type.toLowerCase().includes(requestSearchTerm.toLowerCase())) ||
    (req.status && req.status.toLowerCase().includes(requestSearchTerm.toLowerCase()))
  );

  const getStatusBadge = (status) => {
    switch (status?.toLowerCase()) {
      case 'approved':
        return <Badge className="bg-green-500"><CheckCircle className="h-3 w-3 mr-1" />Approved</Badge>;
      case 'rejected':
        return <Badge variant="destructive"><XCircle className="h-3 w-3 mr-1" />Rejected</Badge>;
      case 'pending':
      default:
        return <Badge variant="secondary"><AlertCircle className="h-3 w-3 mr-1" />Pending</Badge>;
    }
  };

  const dateRange = getDateRange();
  const monthOptions = getMonthOptions();

  return (
    <div className="space-y-6 p-4">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-3">
          <FileText className="w-8 h-8 text-blue-600" />
          <div>
            <h1 className="text-3xl font-bold">Request Timesheet</h1>
            <p className="text-sm text-muted-foreground">
              Request and view timesheet data for all employees
            </p>
          </div>
        </div>
        <Button onClick={handleRequestTimesheet} size="sm" className="gap-2">
          <Send className="h-4 w-4" />
          Request Timesheet
        </Button>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <Card className="border-l-4 border-l-blue-500 shadow-md hover:shadow-lg transition-all hover:scale-[1.02]">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <FileText className="w-5 h-5 text-blue-600" />
                  <p className="text-sm font-medium text-muted-foreground">Total Requests</p>
                </div>
                <p className="text-3xl font-bold">{requests.length}</p>
              </div>
              <div className="p-3 rounded-full bg-linear-to-r from-blue-50 to-transparent">
                <FileText className="w-8 h-8 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-orange-500 shadow-md hover:shadow-lg transition-all hover:scale-[1.02]">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <AlertCircle className="w-5 h-5 text-orange-600" />
                  <p className="text-sm font-medium text-muted-foreground">Pending</p>
                </div>
                <p className="text-3xl font-bold text-orange-600">
                  {requests.filter(req => req.status === 'pending').length}
                </p>
              </div>
              <div className="p-3 rounded-full bg-linear-to-r from-orange-50 to-transparent">
                <Clock className="w-8 h-8 text-orange-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-green-500 shadow-md hover:shadow-lg transition-all hover:scale-[1.02]">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle className="w-5 h-5 text-green-600" />
                  <p className="text-sm font-medium text-muted-foreground">Approved</p>
                </div>
                <p className="text-3xl font-bold text-green-600">
                  {requests.filter(req => req.status === 'approved').length}
                </p>
              </div>
              <div className="p-3 rounded-full bg-linear-to-r from-green-50 to-transparent">
                <CheckCircle className="w-8 h-8 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-red-500 shadow-md hover:shadow-lg transition-all hover:scale-[1.02]">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <XCircle className="w-5 h-5 text-red-600" />
                  <p className="text-sm font-medium text-muted-foreground">Rejected</p>
                </div>
                <p className="text-3xl font-bold text-red-600">
                  {requests.filter(req => req.status === 'rejected').length}
                </p>
              </div>
              <div className="p-3 rounded-full bg-linear-to-r from-red-50 to-transparent">
                <XCircle className="w-8 h-8 text-red-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* All Requests Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>All Timesheet Requests</CardTitle>
            <div className="flex gap-2">
              <div className="relative w-64">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search requests..."
                  value={requestSearchTerm}
                  onChange={(e) => setRequestSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Button onClick={fetchRequests} variant="outline" size="icon">
                <RefreshCw className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="border rounded-lg overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Request ID</TableHead>
                  <TableHead>Period Type</TableHead>
                  <TableHead>Month</TableHead>
                  <TableHead>Cut-off</TableHead>
                  <TableHead>Date Range</TableHead>
                  <TableHead className="text-right">Employees</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Requested At</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRequests.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center py-8">
                      <FileText className="h-6 w-6 mx-auto mb-2 text-muted-foreground" />
                      <p className="text-muted-foreground">No requests found</p>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredRequests.map((req) => (
                    <TableRow key={req.id}>
                      <TableCell className="font-mono">#{req.id}</TableCell>
                      <TableCell className="capitalize">{req.period_type}</TableCell>
                      <TableCell>{new Date(req.month + '-01').toLocaleDateString('en-US', { year: 'numeric', month: 'long' })}</TableCell>
                      <TableCell>{req.cutoff || 'Full Month'}</TableCell>
                      <TableCell>
                        {format(new Date(req.start_date), 'MMM d, yyyy')} - {format(new Date(req.end_date), 'MMM d, yyyy')}
                      </TableCell>
                      <TableCell className="text-right">{req.employee_count}</TableCell>
                      <TableCell>{getStatusBadge(req.status)}</TableCell>
                      <TableCell>{format(new Date(req.requested_at), 'MMM d, yyyy h:mm a')}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Modal for requesting timesheet */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="min-w-6xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Request Timesheet Data
            </DialogTitle>
          </DialogHeader>

          {/* Filter Section */}
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Period Type</label>
                <Select value={periodType} onValueChange={setPeriodType}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="monthly">Monthly</SelectItem>
                    <SelectItem value="15days">15 Days (Cut-off)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Select Month</label>
                <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {monthOptions.map(option => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {periodType === "15days" && (
                <div className="space-y-2">
                  <label className="text-sm font-medium">Cut-off Period</label>
                  <Select value={selectedCutoff} onValueChange={setSelectedCutoff}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1st">1st - 15th</SelectItem>
                      <SelectItem value="2nd">16th - End of Month</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by name, employee code, or department..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Button onClick={fetchTimesheetData} disabled={loading} variant="outline" className="gap-2">
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
            </div>

            <div className="bg-muted/50 p-3 rounded-lg">
              <p className="text-sm">
                <span className="font-medium">Date Range:</span> {format(new Date(dateRange.start), 'MMM d, yyyy')} - {format(new Date(dateRange.end), 'MMM d, yyyy')}
              </p>
            </div>
          </div>

          {/* Data Table */}
          <div className="border rounded-lg overflow-hidden">
            <div className="max-h-100 overflow-y-auto">
              <Table>
                <TableHeader className="sticky top-0 bg-background z-10">
                  <TableRow>
                    <TableHead>Employee Code</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead>Position</TableHead>
                    <TableHead className="text-right">Total Hours</TableHead>
                    <TableHead className="text-right">Total Days</TableHead>
                    <TableHead className="text-center">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-8">
                        <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2" />
                        <p>Loading timesheet data...</p>
                      </TableCell>
                    </TableRow>
                  ) : filteredData.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-8">
                        <FileText className="h-6 w-6 mx-auto mb-2 text-muted-foreground" />
                        <p className="text-muted-foreground">No timesheet data found</p>
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredData.map((emp) => (
                      <TableRow key={emp.employee_code}>
                        <TableCell className="font-mono">{emp.employee_code}</TableCell>
                        <TableCell className="font-medium">{emp.name}</TableCell>
                        <TableCell>{emp.department}</TableCell>
                        <TableCell>{emp.position}</TableCell>
                        <TableCell className="text-right font-mono">
                          {emp.timesheet.totalHours.toFixed(2)}
                        </TableCell>
                        <TableCell className="text-right">{emp.timesheet.totalDays}</TableCell>
                        <TableCell className="text-center">
                          {emp.timesheet.entries.length > 0 ? (
                            <Badge variant="success" className="bg-green-500">Available</Badge>
                          ) : (
                            <Badge variant="secondary">No Data</Badge>
                          )}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>

          <DialogFooter className="flex justify-between items-center">
            <div className="text-sm text-muted-foreground">
              Showing {filteredData.length} of {timesheetData.length} employees
            </div>
            <div className="flex gap-2">
              <Button onClick={() => setIsModalOpen(false)} variant="outline">
                Cancel
              </Button>
              <Button 
                onClick={handleSubmitRequest} 
                disabled={loading || submitting || filteredData.length === 0} 
                className="gap-2"
              >
                <Send className="h-4 w-4" />
                {submitting ? 'Submitting...' : 'Submit Request'}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}