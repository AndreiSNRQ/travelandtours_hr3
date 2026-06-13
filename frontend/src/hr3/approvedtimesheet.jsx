import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState, useEffect } from "react";
import axios from "axios";
import { hr3 } from "@/api/hr3";
import { HR4 } from "@/api/HR4";
import TermsDialog from "@/components/hr3/TermsDialog";
import EditTimesheetModal from "@/components/hr3/EditTimesheetModal";
import toast from "react-hot-toast";
import React, { useMemo } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { 
  CheckCircle, 
  Users, 
  Search, 
  RefreshCw, 
  Clock, 
  FileText, 
  BarChart3, 
  Building2, 
  Briefcase,
  Calendar,
  X
} from "lucide-react";

export default function Timesheet() {
  
const [employees, setEmployees] = useState([]);
const [records, setRecords] = useState([]);
const [selectedEmployee, setSelectedEmployee] = useState(null);
const [isModalOpen, setIsModalOpen] = useState(false);
const [loading, setLoading] = useState(true);
const [lastUpdated, setLastUpdated] = useState(null);
const [isRefreshing, setIsRefreshing] = useState(false);
const [searchTerm, setSearchTerm] = useState("");

const [filterMode, setFilterMode] = useState("weekly");
const [filterDate, setFilterDate] = useState(() => {
  const d = new Date();
  return d.toISOString().slice(0, 10);
});

const [cutoffFilter, setCutoffFilter] = useState("1st"); // Default to 1st Cut-Off

useEffect(() => {
    // Fetch all employees with pagination
    const fetchAllEmployees = async () => {
      setLoading(true);
      toast.loading('Loading employee timesheets...', { id: 'approved-timesheet' });
      
      const allEmployees = [];
      let page = 1;
      let lastPage = 1;

      do {
        try {
          const response = await axios.get(HR4.backend.api.employees, {
            params: {
              page: page,
              _t: Date.now(), // Cache buster
            },
          });

          const employees = response.data.data || [];
          allEmployees.push(...employees);

          lastPage = response.data.last_page || 1;
          page++;
        } catch (error) {
          console.error("Error fetching employees page:", page, error);
          break;
        }
      } while (page <= lastPage);

      setEmployees(allEmployees);
      setLastUpdated(new Date());
    };

    // Fetch timesheet records
    const fetchTimesheets = async () => {
      try {
        const response = await axios.get(hr3.backend.api.timesheet);
        setRecords(response.data);
        toast.dismiss('approved-timesheet');
        toast.success('Data loaded successfully', { duration: 2000 });
      } catch (error) {
        toast.dismiss('approved-timesheet');
        toast.error('Error fetching timesheet records');
        console.error(error);
      } finally {
        setLoading(false);
        setIsRefreshing(false);
      }
    };

    fetchAllEmployees();
    fetchTimesheets();
  }, []);

function extractTimeString(timeStr) {
  if (!timeStr) return "";
  // If it's a datetime string (contains space or T), extract time portion
  if (timeStr.includes(" ")) {
    return timeStr.split(" ")[1]?.substring(0, 5) || timeStr;
  }
  if (timeStr.includes("T")) {
    return timeStr.split("T")[1]?.substring(0, 5) || timeStr;
  }
  // Already just a time string
  return timeStr.substring(0, 5);
}

function parseTimeToMinutes(timeStr) {
  if (!timeStr) return 0;
  const time = extractTimeString(timeStr);
  const [hh, mm] = time.split(":");
  return parseInt(hh || "0", 10) * 60 + parseInt(mm || "0", 10);
}

function minutesToHoursString(mins) {
  const sign = mins < 0 ? "-" : "";
  const m = Math.abs(Math.round(mins));
  const h = Math.floor(m / 60);
  const mm = m % 60;
  return `${sign}${h}.${String(mm).padStart(2, "0")}`;
}

function diffMinutes(start, end) {
  const startMins = parseTimeToMinutes(start);
  const endMins = parseTimeToMinutes(end);
  // Handle overnight shifts
  if (endMins <= startMins) {
    return (endMins + 1440) - startMins;
  }
  return endMins - startMins;
}

// Helper to calculate total hours WITHOUT break subtraction (approved timesheets show raw hours)
function calculateTotalHours(clock_in, clock_out) {
  if (!clock_in || !clock_out) return 0;
  return diffMinutes(clock_in, clock_out);
}

// Helper to format total hours as H.MM (matches attendance.jsx)
function formatTotalHours(hours) {
  if (!hours || isNaN(hours)) return "0.00";
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  return `${h}.${m.toString().padStart(2, '0')}`;
}

// Helper to calculate scheduled hours from schedule_time string
function calculateScheduledHours(schedule_time) {
  if (!schedule_time || schedule_time === "-") return 8; // default 8 hours
  const [start, end] = schedule_time.split(" - ");
  if (!start || !end) return 8;
  const schedMinutes = diffMinutes(start, end);
  return schedMinutes / 60;
}

// Helper to calculate overtime (total_hours - scheduled_hours)
function calculateOvertime(totalMinutes, scheduledHours) {
  const totalHours = totalMinutes / 60;
  const overtime = totalHours - scheduledHours;
  return overtime > 0 ? overtime * 60 : 0; // return in minutes
}

function addMinutes(start, end) {
  return parseTimeToMinutes(end) + parseTimeToMinutes(start);
}

function getDayName(dateStr) {
  const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  return days[new Date(dateStr + "T00:00:00").getDay()];
}

function openModalFor(employee) {
  setSelectedEmployee(employee);
  setIsModalOpen(true);
  setFilterMode("weekly");
  setFilterDate(new Date().toISOString().slice(0,10));
}

function closeModal() {
  setIsModalOpen(false);
  setSelectedEmployee(null);
}

const handleRefresh = () => {
  setIsRefreshing(true);
  window.location.reload();
};

// Filter employees based on search term
const filteredEmployees = useMemo(() => {
  if (!searchTerm) return employees;
  const term = searchTerm.toLowerCase();
  return employees.filter(emp => 
    `${emp.first_name} ${emp.last_name}`.toLowerCase().includes(term) ||
    emp.employee_code?.toLowerCase().includes(term) ||
    emp.department_name?.toLowerCase().includes(term) ||
    emp.job_title_ref?.toLowerCase().includes(term)
  );
}, [employees, searchTerm]);

// Calculate statistics
const statistics = useMemo(() => {
  const totalEmployees = employees.length;
  const employeesWithTimesheets = new Set(
    records.filter(r => r.timesheet_id).map(r => r.employee_code)
  ).size;
  const totalTimesheetRecords = records.filter(r => r.timesheet_id).length;
  
  return {
    totalEmployees,
    employeesWithTimesheets,
    totalTimesheetRecords,
  };
}, [employees, records]);

const filteredRecords = useMemo(() => {
  if (!selectedEmployee) return [];
  const ref = new Date(filterDate + "T00:00");
  return records.filter(r => {
    // Only include records with a valid timesheet_id
    if (r.employee_code !== selectedEmployee.employee_code || !r.timesheet_id) return false;
    const d = new Date(r.date + "T00:00:00");

    if (filterMode === "weekly") {
      const onejan = new Date(ref.getFullYear(), 0, 1);
      const refWeek = Math.ceil((((ref - onejan) / 86400000) + onejan.getDay() + 1) / 7);
      const recordWeek = Math.ceil((((d - onejan) / 86400000) + onejan.getDay() + 1) / 7);
      return recordWeek === refWeek && d.getFullYear() === ref.getFullYear();
    }

    if (filterMode === "cutoff") {
      const day = d.getDate();
      const sameMonth = d.getFullYear() === ref.getFullYear() && d.getMonth() === ref.getMonth();
      if (cutoffFilter === "1st") {
        return sameMonth && day >= 1 && day <= 15;
      } else if (cutoffFilter === "2nd") {
        return sameMonth && day >= 16;
      }
    }

    return d.getFullYear() === ref.getFullYear() && d.getMonth() === ref.getMonth();
  });
}, [selectedEmployee, records, filterMode, filterDate, cutoffFilter]);

const totals = useMemo(() => {
  let totalMinutes = 0;
  let overtimeMinutes = 0;
  let totalLateMinutes = 0;
  for (const r of filteredRecords) {
    // Calculate total hours WITH 1-hour break subtracted (matches attendance.jsx)
    const hoursWorked = calculateTotalHours(r.clock_in, r.clock_out);
    totalMinutes += hoursWorked;

    // Calculate overtime based on scheduled hours
    const scheduledHours = calculateScheduledHours(r.schedule_time);
    const otMinutes = calculateOvertime(hoursWorked, scheduledHours);
    overtimeMinutes += otMinutes;

    if (r.total_late && !isNaN(Number(r.total_late))) {
      totalLateMinutes += Number(r.total_late);
    }
  }
  return { totalMinutes, overtimeMinutes, totalLateMinutes };
}, [filteredRecords]);

return (
  <div className="space-y-6 p-4 -mt-10">
    {/* Header */}
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div>
          <h1 className="text-3xl font-bold">Approved Timesheets</h1>
          <p className="text-sm text-muted-foreground">
            View and manage approved employee timesheets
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
      </div>
    </div>

    {/* Statistics Cards */}
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
      <Card className="shadow-md hover:shadow-lg transition-all hover:scale-[1.02]">
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <Users className="w-5 h-5 text-blue-600" />
                <p className="text-sm font-medium text-muted-foreground">Total Employees</p>
              </div>
              <div className="flex items-baseline gap-2">
                <p className="text-3xl font-bold">{statistics.totalEmployees}</p>
                <p className="text-xs text-muted-foreground">registered</p>
              </div>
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
                <p className="text-sm font-medium text-muted-foreground">With Timesheets</p>
              </div>
              <div className="flex items-baseline gap-2">
                <p className="text-3xl font-bold">{statistics.employeesWithTimesheets}</p>
                <p className="text-xs text-muted-foreground">employees</p>
              </div>
              {statistics.totalEmployees > 0 && (
                <p className="text-xs text-green-600 mt-2">
                  {((statistics.employeesWithTimesheets / statistics.totalEmployees) * 100).toFixed(0)}% coverage
                </p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-md hover:shadow-lg transition-all hover:scale-[1.02]">
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <FileText className="w-5 h-5 text-purple-600" />
                <p className="text-sm font-medium text-muted-foreground">Total Records</p>
              </div>
              <div className="flex items-baseline gap-2">
                <p className="text-3xl font-bold">{statistics.totalTimesheetRecords}</p>
                <p className="text-xs text-muted-foreground">approved</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-md hover:shadow-lg transition-all hover:scale-[1.02]">
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <BarChart3 className="w-5 h-5 text-orange-600" />
                <p className="text-sm font-medium text-muted-foreground">Filtered Results</p>
              </div>
              <div className="flex items-baseline gap-2">
                <p className="text-3xl font-bold">{filteredEmployees.length}</p>
                <p className="text-xs text-muted-foreground">showing</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>

    {/* Search Section */}
    <Card className="shadow-md">
      <CardHeader >
        <CardTitle className="flex items-center gap-2">
          <Search className="w-5 h-5 text-blue-700" />
          Search Employees
        </CardTitle>
      </CardHeader>
      <CardContent className="">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
          <Input
            className="pl-9"
            placeholder="Search by name, employee code, department, or position..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </CardContent>
    </Card>

    {/* Employee Table */}
    <Card className="shadow-md">
      <CardHeader className="">
        <CardTitle className="flex items-center gap-2">
          <Users className="w-5 h-5 text-green-700" />
          Employee List
          {filteredEmployees.length > 0 && (
            <Badge variant="outline" className="ml-2">
              {filteredEmployees.length} {filteredEmployees.length === 1 ? 'employee' : 'employees'}
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="">
        <div className="overflow-auto rounded-lg border max-h-150">
          <Table className="min-w-full">
            <TableHeader>
              <TableRow>
                <TableHead className="font-semibold">Name</TableHead>
                <TableHead className="font-semibold">Department</TableHead>
                <TableHead className="font-semibold">Position</TableHead>
                <TableHead className="font-semibold text-center">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-12">
                    <div className="flex flex-col items-center gap-3">
                      <RefreshCw className="w-8 h-8 animate-spin text-blue-600" />
                      <p className="text-muted-foreground">Loading employees...</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : filteredEmployees.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-12">
                    <div className="flex flex-col items-center gap-3">
                      <Users className="w-12 h-12 text-muted-foreground" />
                      <div>
                        <p className="text-lg font-medium text-muted-foreground">No employees found</p>
                        <p className="text-sm text-muted-foreground mt-1">
                          {searchTerm ? 'Try adjusting your search filters' : 'No employee records available'}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                filteredEmployees.map(emp => (
                  <TableRow key={emp.employee_code}>
                    <TableCell className="font-medium">
                      <div>
                        <p>{emp.last_name}, {emp.first_name} {emp.middle_name}</p>
                        <p className="text-xs text-muted-foreground">{emp.employee_code}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="gap-1">
                        <Building2 className="w-3 h-3" />
                        {emp.department_name}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="gap-1">
                        <Briefcase className="w-3 h-3" />
                        {emp.job_title_ref}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <Button onClick={() => openModalFor(emp)} size="sm" className="gap-2">
                        <FileText className="w-4 h-4" />
                        View Timesheet
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>

      {isModalOpen && selectedEmployee && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={closeModal} />

          <div className="relative z-50 w-full max-w-5xl max-h-[90vh] bg-white rounded-lg shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200 flex flex-col">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-6 border-b bg-linear-to-r from-green-50 to-transparent">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-full bg-green-100">
                  <FileText className="w-6 h-6 text-green-600" />
                </div>
                <div>
                  <h2 className="text-xl font-bold">{selectedEmployee.first_name} {selectedEmployee.last_name}</h2>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge variant="outline" className="gap-1 text-xs">
                      <Building2 className="w-3 h-3" />
                      {selectedEmployee.department_name}
                    </Badge>
                    <Badge variant="outline" className="gap-1 text-xs">
                      <Briefcase className="w-3 h-3" />
                      {selectedEmployee.job_title_ref}
                    </Badge>
                  </div>
                </div>
              </div>
              <Button variant="ghost" size="icon" onClick={closeModal}>
                <X className="w-5 h-5" />
              </Button>
            </div>

            {/* Modal Filters */}
            <div className="flex flex-wrap items-center gap-3 p-4 border-b bg-gray-50">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm font-medium">Filter:</span>
              </div>
              <select 
                value={filterMode} 
                onChange={e => setFilterMode(e.target.value)} 
                className="border rounded-md px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
              >
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="cutoff">Cut-Off</option>
              </select>
              {filterMode === "cutoff" && (
                <select 
                  value={cutoffFilter} 
                  onChange={e => setCutoffFilter(e.target.value)} 
                  className="border rounded-md px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                >
                  <option value="1st">1st Cut-Off: 1st – 15th</option>
                  <option value="2nd">2nd Cut-Off: 16th – End of Month</option>
                </select>
              )}
              <input 
                type="date" 
                value={filterDate} 
                onChange={e => setFilterDate(e.target.value)} 
                className="border rounded-md px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" 
              />
            </div>

            {/* Modal Content */}
            <div className="p-6 overflow-y-auto flex-1">
              <div className="overflow-x-auto rounded-lg border">
                <table className="min-w-full">
                  <thead className="bg-linear-to-r from-gray-50 to-transparent sticky top-0 z-10">
                    <tr>
                      <th className="px-4 py-3 text-left text-sm font-semibold">Date</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold">Schedule</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold">Clock-in</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold">Clock-out</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold">Total</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold">Overtime</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold">Late</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRecords.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-4 py-12 text-center">
                          <div className="flex flex-col items-center gap-3">
                            <FileText className="w-12 h-12 text-muted-foreground" />
                            <div>
                              <p className="text-lg font-medium text-muted-foreground">No records found</p>
                              <p className="text-sm text-muted-foreground mt-1">No timesheet records for selected filter period</p>
                            </div>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      filteredRecords.sort((a, b) => new Date(a.date) - new Date(b.date)).map(r => {
                        // Calculate corrected values (with 1-hour break subtracted)
                        const totalMinutesWorked = calculateTotalHours(r.clock_in, r.clock_out);
                        const totalHoursDisplay = formatTotalHours(totalMinutesWorked / 60);
                        
                        // Calculate overtime
                        const scheduledHours = calculateScheduledHours(r.schedule_time);
                        const overtimeMinutes = calculateOvertime(totalMinutesWorked, scheduledHours);
                        const overtimeDisplay = formatTotalHours(overtimeMinutes / 60);
                        
                        return (
                        <tr key={r.date + r.clock_in} className="hover:bg-gray-50 transition-colors border-b">
                          <td className="px-4 py-3">
                            <div className="flex flex-col">
                              <span className="font-medium text-sm">{r.date}</span>
                              <span className="text-xs text-muted-foreground">{getDayName(r.date)}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-sm">{r.schedule_time}</td>
                          <td className="px-4 py-3">
                            <Badge variant="outline" className="gap-1">
                              <Clock className="w-3 h-3" />
                              {extractTimeString(r.clock_in)}
                            </Badge>
                          </td>
                          <td className="px-4 py-3">
                            <Badge variant="outline" className="gap-1">
                              <Clock className="w-3 h-3" />
                              {extractTimeString(r.clock_out) || "-"}
                            </Badge>
                          </td>
                          <td className="px-4 py-3 font-medium">{totalHoursDisplay} hrs</td>
                          <td className="px-4 py-3">
                            <span className={overtimeMinutes > 0 ? "font-medium text-orange-600" : "text-muted-foreground"}>
                              {overtimeDisplay} hrs
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span className={parseFloat(r.total_late) > 0 ? "font-medium text-orange-600" : "text-muted-foreground"}>
                              {r.total_late || 0} mins
                            </span>
                          </td>
                        </tr>
                      )})
                    )}
                  </tbody>
                  <tfoot>
                    <tr className="bg-linear-to-r from-green-50 to-transparent border-t-2">
                      <td colSpan={7} className="p-0">
                        <div className="grid grid-cols-3 gap-6 p-4">
                          <div className="flex items-center gap-3">
                            <div className="p-3 rounded-full bg-green-100">
                              <Clock className="w-6 h-6 text-green-600" />
                            </div>
                            <div>
                              <div className="text-sm text-muted-foreground">Total Hours</div>
                              <div className="text-2xl font-bold text-green-600">
                                {formatTotalHours(totals.totalMinutes / 60)}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="p-3 rounded-full bg-orange-100">
                              <Clock className="w-6 h-6 text-orange-600" />
                            </div>
                            <div>
                              <div className="text-sm text-muted-foreground">Total Overtime</div>
                              <div className="text-2xl font-bold text-orange-600">
                                {formatTotalHours(totals.overtimeMinutes / 60)}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="p-3 rounded-full bg-red-100">
                              <Clock className="w-6 h-6 text-red-600" />
                            </div>
                            <div>
                              <div className="text-sm text-muted-foreground">Total Late</div>
                              <div className="text-2xl font-bold text-red-600">
                                {totals.totalLateMinutes.toFixed(0)} mins
                              </div>
                            </div>
                          </div>
                        </div>
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
  </div>
);
}

function formatTime(datetimeStr) {
  if (!datetimeStr) return "";
  const d = new Date(datetimeStr);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "1-digit" });
}
function formatDate(datetimeStr) {
  if (!datetimeStr) return "";
  const d = new Date(datetimeStr);
  return d.toLocaleDateString();
}
function formatTotal(total) {
  if (typeof total === "number") {
    const h = Math.floor(total);
    const m = Math.round((total - h) * 60);
    return `${h}.${String(m).padStart(2, "0")}`;
  }
  return total;
}