import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow,} from "@/components/ui/table"
import { Dialog, DialogTrigger,} from "@/components/ui/dialog"
import { Search } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { useEffect, useState, useMemo } from "react";
import toast from "react-hot-toast";
import AddAttendance from "@/components/hr3/AddAttendance";
import { hr3 } from "@/api/hr3";
import { HR4 } from "@/api/HR4";
import axios from "axios";
import UpdateAttendanceModal from "@/components/hr3/UpdateAttendanceModal";
import ViewListModal from "../components/hr3/ViewListModal";
import { ClockIcon, ClockAlertIcon, AlarmClockOffIcon, ArrowDownUpIcon, ArrowUp, ArrowDown, RefreshCw, BarChart3, UserCheck, UserX, Users, Filter } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { format } from "date-fns";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { CalendarIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export default function Attendance() {
  // Canonical class patterns for consistency
  const styles = {
    card: {
      success: "border-l-4 border-l-green-500 shadow-md hover:shadow-lg transition-all hover:scale-[1.02]",
      warning: "border-l-4 border-l-orange-500 shadow-md hover:shadow-lg transition-all hover:scale-[1.02]",
      danger: "border-l-4 border-l-red-500 shadow-md hover:shadow-lg transition-all hover:scale-[1.02]",
      info: "border-l-4 border-l-blue-500 shadow-md hover:shadow-lg transition-all hover:scale-[1.02]",
      default: "shadow-md"
    },
    iconContainer: {
      success: "p-3 rounded-full bg-gradient-to-r from-green-50 to-transparent",
      warning: "p-3 rounded-full bg-gradient-to-r from-orange-50 to-transparent",
      danger: "p-3 rounded-full bg-gradient-to-r from-red-50 to-transparent",
      info: "p-3 rounded-full bg-gradient-to-r from-blue-50 to-transparent"
    },
    cardHeader: {
      purple: "bg-gradient-to-r from-purple-50 to-transparent",
      blue: "bg-gradient-to-r from-blue-50 to-transparent",
      gray: "bg-gradient-to-r from-gray-50 to-transparent"
    },
    text: {
      label: "text-sm font-medium text-muted-foreground",
      value: "text-3xl font-bold",
      valueUnit: "text-xs text-muted-foreground",
      caption: "text-xs text-muted-foreground",
      captionSuccess: "text-xs text-green-600",
      captionWarning: "text-xs text-orange-600",
      captionDanger: "text-xs text-red-600",
      title: "text-3xl font-bold",
      subtitle: "text-sm text-muted-foreground"
    },
    icon: {
      success: "text-green-600",
      warning: "text-orange-600",
      danger: "text-red-600",
      info: "text-blue-600"
    }
  };

  const columns = [
    { id: "name", label: "Employee Name", className: "font-medium" },
    { id: "department", label: "Department"},
    { id: "date", label: "Date" },
    { id: "clock_in", label: "Time In" },
    { id: "clock_out", label: "Time Out" },
    { id: "total_hours", label: "Total Hours" },
    { id: "over_time", label: "Overtime" },
    { id: "late_mins", label: "Total Late (mins)" },
    { id: "status", label: "Status" },
    { id: "schedule", label: "Schedule Time" },
    { id: "actions", label: "Action", className:"w-1/16" },
  ];

  const [data, setData] = useState([]);
  const [search, setSearch] = useState("");
  const [schedules, setSchedules] = useState([]);
  const [openTermsDialog, setOpenTermsDialog] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editRow, setEditRow] = useState(null);
  const [loading, setLoading] = useState(true);
  const [viewListModalOpen, setViewListModalOpen] = useState(false);
  const [modalType, setModalType] = useState("");
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'ascending' });
  const [date, setDate] = useState(new Date());
  const [lastUpdated, setLastUpdated] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const selectedDate = format(date, "yyyy-MM-dd");

  const requestSort = (key) => {
    let direction = 'ascending';
    if (sortConfig.key === key && sortConfig.direction === 'ascending') {
      direction = 'descending';
    }
    setSortConfig({ key, direction });
  };

  useEffect(() => {
  let intervalId;
  function startPolling() {
    intervalId = setInterval(() => {
      fetchAttendance();
    }, 300000); // 5 minutes
  }
  function stopPolling() {
    clearInterval(intervalId);
  }
  function handleVisibilityChange() {
    if (document.visibilityState === "visible") startPolling();
    else stopPolling();
  }
  document.addEventListener("visibilitychange", handleVisibilityChange);
  startPolling();
  return () => {
    stopPolling();
    document.removeEventListener("visibilitychange", handleVisibilityChange);
  };
}, []);

