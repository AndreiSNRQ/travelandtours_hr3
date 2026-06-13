import axios from "axios";
import { DialogContent, DialogHeader, DialogTitle, DialogDescription} from "@/components/ui/dialog";
import { useState, useEffect } from "react";
import { HR4 } from "@/api/HR4";
import { hr3 } from "@/api/hr3";
import { Button } from "@/components/ui/button";
import { toast } from "react-hot-toast";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, } from "@/components/ui/select";

export default function AddAttendance({ closeModal }) {
  const [employees, setEmployees] = useState([]);
  const [selectedEmployee, setSelectedEmployee] = useState("");
  const [selectedEmployeeDetails, setSelectedEmployeeDetails] = useState(null);
  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [attendanceToday, setAttendanceToday] = useState([]);

  const [formData, setFormData] = useState({
    clock_in: "",
    clock_out: "",
  });

  useEffect(() => {
  console.log("Employees array:", employees);
  console.log("Selected employee value:", selectedEmployee);
  if (selectedEmployee) {
    const emp = employees.find(
      e => String(e.employee_code) === String(selectedEmployee)
    );
    setSelectedEmployeeDetails(emp);

  } else {
    setSelectedEmployeeDetails(null);
  }
}, [selectedEmployee, employees]);

  // Move fetchEmployees to top-level so it can be called anywhere
  const fetchEmployees = async () => {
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
        
        if (!response.data) {
          throw new Error('No data received from API');
        }
        
        const employees = response.data.data || [];
        allEmployees = allEmployees.concat(employees);
        
        lastPage = response.data.last_page || 1;
        page++;
      } while (page <= lastPage);

      setEmployees(
        allEmployees.map(emp => ({
          employee_code: emp.employee_code,
          name: `${emp.first_name} ${emp.last_name || emp.employee_code}`,
          first_name: emp.first_name,
          last_name: emp.last_name,
          job_title_ref: emp.job_title_ref,
          department_name: emp.department_name ?? (emp.job_title_ref === 'Driver' ? 'Driver' : 'No Department')
        }))
      );

    } catch (error) {
      console.error("Error fetching employees:", error);
      setEmployees([]);
    }
  };

  // Fetch today's attendance records to prevent duplicates
  const fetchTodayAttendance = async () => {
    try {
      const today = new Date().toISOString().split('T')[0];
      const response = await axios.get(hr3.backend.api.attendance);
      const allAttendance = response.data || [];
      
      // Filter only today's attendance
      const todayRecords = Array.isArray(allAttendance) 
        ? allAttendance.filter(record => record.date === today)
        : [];
      
      setAttendanceToday(todayRecords);
    } catch (error) {
      console.error("Error fetching today's attendance:", error);
      setAttendanceToday([]);
    }
  };

  useEffect(() => {
    fetchEmployees();
    fetchTodayAttendance(); // Fetch today's attendance to prevent duplicates

    // Set up SSE connection to HR4 for real-time employee updates
    let eventSource = null;
    
    try {
      eventSource = new EventSource(HR4.backend.api.sse.employees);
      
      eventSource.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data && data.employees) {
            // Update employees with real-time data from HR4
            const employeesData = Array.isArray(data.employees) ? data.employees : [];
            setEmployees(
              employeesData.map(emp => ({
                employee_code: emp.employee_code,
                name: `${emp.first_name} ${emp.last_name || emp.employee_code}`,
                first_name: emp.first_name,
                last_name: emp.last_name,
                job_title_ref: emp.job_title_ref,
                department_name: emp.department_name ?? (emp.job_title_ref === 'Driver' ? 'Driver' : 'No Department')
              }))
            );
          }
        } catch (e) {
          console.error('Error parsing SSE data:', e);
        }
      };

      eventSource.onerror = (error) => {
        console.warn('SSE connection error, falling back to regular API:', error);
        eventSource?.close();
      };
    } catch (error) {
      console.warn('SSE not supported or failed, using regular API only:', error);
    }

    // Cleanup on unmount
    return () => {
      eventSource?.close();
    };
  }, []);


  // Move loadScheduledEmployees to top-level so it can be called anywhere
