import React, { useState, useEffect, useMemo } from "react";
import axios from "axios";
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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ArrowUpDownIcon, RefreshCw, Clock, CheckCircle, FileText, Filter, Search, Users, BarChart3 } from "lucide-react";
import toast from "react-hot-toast";
import { hr3 } from "@/api/hr3";
import { HR4 } from "@/api/HR4"; 

import EditTimesheet from "@/components/hr3/editTimesheet";

export default function Timesheet() {
  const [data, setData] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [selectedTimesheet, setSelectedTimesheet] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [filterDept, setFilterDept] = useState("all");
  const [filterName, setFilterName] = useState("");
  const [filterStatus, setFilterStatus] = useState("");

  const statusOptions = ["", "pending", "approved"];
  const [statusFilterIndex, setStatusFilterIndex] = useState(0);

  const handleStatusHeaderClick = () => {
    const next = (statusFilterIndex + 1) % statusOptions.length;
    setStatusFilterIndex(next);
    setFilterStatus(statusOptions[next]);
  };

  /* ================= FETCH ATTENDANCE ================= */
  useEffect(() => {
    const fetchAllEmployees = async () => {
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

      return allEmployees;
    };

    const fetchTimesheet = async () => {
      setLoading(true);
      toast.loading('Loading timesheet data...', { id: 'timesheet' });
      
      try {
        // Fetch both attendance and HR4 employees
        const [attendanceRes, hr4Employees] = await Promise.all([
          axios.get(hr3.backend.api.attendance),
          fetchAllEmployees(),
        ]);

        const records = Array.isArray(attendanceRes.data?.data)
          ? attendanceRes.data.data
          : attendanceRes.data;

        // Create a map for quick employee lookup
        const employeeMap = new Map(
          hr4Employees.map((emp) => [emp.employee_code, emp])
        );

        // Enrich attendance records with employee data from HR4
        const enrichedRecords = records.map((r) => {
          const employee = employeeMap.get(r.employee_code);
          
          // Determine department name from various possible fields
          let deptName = "N/A";
          if (employee) {
            deptName = employee.department_name ||
                       employee.job_title_ref || 
                       employee.department || 
                       "N/A";
          }
          
          return {
            attendance_id: r.attendance_id,
            employee_code: r.employee_code,
            name: employee
              ? `${employee.first_name} ${employee.last_name}`.trim()
              : "N/A",
            department_name: deptName,
            date: r.date,
            clock_in: r.clock_in ?? "-",
            clock_out: r.clock_out ?? "-",
            total_hours: r.total_hours ?? "0.00",
            over_time: r.over_time ?? "0.00",
            total_late: r.total_late ?? "0",
            schedule_time: r.schedule_time ?? "-",
            status: (r.status ?? "pending").toLowerCase(),
          };
        });

        setData(enrichedRecords.reverse());
        setLastUpdated(new Date());
        toast.dismiss('timesheet');
        toast.success('Timesheet data loaded', { duration: 2000 });
      } catch (error) {
        console.error("Error fetching timesheet:", error);
        toast.dismiss('timesheet');
        toast.error('Failed to fetch timesheet data');
        setData([]);
      } finally {
        setLoading(false);
        setIsRefreshing(false);
      }
    };

    fetchTimesheet();
  }, []);

  /* ================= FETCH SCHEDULES ================= */
  useEffect(() => {
    const fetchSchedule = async () => {
      try {
        // Fetch schedule assignments
        const scheduleResponse = await axios.get(hr3.backend.api.schedule_employee);
        const allSchedules = scheduleResponse.data.data || scheduleResponse.data || [];
        
        // Get unique shift IDs
        const shiftIds = [...new Set(allSchedules.map(s => s.shift_id).filter(Boolean))];
        
        if (shiftIds.length > 0) {
          // Fetch shift details to get time_start and time_end
          const shiftPromises = shiftIds.map(id => 
            axios.get(`${hr3.backend.api.schedules}/${id}`).catch(err => {
              console.error(`Error fetching shift ${id}:`, err);
              return null;
            })
          );
          
          const shiftResponses = await Promise.all(shiftPromises);
          const shifts = {};
          shiftResponses.forEach(response => {
            if (response && response.data) {
              const shift = response.data.data || response.data;
              shifts[shift.id] = shift;
            }
          });
          
          // Enrich schedules with shift time information
          const enrichedSchedules = allSchedules.map(schedule => ({
            ...schedule,
            time_start: shifts[schedule.shift_id]?.time_start || null,
            time_end: shifts[schedule.shift_id]?.time_end || null
          }));
          
          setSchedules(enrichedSchedules);
        } else {
          setSchedules(allSchedules);
        }
      } catch (err) {
        console.error("Failed to fetch schedules:", err);
        setSchedules([]);
      }
    };

    fetchSchedule();
  }, []);

  const getScheduleTime = (employee_code) => {
    const s = schedules.find(
      (x) => String(x.employee_code) === String(employee_code)
    );
    return s ? `${s.time_start || "-"} - ${s.time_end || "-"}` : "-";
  };

  /* ================= CALCULATION HELPERS (Match Attendance Display) ================= */
  
  // Helper to format total hours as H.MM (e.g., 8.30 for 8 hours 30 mins)
  function formatTotalHours(hours) {
    if (!hours || isNaN(hours)) return "0.00";
    const h = Math.floor(hours);
    const m = Math.round((hours - h) * 60);
    return `${h}.${m.toString().padStart(2, '0')}`;
  }

  // Helper to calculate total hours between clock_in and clock_out
  // Matches backend logic: subtracts 1-hour break and rounds to whole number
  function calculateTotalHours(clock_in, clock_out) {
    if (!clock_in || !clock_out || clock_in === "-" || clock_out === "-") return 0;
    const [inH, inM] = clock_in.split(":").map(Number);
    const [outH, outM] = clock_out.split(":").map(Number);
    let start = inH * 60 + inM;
    let end = outH * 60 + outM;
    if (end < start) end += 24 * 60; // handle overnight
    const workDuration = (end - start) / 60;
    const breakDuration = 1; // 1 hour break
    return workDuration - breakDuration;
  }

  // Helper to calculate overtime (total_hours - shift_hours)
  function calculateOvertime(total_hours, shift_hours = 8) {
    if (!total_hours || isNaN(total_hours)) return 0;
    const overtime = total_hours - shift_hours;
    return overtime > 0 ? overtime : 0;
  }

  // Helper to calculate late minutes
  function calculateLateMins(clock_in, schedule_start) {
    if (!clock_in || !schedule_start || clock_in === "-") return 0;
    const [inH, inM] = clock_in.split(":").map(Number);
    const [schH, schM] = schedule_start.split(":").map(Number);
    const clockInMin = inH * 60 + inM;
    const scheduleMin = schH * 60 + schM;
    const lateMinutes = clockInMin - scheduleMin;
    return lateMinutes > 0 ? lateMinutes : 0;
  }

  // Helper to extract schedule start time from schedule_time string
  function getScheduleStartTime(schedule_time) {
    if (!schedule_time || schedule_time === "-") return null;
    const [start] = schedule_time.split(" - ");
    return start || null;
  }

  // Helper to extract schedule end time from schedule_time string
  function getScheduleEndTime(schedule_time) {
    if (!schedule_time || schedule_time === "-") return null;
    const [, end] = schedule_time.split(" - ");
    return end || null;
  }

  // Helper to calculate scheduled hours
  function calculateScheduledHours(schedule_start, schedule_end) {
    if (!schedule_start || !schedule_end) return 8; // default 8 hours
    const [startH, startM] = schedule_start.split(":").map(Number);
    const [endH, endM] = schedule_end.split(":").map(Number);
    let startMin = startH * 60 + startM;
    let endMin = endH * 60 + endM;
    if (endMin < startMin) endMin += 24 * 60; // overnight
    return (endMin - startMin) / 60;
  }

  /* ================= FILTER ================= */
  const uniqueDepartments = useMemo(() => {
    const depts = [...new Set(data.map(r => r.department_name).filter(d => d && d !== "N/A"))];
    return depts.sort();
  }, [data]);

  const filteredData = data
    .filter(
      (r) =>
        r.name.toLowerCase().includes(filterName.toLowerCase()) &&
        (filterDept === "all" || r.department_name === filterDept) &&
        (!filterStatus || r.status === filterStatus)
    )
    .sort((a, b) => {
      // Sort by status: pending first (top), approved last (bottom)
      const statusOrder = { pending: 0, approved: 1 };
      return (statusOrder[a.status] || 0) - (statusOrder[b.status] || 0);
    });

  /* ================= STATISTICS ================= */
  const statistics = useMemo(() => {
    const pending = data.filter(r => r.status === 'pending').length;
    const approved = data.filter(r => r.status === 'approved').length;
    const total = data.length;
    return { pending, approved, total };
  }, [data]);

  /* ================= ACTIONS ================= */
  const handleRefresh = () => {
    setIsRefreshing(true);
    window.location.reload();
  };

  const handleApprove = async (row) => {
    toast.loading('Approving timesheet...', { id: 'approve' });
    try {
      await axios.put(
        `${hr3.backend.api.attendance}/${row.attendance_id}`,
        { status: "approved" }
      );

      setData((prev) =>
        prev.map((i) =>
          i.attendance_id === row.attendance_id
            ? { ...i, status: "approved" }
            : i
        )
      );

      toast.dismiss('approve');
      toast.success("Timesheet approved");
    } catch {
      toast.dismiss('approve');
      toast.error("Approval failed");
    }
  };

  const handleEdit = (row) => {
    setSelectedTimesheet(row);
    setIsEditDialogOpen(true);
  };

  const handleUpdateTimesheet = (updatedTimesheet) => {
    setData((prevData) =>
      prevData.map((item) =>
        item.attendance_id === updatedTimesheet.attendance_id ? { ...item, ...updatedTimesheet } : item
      )
    );
  };

  return (
    <div className="space-y-6 p-4 -mt-10">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div>
            <h1 className="text-3xl font-bold">Timesheet Approval</h1>
            <p className="text-sm text-muted-foreground">
              Review and approve employee timesheets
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
        <Card className=" shadow-md hover:shadow-lg transition-all hover:scale-[1.02]">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <FileText className="w-5 h-5 text-blue-600" />
                  <p className="text-sm font-medium text-muted-foreground">Total Timesheets</p>
                </div>
                <div className="flex items-baseline gap-2">
                  <p className="text-3xl font-bold">{statistics.total}</p>
                  <p className="text-xs text-muted-foreground">records</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className=" shadow-md hover:shadow-lg transition-all hover:scale-[1.02]">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <Clock className="w-5 h-5 text-orange-600" />
                  <p className="text-sm font-medium text-muted-foreground">Pending</p>
                </div>
                <div className="flex items-baseline gap-2">
                  <p className="text-3xl font-bold">{statistics.pending}</p>
                  <p className="text-xs text-muted-foreground">awaiting</p>
                </div>
                {statistics.pending > 0 && (
                  <p className="text-xs text-orange-600 mt-2">Requires attention</p>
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
                  <CheckCircle className="w-5 h-5 text-green-600" />
                  <p className="text-sm font-medium text-muted-foreground">Approved</p>
                </div>
                <div className="flex items-baseline gap-2">
                  <p className="text-3xl font-bold">{statistics.approved}</p>
                  <p className="text-xs text-muted-foreground">completed</p>
                </div>
                {statistics.total > 0 && (
                  <p className="text-xs text-green-600 mt-2">
                    {((statistics.approved / statistics.total) * 100).toFixed(0)}% processed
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
                  <BarChart3 className="w-5 h-5 text-purple-600" />
                  <p className="text-sm font-medium text-muted-foreground">Filtered Results</p>
                </div>
                <div className="flex items-baseline gap-2">
                  <p className="text-3xl font-bold">{filteredData.length}</p>
                  <p className="text-xs text-muted-foreground">showing</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filter Card */}
      <Card className="shadow-md">
        <CardHeader >
          <CardTitle className="flex items-center gap-2">
            <Filter className="w-5 h-5 text-blue-700" />
            Search & Filter
          </CardTitle>
        </CardHeader>
        <CardContent className="">
          <div className="flex gap-3 flex-wrap">
            <div className="relative flex-1 min-w-50">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
              <Input
                className="pl-9"
                placeholder="Search employee name..."
                value={filterName}
                onChange={(e) => setFilterName(e.target.value)}
              />
            </div>
            <div className="flex-1 min-w-50">
              <Select value={filterDept} onValueChange={setFilterDept}>
                <SelectTrigger>
                  <SelectValue placeholder="All Departments" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Departments</SelectItem>
                  {uniqueDepartments.map((dept) => (
                    <SelectItem key={dept} value={dept}>
                      {dept}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* TABLE */}
      <Card className=" shadow-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 ">
            <CheckCircle className="w-5 h-5 text-green-700" />
            Timesheet Records
            {filteredData.length > 0 && (
              <Badge variant="outline" className="ml-2">
                {filteredData.length} {filteredData.length === 1 ? 'record' : 'records'}
              </Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="">
          <div className="overflow-auto rounded-lg border max-h-150">
            <Table>
              <TableCaption>
                {filteredData.length === 0 && !loading
                  ? "No timesheet records found"
                  : "Employee timesheet records for approval"}
              </TableCaption>
              <TableHeader>
                <TableRow>
                  <TableHead className="font-semibold">Name</TableHead>
                  <TableHead className="font-semibold">Department</TableHead>
                  <TableHead className="font-semibold">Date</TableHead>
                  <TableHead className="font-semibold">Time In</TableHead>
                  <TableHead className="font-semibold">Time Out</TableHead>
                  <TableHead className="font-semibold">Total</TableHead>
                  <TableHead className="font-semibold">OT</TableHead>
                  <TableHead className="font-semibold">Late</TableHead>
                  <TableHead className="font-semibold">Schedule</TableHead>
                  <TableHead
                    onClick={handleStatusHeaderClick}
                    className="cursor-pointer font-semibold"
                  >
                    Status <ArrowUpDownIcon className="inline w-4 h-4" />
                  </TableHead>
                  <TableHead className="font-semibold">Action</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={11} className="text-center py-12">
                      <div className="flex flex-col items-center gap-3">
                        <RefreshCw className="w-8 h-8 animate-spin text-blue-600" />
                        <p className="text-muted-foreground">Loading timesheet records...</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : filteredData.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={11} className="text-center py-12">
                      <div className="flex flex-col items-center gap-3">
                        <FileText className="w-12 h-12 text-muted-foreground" />
                        <div>
                          <p className="text-lg font-medium text-muted-foreground">No records found</p>
                          <p className="text-sm text-muted-foreground mt-1">
                            Try adjusting your search filters
                          </p>
                        </div>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredData.map((row) => {
                    // Check if all required fields are filled
                    const isComplete = row.clock_in && row.clock_in !== "-" && 
                                     row.clock_out && row.clock_out !== "-";
                    const isApproved = row.status === "approved";
                    
                    // Get schedule from schedules array (match attendance.jsx exactly)
                    const scheduleStr = getScheduleTime(row.employee_code);
                    const [schedStart, schedEnd] = scheduleStr !== "-" 
                      ? scheduleStr.split(" - ") 
                      : [null, null];
                    
                    // Calculate scheduled hours for overtime calculation
                    const scheduledHours = calculateScheduledHours(schedStart, schedEnd);
                    
                    // Use DB value if present, otherwise calculate (match attendance.jsx)
                    const totalHours = row.total_hours && row.total_hours !== "0.00" 
                      ? parseFloat(row.total_hours) 
                      : calculateTotalHours(row.clock_in, row.clock_out);
                    
                    const overtime = row.over_time && row.over_time !== "0.00" 
                      ? parseFloat(row.over_time) 
                      : calculateOvertime(totalHours, scheduledHours);
                    
                    const lateMins = row.total_late && row.total_late !== "0" 
                      ? parseInt(row.total_late) 
                      : calculateLateMins(row.clock_in, schedStart);
                    
                    return (
                    <TableRow key={row.attendance_id}>
                      <TableCell className="font-semibold">{row.name}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs">
                          {row.department_name}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm">{row.date}</TableCell>
                      <TableCell>{row.clock_in}</TableCell>
                      <TableCell>{row.clock_out}</TableCell>
                      <TableCell className="font-medium">{formatTotalHours(totalHours)}</TableCell>
                      <TableCell className={overtime > 0 ? "font-medium text-orange-600" : ""}>
                        {formatTotalHours(overtime)}
                      </TableCell>
                      <TableCell className={lateMins > 0 ? "font-medium text-orange-600" : ""}>
                        {lateMins}
                      </TableCell>
                      <TableCell className="text-sm">{row.schedule_time}</TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={`${
                            row.status === "approved"
                              ? "bg-green-100 text-green-700 border-green-300"
                              : "bg-orange-100 text-orange-700 border-orange-300"
                          } border`}
                        >
                          {row.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            onClick={() => handleApprove(row)}
                            disabled={!isComplete || isApproved}
                            variant={isApproved ? "secondary" : "default"}
                            title={!isComplete ? "Cannot approve: Time Out is missing" : ""}
                          >
                            Approve
                          </Button>
                          <Button
                            onClick={() => handleEdit(row)}
                            size="sm"
                            variant="outline"
                            disabled={isApproved || !isComplete}
                          >
                            Edit
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  )})
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {selectedTimesheet && (
        <EditTimesheet
          isOpen={isEditDialogOpen}
          onClose={() => setIsEditDialogOpen(false)}
          timesheetData={selectedTimesheet}
          onUpdate={handleUpdateTimesheet}
        />
      )}
    </div>
  );
}