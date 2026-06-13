import React, { useState, useEffect, useMemo } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { 
  Users, 
  Search, 
  RefreshCw, 
  UserCheck, 
  UserX, 
  Building2,
  Briefcase,
  Filter,
  Download,
  Clock
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { hr3 } from "@/api/hr3";
import { HR4 } from "@/api/HR4";
import axios from "axios";
import { toast } from "react-hot-toast";

export default function Employees() {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);
  
  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [departmentFilter, setDepartmentFilter] = useState("all");

  const fetchEmployees = async () => {
    setLoading(true);
    toast.loading('Loading employees...', { id: 'employees' });
    
    try {
      const response = await axios.get(HR4.backend.api.employees);
      const data = Array.isArray(response.data.data) ? response.data.data : [];
      setEmployees(data);
      setLastUpdated(new Date());
      
      toast.dismiss('employees');
      toast.success(`Loaded ${data.length} employees`, { duration: 2000 });
    } catch (error) {
      console.error('Error fetching employees:', error);
      toast.dismiss('employees');
      toast.error('Failed to load employees');
      setEmployees([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, []);

  // Get unique departments
  const departments = useMemo(() => {
    const depts = [...new Set(employees.map(emp => emp.department_name).filter(Boolean))];
    return depts.sort();
  }, [employees]);

  // Filter employees
  const filteredEmployees = useMemo(() => {
    return employees.filter(emp => {
      // Search filter
      const searchLower = searchQuery.toLowerCase();
      const matchesSearch = !searchQuery || 
        emp.full_name?.toLowerCase().includes(searchLower) ||
        emp.employee_code?.toLowerCase().includes(searchLower) ||
        emp.email?.toLowerCase().includes(searchLower) ||
        emp.phone?.toLowerCase().includes(searchLower) ||
        emp.department_name?.toLowerCase().includes(searchLower) ||
        emp.job_title_ref?.toLowerCase().includes(searchLower);

      // Status filter
      const matchesStatus = statusFilter === "all" || 
        emp.status?.toLowerCase() === statusFilter.toLowerCase();

      // Department filter
      const matchesDepartment = departmentFilter === "all" || 
        emp.department_name === departmentFilter;

      return matchesSearch && matchesStatus && matchesDepartment;
    });
  }, [employees, searchQuery, statusFilter, departmentFilter]);

  // Statistics
  const stats = useMemo(() => {
    const active = employees.filter(e => e.status?.toLowerCase() === 'active').length;
    const inactive = employees.filter(e => e.status?.toLowerCase() === 'inactive').length;
    const uniqueDepts = [...new Set(employees.map(e => e.department_name).filter(Boolean))].length;
    
    return {
      total: employees.length,
      active,
      inactive,
      departments: uniqueDepts
    };
  }, [employees]);

  const getStatusBadge = (status) => {
    const statusLower = status?.toLowerCase();
    if (statusLower === 'active') {
      return <Badge className="bg-green-500 hover:bg-green-600">Active</Badge>;
    } else if (statusLower === 'inactive') {
      return <Badge variant="destructive">Inactive</Badge>;
    }
    return <Badge variant="outline">{status || 'Unknown'}</Badge>;
  };

  return (
    <div className="space-y-6 p-4 -mt-10">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div>
            <h1 className="text-3xl font-bold">Employees</h1>
            <p className="text-sm text-muted-foreground">
              Manage your workforce directory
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
            onClick={fetchEmployees}
            disabled={loading}
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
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
                <p className="text-3xl font-bold">{stats.total}</p>
              </div>

            </div>
          </CardContent>
        </Card>

        <Card className="shadow-md hover:shadow-lg transition-all hover:scale-[1.02]">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <UserCheck className="w-5 h-5 text-green-600" />
                  <p className="text-sm font-medium text-muted-foreground">Active</p>
                </div>
                <p className="text-3xl font-bold">{stats.active}</p>
              </div>

            </div>
          </CardContent>
        </Card>

        <Card className="shadow-md hover:shadow-lg transition-all hover:scale-[1.02]">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <UserX className="w-5 h-5 text-red-600" />
                  <p className="text-sm font-medium text-muted-foreground">Inactive</p>
                </div>
                <p className="text-3xl font-bold">{stats.inactive}</p>
              </div>

            </div>
          </CardContent>
        </Card>

        <Card className="shadow-md hover:shadow-lg transition-all hover:scale-[1.02]">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <Building2 className="w-5 h-5 text-purple-600" />
                  <p className="text-sm font-medium text-muted-foreground">Departments</p>
                </div>
                <p className="text-3xl font-bold">{stats.departments}</p>
              </div>

            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Search */}
      <Card className="shadow-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="w-5 h-5" />
            Search & Filter
          </CardTitle>
        </CardHeader>
        <CardContent className="">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Search employees..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>

            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>

            <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Filter by department" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Departments</SelectItem>
                {departments.map(dept => (
                  <SelectItem key={dept} value={dept}>{dept}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {(searchQuery || statusFilter !== "all" || departmentFilter !== "all") && (
            <div className="mt-4 flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                Showing {filteredEmployees.length} of {employees.length} employees
              </p>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearchQuery("");
                  setStatusFilter("all");
                  setDepartmentFilter("all");
                }}
              >
                Clear Filters
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Employees Table */}
      <Card className="shadow-md">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Users className="w-5 h-5" />
              Employee Directory
            </CardTitle>
            <Badge variant="outline">
              {filteredEmployees.length} {filteredEmployees.length === 1 ? 'employee' : 'employees'}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="px-6">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <RefreshCw className="w-8 h-8 animate-spin text-blue-600" />
            </div>
          ) : filteredEmployees.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12">
              <Users className="w-12 h-12 text-muted-foreground mb-4" />
              <p className="text-lg font-medium text-muted-foreground">No employees found</p>
              <p className="text-sm text-muted-foreground">Try adjusting your filters</p>
            </div>
          ) : (
            <div className="overflow-auto rounded-lg border max-h-150">
              <Table className="min-w-full">
                <TableHeader>
                  <TableRow>
                    <TableHead className="font-semibold">ID</TableHead>
                    <TableHead className="font-semibold">Name</TableHead>
                    <TableHead className="font-semibold">Email</TableHead>
                    <TableHead className="font-semibold">Phone</TableHead>
                    <TableHead className="font-semibold">Department</TableHead>
                    <TableHead className="font-semibold">Position</TableHead>
                    <TableHead className="font-semibold">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredEmployees.map((employee) => (
                    <TableRow key={employee.id}>
                      <TableCell className="font-mono text-sm">{employee.employee_code}</TableCell>
                      <TableCell className="font-semibold">{employee.full_name}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{employee.email || '-'}</TableCell>
                      <TableCell className="text-sm">{employee.phone || '-'}</TableCell>
                      <TableCell>
                        {employee.department_name ? (
                          <Badge variant="outline" className="gap-1">
                            <Building2 className="w-3 h-3" />
                            {employee.department_name}
                          </Badge>
                        ) : '-'}
                      </TableCell>
                      <TableCell>
                        {employee.job_title_ref ? (
                          <Badge variant="secondary" className="gap-1">
                            <Briefcase className="w-3 h-3" />
                            {employee.job_title_ref}
                          </Badge>
                        ) : '-'}
                      </TableCell>
                      <TableCell>{getStatusBadge(employee.status)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}