const loadScheduledEmployees = async () => {
  try {
    const day = new Date();
    const days = [
      'sunday','monday','tuesday','wednesday',
      'thursday','friday','saturday',
    ][day.getDay()];

    const res = await axios.get(
      `${hr3.backend.api.schedule_employee}/assigned_employee_today/${days}`
    );

    setScheduledEmployees(res.data.employee || []);
  } catch (e) {
    console.error(e);
    setScheduledEmployees([]);
  }
};

  useEffect(() => {
    loadScheduledEmployees();
  }, []);
  
  const [selectedDepartment, setSelectedDepartment] = useState("");
  const departments = Array.from(new Set(employees.map(emp => emp.department_name).filter(Boolean)));
  const [scheduledEmployees, setScheduledEmployees] = useState([]);

  // Filter employees to only those scheduled today
  const scheduledEmployeeIds = new Set(scheduledEmployees.map(e => String(e.employee_code)));
  
  const filteredEmployees = Array.isArray(employees)
    ? employees
        .filter(emp => scheduledEmployeeIds.has(String(emp.employee_code)))
        .filter(emp => !selectedDepartment || emp.department_name === selectedDepartment)
        .filter(emp => {
          // Exclude employees who already have attendance today
          const hasAttendanceToday = attendanceToday.some(record =>
            String(record.employee_code) === String(emp.employee_code)
          );
          return !hasAttendanceToday;
        })
        .sort((a, b) => a.name.localeCompare(b.name))
    : [];

const handleSubmit = async (e) => {
  e.preventDefault();
  
  // Validate that employee doesn't already have attendance today
  const today = new Date().toISOString().split('T')[0];
  const hasAttendanceToday = attendanceToday.some(record =>
    String(record.employee_code) === String(selectedEmployee) && record.date === today
  );
  
  if (hasAttendanceToday) {
    toast.error('This employee already has an attendance entry for today');
    return;
  }
  
  try {
    const payload = {
      employee_code: selectedEmployee,
      clock_in: formData.clock_in || null,
      clock_out: formData.clock_out || null,
      total_hours: formData.total_hours || null,
      status: formData.status || 'pending',
      over_time: formData.over_time || null,
      remarks: formData.remarks || null,
      date: formData.date || new Date().toISOString().split('T')[0],
    };
    if (formData.clock_out) payload.clock_out = formData.clock_out;
    // create_at is omitted so backend can use now()
    const response = await axios.post(hr3.backend.api.attendance, payload);
    if (response.status === 201) {
      const data = response.data;
      toast.success('Attendance Submitted');
      setFormData({ clock_in: '', clock_out: '' });
      setSelectedEmployee('');
      setSelectedEmployeeDetails(null);
      // Refresh employees, scheduled employees, and today's attendance after submit
      fetchEmployees();
      loadScheduledEmployees();
      fetchTodayAttendance(); // Refresh to prevent duplicate entries
      if (window.refreshAttendanceTable) window.refreshAttendanceTable();
      if (closeModal) closeModal();
    }
  } catch (error) {
    toast.error(`${error.response?.data?.message || error.message}`);
  }
};


  useEffect(() => {
    if (selectedEmployee) {
      axios.get(`${hr3.backend.api.attendance}?employee_code=${selectedEmployee}`)
        .then(response => {
          // Ensure attendanceRecords is always an array
          const data = response.data;
          if (Array.isArray(data)) {
            setAttendanceRecords(data);
          } else if (data && Array.isArray(data.records)) {
            setAttendanceRecords(data.records);
          } else if (data) {
            setAttendanceRecords([data]);
          } else {
            setAttendanceRecords([]);
          }
        })
        .catch(error => {
          console.log("Error fetching attendance:", error);
          setAttendanceRecords([]);
        });
    } else {
      setAttendanceRecords([]);
    }
  }, [selectedEmployee]);

  useEffect(() => {
    if (selectedEmployee) {
      const employee = employees.find(emp => String(emp.employee_code) === String(selectedEmployee));
      setSelectedEmployeeDetails(employee);
    } else {
      setSelectedEmployeeDetails(null);
    }
  }, [selectedEmployee, employees]);

  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>Add New Attendance</DialogTitle>
        <DialogDescription>
          Fill out the form to add a new attendance record.
        </DialogDescription>
      </DialogHeader>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block mb-2">Employee</label>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem' }}>
            <Select onValueChange={setSelectedDepartment}>
              <SelectTrigger>
                <SelectValue placeholder="Select department" />
              </SelectTrigger>
              <SelectContent>
                {departments.map(dept => (
                  <SelectItem key={`dept-${dept}`} value={String(dept)}>
                    {dept}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select onValueChange={setSelectedEmployee}>
              <SelectTrigger>
                <SelectValue placeholder="Select employee" />
              </SelectTrigger>
              <SelectContent>
                {filteredEmployees.map(employee => (
                  <SelectItem
                    key={employee.employee_code}
                    value={String(employee.employee_code) || 'no employee assigned'}
                  >
                    {employee.first_name} {employee.last_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block mb-2">Time In</label>
            <Input type="time" value={formData.clock_in} onChange={(e) => setFormData({...formData, clock_in: e.target.value})}/>
          </div>
          <div>
            <label className="block mb-2">Time Out</label>
            <Input 
              type="time" 
              value={formData.clock_out}
              onChange={(e) => setFormData({...formData, clock_out: e.target.value})}
            />
          </div>          
        </div>
        
        <Button type="submit">Submit</Button>
      </form>
    </DialogContent>
  );
}