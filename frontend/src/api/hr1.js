import { configureEcho } from "@laravel/echo-react"
import Echo from "laravel-echo";

//here lies config for hr3 backend
const echoConfig = {
    wsPort: 6061,
    wssPort: 6061,
    broadcaster: "reverb",
    key: "luoioknoyyzonvz8gf6o",
    wsHost: "localhost",
    forceTLS: window.location.protocol === "https:",
    enabledTransports: ["ws", "wss"],
};

const backendUri = import.meta.env.VITE_HR1_BACKEND;

export const hr1 = {
    reverb: {
        ...echoConfig,
        config: ()=>configureEcho(echoConfig)
    },

    backend: {
        uri: backendUri,
        api: {
            test: `${backendUri}/api/test`,

            //### Employees ###//
            employees: `${backendUri}/api/employees`,

            //### Attendance ###//
            attendance_correction_requests: `${backendUri}/api/attendance-correction-request`,
            attendance: `${backendUri}/api/attendance`,
            clock: `${backendUri}/api/clock`,

            //### Timesheet ###//
            timesheet: `${backendUri}/api/timesheet`,
            timesheet_request: `${backendUri}/api/timesheet-request`,

            //### Schedule ###//
            schedule: `${backendUri}/api/schedule`,
            schedule_employee: `${backendUri}/api/schedule_employee`,
            schedule_employee_assigned: `${backendUri}/api/schedule_employee/assigned`,
            schedule_employee_publish: `${backendUri}/api/schedule_employee/{id}/publish`,
            shift: `${backendUri}/api/shift`,
            shift_data_only: `${backendUri}/api/shift_data_only`,
            getAssignedEmployeesWithSchedule: (shift_id, day) => `${backendUri}/api/schedule_employee/assigned_with_schedule/${shift_id}/${day}`,
            getAssignedEmployeesWithScheduleToday: day => `${backendUri}/api/schedule_employee/assigned_with_schedule_today/${day}`,

            //### Claims and Reimbursements ###//
            claims: `${backendUri}/api/claims`,
            claim_types: `${backendUri}/api/claim_types`,
            claims_policies: `${backendUri}/api/claims_policies`,
            claims_policy: `${backendUri}/api/claims_policy`,
            claims_requests: `${backendUri}/api/claims-requests`,
            reimbursement_types: `${backendUri}/api/reimbursement_types`,
            reimbursements: `${backendUri}/api/reimbursements`,

            //### Leave Management ###//
            leave: `${backendUri}/api/leave`,
            leave_request: `${backendUri}/api/leave_request`,
            leave_type: `${backendUri}/api/leave_type`,
            leave_type_by_id: id => `${backendUri}/api/leave_type/${id}`,
            leave_policy: `${backendUri}/api/leave_policy`,
            leave_policy_by_id: id => `${backendUri}/api/leave_policy/${id}`,
        },
    }
}