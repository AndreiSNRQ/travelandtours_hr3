import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Doughnut, Line, Bar } from "react-chartjs-2";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow,} from "@/components/ui/table"
import {
  Chart as ChartJS,
  ArcElement,
  LineElement,
  PointElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
  BarElement,
} from "chart.js";
import {
  UsersIcon,
  DoorOpenIcon,
  NotepadTextIcon,
  CirclePoundSterlingIcon,
  TrendingUp,
  TrendingDown,
  Activity,
  RefreshCw,
  BarChart3,
  Clock,
} from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { hr3 } from "@/api/hr3";
import { HR4 } from "@/api/HR4";
import { toast } from "react-hot-toast";

ChartJS.register(
  ArcElement,
  LineElement,
  PointElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
  BarElement
);

/* ----------------- RESPONSIVE CHART CONTAINER ----------------- */
function ChartContainer({ children, height }) {
  return <div className={`relative w-full ${height}`}>{children}</div>;
}

/* ----------------- DASHBOARD ----------------- */
export default function Dash() {
  const [summary, setSummary] = useState({
    employees: 0,
    approvedTimesheets: 0,
    leaveRequests: 0,
    claims: 0,
  });
  const [attendance, setAttendance] = useState([]);
  const [scheduleEmployees, setScheduleEmployees] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    toast.loading('Loading dashboard data...', { id: 'dashboard' });
    
    try {
      const [employeesRes, leaveRes, claimsRes, attendanceRes, scheduleRes] =
        await Promise.all([
          axios.get(HR4.backend.api.employees),
          axios.get(hr3.backend.api.leave_request),
          axios.get(hr3.backend.api.claims),
          axios.get(hr3.backend.api.attendance),
          axios.get(hr3.backend.api.schedule_employee),
        ]);

      setSummary({
        employees: employeesRes.data.data.length,
        approvedTimesheets: attendanceRes.data.filter(
          (a) => a.status === "pending"
        ).length,
        leaveRequests: leaveRes.data.filter((l) => l.status === "pending")
          .length,
        claims: claimsRes.data.filter((c) => c.status === "pending").length,
      });

      setAttendance(attendanceRes.data);
      // Handle schedule_employee API response structure { success: true, data: [...] }
      setScheduleEmployees(scheduleRes.data.data || scheduleRes.data || []);
      setLeaves(leaveRes.data);
      setClaims(claimsRes.data);
      setLastUpdated(new Date());
      
      toast.dismiss('dashboard');
      toast.success('Dashboard updated successfully', { duration: 6000 });
    } catch (error) {
      toast.dismiss('dashboard');
      toast.error('Failed to load dashboard data');
      console.error('Error loading dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const activity = attendance
    .filter(a => (a.clock_in && a.clock_in !== "null" && a.clock_in !== null) || (a.clock_out && a.clock_out !== "null" && a.clock_out !== null))
    .map((a) => {
      const name = a.name;
      return {
        name: name,
        status:
          a.clock_in && a.clock_in !== "null" && a.clock_in !== null && (!a.clock_out || a.clock_out === "null" || a.clock_out === null)
            ? `Time in at ${a.clock_in}`
            : a.clock_out && a.clock_out !== "null" && a.clock_out !== null
              ? `Time out at ${a.clock_out}`
              : null,
        updated_at: a.updated_at || null,
      };
    })
    .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at));

  return (
    <div className="space-y-6 p-4 -mt-10">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div>
            <h1 className="text-3xl font-bold">Dashboard</h1>
            <p className="text-sm text-muted-foreground">
              Real-time workforce insights and analytics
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
            onClick={fetchData}
            disabled={loading}
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* SUMMARY */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <SummaryCard 
          title="Total Employees" 
          value={summary.employees} 
          icon={UsersIcon}
          color="blue"
          trend="+12%"
          route="/employees"
        />
        <SummaryCard 
          title="Pending Timesheets" 
          value={summary.approvedTimesheets} 
          icon={NotepadTextIcon}
          color="orange"
          isPending={true}
          route="/timesheet"
        />
        <SummaryCard 
          title="Pending Leaves" 
          value={summary.leaveRequests} 
          icon={DoorOpenIcon}
          color="purple"
          isPending={true}
          route="/leave"
        />
        <SummaryCard 
          title="Pending Claims" 
          value={summary.claims} 
          icon={CirclePoundSterlingIcon}
          color="green"
          isPending={true}
          route="/claims"
        />
      </div>

      {/* STOCK-STYLE ATTENDANCE */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <Card className="col-span-2 shadow-md transition-all duration-300 border">
          <CardHeader className="border-b">
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="text-green-600">
                  <TrendingUp className="w-5 h-5 " />
                </div>
                <div>
                  <div className="">Monthly Attendance Summary</div>
                  <div className="text-xs text-gray-400 font-normal">
                    {new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })} - Daily Breakdown
                  </div>
                </div>
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6 ">
            <MonthlyAttendanceStockChart
              attendance={attendance}
              scheduleEmployees={scheduleEmployees}
              totalEmployees={summary.employees}
            />
          </CardContent>
        </Card>
        
        <Card className="shadow-md hover:shadow-lg transition-shadow overflow-auto max-h-140">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-green-600" />
              Latest Activity
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="space-y-3">
              {activity.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">No recent activity</p>
              ) : (
                activity.slice(0, 15).map((a, idx) => (
                  a.status && (
                    <div key={idx} className="flex items-start gap-3 p-3 rounded-lg border hover:from-gray-100 transition-colors">
                      <div className="w-2 h-2 rounded-full bg-green-500 mt-2 shrink-0"></div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm truncate">{a.name}</p>
                        <p className="text-xs text-muted-foreground">{a.status}</p>
                      </div>
                    </div>
                  )
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
      {/* DOUGHNUT CHARTS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <Card className="shadow-md hover:shadow-lg transition-shadow">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CirclePoundSterlingIcon className="w-5 h-5 text-orange-600" />
              Claims Overview
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <StatusDoughnut
              title="Claims Requests"
              values={[
                claims.filter((c) => c.status === "pending").length,
                claims.filter((c) => c.status === "approved").length,
                claims.filter((c) => c.status === "rejected").length,
              ]}
            />
          </CardContent>
        </Card>
        
        <Card className=" shadow-md hover:shadow-lg transition-shadow">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 ">
              <DoorOpenIcon className="w-5 h-5 text-purple-600" />
              Leave Overview
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <StatusDoughnut
              title="Leave Requests"
              values={[
                leaves.filter((l) => l.status === "pending").length,
                leaves.filter((l) => l.status === "approved").length,
                leaves.filter((l) => l.status === "rejected").length,
              ]}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

/* ----------------- SUMMARY CARD ----------------- */
function SummaryCard({ title, value, icon: Icon, color = "blue", trend, isPending, route }) {
  const navigate = useNavigate();
  
  const colorClasses = {
    blue: {
      bg: "bg-gradient-to-r from-blue-50 to-transparent",
      icon: "text-blue-600",
      text: "text-blue-700"
    },
    orange: {
      bg: "bg-gradient-to-r from-orange-50 to-transparent",
      icon: "text-orange-600",
      text: "text-orange-700"
    },
    purple: {
      bg: "bg-gradient-to-r from-purple-50 to-transparent",
      icon: "text-purple-600",
      text: "text-purple-700"
    },
    green: {
      bg: "bg-gradient-to-r from-green-50 to-transparent",
      icon: "text-green-600",
      text: "text-green-700"
    }
  };

  const classes = colorClasses[color] || colorClasses.blue;

  const handleClick = () => {
    if (route) {
      navigate(route);
    }
  };

  return (
    <Card 
      className={`${classes.border} shadow-md hover:shadow-lg transition-all hover:scale-[1.02] ${route ? 'cursor-pointer' : ''}`}
      onClick={handleClick}
    >
      <CardContent className="pt-6">
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <Icon className={`w-5 h-5 ${classes.icon}`} />
              <p className="text-sm font-medium text-muted-foreground">{title}</p>
            </div>
            <div className="flex items-baseline gap-2">
              <p className="text-3xl font-bold">{value}</p>
              {trend && (
                <Badge variant="outline" className="text-xs">
                  {trend}
                </Badge>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

/* ----------------- DOUGHNUT ----------------- */
function StatusDoughnut({ title, values }) {
  const total = values.reduce((sum, val) => sum + val, 0);
  const pending = values[0];
  const approved = values[1];
  const rejected = values[2];

  return (
    <div>
      <ChartContainer height="h-[280px]">
        <Doughnut
          data={{
            labels: ["Pending", "Approved", "Rejected"],
            datasets: [
              {
                data: values,
                backgroundColor: ["#f59e0b", "#22c55e", "#ef4444"],
                borderWidth: 2,
                borderColor: "#ffffff",
              },
            ],
          }}
          options={{
            responsive: true,
            maintainAspectRatio: false,
            cutout: "65%",
            plugins: { 
              legend: { 
                position: "bottom",
                labels: {
                  padding: 15,
                  font: { size: 12 },
                  usePointStyle: true,
                }
              },
              tooltip: {
                backgroundColor: "#111827",
                titleColor: "#fff",
                bodyColor: "#fff",
                padding: 12,
                displayColors: true,
                callbacks: {
                  label: function(context) {
                    const label = context.label || '';
                    const value = context.parsed || 0;
                    const percentage = total > 0 ? ((value / total) * 100).toFixed(1) : 0;
                    return `${label}: ${value} (${percentage}%)`;
                  }
                }
              }
            },
          }}
        />
      </ChartContainer>
      
      {/* Summary Stats */}
      <div className="mt-4 grid grid-cols-3 gap-2">
        <div className="text-center p-2 rounded-lg bg-orange-50">
          <p className="text-xs text-muted-foreground">Pending</p>
          <p className="text-lg font-bold text-orange-600">{pending}</p>
        </div>
        <div className="text-center p-2 rounded-lg bg-green-50">
          <p className="text-xs text-muted-foreground">Approved</p>
          <p className="text-lg font-bold text-green-600">{approved}</p>
        </div>
        <div className="text-center p-2 rounded-lg bg-red-50">
          <p className="text-xs text-muted-foreground">Rejected</p>
          <p className="text-lg font-bold text-red-600">{rejected}</p>
        </div>
      </div>
    </div>
  );
}

/* ----------------- STOCK-STYLE ATTENDANCE ----------------- */
function MonthlyAttendanceStockChart({ attendance, scheduleEmployees, totalEmployees }) {
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();
  const currentDay = now.getDate();
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  
  // Create labels with day numbers and week indicators
  const labels = [];
  const weekLabels = [];
  let currentWeek = null;
  
  for (let i = 1; i <= daysInMonth; i++) {
    const date = new Date(currentYear, currentMonth, i);
    const dayOfWeek = date.getDay();
    const weekNumber = Math.ceil((i + new Date(currentYear, currentMonth, 1).getDay()) / 7);
    
    // Check if it's the start of a new week (Monday) or first day
    if (i === 1 || dayOfWeek === 1) {
      currentWeek = `W${weekNumber}`;
      weekLabels.push(currentWeek);
    } else {
      weekLabels.push('');
    }
    
    labels.push(i.toString());
  }
  
  const present = Array(daysInMonth).fill(0);
  const late = Array(daysInMonth).fill(0);
  const absent = Array(daysInMonth).fill(0);

  // Map day names to day indices
  const dayNameToIndex = {
    'sunday': 0, 'monday': 1, 'tuesday': 2, 'wednesday': 3,
    'thursday': 4, 'friday': 5, 'saturday': 6
  };

  // Build scheduled employees count per day from schedule_employee data
  const dailyScheduledEmployees = {};
  
  if (scheduleEmployees && Array.isArray(scheduleEmployees)) {
    scheduleEmployees.forEach((schedule) => {
      const dayName = schedule.day?.toLowerCase();
      if (!dayName || !(dayName in dayNameToIndex)) return;
      
      const scheduleDayOfWeek = dayNameToIndex[dayName];
      const employeeCode = schedule.employee_code;
      
      // Find all days in the current month that match this day of week
      for (let dayNum = 1; dayNum <= daysInMonth; dayNum++) {
        const date = new Date(currentYear, currentMonth, dayNum);
        if (date.getDay() === scheduleDayOfWeek) {
          const dayIndex = dayNum - 1;
          if (!dailyScheduledEmployees[dayIndex]) {
            dailyScheduledEmployees[dayIndex] = new Set();
          }
          dailyScheduledEmployees[dayIndex].add(employeeCode);
        }
      }
    });
  }

  // Process attendance data
  const dailyEmployees = {}; // Track unique employees per day

  attendance.forEach((record) => {
    let recordDate = null;
    
    if (record.date) {
      recordDate = new Date(record.date);
    } else if (record.clock_in && record.clock_in !== 'null' && record.clock_in !== null) {
      recordDate = new Date(record.clock_in);
    }

    if (!recordDate || isNaN(recordDate.getTime())) return;

    // Only process current month
    if (recordDate.getMonth() !== currentMonth || recordDate.getFullYear() !== currentYear) {
      return;
    }

    const dayIndex = recordDate.getDate() - 1;
    if (dayIndex < 0 || dayIndex >= daysInMonth) return;

    const employeeKey = record.employee_code || record.name || 'unknown';
    
    // Check if employee is scheduled for this day
    const isScheduled = dailyScheduledEmployees[dayIndex] && 
                       dailyScheduledEmployees[dayIndex].has(employeeKey);
    
    // Initialize day tracking
    if (!dailyEmployees[dayIndex]) {
      dailyEmployees[dayIndex] = new Set();
    }

    // Only count each employee once per day, and only if they have a schedule
    if (!dailyEmployees[dayIndex].has(employeeKey) && isScheduled) {
      dailyEmployees[dayIndex].add(employeeKey);

      // Determine status
      const hasClockIn = record.clock_in && record.clock_in !== 'null' && record.clock_in !== null;
      const hasClockOut = record.clock_out && record.clock_out !== 'null' && record.clock_out !== null;
      const status = record.status?.toLowerCase();
      
      if (status === 'late' || (record.total_late && parseFloat(record.total_late) > 0)) {
        late[dayIndex] += 1;
      } else if (status === 'present' || (hasClockIn && hasClockOut)) {
        present[dayIndex] += 1;
      } else if (hasClockIn) {
        present[dayIndex] += 1;
      }
    }
  });

  // Calculate absent employees for each day (only for past and present days, not future)
  // Only count scheduled employees as potentially absent
  for (let day = 0; day < daysInMonth; day++) {
    const dayNumber = day + 1;
    const scheduledCount = dailyScheduledEmployees[day] ? dailyScheduledEmployees[day].size : 0;
    
    // Skip days with no scheduled employees
    if (scheduledCount === 0) {
      present[day] = 0;
      late[day] = 0;
      absent[day] = 0;
    } else if (dayNumber <= currentDay) {
      // Only calculate absent for past and present days, based on scheduled employees
      absent[day] = Math.max(0, scheduledCount - present[day] - late[day]);
    } else {
      // Future days: don't show absent
      absent[day] = 0;
    }
  }

  if (!attendance || attendance.length === 0 || totalEmployees === 0) {
    return (
      <div className="flex justify-center items-center h-80">
        <div className="text-center">
          <p className="text-muted-foreground mb-2">No attendance data available</p>
          <p className="text-sm text-muted-foreground">Data for {now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</p>
        </div>
      </div>
    );
  }

  return (
    <ChartContainer height="h-[320px] md:h-[400px]">
      <Bar
        data={{
          labels,
          datasets: [
            {
              label: "Present",
              data: present,
              backgroundColor: "#22c55e",
              borderColor: "#16a34a",
              borderWidth: 1,
              borderRadius: 4,
              borderSkipped: false,
            },
            {
              label: "Late",
              data: late,
              backgroundColor: "#fbbf24",
              borderColor: "#f59e0b",
              borderWidth: 1,
              borderRadius: 4,
              borderSkipped: false,
            },
            {
              label: "Absent",
              data: absent,
              backgroundColor: "#ef4444",
              borderColor: "#dc2626",
              borderWidth: 1,
              borderRadius: 4,
              borderSkipped: false,
            },
          ],
        }}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          interaction: {
            mode: "index",
            intersect: false,
          },
          animation: {
            duration: 750,
            easing: 'easeInOutCubic',
          },
          plugins: {
            legend: { 
              position: "top",
              align: 'end',
              labels: {
                padding: 16,
                font: { size: 12, weight: '600', family: 'system-ui' },
                usePointStyle: true,
                pointStyle: 'circle',
                boxWidth: 10,
                boxHeight: 10,
                color: '#9ca3af',
              }
            },
            tooltip: {
              enabled: true,
              backgroundColor: "rgba(15, 23, 42, 0.98)",
              titleColor: "#f1f5f9",
              bodyColor: "#e2e8f0",
              titleFont: { size: 13, weight: 'bold', family: 'monospace' },
              bodyFont: { size: 12, family: 'monospace' },
              padding: 14,
              cornerRadius: 6,
              displayColors: true,
              boxWidth: 10,
              boxHeight: 10,
              boxPadding: 6,
              borderColor: 'rgba(148, 163, 184, 0.3)',
              borderWidth: 1,
              usePointStyle: true,
              callbacks: {
                title: (tooltipItems) => {
                  const month = now.toLocaleDateString('en-US', { month: 'short' });
                  const dayNum = parseInt(tooltipItems[0].label);
                  const date = new Date(currentYear, currentMonth, dayNum);
                  const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
                  return `${dayName}, ${month} ${tooltipItems[0].label}, ${currentYear}`;
                },
                label: (context) => {
                  const label = context.dataset.label || '';
                  const value = context.parsed.y;
                  const emoji = label === 'Present' ? '✓' : label === 'Late' ? '⚠' : '✗';
                  return ` ${emoji} ${label}: ${value}`;
                },
                footer: (tooltipItems) => {
                  const total = tooltipItems.reduce((sum, item) => sum + item.parsed.y, 0);
                  return `\n━━━━━━━━━━━\nTotal: ${total} employees`;
                },
              }
            },
          },
          scales: {
            x: {
              grid: { 
                display: true,
                color: (context) => {
                  // Highlight start of weeks with darker grid lines
                  const dayNum = parseInt(labels[context.index]);
                  const date = new Date(currentYear, currentMonth, dayNum);
                  const dayOfWeek = date.getDay();
                  return dayOfWeek === 1 ? 'rgba(71, 85, 105, 0.4)' : 'rgba(71, 85, 105, 0.1)';
                },
                lineWidth: (context) => {
                  const dayNum = parseInt(labels[context.index]);
                  const date = new Date(currentYear, currentMonth, dayNum);
                  const dayOfWeek = date.getDay();
                  return dayOfWeek === 1 ? 2 : 1;
                },
                drawTicks: false,
              },
              ticks: {
                color: (context) => {
                  const dayNum = parseInt(labels[context.index]);
                  const date = new Date(currentYear, currentMonth, dayNum);
                  const dayOfWeek = date.getDay();
                  // Highlight Mondays (start of week)
                  return dayOfWeek === 1 ? '#475569' : '#94a3b8';
                },
                font: (context) => {
                  const dayNum = parseInt(labels[context.index]);
                  const date = new Date(currentYear, currentMonth, dayNum);
                  const dayOfWeek = date.getDay();
                  return { 
                    size: 9, 
                    weight: dayOfWeek === 1 ? '700' : '500', 
                    family: 'monospace' 
                  };
                },
                maxRotation: 0,
                autoSkip: false,
                padding: 6,
                callback: function(value, index) {
                  const dayNum = parseInt(labels[index]);
                  const date = new Date(currentYear, currentMonth, dayNum);
                  const dayOfWeek = date.getDay();
                  // Show week label on Mondays
                  if (dayOfWeek === 1 || dayNum === 1) {
                    return weekLabels[index] ? weekLabels[index] : value;
                  }
                  return value;
                }
              },
              title: { 
                display: true, 
                text: now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }).toUpperCase(),
                font: { size: 11, weight: '700', family: 'monospace' },
                color: '#64748b',
                padding: { top: 8 }
              },
              border: {
                display: false,
              }
            },
            y: {
              beginAtZero: true,
              grid: {
                color: 'rgba(71, 85, 105, 0.2)',
                lineWidth: 1,
                drawTicks: false,
              },
              ticks: {
                color: '#64748b',
                font: { size: 10, weight: '500', family: 'monospace' },
                stepSize: Math.max(1, Math.ceil(totalEmployees / 8)),
                precision: 0,
                padding: 8,
                callback: function(value) {
                  return value.toString();
                }
              },
              title: { 
                display: true, 
                text: "EMPLOYEES",
                font: { size: 11, weight: '700', family: 'monospace' },
                color: '#64748b',
                padding: { bottom: 8 }
              },
              border: {
                display: false,
              }
            },
          },
        }}
      />
    </ChartContainer>
  );
}