let attendanceFetching = false;

  // Get today's date in YYYY-MM-DD format
  const todayDate = new Date().toISOString().slice(0, 10);
  
  // Get today's scheduled employees
  const todaySchedules = useMemo(() => {
    return schedules.filter(sch => sch.date === selectedDate || !sch.date);
  }, [schedules, selectedDate]);
  
  // Calculate statistics based on actual attendance data for selected date
  const statistics = useMemo(() => {
    const attendanceForDate = data.filter(item => item.date === selectedDate);
    
    let presentCount = 0;
    let lateCount = 0;
    let absentCount = 0;
    
    console.log('=== Statistics Calculation (Real Data) ===');
    console.log('Selected Date:', selectedDate);
    console.log('Attendance Records for Date:', attendanceForDate.length);
    
    attendanceForDate.forEach(attendance => {
      // Get schedule for this employee
      const schedule = schedules.find(s => String(s.employee_code) === String(attendance.employee_code));
      const startTime = schedule?.time_start;
      
      if (attendance.clock_in) {
        // Employee is present
        presentCount++;
        
        // Check if late
        const lateMins = attendance.total_late ? parseInt(attendance.total_late) : calculateLateMins(attendance.clock_in, startTime);
        if (lateMins > 0) {
          lateCount++;
        }
      }
    });
    
    // Calculate absent: scheduled employees who didn't clock in
    const scheduledEmployeeIds = todaySchedules.map(sch => String(sch.employee_code));
    scheduledEmployeeIds.forEach(employee_code => {
      const hasAttendance = attendanceForDate.find(item => String(item.employee_code) === employee_code && item.clock_in);
      if (!hasAttendance) {
        absentCount++;
      }
    });
    
    // Total scheduled is either from schedules or unique attendance records
    const scheduledCount = scheduledEmployeeIds.length > 0 ? scheduledEmployeeIds.length : attendanceForDate.length;
    
    console.log('Final Stats:', { presentCount, lateCount, absentCount, scheduledCount });

    return { presentCount, lateCount, absentCount, scheduledCount };
  }, [data, schedules, todaySchedules, selectedDate]);
  
  const shift = shift_name();

  function shift_name() {
    const now = new Date();
    const hour = now.getHours();
    const minute = now.getMinutes();
    // Morning: 7:00 AM - 2:00 PM
    if (hour >= 7 && (hour < 15 || (hour === 15 && minute === 0))) {
      let shift = 'Morning';
      return shift;
    }
    // Afternoon: 2:00 PM - 8:00 PM
    if (hour >= 15 && hour < 23) {
      let shift = 'Mid Day';
      return shift;
    }
    // Night: 8:00 PM - 6:00 AM (next day)
    if (hour >= 23 || hour < 7) {
      let shift = 'Graveyard';
      return shift;
    }
    return null;
  }

  // Filter attendance data to only show employees assigned on schedule for today and today's date
  const filteredData = data.filter(item =>
    // Only filter by today's date and search, not by assigned_employee_code
    item.date === selectedDate &&
    (item.name ? item.name.toLowerCase().includes(search.toLowerCase()) : false)
  );

  const sortedData = [...filteredData].sort((a, b) => {
    // Primary sort: move entries with clock_out to the bottom
    if (a.clock_out && !b.clock_out) {
      return 1;
    }
    if (!a.clock_out && b.clock_out) {
      return -1;
    }

    // Secondary sort: based on user-selected column
    if (sortConfig.key) {
      const aValue = a[sortConfig.key];
      const bValue = b[sortConfig.key];
      if (aValue < bValue) {
        return sortConfig.direction === 'ascending' ? -1 : 1;
      }
      if (aValue > bValue) {
        return sortConfig.direction === 'ascending' ? 1 : -1;
      }
    }
    return 0;
  });
  
  // Calculate summary values for today's schedule
  const leaveCount = filteredData.filter(item => item.status === 'leave').length;
  const adjustmentsCount = filteredData.filter(item => item.status === 'adjustment').length;
  // map statuses to badge colors
  const getStatusBadge = (status) => {
    const variants = {
      present: { color: "bg-green-100 text-green-700 border-green-300", label: "Present" },
      late: { color: "bg-orange-100 text-orange-700 border-orange-300", label: "Late" },
      absent: { color: "bg-red-100 text-red-700 border-red-300", label: "Absent" },
      adjustment: { color: "bg-blue-100 text-blue-700 border-blue-300", label: "Adjustment" },
    };
    return variants[status] || { color: "bg-gray-100 text-gray-700 border-gray-300", label: status };
  };

  // Helper to format total hours as H.MM (e.g., 8.30 for 8 hours 30 mins)
