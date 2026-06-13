import './index.css'

import React from 'react';
import ReactDOM from 'react-dom/client';
// import App from './App';
import { Toaster} from 'react-hot-toast';
import { BrowserRouter, Routes, Route } from "react-router";
import { AuthProvider } from './context/AuthProvider';
import { ThemeProvider } from './context/theme-provider';
import { GuestRoute } from './layout/GuestRoute';
import { Layout } from './layout/ProtectedLayout';
import NotFound from './main/not-found';
import Employees from './hr3/employees';
// hr3
import Dash from './hr3/dashboard';
import Attendance from './hr3/attendance';
import AttendanceRequest from './hr3/attendancerequest';
import ApprovedTimesheet from './hr3/approvedtimesheet';
import Timesheet from './hr3/timesheet';
import TimesheetRequest from './hr3/timesheetrequest';
import RequestTimesheet from './hr3/requesttimesheet';

// import Schedule from './hr3/schedule';
// import Shift from './hr3/shift';
import Shift from './hr3/shift';
import Leave from './hr3/leave';
// import LeavePolicy from './hr3/leavepolicy';
import Claims from './hr3/claims';
import Reimbursements from './hr3/reimbursements';
import AttendanceReport from './hr3/attendance report';
import Settings from './components/settings';


ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <ThemeProvider defaultTheme="system" storageKey="vite-ui-theme">
        <AuthProvider>
          <Routes>
            <Route path="/" element={<Layout allowedRoles={['HR3 Manager','HR3 Admin', 'Super Admin']}/>}> 

            <Route index element={<Dash/>}/>
            <Route path='employees' element={<Employees/>}/>
            {/* hr3 */}
            <Route path='attendance' element={<Attendance/>}/>
            <Route path='attendance-requests' element={<AttendanceRequest/>}/>
            <Route path='attendance report' element={<AttendanceReport/>}/>
            <Route path='timesheet' element={<Timesheet/>}/>
            <Route path='timesheetrequest' element={<TimesheetRequest/>}/>
            {/* <Route path='requesttimesheet' element={<RequestTimesheet/>}/> */}
            <Route path='approvedtimesheet' element={<ApprovedTimesheet/>}/>
            {/* <Route path='schedule' element={<Schedule/>}/> */}
            <Route path='shift' element={<Shift/>}/>
            {/* <Route path='scheduleswap' element={<ScheduleSwap/>}/> */}
            <Route path='leave' element={<Leave/>}/>
            {/* <Route path='leavepolicy' element={<LeavePolicy/>}/> */}
            <Route path='claims' element={<Claims/>}/>
            {/* <Route path='claimspolicy' element={<ClaimsPolicy/>}/> */}
            <Route path='reimbursements' element={<Reimbursements/>}/>
            <Route path="settings" element={<Settings/>}></Route>
          </Route>
          <Route path='*' element={<NotFound/>}/>
        </Routes>
        <Toaster position="top-center"  reverseOrder={false} />
      </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  </React.StrictMode>
)