import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Brain,
  TrendingUp,
  TrendingDown,
  Calendar,
  Users,
  Clock,
  Download,
  RefreshCw,
  AlertCircle,
  Scale,
  Database,
  CheckCircle2,
  Loader2,
  BarChart3,
  ChevronDown,
  FileSpreadsheet,
  FileText as FilePdf
} from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { toast } from 'react-hot-toast';
import ExcelJS from 'exceljs';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { saveAs } from 'file-saver';
import axios from 'axios';
import { hr3 } from "@/api/hr3";

// Backend API configuration - NO AI SERVICE, direct backend only
const BACKEND_API = import.meta.env.VITE_API_URL || 'http://back.hr3workforceops.jampzdev.com/api';

export default function AttendanceReport() {
  const [loading, setLoading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [currentReport, setCurrentReport] = useState(null);
  const [compareReport, setCompareReport] = useState(null);
  const [allMonthsData, setAllMonthsData] = useState({});
  const [rawAttendanceData, setRawAttendanceData] = useState([]);
  
  // Month selection
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [compareMonth, setCompareMonth] = useState(null);
  const [compareYear, setCompareYear] = useState(null);
  const [showComparison, setShowComparison] = useState(false);
  const [dataInitialized, setDataInitialized] = useState(false);

  const months = [
    { value: 1, label: 'January' },
    { value: 2, label: 'February' },
    { value: 3, label: 'March' },
    { value: 4, label: 'April' },
    { value: 5, label: 'May' },
    { value: 6, label: 'June' },
    { value: 7, label: 'July' },
    { value: 8, label: 'August' },
    { value: 9, label: 'September' },
    { value: 10, label: 'October' },
    { value: 11, label: 'November' },
    { value: 12, label: 'December' }
  ];

  const years = [2024, 2025, 2026];

  // Auto-load data on mount
  useEffect(() => {
    if (!dataInitialized) {
      initializeData();
    }
  }, [dataInitialized]);

  // Auto-generate report when month/year selection changes (after data is loaded)
  useEffect(() => {
    if (dataInitialized && rawAttendanceData.length > 0) {
      const key = `${selectedYear}-${selectedMonth}`;
      if (allMonthsData[key]) {
        // Use cached report
        setCurrentReport(allMonthsData[key]);
      } else {
        // Generate new report
        generateReport(selectedMonth, selectedYear);
      }
    }
  }, [selectedMonth, selectedYear, dataInitialized]);

  // Auto-load comparison when compare month/year changes
  useEffect(() => {
    if (compareMonth && compareYear && dataInitialized) {
      const key = `${compareYear}-${compareMonth}`;
      if (allMonthsData[key]) {
        setCompareReport(allMonthsData[key]);
        setShowComparison(true);
      } else {
        // Generate comparison report
        generateComparisonReport(compareMonth, compareYear);
      }
    } else {
      setCompareReport(null);
      setShowComparison(false);
    }
  }, [compareMonth, compareYear, dataInitialized]);

  // Initialize by fetching real data from backend (NO AI SERVICE)
  const initializeData = async () => {
    setLoading(true);
    console.log('Fetching attendance data from backend...', { id: 'init' });

    try {
      // Fetch timesheet data directly from backend
      const timesheetResponse = await axios.get(hr3.backend.api.timesheet);
      const attendanceData = timesheetResponse.data || [];

      if (attendanceData.length === 0) {
        toast.dismiss('init');
        toast.error('No attendance data available in the system');
        setLoading(false);
        return;
      }

      setRawAttendanceData(attendanceData);
      setDataInitialized(true);

      toast.dismiss('init');
      console.log(`Loaded ${attendanceData.length} attendance records`, {
        duration: 3000,
      });

      // Report will auto-generate via useEffect
    } catch (error) {
      toast.dismiss('init');
      toast.error('Failed to load attendance data: ' + (error.message || 'Unknown error'));
      console.error('Error initializing data:', error);
      setDataInitialized(false); // Allow retry
    } finally {
      setLoading(false);
    }
  };

  // Generate report using PURE LOGIC (simulates AI processing but it's all calculations)
  const generateReport = async (month, year, data = null, isComparison = false) => {
    setProcessing(true);
    const key = `${year}-${month}`;

    // Check if already cached
    if (allMonthsData[key] && !data) {
      setCurrentReport(allMonthsData[key]);
      setProcessing(false);
      return;
    }

    // Simulate "AI processing" with loading animation
    const toastId = isComparison ? 'compare' : 'generate';
    await new Promise(resolve => setTimeout(resolve, 1500)); // Simulate processing time

    try {
      const attendanceData = data || rawAttendanceData;
      
      if (!attendanceData || attendanceData.length === 0) {
        toast.dismiss('generate');
        toast.error('No data available. Please load data first.');
        setProcessing(false);
        return;
      }

      // Filter data for the selected month/year
      const monthData = attendanceData.filter(record => {
        const recordDate = new Date(record.date);
        return recordDate.getMonth() + 1 === month && recordDate.getFullYear() === year;
      });

      if (monthData.length === 0) {
        const toastId = isComparison ? 'compare' : 'generate';
        toast.dismiss(toastId);
        toast.error(`No attendance data for ${months.find(m => m.value === month)?.label} ${year}`);
        setProcessing(false);
        return;
      }

      // Calculate report metrics using LOGIC, not AI
      const report = calculateReportMetrics(monthData, month, year, attendanceData);

      // Cache the report
      setAllMonthsData(prev => ({ ...prev, [key]: report }));
      
      if (isComparison) {
        setCompareReport(report);
        setShowComparison(true);
      } else {
        setCurrentReport(report);
      }

      const toastId = isComparison ? 'compare' : 'generate';
      toast.dismiss(toastId);
      const monthName = months.find(m => m.value === month)?.label;
      toast.success(`${isComparison ? 'Comparison' : 'Report'} loaded: ${monthName} ${year}`, {
        duration: 2000,
      });
    } catch (error) {
      const toastId = isComparison ? 'compare' : 'generate';
      toast.dismiss(toastId);
      toast.error('Failed to generate report: ' + (error.message || 'Unknown error'));
      console.error('Error generating report:', error);
    } finally {
      setProcessing(false);
    }
  };

  // Generate comparison report
  const generateComparisonReport = async (month, year) => {
    await generateReport(month, year, null, true);
  };

  // Core calculation logic - THIS REPLACES AI
  const calculateReportMetrics = (monthData, month, year, allData) => {
    // Basic statistics
    const totalRecords = monthData.length;
    const uniqueEmployees = [...new Set(monthData.map(r => r.employee_code))];
    const totalEmployees = uniqueEmployees.length;

    // Calculate attendance stats
    const attendedRecords = monthData.filter(r => r.clock_in && r.clock_out);
    const totalAttended = attendedRecords.length;
    const attendanceRate = totalRecords > 0 ? (totalAttended / totalRecords) * 100 : 0;

    // Calculate working hours
    const totalHours = attendedRecords.reduce((sum, r) => {
      const hours = parseFloat(r.total_hours || r.total || 0);
      return sum + hours;
    }, 0);
    const avgHoursPerDay = totalAttended > 0 ? totalHours / totalAttended : 0;

    // Calculate lateness
    const lateRecords = attendedRecords.filter(r => {
      const lateMinutes = parseFloat(r.total_late || 0);
      return lateMinutes > 0;
    });
    const totalLateMinutes = lateRecords.reduce((sum, r) => sum + parseFloat(r.total_late || 0), 0);
    const avgLateness = totalAttended > 0 ? totalLateMinutes / totalAttended : 0;
    const latenessRate = totalAttended > 0 ? (lateRecords.length / totalAttended) * 100 : 0;

    // Department analysis
    const departmentStats = calculateDepartmentStats(monthData);

    // Day of week analysis
    const dayAnalysis = calculateDayAnalysis(monthData);

    // Employee rankings
    const employeeRankings = calculateEmployeeRankings(monthData, uniqueEmployees);

    // Trend analysis (compare with previous period)
    const previousMonthData = getPreviousMonthData(month, year, allData);
    const previousStats = previousMonthData ? calculateBasicStats(previousMonthData) : null;

    const lastYearData = getLastYearData(month, year, allData);
    const lastYearStats = lastYearData ? calculateBasicStats(lastYearData) : null;

    // Generate insights and recommendations using LOGIC
    const summary = generateSummary(
      month,
      year,
      attendanceRate,
      avgLateness,
      departmentStats,
      previousStats?.attendanceRate,
      lastYearStats?.attendanceRate
    );

    const recommendations = generateRecommendations(
      attendanceRate,
      avgLateness,
      latenessRate,
      departmentStats,
      dayAnalysis
    );

    return {
      report: {
        month,
        year,
        total_days: getDaysInMonth(month, year),
        working_days: calculateWorkingDays(month, year),
        total_records: totalRecords,
        total_employees: totalEmployees,
        attendance_rate: attendanceRate,
        avg_hours_per_day: avgHoursPerDay,
        avg_lateness: avgLateness,
        lateness_rate: latenessRate,
        total_hours: totalHours,
        total_late_minutes: totalLateMinutes,
        department_stats: departmentStats,
        day_analysis: dayAnalysis,
        employee_rankings: employeeRankings,
        previous_month_comparison: previousStats,
        last_year_comparison: lastYearStats,
      },
      summary,
      recommendations,
    };
  };

  // Helper: Calculate basic stats
  const calculateBasicStats = (data) => {
    const attendedRecords = data.filter(r => r.clock_in && r.clock_out);
    const attendanceRate = data.length > 0 ? (attendedRecords.length / data.length) * 100 : 0;
    const totalLate = attendedRecords.reduce((sum, r) => sum + parseFloat(r.total_late || 0), 0);
    const avgLateness = attendedRecords.length > 0 ? totalLate / attendedRecords.length : 0;

    return { attendanceRate, avgLateness };
  };

  // Helper: Get previous month data
  const getPreviousMonthData = (month, year, allData) => {
    let prevMonth = month - 1;
    let prevYear = year;
    if (prevMonth < 1) {
      prevMonth = 12;
      prevYear -= 1;
    }

    return allData.filter(record => {
      const recordDate = new Date(record.date);
      return recordDate.getMonth() + 1 === prevMonth && recordDate.getFullYear() === prevYear;
    });
  };

  // Helper: Get last year data
  const getLastYearData = (month, year, allData) => {
    return allData.filter(record => {
      const recordDate = new Date(record.date);
      return recordDate.getMonth() + 1 === month && recordDate.getFullYear() === year - 1;
    });
  };

  // Helper: Calculate department statistics
  const calculateDepartmentStats = (data) => {
    const departments = {};

    data.forEach(record => {
      const dept = record.department || 'Unknown';
      if (!departments[dept]) {
        departments[dept] = {
          total: 0,
          attended: 0,
          total_hours: 0,
          late_count: 0,
          total_late: 0,
        };
      }

      departments[dept].total++;
      if (record.clock_in && record.clock_out) {
        departments[dept].attended++;
        departments[dept].total_hours += parseFloat(record.total_hours || record.total || 0);
        
        const lateMinutes = parseFloat(record.total_late || 0);
        if (lateMinutes > 0) {
          departments[dept].late_count++;
          departments[dept].total_late += lateMinutes;
        }
      }
    });

    // Calculate rates
    Object.keys(departments).forEach(dept => {
      const stats = departments[dept];
      stats.attendance_rate = stats.total > 0 ? (stats.attended / stats.total) * 100 : 0;
      stats.avg_lateness = stats.attended > 0 ? stats.total_late / stats.attended : 0;
      stats.lateness_rate = stats.attended > 0 ? (stats.late_count / stats.attended) * 100 : 0;
    });

    return departments;
  };

  // Helper: Calculate day of week patterns
  const calculateDayAnalysis = (data) => {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const dayStats = {};

    days.forEach(day => {
      dayStats[day] = { total: 0, attended: 0, attendance_rate: 0 };
    });

    data.forEach(record => {
      const date = new Date(record.date);
      const dayName = days[date.getDay()];
      
      dayStats[dayName].total++;
      if (record.clock_in && record.clock_out) {
        dayStats[dayName].attended++;
      }
    });

    // Calculate rates
    days.forEach(day => {
      const stats = dayStats[day];
      stats.attendance_rate = stats.total > 0 ? (stats.attended / stats.total) * 100 : 0;
    });

    return dayStats;
  };

  // Helper: Calculate employee rankings
  const calculateEmployeeRankings = (data, employees) => {
    const empStats = {};

    employees.forEach(empCode => {
      const empRecords = data.filter(r => r.employee_code === empCode);
      const attended = empRecords.filter(r => r.clock_in && r.clock_out).length;
      const totalHours = empRecords.reduce((sum, r) => sum + parseFloat(r.total_hours || r.total || 0), 0);
      const totalLate = empRecords.reduce((sum, r) => sum + parseFloat(r.total_late || 0), 0);

      empStats[empCode] = {
        name: empRecords[0]?.name || empCode,
        total_days: empRecords.length,
        attended_days: attended,
        attendance_rate: empRecords.length > 0 ? (attended / empRecords.length) * 100 : 0,
        total_hours: totalHours,
        avg_hours: attended > 0 ? totalHours / attended : 0,
        total_late: totalLate,
        avg_lateness: attended > 0 ? totalLate / attended : 0,
      };
    });

    // Sort by attendance rate
    const sorted = Object.entries(empStats)
      .sort((a, b) => b[1].attendance_rate - a[1].attendance_rate)
      .slice(0, 10); // Top 10

    return Object.fromEntries(sorted);
  };

  // Helper: Days in month
  const getDaysInMonth = (month, year) => {
    return new Date(year, month, 0).getDate();
  };

  // Helper: Calculate working days (excluding weekends)
  const calculateWorkingDays = (month, year) => {
    const daysInMonth = getDaysInMonth(month, year);
    let workingDays = 0;

    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month - 1, day);
      const dayOfWeek = date.getDay();
      if (dayOfWeek !== 0 && dayOfWeek !== 6) {
        workingDays++;
      }
    }

    return workingDays;
  };

  // Generate AI-like summary using LOGIC
  const generateSummary = (month, year, rate, lateness, departmentStats, previousMonthRate, lastYearRate) => {
    const monthName = months.find(m => m.value === month)?.label;
    const performanceLevel = getPerformanceLevel(rate);
    const latenessLevel = getLatenessLevel(lateness);

    let summary = `## Attendance Analysis Summary for ${monthName} ${year}\n\n`;
    summary += `### Overall Performance: ${performanceLevel}\n`;
    summary += `**Attendance Rate:** ${rate.toFixed(2)}%\n`;
    summary += `**Average Lateness:** ${lateness.toFixed(1)} minutes - ${latenessLevel}\n\n`;

    // Trend comparison
    if (previousMonthRate !== null && previousMonthRate !== undefined) {
      const diff = (rate - previousMonthRate).toFixed(1);
      const trend = parseFloat(diff) >= 0 ? '📈 Improvement' : '📉 Decline';
      summary += `**Month-over-Month:** ${trend} (${parseFloat(diff) > 0 ? '+' : ''}${diff}%)\n`;
    }

    if (lastYearRate !== null && lastYearRate !== undefined) {
      const diff = (rate - lastYearRate).toFixed(1);
      const trend = parseFloat(diff) >= 0 ? '📈 Growth' : '📉 Decline';
      summary += `**Year-over-Year:** ${trend} (${parseFloat(diff) > 0 ? '+' : ''}${diff}%)\n\n`;
    }

    // Department insights
    if (departmentStats && Object.keys(departmentStats).length > 0) {
      summary += `### 🏢 Department Analysis\n`;
      
      const deptArray = Object.entries(departmentStats)
        .map(([name, stats]) => ({ name, rate: stats.attendance_rate }))
        .sort((a, b) => b.rate - a.rate);

      if (deptArray.length > 0) {
        const bestDept = deptArray[0];
        const worstDept = deptArray[deptArray.length - 1];

        summary += `**Top Performing:** ${bestDept.name} (${bestDept.rate.toFixed(1)}%) 🏆\n`;
        summary += `**Needs Attention:** ${worstDept.name} (${worstDept.rate.toFixed(1)}%) ⚠️\n\n`;
      }
    }

    // Contextual insights
    summary += `### 💡 Key Insights\n`;
    summary += getMonthContextualInsight(month, rate, lateness);

    return summary;
  };

  // Generate recommendations based on LOGIC
  const generateRecommendations = (rate, lateness, latenessRate, departmentStats, dayAnalysis) => {
    let recommendations = `## Recommended Actions\n\n`;

    // Attendance rate recommendations
    if (rate < 80) {
      recommendations += `### ⛔ CRITICAL: Immediate Action Required\n`;
      recommendations += `1. **Emergency management review** - Schedule urgent meeting with leadership\n`;
      recommendations += `2. **Root cause investigation** - Conduct anonymous employee surveys\n`;
      recommendations += `3. **Policy enforcement** - Review and strictly apply attendance policy\n`;
      recommendations += `4. **Individual intervention** - Meet with low-attendance employees\n`;
      recommendations += `5. **Support programs** - Identify barriers to attendance (transport, health, etc.)\n\n`;
    } else if (rate < 85) {
      recommendations += `### 🔴 HIGH PRIORITY: Below Target\n`;
      recommendations += `1. **Department analysis** - Identify struggling departments\n`;
      recommendations += `2. **Incentive programs** - Introduce perfect attendance rewards\n`;
      recommendations += `3. **Flexible options** - Consider work-from-home or flexible hours\n`;
      recommendations += `4. **Communication campaign** - Emphasize attendance importance\n`;
      recommendations += `5. **Manager training** - Equip supervisors to handle attendance issues\n\n`;
    } else if (rate < 90) {
      recommendations += `### ⚠️ MODERATE: Room for Improvement\n`;
      recommendations += `1. **Weekly monitoring** - Track attendance trends closely\n`;
      recommendations += `2. **Team engagement** - Organize team-building activities\n`;
      recommendations += `3. **Recognition program** - Acknowledge high-attendance teams\n`;
      recommendations += `4. **Feedback sessions** - Gather employee input on attendance barriers\n\n`;
    } else if (rate < 95) {
      recommendations += `### ✅ GOOD: Maintain Standards\n`;
      recommendations += `1. **Continue current practices** - Existing approach is working\n`;
      recommendations += `2. **Share best practices** - Document successful strategies\n`;
      recommendations += `3. **Preventive monitoring** - Watch for early warning signs\n`;
      recommendations += `4. **Employee wellness** - Support physical and mental health\n\n`;
    } else {
      recommendations += `### 🏆 EXCELLENT: Sustaining Excellence\n`;
      recommendations += `1. **Celebrate success** - Recognize organization-wide achievement\n`;
      recommendations += `2. **Benchmark analysis** - Share practices with other organizations\n`;
      recommendations += `3. **Innovation focus** - Explore new ways to support employees\n`;
      recommendations += `4. **Continuous improvement** - Never become complacent\n\n`;
    }

    // Lateness recommendations
    if (lateness > 30) {
      recommendations += `### ⏰ CRITICAL: Address Chronic Lateness\n`;
      recommendations += `1. **Strict monitoring** - Implement automated lateness tracking\n`;
      recommendations += `2. **Policy enforcement** - Apply consequences for repeated lateness\n`;
      recommendations += `3. **Transportation support** - Provide shuttles or parking assistance\n`;
      recommendations += `4. **Flexible start times** - Consider staggered shift options\n`;
      recommendations += `5. **Root cause analysis** - Investigate systemic lateness causes\n\n`;
    } else if (lateness > 15) {
      recommendations += `### 🕐 MODERATE: Improve Punctuality\n`;
      recommendations += `1. **Awareness campaign** - Communicate impact of lateness\n`;
      recommendations += `2. **Early arrival incentives** - Reward punctual employees\n`;
      recommendations += `3. **Manager coaching** - Train supervisors on addressing lateness\n`;
      recommendations += `4. **Traffic alerts** - Provide commute planning tools\n\n`;
    }

    // Department-specific recommendations
    if (departmentStats) {
      const lowPerformingDepts = Object.entries(departmentStats)
        .filter(([_, stats]) => stats.attendance_rate < 85)
        .map(([name]) => name);

      if (lowPerformingDepts.length > 0) {
        recommendations += `### 🏢 Department-Focused Actions\n`;
        recommendations += `**Priority Departments:** ${lowPerformingDepts.join(', ')}\n\n`;
        recommendations += `1. **Department head meetings** - Discuss challenges and solutions\n`;
        recommendations += `2. **Workload review** - Assess if burnout is causing absences\n`;
        recommendations += `3. **Resource adequacy** - Ensure proper staffing levels\n`;
        recommendations += `4. **Team morale check** - Conduct engagement surveys\n`;
        recommendations += `5. **Cross-department learning** - Share best practices from high-performing teams\n\n`;
      }
    }

    // Day pattern recommendations
    if (dayAnalysis) {
      const monday = dayAnalysis['Monday']?.attendance_rate || 0;
      const friday = dayAnalysis['Friday']?.attendance_rate || 0;

      if (monday < 80 || friday < 80) {
        recommendations += `### 📅 Day-Specific Interventions\n`;
        if (monday < 80) {
          recommendations += `**Monday Challenge** (${monday.toFixed(1)}% attendance):\n`;
          recommendations += `- Monday morning team meetings to boost engagement\n`;
          recommendations += `- Weekend recap sessions to ease transition\n`;
          recommendations += `- Consider "Monday perks" (coffee, snacks, recognition)\n\n`;
        }
        if (friday < 80) {
          recommendations += `**Friday Fatigue** (${friday.toFixed(1)}% attendance):\n`;
          recommendations += `- Review Friday scheduling and meeting loads\n`;
          recommendations += `- Implement "Flex Friday" or early finish options\n`;
          recommendations += `- End-of-week team activities or celebrations\n\n`;
        }
      }
    }

    recommendations += `### 📈 Strategic Long-Term Initiatives\n`;
    recommendations += `1. **Wellness programs** - Physical fitness, mental health support\n`;
    recommendations += `2. **Career development** - Training, promotion pathways\n`;
    recommendations += `3. **Work-life balance** - Reasonable hours, adequate time off\n`;
    recommendations += `4. **Quarterly reviews** - Regular attendance pattern analysis\n`;
    recommendations += `5. **Predictive analytics** - Use data to identify at-risk employees early\n`;
    recommendations += `6. **Culture building** - Foster sense of belonging and purpose\n`;
    recommendations += `7. **Technology adoption** - Modern time tracking, self-service portals\n`;
    recommendations += `8. **Manager accountability** - Tie attendance to department KPIs\n`;

    return recommendations;
  };

  // Helper: Performance level
  const getPerformanceLevel = (rate) => {
    if (rate >= 95) return 'WORLD CLASS';
    if (rate >= 90) return 'EXCELLENT';
    if (rate >= 85) return 'GOOD';
    if (rate >= 80) return 'AVERAGE';
    if (rate >= 75) return 'BELOW TARGET';
    if (rate >= 70) return 'CONCERNING';
    return 'CRITICAL';
  };

  // Helper: Lateness level
  const getLatenessLevel = (lateness) => {
    if (lateness <= 5) return 'EXCEPTIONAL';
    if (lateness <= 10) return 'VERY GOOD';
    if (lateness <= 15) return 'GOOD';
    if (lateness <= 20) return 'ACCEPTABLE';
    if (lateness <= 30) return 'MODERATE';
    if (lateness <= 45) return 'POOR';
    return 'CRITICAL';
  };

  // Helper: Month contextual insight
  const getMonthContextualInsight = (month, rate, lateness) => {
    const insights = {
      1: 'Post-holiday season - January typically shows recovery from year-end absences.',
      2: 'February is the shortest month which can affect monthly metrics.',
      3: 'Spring season - March often shows improved morale and engagement.',
      4: 'Q2 kickoff - April is perfect for setting new attendance goals.',
      5: 'Mid-year approaching - May sets the tone for H2 performance.',
      6: 'Summer begins - June requires careful vacation planning.',
      7: 'Peak vacation season - July tests organization coverage strategies.',
      8: 'Late summer - August sustains vacation challenges.',
      9: 'Back-to-work season - September typically shows renewed focus.',
      10: 'Q4 preparation - October is critical for year-end goals.',
      11: 'Holiday preview - November requires early leave coordination.',
      12: 'Year-end - December normally has higher absences due to holidays.'
    };

    const baseInsight = insights[month] || 'Monthly analysis shows ';
    
    if (rate >= 95) {
      return baseInsight + 'exceptional performance - well above industry standards. 🎯\n';
    } else if (rate >= 90) {
      return baseInsight + 'excellent performance - exceeding most benchmarks. 🌟\n';
    } else if (rate >= 85) {
      return baseInsight + 'good performance - meeting organizational expectations. 📊\n';
    } else if (rate >= 80) {
      return baseInsight + 'acceptable but below target - focused improvement needed. ⚠️\n';
    } else if (rate >= 75) {
      return baseInsight + 'concerning performance - immediate attention required. 🚨\n';
    } else {
      return baseInsight + 'critical performance - urgent intervention necessary. 🆘\n';
    }
  };

  // Manual report generation (for refresh button)
  const handleGenerateReport = async () => {
    // Force regenerate current report
    const key = `${selectedYear}-${selectedMonth}`;
    // Remove from cache to force regeneration
    setAllMonthsData(prev => {
      const updated = { ...prev };
      delete updated[key];
      return updated;
    });
    await generateReport(selectedMonth, selectedYear);
  };

  // Clear comparison
  const clearComparison = () => {
    setShowComparison(false);
    setCompareReport(null);
    setCompareMonth(null);
    setCompareYear(null);
    toast.success('Comparison cleared', { duration: 2000 });
  };

  // Refresh all data from backend
  const handleRefresh = async () => {
    setAllMonthsData({});
    setCurrentReport(null);
    setCompareReport(null);
    setShowComparison(false);
    setCompareMonth(null);
    setCompareYear(null);
    setDataInitialized(false);
    // Will trigger useEffect to reinitialize
  };

  // Export to PDF
  const exportToPDF = async () => {
    if (!currentReport) {
      toast.error('No report available to export');
      return;
    }

    toast.loading('Generating PDF file...', { id: 'pdf' });

    try {
      // Helper to remove emojis from text for PDF
      const removeEmojis = (text) => {
        return text.replace(/[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]|[\u{1F000}-\u{1F02F}]|[\u{1F0A0}-\u{1F0FF}]|[\u{1F100}-\u{1F64F}]|[\u{1F680}-\u{1F6FF}]|[\u{1F1E0}-\u{1F1FF}]/gu, '').trim();
      };
      
      const doc = new jsPDF();
      const report = currentReport.report;
      const monthName = months.find(m => m.value === report.month)?.label;
      let yPos = 20;
      
      // Title
      doc.setFontSize(18);
      doc.setTextColor(59, 130, 246);
      doc.text(`Attendance Report - ${monthName} ${report.year}`, 14, yPos);
      yPos += 15;
      
      // ========== KEY PERFORMANCE METRICS ==========
      doc.setFontSize(14);
      doc.setTextColor(30, 64, 175);
      doc.text('KEY PERFORMANCE METRICS', 14, yPos);
      yPos += 2;
      
      autoTable(doc, {
        startY: yPos,
        head: [['Metric', 'Value', 'Performance Level']],
        body: [
          ['Total Employees', report.total_employees?.toString() || '0', 'Active Workforce'],
          ['Total Records', report.total_records?.toString() || '0', 'Data Points'],
          ['Attendance Rate', `${report.attendance_rate?.toFixed(2) || 0}%`, getPerformanceLevel(report.attendance_rate || 0)],
          ['Average Hours/Day', report.avg_hours_per_day?.toFixed(2) || '0', 'Hours'],
          ['Avg Lateness', `${report.avg_lateness?.toFixed(1) || 0} min`, getLatenessLevel(report.avg_lateness || 0)],
          ['Lateness Rate', `${report.lateness_rate?.toFixed(2) || 0}%`, 'Percentage'],
          ['Total Working Hours', report.total_hours?.toFixed(0) || '0', 'Hours']
        ],
        theme: 'grid',
        headStyles: { fillColor: [37, 99, 235], textColor: [255, 255, 255] },
        styles: { fontSize: 9 },
      });
      yPos = doc.lastAutoTable.finalY + 10;
      
      // ========== DEPARTMENT PERFORMANCE ==========
      if (report.department_stats && Object.keys(report.department_stats).length > 0) {
        doc.setFontSize(14);
        doc.setTextColor(124, 58, 237);
        doc.text('DEPARTMENT PERFORMANCE', 14, yPos);
        yPos += 2;
        
        const sortedDepts = Object.entries(report.department_stats)
          .sort((a, b) => b[1].attendance_rate - a[1].attendance_rate);
        
        const deptData = sortedDepts.map(([dept, stats]) => [
          dept,
          `${stats.attendance_rate?.toFixed(2) || 0}%`,
          `${stats.avg_lateness?.toFixed(1) || 0} min`,
          stats.total_hours?.toFixed(2) || '0',
          stats.late_count?.toString() || '0',
          stats.attendance_rate >= 90 ? 'Excellent' : stats.attendance_rate >= 85 ? 'Good' : 'Needs Attention'
        ]);
        
        autoTable(doc, {
          startY: yPos,
          head: [['Department', 'Att. Rate', 'Avg Lateness', 'Total Hrs', 'Late Count', 'Performance']],
          body: deptData,
          theme: 'striped',
          headStyles: { fillColor: [124, 58, 237], textColor: [255, 255, 255] },
          styles: { fontSize: 8 },
        });
        yPos = doc.lastAutoTable.finalY + 10;
      }
      
      // ========== DAY OF WEEK PATTERNS ==========
      if (report.day_analysis) {
        // Check if we need a new page
        if (yPos > 240) {
          doc.addPage();
          yPos = 20;
        }
        
        doc.setFontSize(14);
        doc.setTextColor(234, 88, 12);
        doc.text('DAY OF WEEK PATTERNS', 14, yPos);
        yPos += 2;
        
        const weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
        const dayData = weekdays
          .filter(day => report.day_analysis[day])
          .map(day => {
            const stats = report.day_analysis[day];
            return [
              day,
              stats.total?.toString() || '0',
              stats.attended?.toString() || '0',
              `${stats.attendance_rate?.toFixed(2) || 0}%`,
              stats.attendance_rate >= 90 ? 'Strong' : stats.attendance_rate >= 85 ? 'Good' : 'Weak'
            ];
          });
        
        autoTable(doc, {
          startY: yPos,
          head: [['Day', 'Total Records', 'Attended', 'Att. Rate', 'Performance']],
          body: dayData,
          theme: 'striped',
          headStyles: { fillColor: [234, 88, 12], textColor: [255, 255, 255] },
          styles: { fontSize: 9 },
        });
        yPos = doc.lastAutoTable.finalY + 10;
      }
      
      // ========== TOP PERFORMERS ==========
      if (report.employee_rankings && Object.keys(report.employee_rankings).length > 0) {
        // Check if we need a new page
        if (yPos > 220) {
          doc.addPage();
          yPos = 20;
        }
        
        doc.setFontSize(14);
        doc.setTextColor(5, 150, 105);
        doc.text('TOP PERFORMING EMPLOYEES', 14, yPos);
        yPos += 2;
        
        const empData = Object.entries(report.employee_rankings).map(([code, stats], idx) => [
          (idx + 1).toString(),
          stats.name || 'N/A',
          `${stats.attendance_rate?.toFixed(2) || 0}%`,
          `${stats.attended_days || 0}/${stats.total_days || 0}`,
          stats.avg_hours?.toFixed(2) || '0',
          `${stats.avg_lateness?.toFixed(1) || 0} min`
        ]);
        
        autoTable(doc, {
          startY: yPos,
          head: [['Rank', 'Employee', 'Att. Rate', 'Days', 'Avg Hrs', 'Avg Late']],
          body: empData,
          theme: 'striped',
          headStyles: { fillColor: [5, 150, 105], textColor: [255, 255, 255] },
          styles: { fontSize: 8 },
        });
        yPos = doc.lastAutoTable.finalY + 10;
      }
      
      // ========== ANALYSIS SUMMARY ==========
      if (currentReport.summary) {
        // Add new page for text sections
        doc.addPage();
        yPos = 20;
        
        doc.setFontSize(14);
        doc.setTextColor(30, 64, 175);
        doc.text('ANALYSIS SUMMARY', 14, yPos);
        yPos += 8;
        
        // Split and clean summary text
        const summaryLines = currentReport.summary.split('\n').filter(line => line.trim());
        doc.setFontSize(9);
        doc.setTextColor(0, 0, 0);
        
        summaryLines.forEach(line => {
          const cleanLine = removeEmojis(line.replace(/[#*]/g, '')).trim();
          if (cleanLine) {
            // Handle long lines with word wrapping
            const splitLines = doc.splitTextToSize(cleanLine, 180);
            splitLines.forEach(splitLine => {
              if (yPos > 280) {
                doc.addPage();
                yPos = 20;
              }
              doc.text(splitLine, 14, yPos);
              yPos += 5;
            });
          }
        });
        yPos += 5;
      }
      
      // ========== RECOMMENDATIONS ==========
      if (currentReport.recommendations) {
        // Check if we need a new page
        if (yPos > 240) {
          doc.addPage();
          yPos = 20;
        }
        
        doc.setFontSize(14);
        doc.setTextColor(234, 88, 12);
        doc.text('RECOMMENDATIONS', 14, yPos);
        yPos += 8;
        
        const recLines = currentReport.recommendations.split('\n').filter(line => line.trim());
        doc.setFontSize(9);
        doc.setTextColor(0, 0, 0);
        
        recLines.forEach(line => {
          const cleanLine = removeEmojis(line.replace(/[#*]/g, '')).trim();
          if (cleanLine) {
            const splitLines = doc.splitTextToSize(cleanLine, 180);
            splitLines.forEach(splitLine => {
              if (yPos > 280) {
                doc.addPage();
                yPos = 20;
              }
              doc.text(splitLine, 14, yPos);
              yPos += 5;
            });
          }
        });
      }
      
      doc.save(`attendance_report_${report.month}_${report.year}.pdf`);
      toast.dismiss('pdf');
      toast.success('Report exported to PDF successfully!');
    } catch (error) {
      console.error('PDF export error:', error);
      toast.dismiss('pdf');
      toast.error('Failed to export PDF: ' + error.message);
    }
  };

  // Export to Excel
  const exportToExcel = async () => {
    if (!currentReport) {
      toast.error('No report available to export');
      return;
    }

    toast.loading('Generating Excel file...', { id: 'excel' });

    try {
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('Attendance Report');

      const report = currentReport.report;
      const monthName = months.find(m => m.value === report.month)?.label;

      let currentRow = 1;

      // ========== TITLE ==========
      worksheet.mergeCells(`A${currentRow}:F${currentRow}`);
      const titleCell = worksheet.getCell(`A${currentRow}`);
      titleCell.value = `Attendance Report - ${monthName} ${report.year}`;
      titleCell.font = { size: 18, bold: true, color: { argb: 'FFFFFFFF' } };
      titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E40AF' } };
      titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
      worksheet.getRow(currentRow).height = 30;
      currentRow += 2;

      // ========== KEY METRICS HEADER ==========
      worksheet.mergeCells(`A${currentRow}:F${currentRow}`);
      const metricsHeaderCell = worksheet.getCell(`A${currentRow}`);
      metricsHeaderCell.value = '📊 KEY PERFORMANCE METRICS';
      metricsHeaderCell.font = { size: 14, bold: true, color: { argb: 'FF1E40AF' } };
      metricsHeaderCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDBEAFE' } };
      metricsHeaderCell.alignment = { horizontal: 'left', vertical: 'middle' };
      worksheet.getRow(currentRow).height = 25;
      currentRow++;

      // Key metrics table
      const metricsData = [
        ['Metric', 'Value', 'Status', 'Performance Level'],
        ['Total Employees', report.total_employees, '✓', 'Active Workforce'],
        ['Total Records', report.total_records, '✓', 'Data Points'],
        ['Attendance Rate', `${report.attendance_rate.toFixed(2)}%`, 
         report.attendance_rate >= 90 ? '✓ Excellent' : report.attendance_rate >= 85 ? '⚠ Good' : '✗ Needs Improvement',
         getPerformanceLevel(report.attendance_rate)],
        ['Average Hours/Day', report.avg_hours_per_day.toFixed(2), '✓', 'Hours'],
        ['Avg Lateness', `${report.avg_lateness.toFixed(1)} minutes`, 
         report.avg_lateness <= 15 ? '✓ Good' : report.avg_lateness <= 30 ? '⚠ Moderate' : '✗ Critical',
         getLatenessLevel(report.avg_lateness)],
        ['Lateness Rate', `${report.lateness_rate.toFixed(2)}%`, 
         report.lateness_rate <= 20 ? '✓' : '⚠', 'Percentage'],
        ['Total Working Hours', report.total_hours.toFixed(0), '✓', 'Hours']
      ];

      metricsData.forEach((rowData, idx) => {
        const row = worksheet.addRow(rowData);
        row.height = 20;
        
        if (idx === 0) {
          // Header row
          row.font = { bold: true, color: { argb: 'FFFFFFFF' } };
          row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2563EB' } };
          row.alignment = { horizontal: 'center', vertical: 'middle' };
        } else {
          // Data rows
          row.alignment = { horizontal: 'left', vertical: 'middle' };
          row.eachCell((cell, colNumber) => {
            cell.border = {
              top: { style: 'thin', color: { argb: 'FFD1D5DB' } },
              bottom: { style: 'thin', color: { argb: 'FFD1D5DB' } },
              left: { style: 'thin', color: { argb: 'FFD1D5DB' } },
              right: { style: 'thin', color: { argb: 'FFD1D5DB' } }
            };
            
            // Color code based on performance
            if (colNumber === 3) { // Status column
              if (cell.value.toString().includes('✓')) {
                cell.font = { color: { argb: 'FF059669' }, bold: true };
              } else if (cell.value.toString().includes('⚠')) {
                cell.font = { color: { argb: 'FFD97706' }, bold: true };
              } else if (cell.value.toString().includes('✗')) {
                cell.font = { color: { argb: 'FFDC2626' }, bold: true };
              }
            }
          });
          
          // Alternate row colors
          if (idx % 2 === 0) {
            row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF9FAFB' } };
          }
        }
      });
      currentRow = worksheet.lastRow.number + 2;

      // ========== DEPARTMENT STATISTICS ==========
      worksheet.mergeCells(`A${currentRow}:F${currentRow}`);
      const deptHeaderCell = worksheet.getCell(`A${currentRow}`);
      deptHeaderCell.value = '🏢 DEPARTMENT PERFORMANCE';
      deptHeaderCell.font = { size: 14, bold: true, color: { argb: 'FF7C3AED' } };
      deptHeaderCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3E8FF' } };
      deptHeaderCell.alignment = { horizontal: 'left', vertical: 'middle' };
      worksheet.getRow(currentRow).height = 25;
      currentRow++;

      // Department table header
      const deptHeader = worksheet.addRow(['Department', 'Attendance Rate', 'Avg Lateness', 'Total Hours', 'Late Count', 'Performance']);
      deptHeader.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      deptHeader.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF7C3AED' } };
      deptHeader.alignment = { horizontal: 'center', vertical: 'middle' };
      deptHeader.height = 20;

      // Sort departments by attendance rate
      const sortedDepts = Object.entries(report.department_stats)
        .sort((a, b) => b[1].attendance_rate - a[1].attendance_rate);

      sortedDepts.forEach(([dept, stats], idx) => {
        const row = worksheet.addRow([
          dept,
          `${stats.attendance_rate.toFixed(2)}%`,
          `${stats.avg_lateness.toFixed(1)} min`,
          stats.total_hours.toFixed(2),
          stats.late_count,
          stats.attendance_rate >= 90 ? '⭐ Excellent' : stats.attendance_rate >= 85 ? '✅ Good' : '⚠️ Needs Attention'
        ]);
        
        row.height = 18;
        row.alignment = { horizontal: 'left', vertical: 'middle' };
        
        row.eachCell((cell, colNumber) => {
          cell.border = {
            top: { style: 'thin', color: { argb: 'FFD1D5DB' } },
            bottom: { style: 'thin', color: { argb: 'FFD1D5DB' } },
            left: { style: 'thin', color: { argb: 'FFD1D5DB' } },
            right: { style: 'thin', color: { argb: 'FFD1D5DB' } }
          };
          
          // Highlight attendance rate
          if (colNumber === 2) {
            if (stats.attendance_rate >= 95) {
              cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD1FAE5' } };
              cell.font = { bold: true, color: { argb: 'FF059669' } };
            } else if (stats.attendance_rate >= 90) {
              cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDBEAFE' } };
              cell.font = { bold: true, color: { argb: 'FF2563EB' } };
            } else if (stats.attendance_rate >= 85) {
              cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } };
              cell.font = { bold: true, color: { argb: 'FFD97706' } };
            } else {
              cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFECACA' } };
              cell.font = { bold: true, color: { argb: 'FFDC2626' } };
            }
          }
        });
        
        // Alternate row colors
        if (idx % 2 === 1) {
          row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF9FAFB' } };
        }
      });
      currentRow = worksheet.lastRow.number + 2;

      // ========== DAY OF WEEK ANALYSIS ==========
      worksheet.mergeCells(`A${currentRow}:F${currentRow}`);
      const dayHeaderCell = worksheet.getCell(`A${currentRow}`);
      dayHeaderCell.value = '📅 DAY OF WEEK PATTERNS';
      dayHeaderCell.font = { size: 14, bold: true, color: { argb: 'FFEA580C' } };
      dayHeaderCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFED7AA' } };
      dayHeaderCell.alignment = { horizontal: 'left', vertical: 'middle' };
      worksheet.getRow(currentRow).height = 25;
      currentRow++;

      const dayHeader = worksheet.addRow(['Day', 'Total Records', 'Attended', 'Attendance Rate', 'Performance']);
      dayHeader.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      dayHeader.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEA580C' } };
      dayHeader.alignment = { horizontal: 'center', vertical: 'middle' };
      dayHeader.height = 20;

      const weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
      weekdays.forEach((day, idx) => {
        const stats = report.day_analysis[day];
        if (stats) {
          const row = worksheet.addRow([
            day,
            stats.total,
            stats.attended,
            `${stats.attendance_rate.toFixed(2)}%`,
            stats.attendance_rate >= 90 ? '⭐ Strong' : stats.attendance_rate >= 85 ? '✅ Good' : '⚠️ Weak'
          ]);
          
          row.height = 18;
          row.alignment = { horizontal: 'left', vertical: 'middle' };
          
          row.eachCell((cell) => {
            cell.border = {
              top: { style: 'thin', color: { argb: 'FFD1D5DB' } },
              bottom: { style: 'thin', color: { argb: 'FFD1D5DB' } },
              left: { style: 'thin', color: { argb: 'FFD1D5DB' } },
              right: { style: 'thin', color: { argb: 'FFD1D5DB' } }
            };
          });
          
          if (idx % 2 === 1) {
            row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF9FAFB' } };
          }
        }
      });
      currentRow = worksheet.lastRow.number + 2;

      // ========== TOP PERFORMERS ==========
      if (report.employee_rankings && Object.keys(report.employee_rankings).length > 0) {
        worksheet.mergeCells(`A${currentRow}:F${currentRow}`);
        const topHeaderCell = worksheet.getCell(`A${currentRow}`);
        topHeaderCell.value = '🏆 TOP PERFORMING EMPLOYEES';
        topHeaderCell.font = { size: 14, bold: true, color: { argb: 'FF059669' } };
        topHeaderCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD1FAE5' } };
        topHeaderCell.alignment = { horizontal: 'left', vertical: 'middle' };
        worksheet.getRow(currentRow).height = 25;
        currentRow++;

        const empHeader = worksheet.addRow(['Rank', 'Employee', 'Attendance Rate', 'Days Attended', 'Avg Hours', 'Avg Lateness']);
        empHeader.font = { bold: true, color: { argb: 'FFFFFFFF' } };
        empHeader.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF059669' } };
        empHeader.alignment = { horizontal: 'center', vertical: 'middle' };
        empHeader.height = 20;

        Object.entries(report.employee_rankings).forEach(([code, stats], idx) => {
          const row = worksheet.addRow([
            idx + 1,
            stats.name,
            `${stats.attendance_rate.toFixed(2)}%`,
            `${stats.attended_days}/${stats.total_days}`,
            stats.avg_hours.toFixed(2),
            `${stats.avg_lateness.toFixed(1)} min`
          ]);
          
          row.height = 18;
          row.alignment = { horizontal: 'left', vertical: 'middle' };
          
          row.eachCell((cell, colNumber) => {
            cell.border = {
              top: { style: 'thin', color: { argb: 'FFD1D5DB' } },
              bottom: { style: 'thin', color: { argb: 'FFD1D5DB' } },
              left: { style: 'thin', color: { argb: 'FFD1D5DB' } },
              right: { style: 'thin', color: { argb: 'FFD1D5DB' } }
            };
            
            // Highlight top 3
            if (colNumber === 1 && idx < 3) {
              cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFBBF24' } };
              cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
            }
          });
        });
        currentRow = worksheet.lastRow.number + 2;
      }

      // ========== ANALYSIS SUMMARY ==========
      worksheet.mergeCells(`A${currentRow}:F${currentRow}`);
      const summaryHeaderCell = worksheet.getCell(`A${currentRow}`);
      summaryHeaderCell.value = '📊 ANALYSIS SUMMARY';
      summaryHeaderCell.font = { size: 14, bold: true, color: { argb: 'FF1E40AF' } };
      summaryHeaderCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDBEAFE' } };
      summaryHeaderCell.alignment = { horizontal: 'left', vertical: 'middle' };
      worksheet.getRow(currentRow).height = 25;
      currentRow++;

      // Add summary text
      const summaryLines = currentReport.summary.split('\n').filter(line => line.trim());
      summaryLines.forEach(line => {
        worksheet.mergeCells(`A${currentRow}:F${currentRow}`);
        const cell = worksheet.getCell(`A${currentRow}`);
        
        // Remove markdown formatting for Excel
        const cleanLine = line.replace(/[#*]/g, '').trim();
        cell.value = cleanLine;
        
        if (line.startsWith('##')) {
          cell.font = { bold: true, size: 13, color: { argb: 'FF1E40AF' } };
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3F4F6' } };
          worksheet.getRow(currentRow).height = 22;
        } else if (line.startsWith('###')) {
          cell.font = { bold: true, size: 11, color: { argb: 'FF374151' } };
          worksheet.getRow(currentRow).height = 20;
        } else if (line.startsWith('**')) {
          cell.font = { bold: true, size: 10 };
        } else {
          cell.font = { size: 10 };
        }
        
        cell.alignment = { horizontal: 'left', vertical: 'top', wrapText: true };
        currentRow++;
      });
      currentRow++;

      // ========== RECOMMENDATIONS ==========
      worksheet.mergeCells(`A${currentRow}:F${currentRow}`);
      const recHeaderCell = worksheet.getCell(`A${currentRow}`);
      recHeaderCell.value = '🎯 RECOMMENDATIONS';
      recHeaderCell.font = { size: 14, bold: true, color: { argb: 'FFEA580C' } };
      recHeaderCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFED7AA' } };
      recHeaderCell.alignment = { horizontal: 'left', vertical: 'middle' };
      worksheet.getRow(currentRow).height = 25;
      currentRow++;

      // Add recommendations text
      const recLines = currentReport.recommendations.split('\n').filter(line => line.trim());
      recLines.forEach(line => {
        worksheet.mergeCells(`A${currentRow}:F${currentRow}`);
        const cell = worksheet.getCell(`A${currentRow}`);
        
        const cleanLine = line.replace(/[#*]/g, '').trim();
        cell.value = cleanLine;
        
        if (line.startsWith('##')) {
          cell.font = { bold: true, size: 13, color: { argb: 'FFEA580C' } };
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3F4F6' } };
          worksheet.getRow(currentRow).height = 22;
        } else if (line.startsWith('###')) {
          cell.font = { bold: true, size: 11 };
          worksheet.getRow(currentRow).height = 20;
          
          // Color code by priority
          if (line.includes('CRITICAL')) {
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFECACA' } };
            cell.font = { ...cell.font, color: { argb: 'FFDC2626' } };
          } else if (line.includes('HIGH PRIORITY')) {
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFED7AA' } };
            cell.font = { ...cell.font, color: { argb: 'FFEA580C' } };
          } else if (line.includes('MODERATE')) {
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } };
            cell.font = { ...cell.font, color: { argb: 'FFD97706' } };
          } else if (line.includes('EXCELLENT') || line.includes('MAINTAIN')) {
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD1FAE5' } };
            cell.font = { ...cell.font, color: { argb: 'FF059669' } };
          }
        } else {
          cell.font = { size: 10 };
        }
        
        cell.alignment = { horizontal: 'left', vertical: 'top', wrapText: true };
        currentRow++;
      });

      // ========== COLUMN WIDTH ADJUSTMENTS ==========
      worksheet.columns = [
        { width: 30 },  // A
        { width: 22 },  // B
        { width: 18 },  // C
        { width: 18 },  // D
        { width: 15 },  // E
        { width: 25 }   // F
      ];

      // Save file
      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      });
      saveAs(blob, `attendance_report_${monthName}_${report.year}.xlsx`);

      toast.dismiss('excel');
      toast.success('Excel file downloaded!', { duration: 3000 });
    } catch (error) {
      toast.dismiss('excel');
      toast.error('Failed to generate Excel file');
      console.error('Excel export error:', error);
    }
  };

  return (
    <div className="space-y-6 p-4 -mt-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2 sm:gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-bold">Attendance Analytics</h1>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Logic-based pattern analysis and insights
            </p>
          </div>
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={loading}
            className="flex-1 sm:flex-none gap-1 sm:gap-2"
          >
            <RefreshCw className={`w-3 h-3 sm:w-4 sm:h-4 ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh Data</span>
            <span className="sm:hidden">Refresh</span>
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                disabled={!currentReport || processing}
                className="flex-1 sm:flex-none gap-1 sm:gap-2"
              >
                <Download className="w-3 h-3 sm:w-4 sm:h-4" />
                <span className="hidden sm:inline">Export</span>
                <span className="sm:hidden">Export</span>
                <ChevronDown className="w-3 h-3 sm:w-4 sm:h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={exportToExcel}>
                <FileSpreadsheet className="w-4 h-4 mr-2" />
                Export to Excel
              </DropdownMenuItem>
              <DropdownMenuItem onClick={exportToPDF}>
                <FilePdf className="w-4 h-4 mr-2" />
                Export to PDF
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Status Badges */}
      <div className="flex flex-wrap gap-2">
        <Badge variant={dataInitialized ? "default" : "secondary"} className="text-xs">
          <Database className="w-3 h-3 mr-1" />
          <span className="hidden sm:inline">{dataInitialized ? `${rawAttendanceData.length} Records Loaded` : 'No Data'}</span>
          <span className="sm:hidden">{dataInitialized ? `${rawAttendanceData.length}` : 'No Data'}</span>
        </Badge>
      </div>


      {/* Report Display */}
      {currentReport && (
        <>
          {/* Key Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-5">
            <Card>
              <CardContent className="pt-4 sm:pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-1">
                  <Users className="w-3 h-3 sm:w-5 sm:h-5 text-blue-600" />
                    <p className="text-xs sm:text-sm text-muted-foreground">Attendance Rate</p>
                    </div>
                    <p className="text-xl sm:text-2xl font-bold">{currentReport.report.attendance_rate.toFixed(2)}%</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {getPerformanceLevel(currentReport.report.attendance_rate)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-4 sm:pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-1">
                  <Clock className="w-3 h-3 sm:w-5 sm:h-5 text-orange-600" />
                    <p className="text-xs sm:text-sm text-muted-foreground">Avg Lateness</p>
                    </div>
                    <p className="text-xl sm:text-2xl font-bold">{currentReport.report.avg_lateness.toFixed(1)} min</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {getLatenessLevel(currentReport.report.avg_lateness)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-4 sm:pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-1">
                  <TrendingUp className="w-3 h-3 sm:w-5 sm:h-5 text-green-600" />
                    <p className="text-xs sm:text-sm text-muted-foreground">Total Hours</p>

                    </div>
                    <p className="text-xl sm:text-2xl font-bold">{currentReport.report.total_hours.toFixed(0)}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Avg: {currentReport.report.avg_hours_per_day.toFixed(1)} hrs/day
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-4 sm:pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-1">
                      <Users className="w-3 h-3 sm:w-5 sm:h-5 text-purple-600" />
                      <p className="text-xs sm:text-sm text-muted-foreground">Total Employees</p>
                    </div>
                    <p className="text-xl sm:text-2xl font-bold">{currentReport.report.total_employees}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {currentReport.report.total_records} records
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
      {/* Month Selection */}
      <div className='grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-5'>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 py-2 sm:py-2.5 text-base sm:text-lg">
              <Calendar className="w-4 h-4 sm:w-5 sm:h-5 text-" />
              Select Month
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
              <div className="flex-1">
                <label className="text-xs sm:text-sm font-medium mb-2 block">Month</label>
                <Select value={selectedMonth.toString()} onValueChange={(v) => setSelectedMonth(parseInt(v))}>
                  <SelectTrigger className="text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {months.map(m => (
                      <SelectItem key={m.value} value={m.value.toString()}>
                        {m.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex-1 min-w-25 sm:min-w-37.5">
                <label className="text-xs sm:text-sm font-medium mb-2 block">Year</label>
                <Select value={selectedYear.toString()} onValueChange={(v) => setSelectedYear(parseInt(v))}>
                  <SelectTrigger className="text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {years.map(y => (
                      <SelectItem key={y} value={y.toString()}>
                        {y}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Comparison Section */}
        <Card className="border">
          <CardHeader>
            <CardTitle className="flex items-center justify-between text-base sm:text-lg">
              <div className="flex items-center gap-2">
                <Scale className="w-4 h-4 sm:w-5 sm:h-5" />
                <span className="hidden sm:inline">Month Comparison</span>
                <span className="sm:hidden">Compare</span>
              </div>
              {showComparison && (
                <Button variant="ghost" className="px-2 h-7 sm:h-8" size="sm" onClick={clearComparison}>
                  Clear
                </Button>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="flex-1">
                <label className="text-xs sm:text-sm font-medium mb-2 block">Compare Month</label>
                <Select value={compareMonth?.toString() || ''} onValueChange={(v) => setCompareMonth(parseInt(v))}>
                  <SelectTrigger className="text-sm">
                    <SelectValue placeholder="Select month" />
                  </SelectTrigger>
                  <SelectContent>
                    {months.map(m => (
                      <SelectItem key={m.value} value={m.value.toString()}>
                        {m.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex-1 min-w-25 sm:min-w-37.5">
                <label className="text-xs sm:text-sm font-medium mb-2 block">Year</label>
                <Select value={compareYear?.toString() || ''} onValueChange={(v) => setCompareYear(parseInt(v))}>
                  <SelectTrigger className="text-sm">
                    <SelectValue placeholder="Select year" />
                  </SelectTrigger>
                  <SelectContent>
                    {years.map(y => (
                      <SelectItem key={y} value={y.toString()}>
                        {y}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Comparison Display - Separate Section */}
      {showComparison && compareReport && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
          {/* Current Month */}
          <div className="p-3 sm:p-4 bg-blue-50 rounded-lg border border-blue-200">
            <h3 className="font-semibold mb-2 text-sm sm:text-base text-blue-900">
              Current: {months.find(m => m.value === currentReport?.report.month)?.label} {currentReport?.report.year}
            </h3>
            <div className="space-y-1 text-xs sm:text-sm">
              <p className="flex justify-between">
                <span>Attendance:</span>
                <span className="font-bold">{currentReport?.report.attendance_rate.toFixed(2)}%</span>
              </p>
              <p className="flex justify-between">
                <span>Avg Lateness:</span>
                <span className="font-bold">{currentReport?.report.avg_lateness.toFixed(1)} min</span>
              </p>
              <p className="flex justify-between">
                <span>Total Hours:</span>
                <span className="font-bold">{currentReport?.report.total_hours.toFixed(0)} hrs</span>
              </p>
            </div>
          </div>

          {/* Comparison Month */}
          <div className="p-3 sm:p-4 bg-purple-50 rounded-lg border border-purple-200">
            <h3 className="font-semibold mb-2 text-sm sm:text-base text-purple-900">
              Compare: {months.find(m => m.value === compareReport.report.month)?.label} {compareReport.report.year}
            </h3>
            <div className="space-y-1 text-xs sm:text-sm">
              <p className="flex justify-between">
                <span>Attendance:</span>
                <span className="font-bold">{compareReport.report.attendance_rate.toFixed(2)}%</span>
              </p>
              <p className="flex justify-between">
                <span>Avg Lateness:</span>
                <span className="font-bold">{compareReport.report.avg_lateness.toFixed(1)} min</span>
              </p>
              <p className="flex justify-between">
                <span>Total Hours:</span>
                <span className="font-bold">{compareReport.report.total_hours.toFixed(0)} hrs</span>
              </p>
            </div>
          </div>

          {/* Difference Analysis */}
          <div className="col-span-1 sm:col-span-2 p-3 sm:p-4 bg-linear-to-r from-blue-50 to-purple-50 rounded-lg border">
            <h4 className="font-semibold mb-2 text-xs sm:text-sm">Comparison Analysis</h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
              <div>
                <span className="text-muted-foreground">Attendance Diff:</span>
                <span className={`ml-2 font-bold ${
                  currentReport?.report.attendance_rate > compareReport.report.attendance_rate
                    ? 'text-green-600'
                    : currentReport?.report.attendance_rate < compareReport.report.attendance_rate
                    ? 'text-red-600'
                    : 'text-gray-600'
                }`}>
                  {currentReport?.report.attendance_rate > compareReport.report.attendance_rate ? '↑' : 
                   currentReport?.report.attendance_rate < compareReport.report.attendance_rate ? '↓' : '='}
                  {Math.abs(currentReport?.report.attendance_rate - compareReport.report.attendance_rate).toFixed(2)}%
                </span>
              </div>
              <div>
                <span className="text-muted-foreground">Lateness Diff:</span>
                <span className={`ml-2 font-bold ${
                  currentReport?.report.avg_lateness < compareReport.report.avg_lateness
                    ? 'text-green-600'
                    : currentReport?.report.avg_lateness > compareReport.report.avg_lateness
                    ? 'text-red-600'
                    : 'text-gray-600'
                }`}>
                  {currentReport?.report.avg_lateness < compareReport.report.avg_lateness ? '↓' : 
                   currentReport?.report.avg_lateness > compareReport.report.avg_lateness ? '↑' : '='}
                  {Math.abs(currentReport?.report.avg_lateness - compareReport.report.avg_lateness).toFixed(1)} min
                </span>
              </div>
              <div>
                <span className="text-muted-foreground">Hours Diff:</span>
                <span className={`ml-2 font-bold ${
                  currentReport?.report.total_hours > compareReport.report.total_hours
                    ? 'text-green-600'
                    : currentReport?.report.total_hours < compareReport.report.total_hours
                    ? 'text-red-600'
                    : 'text-gray-600'
                }`}>
                  {currentReport?.report.total_hours > compareReport.report.total_hours ? '↑' : 
                   currentReport?.report.total_hours < compareReport.report.total_hours ? '↓' : '='}
                  {Math.abs(currentReport?.report.total_hours - compareReport.report.total_hours).toFixed(0)} hrs
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
      <div className='grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-5'>
          {/* Summary */}
          <Card className="shadow-md hover:shadow-lg transition-shadow">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 sm:text-lg">
                <BarChart3 className="w-4 h-4 sm:w-5 sm:h-5 text-blue-700 text-base" />
                Analysis Summary
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {currentReport.summary.split('\n').map((line, idx) => {
                  if (line.startsWith('##')) {
                    return <h2 key={idx} className="text-xl font-bold text-gray-800 mt-4 mb-2">{line.replace(/^##\s*/, '')}</h2>;
                  }
                  if (line.startsWith('###')) {
                    return <h3 key={idx} className="text-lg font-semibold text-gray-700 mt-3 mb-1 flex items-center gap-2">
                      {line.includes('🏢') && <span className="text-purple-600">🏢</span>}
                      {line.includes('💡') && <span className="text-yellow-600">💡</span>}
                      {line.replace(/^###\s*/, '').replace(/🏢|💡/g, '')}
                    </h3>;
                  }
                  if (line.startsWith('**') && line.endsWith('**')) {
                    return <p key={idx} className="font-semibold text-gray-700 my-1">{line.replace(/\*\*/g, '')}</p>;
                  }
                  if (line.trim().startsWith('**')) {
                    const parts = line.split('**');
                    return <p key={idx} className="text-sm text-gray-600 my-1">
                      {parts.map((part, i) => i % 2 === 1 ? <strong key={i} className="font-bold text-gray-800">{part}</strong> : part)}
                    </p>;
                  }
                  if (line.trim() === '') return <div key={idx} className="h-2" />;
                  return <p key={idx} className="text-sm text-gray-600 leading-relaxed">{line}</p>;
                })}
              </div>
            </CardContent>
          </Card>

          {/* Recommendations */}
          <Card className="shadow-md hover:shadow-lg transition-shadow">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 sm:text-lg">
                <AlertCircle className="w-4 h-4 sm:w-5 sm:h-5  text-orange-700 text-base" />
                Recommendations
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {currentReport.recommendations.split('\n').map((line, idx) => {
                  if (line.startsWith('##')) {
                    return <h2 key={idx} className="text-xl font-bold text-gray-800 mt-4 mb-2">{line.replace(/^##\s*/, '')}</h2>;
                  }
                  if (line.startsWith('###')) {
                    const priorityClass = line.includes('⛔') ? 'bg-red-100 border-red-300 text-red-800' :
                                         line.includes('🔴') ? 'bg-red-50 border-red-200 text-red-700' :
                                         line.includes('⚠️') ? 'bg-yellow-50 border-yellow-200 text-yellow-700' :
                                         line.includes('✅') ? 'bg-green-50 border-green-200 text-green-700' :
                                         line.includes('🏆') ? 'bg-blue-50 border-blue-200 text-blue-700' :
                                         line.includes('⏰') ? 'bg-orange-50 border-orange-200 text-orange-700' :
                                         line.includes('🏢') ? 'bg-purple-50 border-purple-200 text-purple-700' :
                                         line.includes('📅') ? 'bg-indigo-50 border-indigo-200 text-indigo-700' :
                                         'bg-gray-50 border-gray-200 text-gray-700';
                    return <div key={idx} className={`text-base font-semibold mt-3 mb-2 p-3 rounded-lg border-l-4 ${priorityClass}`}>
                      {line.replace(/^###\s*/, '')}
                    </div>;
                  }
                  if (line.trim().match(/^\d+\.\s+\*\*/)) {
                    const parts = line.split('**');
                    return <div key={idx} className="flex gap-2 my-2">
                      <span className="text-blue-600 font-bold shrink-0">{parts[0]}</span>
                      <p className="text-sm">
                        <strong className="font-semibold text-gray-800">{parts[1]}</strong>
                        {parts[2] && <span className="text-gray-600">{parts[2]}</span>}
                      </p>
                    </div>;
                  }
                  if (line.trim().startsWith('**') && line.includes(':**')) {
                    const parts = line.split('**');
                    return <p key={idx} className="text-sm font-semibold text-gray-700 mt-2 mb-1">
                      {parts.map((part, i) => i % 2 === 1 ? <strong key={i} className="text-gray-800">{part}</strong> : part)}
                    </p>;
                  }
                  if (line.trim().startsWith('-')) {
                    return <div key={idx} className="flex gap-2 ml-4 my-1">
                      <span className="text-blue-500 shrink-0">•</span>
                      <p className="text-sm text-gray-600">{line.replace(/^-\s*/, '')}</p>
                    </div>;
                  }
                  if (line.trim() === '') return <div key={idx} className="h-1" />;
                  return <p key={idx} className="text-sm text-gray-600 leading-relaxed">{line}</p>;
                })}
              </div>
            </CardContent>
          </Card>
</div>

                <div className='grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-5'>
          {/* Department Stats */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base sm:text-lg">Department Performance</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 sm:space-y-4">
                {Object.entries(currentReport.report.department_stats)
                  .sort((a, b) => b[1].attendance_rate - a[1].attendance_rate)
                  .map(([dept, stats]) => (
                    <div key={dept} className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-3 border rounded-lg gap-2 sm:gap-0">
                      <div className="flex-1 w-full sm:w-auto">
                        <div className="font-medium text-sm sm:text-base">{dept}</div>
                        <div className="text-xs sm:text-sm text-muted-foreground">
                          {stats.attended} / {stats.total} attended
                        </div>
                      </div>
                      <div className="w-full sm:w-auto sm:text-right flex sm:flex-col justify-between sm:justify-end items-center sm:items-end gap-2 sm:gap-0">
                        <div className="font-bold text-base sm:text-lg">{stats.attendance_rate.toFixed(1)}%</div>
                        <div className="text-xs text-muted-foreground">
                          {stats.avg_lateness.toFixed(1)} min late
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            </CardContent>
          </Card>

          {/* Day of Week Analysis */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base sm:text-lg">Day of Week Patterns</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 gap-3">
                {Object.entries(currentReport.report.day_analysis)
                  .filter(([day]) => !['Saturday', 'Sunday'].includes(day))
                  .map(([day, stats]) => (
                    <div key={day} className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-3 border rounded-lg gap-2 sm:gap-0">
                      <div className="flex-1 w-full sm:w-auto">
                        <div className="font-medium text-sm sm:text-base">{day}</div>
                        <div className="text-xs sm:text-sm text-muted-foreground">
                          {stats.attended} / {stats.total} attended
                        </div>
                      </div>
                      <div className="w-full sm:w-auto sm:text-right">
                        <div className="font-bold text-base sm:text-lg">{stats.attendance_rate.toFixed(1)}%</div>
                      </div>
                    </div>
                  ))}
              </div>
            </CardContent>
          </Card>
</div>
          
        </>
      )}

      {/* Empty State */}
      {!currentReport && !loading && !processing && dataInitialized && (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-8 sm:py-12 px-4">
            <BarChart3 className="w-12 h-12 sm:w-16 sm:h-16 text-muted-foreground mb-3 sm:mb-4" />
            <p className="text-base sm:text-lg font-medium mb-2">No Report Available</p>
            <p className="text-xs sm:text-sm text-muted-foreground mb-2 text-center">
              Reports auto-generate when you select a month and year<br />
              <span className="text-xs">(Logic-based processing - no AI required)</span>
            </p>
            <p className="text-xs text-muted-foreground text-center mt-2">
              Try selecting a different month or year above
            </p>
          </CardContent>
        </Card>
      )}

      {/* Loading State */}
      {(loading || processing) && !currentReport && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-8 sm:py-12 px-4">
            <Loader2 className="w-10 h-10 sm:w-12 sm:h-12 text-blue-600 animate-spin mb-3 sm:mb-4" />
            <p className="text-xs sm:text-sm text-muted-foreground">Please wait</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
