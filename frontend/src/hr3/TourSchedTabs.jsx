import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'react-hot-toast';
import axios from 'axios';
import { hr3 } from '@/api/hr3';
import { HR4 } from '@/api/HR4';
import AddRoll from '../components/hr3/AddRoll';
import { 
  BrushCleaningIcon, 
  ShuffleIcon, 
  TrashIcon, 
  Users, 
  MapPin, 
  Calendar,
  Truck,
  Clock,
  XIcon
} from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

export default function TourSchedTabs({ availableEmployees, assignedEmployees, draggedEmployee, setDraggedEmployee, tourShifts, assignedEmployeesState, setAssignedEmployees }) {
  const [shifts, setShifts] = useState([]);
  const [showAddRoll, setShowAddRoll] = useState(false);
  const [selectedShift, setSelectedShift] = useState(null);
  const hasInitializedRef = useRef(false);
  const fetchTimeoutRef = useRef(null);
  const abortControllerRef = useRef(null);
  const isFetchingRef = useRef(false);

  // Centralized function to fetch assignments with debouncing and abort control
  const fetchAssignments = async () => {
    // Clear any pending fetch timeout
    if (fetchTimeoutRef.current) {
      clearTimeout(fetchTimeoutRef.current);
      fetchTimeoutRef.current = null;
    }

    // If already fetching, skip this call
    if (isFetchingRef.current) {
      console.log('Fetch already in progress, skipping...');
      return;
    }

    // Abort any ongoing request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    try {
      isFetchingRef.current = true;
      abortControllerRef.current = new AbortController();
      
      const response = await axios.get(hr3.backend.api.schedule_employee, {
        signal: abortControllerRef.current.signal
      });
      
      const assignments = {};
      const assignmentArray = Array.isArray(response.data.data) ? response.data.data : response.data;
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
      if (error.name !== 'CanceledError') {
        console.error('Error fetching assignments:', error);
      }
    } finally {
      isFetchingRef.current = false;
      abortControllerRef.current = null;
    }
  };

  // Debounced version for user actions (300ms delay)
  const debouncedFetchAssignments = () => {
    if (fetchTimeoutRef.current) {
      clearTimeout(fetchTimeoutRef.current);
    }
    fetchTimeoutRef.current = setTimeout(() => {
      fetchAssignments();
    }, 300);
  };

  // Function to determine tour status
  const getTourStatus = (startDate, endDate) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const start = new Date(startDate);
    start.setHours(0, 0, 0, 0);
    const end = new Date(endDate);
    end.setHours(0, 0, 0, 0);

    if (today > end) {
      return { label: 'Finished', variant: 'secondary', className: 'bg-gray-500 text-white hover:bg-gray-600' };
    } else if (today >= start && today <= end) {
      return { label: 'Active', variant: 'default', className: 'bg-green-500 text-white hover:bg-green-600' };
    } else {
      return { label: 'Upcoming', variant: 'outline', className: 'bg-blue-500 text-white hover:bg-blue-600' };
    }
  };

  // Auto-clear finished tour assignments and fetch assignments on page load
  useEffect(() => {
    // Only run this effect once on mount
    if (hasInitializedRef.current) return;
    hasInitializedRef.current = true;

    const clearFinishedTours = async () => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      let hasCleared = false;
      
      for (const shift of tourShifts) {
        const endDate = new Date(shift.date_end);
        endDate.setHours(0, 0, 0, 0);
        
        // Check if tour is finished and has assigned employees
        if (today > endDate && assignedEmployees[shift.shift_id]) {
          try {
            await axios.delete(`${hr3.backend.api.schedule_employee}/shift/${shift.shift_id}`);
            console.log(`Auto-cleared finished tour: ${shift.name}`);
            hasCleared = true;
          } catch (error) {
            console.error(`Error clearing tour ${shift.name}:`, error);
          }
        }
      }
      
      // Refresh assignments only once after clearing or on initial load
      await fetchAssignments();
    };

    if (tourShifts.length > 0) {
      clearFinishedTours();
    }

    // Cleanup function to abort any ongoing requests when component unmounts
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      if (fetchTimeoutRef.current) {
        clearTimeout(fetchTimeoutRef.current);
      }
    };
  }, []);

  // Calculate statistics
  const statistics = useMemo(() => {
    const totalTourShifts = tourShifts.length;
    const totalAssignedDrivers = new Set();
    let totalScheduledDays = 0;
    
    tourShifts.forEach(shift => {
      const shiftAssignments = assignedEmployees[shift.shift_id] || {};
      Object.values(shiftAssignments).forEach(empList => {
        empList.forEach(code => totalAssignedDrivers.add(code));
        totalScheduledDays += empList.length;
      });
    });
    
    const availableDriversCount = availableEmployees.filter(emp => emp.job_title_ref === "Driver").length;
    
    return {
      totalTourShifts,
      totalAssignedDrivers: totalAssignedDrivers.size,
      totalScheduledDays,
      availableDriversCount
    };
  }, [tourShifts, assignedEmployees, availableEmployees]);

  const handleDragStart = (event, employee) => {
    if (!event || !event.dataTransfer) return;
    setDraggedEmployee(employee);
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', employee.employee_code);
  };

  const handleDrop = async (shift_id, day) => {
    if (!draggedEmployee) return;

    // Check if employee is already assigned to any tour shift
    const alreadyAssignedShiftId = Object.entries(assignedEmployees)
      .filter(([sid]) => Number(sid) > 4)
      .find(([, shiftDays]) =>
        Object.values(shiftDays).some(empList => empList.includes(draggedEmployee.employee_code))
      );
    if (alreadyAssignedShiftId) {
      const assignedShift = tourShifts.find(s => String(s.shift_id) === alreadyAssignedShiftId[0]);
      toast.error(`${draggedEmployee.first_name + " " + draggedEmployee.last_name} is already assigned to ${assignedShift?.name || 'another tour shift'}`);
      return;
    }

    await axios.post(hr3.backend.api.schedule_employee, {
      shift_id: shift_id,
      employee_code: draggedEmployee.employee_code,
      day: day
    });
    toast.success(`${draggedEmployee.first_name + " " + draggedEmployee.last_name} assigned successfully`);
    
    setDraggedEmployee(null);

    // Refresh assignments with debouncing
    debouncedFetchAssignments();
  };

  const handleDropAllDays = async (shiftId) => {
    if (!draggedEmployee) return;
    const shift = tourShifts.find(s => s.shift_id === shiftId);
    if (!shift) return;
    const startDate = new Date(shift.date_start);
    const endDate = new Date(shift.date_end);
    const days = [];
    for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
      days.push(d.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase());
    }

    const success = await handleAssignToTourShift(shiftId, draggedEmployee, days);
    setDraggedEmployee(null);
    if (!success) return;
    
    // Refresh assignments with debouncing
    debouncedFetchAssignments();
  };

  const handleAssignToTourShift = async (shiftId, employee, days) => {
    const alreadyAssignedShiftId = Object.entries(assignedEmployees)
      .filter(([sid]) => Number(sid) > 4)
      .find(([, shiftDays]) =>
        Object.values(shiftDays).some(empList => empList.includes(employee.employee_code))
      );
    if (alreadyAssignedShiftId) {
      const assignedShift = tourShifts.find(s => String(s.shift_id) === alreadyAssignedShiftId[0]);
      toast.error(`${employee.first_name + " " + employee.last_name} is already assigned to ${assignedShift?.name || 'another tour shift'}`);
      return false;
    }
    for (const day of days) {
      await axios.post(hr3.backend.api.schedule_employee, {
        shift_id: shiftId,
        employee_code: employee.employee_code,
        day: day
      });
    }
    return true;
  };

  return (
    <div className="space-y-6">
    {/* Available Employees */}
      <Card className="shadow-md">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Truck className="w-5 h-5 text-green-600" />
            <CardTitle>Available Drivers</CardTitle>
            <Badge variant="secondary">{statistics.availableDriversCount} Drivers</Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {availableEmployees.filter(emp => ['Driver'].includes(emp.job_title_ref)).map(emp => {
              const isAssigned = Object.values(assignedEmployees).some(shiftDays =>
                Object.values(shiftDays).some(empList => empList.includes(emp.employee_code))
              );
              return (
                <div
                  key={emp.employee_code}
                  draggable
                  onDragStart={(event) => handleDragStart(event, emp)}
                  className={`cursor-move text-sm p-2 rounded transition-all ${
                    isAssigned 
                      ? 'border-2 border-purple-500 hover:border-purple-600' 
                      : 'border-2 border-gray-300 hover:border-gray-600'
                  }`}
                >
                  <div className="flex items-center gap-1">
                    <span className="font-medium">{emp.first_name} {emp.last_name}</span>
                    <Badge variant="outline" className="text-xs">{emp.job_title_ref}</Badge>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Tour Shifts */}
      <div className="overflow-x-auto">
        <form className="flex flex-col gap-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 w-full">
            {tourShifts.map(shift => {
              const startDate = new Date(shift.date_start);
              const endDate = new Date(shift.date_end);
              const days = [];
              for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
                days.push(d.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase());
              }
              const daysRange = days.map(day => day.charAt(0).toUpperCase() + day.slice(1, 3)).join(' - ');
              const handleAssignToTourShift = async (shiftId, employee, days) => {
                const alreadyAssignedShiftId = Object.entries(assignedEmployees)
                  .filter(([sid]) => Number(sid) > 4)
                  .find(([, shiftDays]) =>
                    Object.values(shiftDays).some(empList => empList.includes(employee.employee_code))
                  );
                if (alreadyAssignedShiftId) {
                  const assignedShift = tourShifts.find(s => String(s.shift_id) === alreadyAssignedShiftId[0]);
                  toast.error(`${employee.first_name + " " + employee.last_name} is already assigned to ${assignedShift?.name || 'another tour shift'}`);
                  return false;
                }
                for (const day of days) {
                  await axios.post(hr3.backend.api.schedule_employee, {
                    shift_id: shiftId,
                    employee_code: employee.employee_code,
                    day: day
                  });
                }
                return true;
              };
              const tourStatus = getTourStatus(shift.date_start, shift.date_end);
              return (
                <Card key={shift.shift_id} className="shadow-md hover:shadow-lg transition-all">
                  <CardHeader>
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                      <div>
                        <CardTitle className="flex items-center gap-2">
                          <MapPin className="w-5 h-5 capitalize text-green-600" />
                          {shift.name}
                          <Badge className={tourStatus.className}>
                            {tourStatus.label}
                          </Badge>
                        </CardTitle>
                        <div className="flex items-center gap-2 mt-2 flex-wrap">
                          <Badge variant="outline" className="gap-1">
                            <Clock className="w-3 h-3" />
                            {shift.time_start} - {shift.time_end}
                          </Badge>
                          <Badge variant="secondary" className="gap-1">
                            <Calendar className="w-3 h-3" />
                            {daysRange}
                          </Badge>
                          <Badge variant="outline" className="gap-1">
                            <Calendar className="w-3 h-3" />
                            {new Date(shift.date_start).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} - {new Date(shift.date_end).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                          </Badge>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2 justify-end">
                        <Button 
                          type="button" 
                          size="sm"
                          className="gap-1" 
                          onClick={() => { setSelectedShift(shift); setShowAddRoll(true); }}
                        >
                          <ShuffleIcon className="w-4 h-4" />
                          Random
                        </Button>
                        {showAddRoll && selectedShift && (
                          <AddRoll shift={selectedShift} onClose={() => setShowAddRoll(false)} onAssigned={async () => {
                            debouncedFetchAssignments();
                            const response = await axios.get(hr3.backend.api.shift);
                            const data = Array.isArray(response.data) ? response.data : (response.data?.data || []);
                            setShifts(data);
                          }} />
                        )}
                        <Button 
                          type="button" 
                          size="sm"
                          variant="outline"
                          className="gap-1"
                          onClick={async () => {
                            await axios.delete(hr3.backend.api.schedule_employee + `/shift/${shift.shift_id}`);
                            debouncedFetchAssignments();
                            toast.success("Clear employee successfully");
                          }}
                        >
                          <BrushCleaningIcon className="w-4 h-4" />
                          Clear
                        </Button>
                        <Button 
                          type="button" 
                          size="sm"
                          variant="destructive"
                          className="gap-1"
                          onClick={async (e) => {
                            e.preventDefault();
                            await axios.delete(hr3.backend.api.shift + `/${shift.shift_id}`);
                            const response = await axios.get(hr3.backend.api.shift);
                            const data = Array.isArray(response.data) ? response.data : (response.data?.data || []);
                            setShifts(data);
                            toast.success(` ${shift.name} Shift successfully updated!`);
                          }}
                        >
                          <TrashIcon className="w-4 h-4" />
                          Delete
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-4">
                    <div className="p-3 rounded-lg border border-green-200">
                      <div className="flex items-center gap-2 mb-3">
                        <Truck className="w-4 h-4 text-green-600" />
                        <span className="font-semibold text-sm text-green-700">Assigned Drivers</span>
                      </div>
                      <div
                        onDragOver={e => e.preventDefault()}
                        onDrop={() => handleDropAllDays(shift.shift_id)}
                        className="space-y-2 min-h-25"
                      >
                        {(() => {
                          const uniqueEmployeeIds = new Set();
                          days.forEach(day => {
                            (assignedEmployees[shift.shift_id]?.[day] || []).forEach(employee_code => {
                              uniqueEmployeeIds.add(employee_code);
                            });
                          });
                          
                          if (uniqueEmployeeIds.size === 0) {
                            return (
                              <div className="flex flex-col items-center justify-center py-6 text-center text-gray-400">
                                <Truck className="w-8 h-8 mb-2" />
                                <p className="text-sm">Drag drivers here to assign</p>
                              </div>
                            );
                          }
                          
                          return Array.from(uniqueEmployeeIds).map(employee_code => {
                            const emp = availableEmployees.find(e => e.employee_code === employee_code && e.job_title_ref === 'Driver');
                            return emp ? (
                              <div 
                                key={emp.employee_code}
                                draggable
                                onDragStart={(event) => handleDragStart(event, emp)}
                                className="group cursor-move p-2 border-2 border-gray-200 rounded bg-linear-to-r from-green-50 to-transparent hover:border-green-500 hover:shadow-md transition-all"
                              >
                                <div className="flex items-center gap-2">
                                  <Truck className="w-4 h-4 text-green-600" />
                                  <span className="font-medium text-sm">
                                    {emp.first_name} {emp.last_name}
                                  </span>
                                  <Badge variant="secondary" className="text-xs ml-auto">
                                    {emp.job_title_ref}
                                  </Badge>
                                </div>
                              </div>
                            ) : null;
                          });
                        })()}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </form>
      </div>
    </div>
  );
}