function formatTotalHours(hours) {
  if (!hours || isNaN(hours)) return "0.00";
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  return `${h}.${m.toString().padStart(2, '0')}`;
}

// Helper to calculate overtime (total_hours - shift_hours)
function calculateOvertime(total_hours, shift_hours = 8) {
  if (!total_hours || isNaN(total_hours)) return 0;
  // Backend uses scheduled hours without break, so we compare directly
  const overtime = total_hours - shift_hours;
  return overtime > 0 ? overtime : 0;
}

// Helper to calculate total late minutes
function calculateLateMins(clock_in, schedule_start) {
  if (!clock_in || !schedule_start) return 0;
  const [inH, inM] = clock_in.split(":").map(Number);
  const [schH, schM] = schedule_start.split(":").map(Number);
  const clockInMin = inH * 60 + inM;
  const scheduleMin = schH * 60 + schM;
  const lateMinutes = clockInMin - scheduleMin;
  return lateMinutes > 0 ? lateMinutes : 0; // Late if any time after scheduled start
}

// Helper to calculate total hours between clock_in and clock_out
// Matches backend logic: subtracts 1-hour break and rounds to whole number
function calculateTotalHours(clock_in, clock_out) {
  if (!clock_in || !clock_out) return 0;
  const [inH, inM] = clock_in.split(":").map(Number);
  const [outH, outM] = clock_out.split(":").map(Number);
  let start = inH * 60 + inM;
  let end = outH * 60 + outM;
  if (end < start) end += 24 * 60; // handle overnight
  const workDuration = (end - start) / 60;
  const breakDuration = 1; // 1 hour break
  return Math.round(workDuration - breakDuration); // Round to match backend
}

