import React, { useState, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { 
  ShuffleIcon, 
  BrushCleaningIcon, 
  XIcon, 
  Users, 
  Calendar, 
  Building2, 
  Clock,
  UserCheck
} from 'lucide-react';
import AddRollOffice from '@/components/hr3/AddRollOffice';
import axios from 'axios';
import { hr3 } from '@/api/hr3';
import { HR4 } from '@/api/HR4';
import { toast } from 'react-hot-toast';

export default function OfficeSchedTabs({ availableEmployees, assignedEmployees, setAssignedEmployees, officeShifts, setSelectedShift, selectedShift, showAddRollOffice, setShowAddRollOffice, setShifts }) {

    const [draggedEmployee, setDraggedEmployee] = useState(null);

    // Calculate statistics
    const statistics = useMemo(() => {
      const totalOfficeShifts = officeShifts.length;
      const totalAssignedEmployees = new Set();
      let totalScheduledDays = 0;
      
      officeShifts.forEach(shift => {
        const shiftAssignments = assignedEmployees[shift.shift_id] || {};
        Object.values(shiftAssignments).forEach(empList => {
          empList.forEach(code => totalAssignedEmployees.add(code));
          totalScheduledDays += empList.length;
        });
      });
      
      const availableCount = availableEmployees.length;
      
      return {
        totalOfficeShifts,
        totalAssignedEmployees: totalAssignedEmployees.size,
        totalScheduledDays,
        availableCount
      };
    }, [officeShifts, assignedEmployees, availableEmployees]);

    const handleDragStart = (employees, event) => {
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', employees.employee_code);
    setDraggedEmployee(employees);
  };

  const handleDrop = async (shiftId, day) => {
    if (!draggedEmployee) return;
    // Validation for office shifts
    const restrictedShiftIds = [1,2,3];
    if (restrictedShiftIds.includes(Number(shiftId))) {
      // Get all assignments for [1,2,3] except current shift
      const assignedToRestricted = new Set();
      Object.entries(assignedEmployees).forEach(([sid, shiftDays]) => {
        if (restrictedShiftIds.includes(Number(sid)) && Number(sid) !== Number(shiftId)) {
          Object.values(shiftDays).forEach(empList => {
            empList.forEach(ecode => assignedToRestricted.add(ecode));
          });
        }
      });
      if (assignedToRestricted.has(draggedEmployee.employee_code)) {
        toast.error(`${draggedEmployee.first_name+" "+draggedEmployee.last_name} is already assigned to another office shift`);
        setDraggedEmployee(null);
        return;
      }
    }
    // For shiftId=4, allow all employees
    // Save assignment to backend
    await axios.post(hr3.backend.api.schedule_employee, {
      shift_id: shiftId,
      employee_code: draggedEmployee.employee_code,
      day: day
    });
    toast.success(`${draggedEmployee.first_name} assigned successfully`);
    setDraggedEmployee(null);
    // Refresh assignments
    const response = await axios.get(hr3.backend.api.schedule_employee);
    const assignments = {};
    const assignmentArray = Array.isArray(response.data) ? response.data : response.data.data;
    if (Array.isArray(assignmentArray)) {
      assignmentArray.forEach(item => {
        if (!assignments[item.shift_id]) assignments[item.shift_id] = {};
        const day = item.day;
        if (!assignments[item.shift_id][day]) assignments[item.shift_id][day] = [];
        assignments[item.shift_id][day].push(item.employee_code);
      });
    }
    setAssignedEmployees(assignments);
  };

  const handleRemove = async (employeeCode, day) => {
    try {
      await axios.delete(`${hr3.backend.api.schedule_employee}/${employeeCode}/${day}`);
      toast.success("Employee schedule removed successfully");

      // Refresh assignments
      const response = await axios.get(hr3.backend.api.schedule_employee);
      const assignments = {};
      const assignmentArray = Array.isArray(response.data) ? response.data : response.data.data;
      if (Array.isArray(assignmentArray)) {
        assignmentArray.forEach(item => {
          if (!assignments[item.shift_id]) assignments[item.shift_id] = {};
          const day = item.day;
          if (!assignments[item.shift_id][day]) assignments[item.shift_id][day] = [];
          assignments[item.shift_id][day].push(item.employee_code);
        });
      }
      setAssignedEmployees(assignments);
    } catch (error) {
      toast.error("Failed to remove employee schedule");
    }
  };

  return (
    <div className="space-y-6">
    {/* Available Employees */}
      <Card className="shadow-md">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-blue-600" />
            <CardTitle>Available Employees</CardTitle>
            <Badge variant="secondary">{statistics.availableCount} Staff</Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {availableEmployees.map(emp => {
              const isAssigned = Object.values(assignedEmployees).some(shiftDays =>
                Object.values(shiftDays).some(empList => empList.includes(emp.employee_code))
              );
              return (
                <div 
                  key={emp.employee_code}
                  draggable
                  onDragStart={(event) => handleDragStart(emp, event)}
                  className={`cursor-move text-xs sm:text-sm p-2 rounded transition-all ${
                    isAssigned 
                      ? 'border-2 border-purple-500 hover:border-purple-600' 
                      : 'border-2 border-gray-300 hover:border-gray-600'
                  }`}
                >
                  <div className="flex items-center gap-1">
                    <span className="font-medium">{emp.first_name} {emp.last_name}</span>
                    <Badge variant="outline" className="text-xs">
                      {emp.department_name === 'Logistics' && emp.job_title_ref === 'driver' 
                        ? 'Driver' 
                        : emp.department_name}
                    </Badge>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Office Shifts */}
    <div className="flex flex-col gap-4 p-2">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {officeShifts.map(shift => (
            <Card key={shift.shift_id} className="shadow-md hover:shadow-lg transition-all">
              <CardHeader>
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                  <div>
                    <CardTitle className="flex capitalize items-center gap-2">
                      <Clock className="w-5 h-5 text-blue-600" />
                      {shift.name} Shift
                    </CardTitle>
                    <Badge variant="outline" className="mt-2">
                      {shift.time_start} - {shift.time_end}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button 
                      type="button" 
                      size="sm"
                      className="gap-1" 
                      onClick={() => { setSelectedShift(shift); setShowAddRollOffice(true); }}
                    >
                      <ShuffleIcon className="w-4 h-4" />
                      Random
                    </Button>
                  <Button 
                    type="button" 
                    size="sm"
                    variant="destructive"
                    className="gap-1"
                    onClick={async () => {
                      await axios.delete(hr3.backend.api.schedule_employee + `/shift/${shift.shift_id}`);
                      const response = await axios.get(hr3.backend.api.schedule_employee);
                      const assignments = {};
                      const assignmentArray = Array.isArray(response.data) ? response.data : response.data.data;
                      if (Array.isArray(assignmentArray)) {
                        assignmentArray.forEach(item => {
                          if (!assignments[item.shift_id]) assignments[item.shift_id] = {};
                          const day = item.day;
                          if (!assignments[item.shift_id][day]) assignments[item.shift_id][day] = [];
                          assignments[item.shift_id][day].push(item.employee_code);
                        });
                        toast.success("Clear employee successfully");
                      }
                      setAssignedEmployees(assignments);
                    }}
                  >
                    <BrushCleaningIcon className="w-4 h-4" />
                    Clear
                  </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Monday</TableHead>
                        <TableHead>Tuesday</TableHead>
                        <TableHead>Wednesday</TableHead>
                        <TableHead>Thursday</TableHead>
                        <TableHead>Friday</TableHead>
                        <TableHead>Saturday</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      <TableRow>
                        {['monday','tuesday','wednesday','thursday','friday','saturday','sunday'].map(day => (
                          <TableCell 
                            key={day}
                            onDragOver={e => e.preventDefault()}
                            onDrop={(event) => handleDrop(shift.shift_id, day, event)}
                            className="align-top p-2 min-h-25"
                          >
                            <div className="space-y-2">
                              {(assignedEmployees[shift.shift_id]?.[day] || []).map(employee_code => {
                                const emp = availableEmployees.find(e => e.employee_code === employee_code);
                                return emp ? (
                                  <div 
                                    key={emp.employee_code}
                                    draggable
                                    onDragStart={(event) => handleDragStart(emp, event)}
                                    className="group cursor-move p-2 border-2 border-gray-200 rounded hover:border-blue-500 hover:shadow-md transition-all"
                                  >
                                    <div className="flex justify-between items-center gap-1">
                                      <span className="text-xs font-medium">
                                        {emp.first_name} {emp.last_name}
                                      </span>
                                      <button 
                                        onClick={() => handleRemove(emp.employee_code, day)} 
                                        className="opacity-0 group-hover:opacity-100 text-red-500 hover:text-red-700 transition-opacity"
                                      >
                                        <XIcon className="w-4 h-4" />
                                      </button>
                                    </div>
                                  </div>
                                ) : null;
                              })}
                            </div>
                          </TableCell>
                        ))}
                      </TableRow>
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          ))}
      </div>
      
      {/* Modal outside of map to prevent multiple instances */}
      {showAddRollOffice && selectedShift && (
        <AddRollOffice 
          shift={selectedShift} 
          onClose={() => setShowAddRollOffice(false)} 
          onAssigned={() => {
            axios.get(hr3.backend.api.schedule_employee).then(response => {
              const assignments = {};
              const assignmentArray = Array.isArray(response.data) ? response.data : response.data.data;
              if (Array.isArray(assignmentArray)) {
                assignmentArray.forEach(item => {
                  if (!assignments[item.shift_id]) assignments[item.shift_id] = {};
                  const day = item.day;
                  if (!assignments[item.shift_id][day]) assignments[item.shift_id][day] = [];
                  assignments[item.shift_id][day].push(item.employee_code);
                });
              }
              setAssignedEmployees(assignments);
            });
            axios.get(hr3.backend.api.shift).then(response => {
              const data = response.data;
              setShifts(Array.isArray(data) ? data : (data?.data || []));
            });
          }} 
        />
      )}
    </div>
    </div>
  );
}