const HR4_BACKEND_URI = 'https://back.hr4armai.jampzdev.com'

export const HR4 = {
  backend: {
    uri: HR4_BACKEND_URI,
    api: {
      // Employee endpoints
      employees: `${HR4_BACKEND_URI}/api/employees`,
      // register: `https://back.hr4armai.jampzdev.com/api/employees/register`,
      
      // Job titles endpoints
      job_titles: `${HR4_BACKEND_URI}/api/job-titles`,
      
      // Departments endpoints
      departments: `${HR4_BACKEND_URI}/api/departments`,
      
      // SSE (Server-Sent Events) for real-time updates
      sse: {
        employees: `${HR4_BACKEND_URI}/api/sse/employees`,
      }
    }
  }
}