// Helper to extract schedule start and end from schedule_time string
function getScheduleStartEnd(schedule_time) {
  if (!schedule_time) return [null, null];
  const [start, end] = schedule_time.split(" - ");
  return [start, end];
}


  // Helper to get schedule time from employee_id
  const getScheduleStartTime = (employee_code) => {
    const schedule = schedules.find(s => String(s.employee_code) === String(employee_code));
    return schedule?.time_start || null;
  };
  const getScheduleEndTime = (employee_code) => {
    const schedule = schedules.find(s => String(s.employee_code) === String(employee_code));
    return schedule?.time_end || null;
  };
  
  const compareTimes = (clock_in, schedule_start) => {
    if (!clock_in || !schedule_start) return null;
    // Both times are in HH:mm format
    const [inH, inM] = clock_in.split(':').map(Number);
    const [schH, schM] = schedule_start.split(':').map(Number);
    const clockInMin = inH * 60 + inM;
    const scheduleMin = schH * 60 + schM;
    const lateMinutes = clockInMin - scheduleMin;
    // Mark as late if any time after scheduled start
    if (lateMinutes <= 0) return 'present';
    return 'late';
  };
  const getScheduleTime = (employee_code) => {
    const schedule = schedules.find(s => String(s.employee_code) === String(employee_code));
    if (schedule) {
      return `${schedule.time_start || "-"} - ${schedule.time_end || "-"} (${totalSched(getScheduleStartTime(employee_code), getScheduleEndTime(employee_code))} hrs)`;
    }
    return "-";
  };

  // Auto-refresh attendance table after successful submission
  useEffect(() => {
    fetchAttendance();
  }, []);

  function fetchAttendance() {
    if (attendanceFetching) return;
  
    attendanceFetching = true;
    setLoading(true);
    toast.loading('Loading attendance data...', { id: 'attendance' });
  
    // Fetch both attendance and employee data
    Promise.all([
      axios.get(hr3.backend.api.attendance),
      fetchAllEmployees()
    ])
      .then(([attendanceResponse, employees]) => {
        let attendanceData = attendanceResponse.data.sort(
          (a, b) => b.attendance_id - a.attendance_id
        );
        
        // Enrich attendance data with employee info from HR4
        attendanceData = attendanceData.map(record => {
          const employee = employees.find(emp => emp.employee_code === record.employee_code);
          return {
            ...record,
            name: employee ? `${employee.first_name} ${employee.last_name}` : record.employee_code,
            department: employee?.department_name || employee?.job_title_ref || '-'
          };
        });
        
        setData(attendanceData);
        setLastUpdated(new Date());
        toast.dismiss('attendance');
        toast.success('Attendance data updated', { duration: 2000 });
      })
      .catch((err) => {
        console.error(err);
        toast.dismiss('attendance');
        toast.error('Failed to load attendance data');
      })
      .finally(() => {
        attendanceFetching = false;
        setLoading(false);
        setIsRefreshing(false);
      });
  }

  // Helper function to fetch all employees from HR4 with pagination
  async function fetchAllEmployees() {
    try {
      let allEmployees = [];
      let page = 1;
      let lastPage = 1;
      
      do {
        const response = await axios.get(HR4.backend.api.employees, {
          params: { 
            page,
            _t: Date.now() // Cache buster
          }
        });
        
        const employees = response.data.data || [];
        allEmployees = allEmployees.concat(employees);
        
        lastPage = response.data.last_page || 1;
        page++;
      } while (page <= lastPage);
      
      return allEmployees;
    } catch (error) {
      console.error("Error fetching employees:", error);
      return [];
    }
  }

const timeToMinutes = (timeStr) => {
    if (!timeStr) return 0;
    const [h, m,] = timeStr.split(':').map(Number);
    return h * 60 + m;
  };

const totalSched=(schedStart,schedEnd)=>{
  if(!schedStart || !schedEnd){
    return 0;
  }
  let startMin = timeToMinutes(schedStart);
  let endMin = timeToMinutes(schedEnd);
  // Handle overnight shifts (end time past midnight)
  if (endMin < startMin) {
    endMin += 24 * 60;
  }
  let totalSched = (endMin - startMin);
  return totalSched / 60;
  };
  
