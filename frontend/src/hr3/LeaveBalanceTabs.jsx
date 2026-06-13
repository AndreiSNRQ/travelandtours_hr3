import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  PencilIcon, 
  Users, 
  Calendar, 
  Download, 
  Search, 
  TrendingDown, 
  CheckCircle,
  AlertTriangle, 
  CheckCircle2
} from "lucide-react";
import toast from "react-hot-toast";
import axios from "axios";
import { hr3 } from "@/api/hr3";
import React, { useState, useMemo } from "react";

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, } from "@/components/ui/table";


export default function LeaveBalanceTabs({ leaveTypes = [], leaveBalances = [], employees = [], filterName, setFilterName, handleOpenEditBalance }) {
  const [isExporting, setIsExporting] = useState(false);

  // Calculate statistics
  const statistics = useMemo(() => {
    const totalEmployees = employees.length;
    const totalLeaveTypes = leaveTypes.length;
    
    let totalAllocated = 0;
    let totalUsed = 0;
    let employeesWithLowBalance = 0;
    
    employees.forEach(emp => {
      leaveTypes.forEach(type => {
        const balanceForType = leaveBalances.find(
          bal => bal.employee_code === emp.employee_code && bal.leave_request_id === type.leave_id
        );
        const used = balanceForType ? balanceForType.used : 0;
        const remaining = type.annual_allocation - used;
        
        totalAllocated += type.annual_allocation;
        totalUsed += used;
        
        // Consider low balance if remaining is less than 20% of allocation
        if (remaining < type.annual_allocation * 0.2) {
          employeesWithLowBalance++;
        }
      });
    });
    
    const utilizationRate = totalAllocated > 0 ? (totalUsed / totalAllocated) * 100 : 0;
    
    return {
      totalEmployees,
      totalLeaveTypes,
      totalUsed,
      utilizationRate: utilizationRate.toFixed(1),
      employeesWithLowBalance
    };
  }, [employees, leaveTypes, leaveBalances]);

  // Filtered employees
  const filteredEmployees = useMemo(() => {
    return employees.filter(emp => 
      !filterName || emp.name.toLowerCase().includes(filterName.toLowerCase())
    );
  }, [employees, filterName]);

  // Export to CSV
  const handleExport = () => {
    setIsExporting(true);
    try {
      let csv = 'Employee Name';
      leaveTypes.forEach(type => {
        csv += `,${type.leave_name} Total,${type.leave_name} Used,${type.leave_name} Remaining`;
      });
      csv += '\n';
      
      filteredEmployees.forEach(emp => {
        csv += emp.name;
        leaveTypes.forEach(type => {
          const balanceForType = leaveBalances.find(
            bal => bal.employee_code === emp.employee_code && bal.leave_type === type.leave_name
          );
          const used = balanceForType ? balanceForType.used : 0;
          const remaining = type.annual_allocation - used;
          csv += `,${type.annual_allocation},${used},${remaining}`;
        });
        csv += '\n';
      });
      
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `leave-balances-${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
      
      toast.success('Leave balances exported successfully');
    } catch (error) {
      toast.error('Failed to export leave balances');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="shadow-md hover:shadow-lg transition-all">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <div className="flex gap-2">
                  <Users className="w-5 h-5 text-blue-600" />
                  <p className="text-sm text-muted-foreground">Total Employees</p>
                </div>
                <p className="text-3xl font-bold">{statistics.totalEmployees}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-md hover:shadow-lg transition-all">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <div className="flex gap-2">
                  <Calendar className="w-5 h-5 text-purple-600" />
                  <p className="text-sm text-muted-foreground">Leave Types</p>
                </div>
                <p className="text-3xl font-bold">{statistics.totalLeaveTypes}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-md hover:shadow-lg transition-all">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <div className="flex gap-2">
                  <CheckCircle2 className="w-5 h-5 text-green-600" />
                  <p className="text-sm text-muted-foreground">Utilization Rate</p>
                </div>
                <p className="text-3xl font-bold">{statistics.utilizationRate}%</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-md hover:shadow-lg transition-all">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <div className="flex gap-2">
                  <AlertTriangle className="w-5 h-5 text-orange-600" />
                  <p className="text-sm text-muted-foreground">Low Balance Alerts</p>
                </div>
                <p className="text-3xl font-bold">{statistics.employeesWithLowBalance}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Table Card */}
      <Card className="shadow-md">
        <CardHeader>
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-blue-600" />
              <CardTitle>Employee Leave Balances</CardTitle>
              <Badge variant="secondary">Employees has approved requests:{filteredEmployees.length}</Badge>
            </div>
            <div className="relative w-full sm:w-75">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                type="text"
                placeholder="Search employee name..."
                className="pl-10"
                value={filterName}
                onChange={(e) => setFilterName(e.target.value)}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-auto max-h-150">
                    <Table>
                        <TableHeader className="sticky top-0 z-10">
                            <TableRow>
                                <TableHead className="font-semibold">Employee</TableHead>
                                {Array.isArray(leaveTypes) && leaveTypes.length > 0 && leaveTypes.map((type, idx) => (
                                    <TableHead key={type.leave_id || idx} className="text-center font-semibold" colSpan={3}>
                                      <Badge variant="outline" className="font-medium">{type.leave_name}</Badge>
                                    </TableHead>
                                ))}
                            </TableRow>
                            <TableRow>
                                <TableHead className="border-r font-medium">Name</TableHead>
                                {Array.isArray(leaveTypes) && leaveTypes.length > 0 && leaveTypes.map((type, idx) => (
                                    <React.Fragment key={`headers-${type.leave_id || idx}`}>
                                        <TableHead className="text-center text-xs">Total</TableHead>
                                        <TableHead className="text-center text-xs">Used</TableHead>
                                        <TableHead className="text-center text-xs border-r">Remaining</TableHead>
                                    </React.Fragment>
                                ))}                          
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {Array.isArray(leaveTypes) && leaveTypes.length > 0 && filteredEmployees.map((emp) => {
                                return (
                                    <TableRow key={emp.employee_code}>
                                        <TableCell className="border-r font-medium">{emp.name}</TableCell>
                                        {leaveTypes.map((type, idx) => {
                            const balanceForType = leaveBalances.find(bal => bal.employee_code === emp.employee_code && bal.leave_type === type.leave_name);
                            const used = balanceForType ? balanceForType.used : 0;
                            const remaining = type.annual_allocation - used;
                            const isLowBalance = remaining < type.annual_allocation * 0.2;
                            const utilizationPercent = type.annual_allocation > 0 ? (used / type.annual_allocation) * 100 : 0;
                                            
                                            return (
                                                <React.Fragment key={type.leave_id || idx}>
                                                    <TableCell className="text-center">
                                                      <Badge variant="secondary" className="text-xs">{type.annual_allocation}</Badge>
                                                    </TableCell>
                                                    <TableCell className="text-center">
                                                      <Badge 
                                                        variant="outline" 
                                                        className={`text-xs ${
                                                          utilizationPercent > 80 ? 'bg-red-50 text-red-700 border-red-200' :
                                                          utilizationPercent > 50 ? 'bg-orange-50 text-orange-700 border-orange-200' :
                                                          'bg-green-50 text-green-700 border-green-200'
                                                        }`}
                                                      >
                                                        {used}
                                                      </Badge>
                                                    </TableCell>
                                                    <TableCell className={`text-center border-r ${isLowBalance ? 'bg-orange-50' : ''}`}>
                                                      <div className="flex items-center justify-center gap-1">
                                                        {isLowBalance && <AlertTriangle className="w-3 h-3 text-orange-600" />}
                                                        <Badge 
                                                          variant={isLowBalance ? 'destructive' : 'default'}
                                                          className="text-xs"
                                                        >
                                                          {remaining}
                                                        </Badge>
                                                      </div>
                                                    </TableCell>
                                                </React.Fragment>
                                            );
                                        })}
                                    </TableRow>
                                );
                            })}
                        </TableBody>
                    </Table>
                    
                    {/* Empty State */}
                    {filteredEmployees.length === 0 && (
                      <div className="flex flex-col items-center justify-center py-12 text-center">
                        <Users className="w-12 h-12 text-gray-300 mb-3" />
                        <p className="text-lg font-medium text-gray-600">No employees found</p>
                        <p className="text-sm text-gray-400 mt-1">
                          {filterName ? 'Try adjusting your search' : 'No employee data available'}
                        </p>
                      </div>
                    )}
                </div>
            </CardContent>
        </Card>
    </div>
  );
}