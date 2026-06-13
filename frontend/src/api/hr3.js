import { configureEcho } from "@laravel/echo-react"
import Echo from "laravel-echo";
import {HR4} from "@/api/HR4"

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

const backendUri = import.meta.env.VITE_HR3_BACKEND;

export const hr3 = {
    reverb: {
        ...echoConfig,
        config: ()=>configureEcho(echoConfig)
    },

    backend: {
        uri: backendUri,
        api: {
            // ESS
            timesheet: `${backendUri}/api/timesheet`,
            schedule_employee: `${backendUri}/api/schedule_employee`,
            attendance: `${backendUri}/api/attendance`,
            leave_request: `${backendUri}/api/leave_request`,
            claims: `${backendUri}/api/claims`,
            claims_requests: `${backendUri}/api/claims-requests`,

            //### Employees ###//
            employees: `${backendUri}/api/employees`,
            employees: `${HR4.backend.uri}/api/employees`,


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
            assigned_employee_today: days => `${backendUri}/api/schedule_employee/assigned_employee_today/${days}`,
            assigned_employee_today: todayDay => `${backendUri}/api/schedule_employee/assigned_employee_today/${todayDay}`,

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
            leave_balances: `${backendUri}/api/leave_balances`,
            leave_balance_by_id: id => `${backendUri}/api/leave_balance/${id}`,
            
            //### Sync ###//
            sync: `${backendUri}/api/sync`,
            sync_employees: `${backendUri}/api/sync/employees`,
            sync_status: `${backendUri}/api/sync/status`,

            //### Audit Trail ###//
            audit_trail: `${backendUri}/api/audit-trail`,
            audit_trail_statistics: `${backendUri}/api/audit-trail/statistics`,
            audit_trail_by_model: (model) => `${backendUri}/api/audit-trail/by-model/${model}`,
            audit_trail_by_user: (userCode) => `${backendUri}/api/audit-trail/by-user/${userCode}`,
        },
    }
}