//   // Expose refreshAttendanceTable globally for AddAttendance
  window.refreshAttendanceTable = fetchAttendance;

  useEffect(() => {
      setLoading(true);
      fetchAttendance();
  }, []);

  // Fetch schedules based on selected date
  useEffect(() => {
      // Fetch schedules with time based on selected date
      const selectedDateObj = new Date(selectedDate);
      const daysOfWeek = ['sunday','monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
      const selectedDay = daysOfWeek[selectedDateObj.getDay()];

      // Use an inner async function to allow await usage
      async function loadAssignedEmployees() {
        try {
          // Fetch schedule assignments for the day
          const scheduleResponse = await axios.get(hr3.backend.api.schedule_employee);
          const allSchedules = scheduleResponse.data.data || [];
          
          // Filter schedules for the selected day
          const daySchedules = allSchedules.filter(s => s.day === selectedDay);
          
          // Fetch shift details to get time_start and time_end
          if (daySchedules.length > 0) {
            const shiftIds = [...new Set(daySchedules.map(s => s.shift_id))];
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
            const enrichedSchedules = daySchedules.map(schedule => ({
              ...schedule,
              time_start: shifts[schedule.shift_id]?.time_start || null,
              time_end: shifts[schedule.shift_id]?.time_end || null
            }));
            
            console.log('Loaded schedules for', selectedDay, ':', enrichedSchedules);
            setSchedules(enrichedSchedules);
          } else {
            setSchedules([]);
          }
        } catch (err) {
          console.error('Error fetching assigned employees:', err);
          setSchedules([]);
        }
      }
      loadAssignedEmployees();
  }, [selectedDate]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    fetchAttendance();
  };

  return (
    <div className="space-y-6 p-4 -mt-10">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div>
            <h1 className={styles.text.title}>Time and Attendance</h1>
            <p className={styles.text.subtitle}>
              {format(date, "EEEE, MMMM d, yyyy")}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {lastUpdated && (
            <Badge variant="outline" className="hidden md:flex">
              <ClockIcon className="w-3 h-3 mr-1" />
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
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <UserCheck className={`w-5 h-5 ${styles.icon.success}`} />
                  <p className={styles.text.label}>Present</p>
                </div>
                <div className="flex items-baseline gap-2">
                  <p className={styles.text.value}>{statistics.presentCount}</p>
                </div>
              </div>

            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <ClockAlertIcon className={`w-5 h-5 ${styles.icon.warning}`} />
                  <p className={styles.text.label}>Late</p>
                </div>
                <div className="flex items-baseline gap-2">
                  <p className={styles.text.value}>{statistics.lateCount}</p>
                </div>
                {statistics.lateCount > 0 && (
                  <p className={`${styles.text.captionWarning} mt-2`}>Requires attention</p>
                )}
              </div>

            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <UserX className={`w-5 h-5 ${styles.icon.danger}`} />
                  <p className={styles.text.label}>Absent</p>
                </div>
                <div className="flex items-baseline gap-2">
                  <p className={styles.text.value}>{statistics.absentCount}</p>
                </div>
              </div>

            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <Users className={`w-5 h-5 ${styles.icon.info}`} />
                  <p className={styles.text.label}>Total Scheduled</p>
                </div>
                <div className="flex items-baseline gap-2">
                  <p className={styles.text.value}>{statistics.scheduledCount}</p>
                </div>
              </div>

            </div>
          </CardContent>
        </Card>
      </div>
      {viewListModalOpen && (
        <ViewListModal type={modalType} open={viewListModalOpen} onOpenChange={setViewListModalOpen} />
      )}

      {/* Search and Actions Card */}
      <Card className={styles.card.default}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="w-5 h-5 text-blue-700" />
            Filters & Actions
          </CardTitle>
        </CardHeader>
        <CardContent className="">
          <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-3">
            <div className="flex gap-2">
              <Dialog open={modalOpen} onOpenChange={setModalOpen}>
                <DialogTrigger asChild>
                  <Button onClick={() => setModalOpen(true)}>Add Attendance</Button>
                </DialogTrigger>
                <AddAttendance closeModal={() => setModalOpen(false)} />
              </Dialog>
            </div>
            <div className="flex gap-2 flex-1 md:max-w-2xl">
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant={"outline"}
                    className={cn(
                      "w-60 justify-start text-left font-normal",
                      !date && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {date ? format(date, "PPP") : <span>Pick a date</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={date}
                    onSelect={setDate}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                <Input 
                  placeholder="Search employee..." 
                  value={search} 
                  onChange={(e) => setSearch(e.target.value)} 
                  className="pl-9" 
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Attendance Table */}
      <Card className={styles.card.default}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 ">
            <BarChart3 className="w-5 h-5 text-blue-700" />
            Attendance Records
            {filteredData.length > 0 && (
              <Badge variant="outline" className="ml-2">
                {filteredData.length} {filteredData.length === 1 ? 'record' : 'records'}
              </Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="">
          <div className="rounded-lg border max-h-150">
            <Table className="w-full">
              {/* <TableCaption>
                {filteredData.length === 0 && !loading 
                  ? "No attendance records found for selected date" 
                  : "Daily attendance tracking"}
              </TableCaption> */}
              <TableHeader>
                <TableRow>
                  {columns.map((column) => (
                    <TableHead 
                      key={column.id} 
                      className={`${column.className} font-semibold`} 
                      onClick={() => (column.id === 'department' || column.id === 'status') && requestSort(column.id)}
                    >
                      <div className="flex items-center">
                        {column.label}
                        {(column.id === 'department' || column.id === 'status') && (
                          <div className="ml-2">
                            {sortConfig.key === column.id ? (
                              sortConfig.direction === 'ascending' ? <ArrowUp size={16} /> : <ArrowDown size={16} />
                            ) : (
                              <ArrowDownUpIcon size={16} className="text-muted-foreground" />
                            )}
                          </div>
                        )}
                      </div>
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={columns.length} className="text-center py-12">
                      <div className="flex flex-col items-center gap-3">
                        <RefreshCw className="w-8 h-8 animate-spin text-blue-600" />
                        <p className="text-muted-foreground">Loading attendance records...</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : filteredData.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={columns.length} className="text-center py-12">
                      <div className="flex flex-col items-center gap-3">
                        <Users className="w-12 h-12 text-muted-foreground" />
                        <div>
                          <p className="text-lg font-medium text-muted-foreground">No attendance records</p>
                          <p className="text-sm text-muted-foreground mt-1">
                            No records found for {format(date, "MMMM d, yyyy")}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  sortedData.map((row) => {
                    // Use DB value if present, otherwise calculate
                    const [schedStart, schedEnd] = getScheduleStartEnd(getScheduleTime(row.employee_code));
                    const totalHours = row.total_hours && row.total_hours !== "0.00" ? parseFloat(row.total_hours) : calculateTotalHours(row.clock_in, row.clock_out);
                    const overtime = row.over_time && row.over_time !== "0.00" ? parseFloat(row.over_time) : calculateOvertime(totalHours);
                    const lateMins = row.total_late && row.total_late !== "0" ? parseInt(row.total_late) : calculateLateMins(row.clock_in, schedStart);
                    // Determine status based on late minutes
                    const status = lateMins > 0 ? 'late' : (row.clock_in ? 'present' : compareTimes(row.clock_in, schedStart));
                    const statusBadge = getStatusBadge(status);
                    
                    return (
                      <TableRow key={row.attendance_id}>
                        {columns.map((column) => (
                          <TableCell key={column.id} className={column.id === "name" ? "font-medium" : ""}>
                            {column.id === "schedule" ? (
                              <span className="text-sm">{row.schedule_time}</span>
                            ) : column.id === "total_hours" ? (
                              <span className="font-medium">{formatTotalHours(totalHours)}</span>
                            ) : column.id === "over_time" ? (
                              <span className={overtime > 0 ? "font-medium text-orange-600" : ""}>
                                {formatTotalHours(overtime || 0)}
                              </span>
                            ) : column.id === "status" ? (
                              <Badge 
                                variant="outline" 
                                className={`${statusBadge.color} border`}
                              >
                                {statusBadge.label}
                              </Badge>
                            ) : column.id === "late_mins" ? (
                              <span className={lateMins > 0 ? "font-medium text-orange-600" : ""}>
                                {lateMins || 0}
                              </span>
                            ) : column.id === "department" ? (
                              <Badge variant="outline" className="text-xs">
                                {row[column.id]}
                              </Badge>
                            ) : column.id === "actions" ? (
                              <Button 
                                size="sm"
                                onClick={() => { 
                                  setEditRow(row); 
                                  setEditModalOpen(true); 
                                }} 
                                disabled={!!row.clock_out}
                                className={row.clock_out ? "opacity-50" : ""}
                              >
                                Update
                              </Button>
                            ) : (
                              row[column.id]
                            )}
                          </TableCell>
                        ))}
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
      {/* Edit Attendance Modal */}
      {editModalOpen && (
        <UpdateAttendanceModal
          open={editModalOpen}
          onOpenChange={setEditModalOpen}
          editRow={editRow}
          setEditRow={setEditRow}
          onSave={async (e) => {
            e.preventDefault();
            try {
              // Helper to convert 12-hour time (e.g. "9:30 AM") to 24-hour ("09:30")
              const to24Hour = (time) => {
                if (!time) return '';
                // If already in HH:mm format, return as is
                if (/^\d{2}:\d{2}$/.test(time)) return time;
                // If in 12-hour format
                const match = time.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
                if (!match) return '';
                let [_, hour, minute, ampm] = match;
                hour = parseInt(hour, 10);
                if (ampm.toUpperCase() === 'PM' && hour !== 12) hour += 12;
                if (ampm.toUpperCase() === 'AM' && hour === 12) hour = 0;
                return `${hour.toString().padStart(2, '0')}:${minute}`;
              };

              // Helper to convert HH:mm:ss or HH:mm to minutes
              const timeToMinutes = (timeStr) => {
                if (!timeStr) return 0;
                const [h, m, s] = timeStr.split(':').map(Number);
                return h * 60 + m + (s ? s / 60 : 0);
              };
              
              // Calculate total_hours: clock_out - schedule start_time
              const calcTotalHours = (scheduleStart, clockOut) => {
                if (!scheduleStart || !clockOut) return 0;
                let startMin = timeToMinutes(scheduleStart);
                let outMin = timeToMinutes(clockOut);
                if (outMin < startMin) outMin += 24 * 60; // overnight
                let total = (outMin - startMin) / 60;
                return +total.toFixed(1);
              };
              
              // Calculate schedule: schedule end_time - schedule start_time
              const calcSchedule = (scheduleStart, scheduleEnd) => {
                if (!scheduleStart || !scheduleEnd) return 0;
                let startMin = timeToMinutes(scheduleStart);
                let endMin = timeToMinutes(scheduleEnd);
                if (endMin < startMin) endMin += 24 * 60; // overnight
                let sched = (endMin - startMin) / 60;
                return +sched.toFixed();
              };
              
              // Calculate overtime in minutes: (total_hours - schedule) * 60
              const calcOvertime = (scheduleStart, scheduleEnd, totalHours) => {
                let sched = calcSchedule(scheduleStart, scheduleEnd);
                let ot = Math.round((totalHours - sched) * 60);
                if (ot <= 0) return 0;
                return ot.toFixed();
              };
              // Get schedule for employee_code
              let scheduleStart = "";
              let scheduleEnd = "";
              if (editRow.schedule_time) {
                const [start, end] = editRow.schedule_time.split(" - ");
                scheduleStart = start || "";
                scheduleEnd = end || "";
              } else {
                const scheduleStr = getScheduleTime(editRow.employee_code);
                const [start, end] = scheduleStr.split(" - ");
                scheduleStart = start && start !== "-" ? start.trim() : "";
                scheduleEnd = end && end !== "-" ? end.trim().split(" ")[0] : ""; // Remove (xx hrs) if present
              }

              const clockIn = to24Hour(editRow.clock_in) || data.find(d => d.attendance_id === editRow.attendance_id)?.clock_in || '';
              const clockOut = to24Hour(editRow.clock_out);
              const totalHours = calculateTotalHours(clockIn, clockOut);
              const overtime = calculateOvertime(totalHours, totalSched(scheduleStart, scheduleEnd) || undefined);
              const lateMins = calculateLateMins(clockIn, scheduleStart);

              const payload = {
                employee_code: editRow.employee_code,
                clock_in: clockIn,
                clock_out: clockOut,
                total_hours: totalHours,
                over_time: overtime,
                total_late: lateMins,
              };
              const response = await axios.put(`${hr3.backend.api.attendance}/${editRow.attendance_id}`, payload);
              toast.success('Attendance updated successfully!');
              setEditModalOpen(false);
              
              // Refresh attendance data to get updated records with enriched employee info
              fetchAttendance();
            } catch (error) {
              toast.error('Failed to update attendance.');
            }
          }}
        />
      )}
    </div>
  );
}