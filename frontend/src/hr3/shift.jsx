import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useState, useEffect, useMemo } from "react";
import axios from "axios";
import { hr3 } from "@/api/hr3";
import { HR4 } from "@/api/HR4";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { toast, Toaster} from "react-hot-toast";
import AddShift from "@/components/hr3/AddShift";
import { PencilIcon, CalendarRange, Building2, Map, BarChart3, RefreshCw, Clock } from "lucide-react";
import OfficeSchedTabs from "@/hr3/OfficeSchedTabs";
import TourSchedTabs from "@/hr3/TourSchedTabs";


export default function shift() {
  const [editingShiftId, setEditingShiftId] = useState(null);
  const [editShiftData, setEditShiftData] = useState({});
  const [selectedShift, setSelectedShift] = useState(null);
  const [shifts, setShifts] = useState([]);
  const [availableEmployees, setAvailableEmployees] = useState([]);
  const [assignedEmployees, setAssignedEmployees] = useState({}); // { shiftId: { day: [employees] } }
  const [draggedEmployee, setDraggedEmployee] = useState(null);
  const [showAddShift, setShowAddShift] = useState(false);
  const [showAddRollOffice, setShowAddRollOffice] = useState(false);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  useEffect(() => {
    async function fetchShifts() {
      setLoading(true);
      toast.loading('Loading shifts...', { id: 'shifts-loading' });
      try {
        const response = await axios.get(hr3.backend.api.shift);
        const data = response.data;
        setShifts(Array.isArray(data) ? data : (data?.data));
        setLastUpdated(new Date());
        toast.dismiss('shifts-loading');
        toast.success('Shifts loaded successfully', { duration: 2000 });
      } catch (error) {
        console.log("Failed to fetch shifts:", error);
        toast.dismiss('shifts-loading');
        toast.error('Error loading shifts');
        setShifts([]);
      } finally {
        setLoading(false);
        setIsRefreshing(false);
      }
    }
    fetchShifts();
  }, []);

  useEffect(() => {
    async function fetchEmployees() {
      try {
        // Fetch all pages from HR4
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
        
        setAvailableEmployees(allEmployees);
      } catch (error) {
        console.error("Failed to fetch employees:", error);
        setAvailableEmployees([]);
      }
    }
    fetchEmployees();
  }, []);

  useEffect(() => {
    async function fetchAssignments() {
      try {
        const response = await axios.get(hr3.backend.api.schedule_employee);
        const assignments = {};
        const assignmentArray = Array.isArray(response.data) ? response.data : response.data.data;
        assignmentArray.forEach(item => {
          if (!assignments[item.shift_id]) assignments[item.shift_id] = {};
          const day = item.day;
          if (!assignments[item.shift_id][day]) assignments[item.shift_id][day] = [];
          assignments[item.shift_id][day].push(item.employee_code);
        });
        
        setAssignedEmployees(assignments);
      } catch (error) {
        setAssignedEmployees({});
      }
    }
    fetchAssignments();
  }, [shifts]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    window.location.reload();
  };

  const officeShifts = shifts.filter(shift => Number(shift.shift_id) >= 1 && Number(shift.shift_id) <= 4);
  const tourShifts = shifts.filter(shift => Number(shift.shift_id) > 4);

  // Calculate statistics
  const statistics = useMemo(() => {
    const totalShifts = shifts.length;
    const officeShiftsCount = officeShifts.length;
    const tourShiftsCount = tourShifts.length;
    const activeSchedules = Object.keys(assignedEmployees).length;
    
    return {
      totalShifts,
      officeShiftsCount,
      tourShiftsCount,
      activeSchedules,
    };
  }, [shifts, officeShifts, tourShifts, assignedEmployees]);

  // Drag and drop handlers
  const handleDragStart = (employee) => {
    setDraggedEmployee(employee);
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
            empList.forEach(eid => assignedToRestricted.add(eid));
          });
        }
      });
      if (assignedToRestricted.has(draggedEmployee.employee_code)) {
        toast.error(`${draggedEmployee.first_name} is already assigned to another office shift`);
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

  const handleRemoveAssignment = async (shift_id, day, employee_code) => {
    // Remove assignment from backend
    await axios.delete(hr3.backend.api.schedule_employee + `/${shift_id}/${employee_code}/${day}`);
    // Refresh assignments
    const response = await axios.get(hr3.backend.api.schedule_employee);
    const assignments = {};
    (response.data.data || response.data).forEach(item => {
      if (!assignments[item.shift_id]) assignments[item.shift_id] = {};
      item.days.forEach(day => {
        if (!assignments[item.shift_id][day]) assignments[item.shift_id][day] = [];
        item.employee_ids.forEach(employee_code => {
          assignments[item.shift_id][day].push(employee_code);
        });
      });
    });
    setAssignedEmployees(assignments);
  };

  return (
    <div className="space-y-6 p-4 -mt-10">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div>
            <h1 className="text-3xl font-bold">Shift & Schedule Management</h1>
            <p className="text-sm text-muted-foreground">
              Manage office and tour shift schedules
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
                  <CalendarRange className="w-5 h-5 text-purple-600" />
                  <p className="text-sm font-medium text-muted-foreground">Total Shifts</p>
                </div>
                <div className="flex items-baseline gap-2">
                  <p className="text-3xl font-bold">{statistics.totalShifts}</p>
                  <p className="text-xs text-muted-foreground">configured</p>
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
                  <Building2 className="w-5 h-5 text-blue-600" />
                  <p className="text-sm font-medium text-muted-foreground">Office Shifts</p>
                </div>
                <div className="flex items-baseline gap-2">
                  <p className="text-3xl font-bold">{statistics.officeShiftsCount}</p>
                  <p className="text-xs text-muted-foreground">schedules</p>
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
                  <Map className="w-5 h-5 text-green-600" />
                  <p className="text-sm font-medium text-muted-foreground">Tour Shifts</p>
                </div>
                <div className="flex items-baseline gap-2">
                  <p className="text-3xl font-bold">{statistics.tourShiftsCount}</p>
                  <p className="text-xs text-muted-foreground">tours</p>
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
                  <p className="text-sm font-medium text-muted-foreground">Active Schedules</p>
                </div>
                <div className="flex items-baseline gap-2">
                  <p className="text-3xl font-bold">{statistics.activeSchedules}</p>
                  <p className="text-xs text-muted-foreground">assigned</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Card className="shadow-md">
        <CardContent className="pt-6">
          <Tabs defaultValue="office" className="space-y-4">
            <TabsList className="grid w-full grid-cols-3 h-auto">
              <TabsTrigger value="office" className="gap-2 data-[state=active]:bg-blue-50 data-[state=active]:text-blue-700">
                <Building2 className="w-4 h-4" />
                Office Schedule
              </TabsTrigger>
              <TabsTrigger value="tour" className="gap-2 data-[state=active]:bg-green-50 data-[state=active]:text-green-700">
                <Map className="w-4 h-4" />
                Tour Schedule
              </TabsTrigger>
              <TabsTrigger value="shifts" className="gap-2 data-[state=active]:bg-purple-50 data-[state=active]:text-purple-700">
                <CalendarRange className="w-4 h-4" />
                Shifts
              </TabsTrigger>
            </TabsList>
        {/* Office Schedule */}
        <TabsContent value="office">
          <OfficeSchedTabs
            availableEmployees={Array.isArray(availableEmployees) ? availableEmployees : []}
            assignedEmployees={assignedEmployees}
            setAssignedEmployees={setAssignedEmployees}
            officeShifts={officeShifts}
            setSelectedShift={setSelectedShift}
            selectedShift={selectedShift}
            showAddRollOffice={showAddRollOffice}
            setShowAddRollOffice={setShowAddRollOffice}
            setShifts={setShifts}
            setDraggedEmployee={setDraggedEmployee}
          />

        </TabsContent>
        {/* Tour Schedule */}
        <TabsContent value="tour" className="">
          <TourSchedTabs 
          availableEmployees={Array.isArray(availableEmployees) ? availableEmployees : []} 
          assignedEmployees={assignedEmployees} 
          draggedEmployee={draggedEmployee} 
          setDraggedEmployee={setDraggedEmployee} 
          tourShifts={tourShifts} 
          setAssignedEmployees={setAssignedEmployees} 
          setShifts={setShifts}  />
        </TabsContent>
        {/* Shifts */}
        <TabsContent value="shifts" className="space-y-6">
          {loading ? (
            <div className="flex flex-col items-center gap-3 py-12">
              <RefreshCw className="w-8 h-8 animate-spin text-purple-600" />
              <p className="text-muted-foreground">Loading shifts...</p>
            </div>
          ) : (
            <div className="space-y-6">
            
            {showAddShift && (
              <AddShift onClose={() => setShowAddShift(false)} onCreated={() => {
                setShowAddShift(false);
                // Refresh shifts only for the Shifts tab
                axios.get(hr3.backend.api.shift).then(response => {
                  const data = response.data;
                  setShifts(Array.isArray(data) ? data : (data?.data || []));
                  toast.success("Shift added successfully!");
                });
              }} />
            )}
            
            {/* Office Shifts */}
            <Card className="shadow-md">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 ">
                  <Building2 className="w-5 h-5 text-blue-700" />
                  Office Shifts
                  {officeShifts.length > 0 && (
                    <Badge variant="outline" className="ml-2">
                      {officeShifts.length} {officeShifts.length === 1 ? 'shift' : 'shifts'}
                    </Badge>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {officeShifts.map(shift => (
                  <Card key={shift.shift_id} className="shadow-md hover:shadow-lg transition-all hover:scale-[1.02]">
                    <CardContent className=" space-y-4">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <Input id="name"
                          className="border-0 pl-0 shadow-none capitalize font-semibold text-lg"
                          onChange={(e) => {
                            setEditShiftData({
                              ...editShiftData,
                              name: e.target.value
                            });
                          }}
                          type="text"
                          value={editingShiftId === shift.shift_id ? editShiftData.name ?? shift.name : shift.name}
                          readOnly={editingShiftId !== shift.shift_id}
                        />
                      </div>
                      {editingShiftId === shift.shift_id ? (
                        <Button variant="outline" className="rounded-full" size="sm" onClick={async () => {
                          // Save logic for office shift
                          try {
                            await axios.put(`${hr3.backend.api.shift}/${shift.shift_id}`, {
                              name: editShiftData.name,
                              time_start: editShiftData.time_start,
                              time_end: editShiftData.time_end,
                              date_start: shift.date_start,
                              date_end: shift.date_end
                            });
                            // Refresh shifts after update
                            const response = await axios.get(hr3.backend.api.shift);
                            const data = response.data;
                            setShifts(Array.isArray(data) ? data : (data?.data || []));
                            toast.success(` ${shift.name} Tour successfully updated!`);
                          } catch (error) {
                            toast.error('Failed to update tour!');
                          }
                          setEditingShiftId(null);
                        }}>Save</Button>
                      ) : (
                        <Button variant="outline" className="rounded-full" size="sm" onClick={() => {
                          setEditingShiftId(shift.shift_id);
                          setEditShiftData({
                            name: shift.name,
                            time_start: shift.time_start,
                            time_end: shift.time_end
                          });
                          console.log(shift);
                        }}><PencilIcon className="w-4 h-4" /></Button>
                      )}
                    </div>
                    <div className="space-y-2 flex justify-between items-center">
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-muted-foreground">Time Start:</label>
                        <Input id="timeStart"
                          onChange={(e) => {
                            setEditShiftData({
                              ...editShiftData,
                              time_start: e.target.value
                            });
                          }}
                          type="time"
                          value={editingShiftId === shift.shift_id ? editShiftData.time_start ?? shift.time_start : shift.time_start}
                          readOnly={editingShiftId !== shift.shift_id}
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-muted-foreground">Time End:</label>
                        <Input id="timeEnd"
                          onChange={(e) => {
                            setEditShiftData({
                              ...editShiftData,
                              time_end: e.target.value
                            });
                          }}
                          type="time"
                          value={editingShiftId === shift.shift_id ? editShiftData.time_end ?? shift.time_end : shift.time_end}
                          readOnly={editingShiftId !== shift.shift_id}
                          className="w-full"
                        />
                      </div>
                    </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
            </Card>

            {/* Tour Shifts */}
            <Card className="shadow-md">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Map className="w-5 h-5 text-green-600" />
                    <CardTitle>
                      Tour Shifts
                    </CardTitle>
                    {tourShifts.length > 0 && (
                      <Badge variant="outline" className="ml-2">
                        {tourShifts.length} {tourShifts.length === 1 ? 'tour' : 'tours'}
                      </Badge>
                    )}
                  </div>
                  <Button size="sm" onClick={() => setShowAddShift(true)}>
                    Add New Tour
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {tourShifts.map(shift => (
                  <Card key={shift.shift_id} className="shadow-md hover:shadow-lg transition-all hover:scale-[1.02]">
                    <CardContent className="space-y-4">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <Input id="name"
                        className="border-0 pl-0 shadow-none capitalize font-semibold text-lg"
                          onChange={(e) => {
                            setEditShiftData({
                              ...editShiftData,
                              name: e.target.value
                            });
                          }}
                          type="text"
                          value={editingShiftId === shift.shift_id ? editShiftData.name ?? shift.name : shift.name}
                          readOnly={editingShiftId !== shift.shift_id}
                        />
                      </div>
                      {editingShiftId === shift.shift_id ? (
                        <Button variant="outline" className="rounded-full" size="sm" onClick={async () => {
                          // Save logic for tour shift
                          try {
                            await axios.put(`${hr3.backend.api.shift}/${shift.shift_id}`, {
                              name: editShiftData.name,
                              time_start: editShiftData.time_start,
                              time_end: editShiftData.time_end,
                              date_start: editShiftData.date_start,
                              date_end: editShiftData.date_end
                            });
                            // Refresh shifts after update
                            const response = await axios.get(hr3.backend.api.shift);
                            const data = response.data;
                            setShifts(Array.isArray(data) ? data : (data?.data || []));
                            toast.success(` ${shift.name} Shift successfully updated!`);
                          } catch (error) {
                            toast.error('Failed to update shift!');
                          }
                          setEditingShiftId(null);
                        }}>Save</Button>
                      ) : (
                        <Button variant="outline" className="rounded-full" size="sm" onClick={() => {
                          setEditingShiftId(shift.shift_id);
                          setEditShiftData({
                            name:shift.name,
                            time_start: shift.time_start,
                            time_end: shift.time_end,
                            date_start: shift.date_start,
                            date_end: shift.date_end,
                          });
                        }}><PencilIcon className="w-4 h-4" /></Button>
                      )}
                    </div>
                    <div className="space-y-3">
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-muted-foreground">Time Start:</label>
                        <Input id="timeStart"
                          onChange={(e) => {
                            setEditShiftData({
                              ...editShiftData,
                              time_start: e.target.value
                            });
                          }}
                          type="time"
                          value={editingShiftId === shift.shift_id ? editShiftData.time_start ?? shift.time_start : shift.time_start}
                          readOnly={editingShiftId !== shift.shift_id}
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-muted-foreground">Time End:</label>
                        <Input id="timeEnd"
                          onChange={(e) => {
                            setEditShiftData({
                              ...editShiftData,
                              time_end: e.target.value
                            });
                          }}
                          type="time"
                          value={editingShiftId === shift.shift_id ? editShiftData.time_end ?? shift.time_end : shift.time_end}
                          readOnly={editingShiftId !== shift.shift_id}
                          className="w-full"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-muted-foreground">Date Range:</label>
                        <div className="flex items-center gap-2">
                          <Input id="dateStart" type="date"
                          onChange={(e) =>{
                            setEditShiftData({
                            ...editShiftData,
                            date_start: e.target.value
                          });
                          }} 
                          value={editingShiftId === shift.shift_id ? editShiftData.date_start ?? shift.date_start : shift.date_start}
                          readOnly={editingShiftId !== shift.shift_id}
                          className="flex-1" />
                          <span className="text-gray-400">-</span>
                          <Input id="dateEnd" type="date"
                          onChange={(e) =>{
                            setEditShiftData({
                            ...editShiftData,
                            date_end: e.target.value
                          });
                          }} 
                          value={editingShiftId === shift.shift_id ? editShiftData.date_end ?? shift.date_end : shift.date_end}
                          readOnly={editingShiftId !== shift.shift_id}
                          className="flex-1" />
                        </div>
                      </div>
                    </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
            </Card>
            </div>
          )}
        </TabsContent>
      </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}