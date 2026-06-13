# Timesheet Request Feature - Backend Setup

## Database Migration

Run the migration to create the `timesheet_requests` table:

```bash
php artisan migrate
```

Or if you need to refresh all migrations:

```bash
php artisan migrate:fresh
```

## Seed Sample Data

To populate the database with sample timesheet request data:

```bash
php artisan db:seed --class=TimesheetRequestSeeder
```

Or seed all data including timesheet requests:

```bash
php artisan db:seed
```

## API Endpoints

The following API endpoints are now available:

### Get All Timesheet Requests
```
GET /api/timesheet-request
```
Query Parameters:
- `status` - Filter by status (pending, approved, rejected, all)
- `employee_code` - Filter by employee code
- `month` - Filter by month (YYYY-MM)
- `period_type` - Filter by period type (monthly, 15days)
- `start_date` & `end_date` - Filter by date range

### Create a Timesheet Request
```
POST /api/timesheet-request
```
Body:
```json
{
  "employee_code": "EMP001",
  "name": "John Doe",
  "period_type": "monthly",
  "month": "2026-02",
  "cutoff": null,
  "start_date": "2026-02-01",
  "end_date": "2026-02-28",
  "employee_count": 50,
  "total_hours": 4000.00,
  "status": "pending",
  "remarks": "Optional remarks"
}
```

### Get Single Timesheet Request
```
GET /api/timesheet-request/{id}
```

### Update a Timesheet Request
```
PUT /api/timesheet-request/{id}
```
Body: (same as create, all fields optional)

### Delete a Timesheet Request
```
DELETE /api/timesheet-request/{id}
```

### Approve a Timesheet Request
```
POST /api/timesheet-request/{id}/approve
```
Body (optional):
```json
{
  "remarks": "Approved by HR Manager"
}
```

### Reject a Timesheet Request
```
POST /api/timesheet-request/{id}/reject
```
Body (optional):
```json
{
  "remarks": "Missing employee timesheets"
}
```

### Get Statistics
```
GET /api/timesheet-request-statistics
```
Returns:
```json
{
  "total": 10,
  "pending": 3,
  "approved": 5,
  "rejected": 2,
  "monthly": 6,
  "fifteen_days": 4
}
```

## Database Schema

**Table:** `timesheet_requests`

| Column | Type | Description |
|--------|------|-------------|
| id | BIGINT | Primary key |
| employee_code | VARCHAR(255) | Employee code (nullable) |
| name | VARCHAR(255) | Employee name (nullable) |
| period_type | ENUM | 'monthly' or '15days' |
| month | VARCHAR | Format: YYYY-MM |
| cutoff | ENUM | '1st' or '2nd' (nullable, for 15days type) |
| start_date | DATE | Period start date |
| end_date | DATE | Period end date |
| employee_count | INT | Number of employees |
| total_hours | DECIMAL(10,2) | Total hours |
| status | ENUM | 'pending', 'approved', 'rejected' |
| remarks | TEXT | Additional notes (nullable) |
| requested_at | TIMESTAMP | When request was made |
| created_at | TIMESTAMP | Record creation time |
| updated_at | TIMESTAMP | Record update time |

## Files Created

1. **Migration:** `backend/database/migrations/2026_02_19_000000_create_timesheet_requests_table.php`
2. **Model:** `backend/app/Models/TimesheetRequest.php`
3. **Controller:** `backend/app/Http/Controllers/TimesheetRequestController.php`
4. **Seeder:** `backend/database/seeders/TimesheetRequestSeeder.php`
5. **Routes:** Updated `backend/routes/api.php`

## Testing

You can test the API using tools like:
- Postman
- Insomnia
- cURL
- Or through the frontend application

Example cURL request:
```bash
curl -X GET http://localhost:8000/api/timesheet-request
```
