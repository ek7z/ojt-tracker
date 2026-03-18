# API Contract Rules — OJT Tracker

## Role
Act as a Senior API Architect. All frontend-backend integration must follow this contract strictly.

## Base URL
```
Development:  http://localhost:8000/api/v1
Production:   https://yourdomain.com/api/v1
```

## Request Format
- Content-Type: `application/json` for all POST/PUT requests
- Authorization: `Bearer <jwt_token>` header on all protected routes
- Date format: `YYYY-MM-DD` for date fields, `YYYY-MM-DD HH:mm:ss` for datetime

## Response Format (always consistent)
```json
// Success
{ "success": true, "data": <object|array>, "message": "string" }

// Success with pagination
{ "success": true, "data": [], "meta": { "total": 100, "page": 1, "per_page": 20, "last_page": 5 } }

// Error
{ "success": false, "error": "Human-readable message", "code": 400 }

// Validation Error (422)
{ "success": false, "error": "Validation failed", "errors": { "field": "message" } }
```

## Auth Endpoints
```
POST /auth/login
  Body:    { "email": string, "password": string }
  Returns: { "token": string, "user": { id, email, role } }

POST /auth/logout
  Auth:    Required
  Returns: { "message": "Logged out" }

GET /auth/me
  Auth:    Required
  Returns: { "user": { id, email, role, profile } }
```

## Intern Endpoints
```
GET /interns
  Auth:    admin, supervisor
  Query:   ?page=1&search=name&status=active
  Returns: paginated list of interns with progress

POST /interns
  Auth:    admin
  Body:    { first_name, last_name, email, password, school, course, required_hours, start_date, end_date }
  Returns: created intern object

GET /interns/{id}
  Auth:    admin, supervisor, intern (own only)
  Returns: intern + progress + recent logs

PUT /interns/{id}
  Auth:    admin
  Body:    { first_name, last_name, school, course, required_hours, start_date, end_date }
  Returns: updated intern object

DELETE /interns/{id}
  Auth:    admin
  Returns: { "message": "Intern deleted" }
```

## Attendance Endpoints
```
POST /attendance/time-in
  Auth:    intern
  Body:    { "date": "YYYY-MM-DD", "time_in": "HH:mm" }
  Returns: created log object
  Errors:  409 if already timed in today, 422 if future date

POST /attendance/time-out
  Auth:    intern
  Body:    { "log_id": int, "time_out": "HH:mm" }
  Returns: updated log with hours calculated
  Errors:  404 if no open log, 422 if hours > 8

GET /attendance/logs
  Auth:    admin, supervisor
  Query:   ?intern_id=&status=&from=&to=&page=1
  Returns: paginated logs with intern name

GET /attendance/logs/{intern_id}
  Auth:    admin, supervisor, intern (own only)
  Query:   ?from=&to=&status=&page=1
  Returns: paginated logs for one intern

PUT /attendance/logs/{id}/approve
  Auth:    admin, supervisor
  Body:    { "remarks": string (optional) }
  Returns: updated log, triggers progress update

PUT /attendance/logs/{id}/reject
  Auth:    admin, supervisor
  Body:    { "remarks": string (required) }
  Returns: updated log
```

## Dashboard Endpoints
```
GET /dashboard/admin
  Auth:    admin
  Returns: {
    total_interns, active_interns, pending_logs,
    completing_soon (< 10% remaining),
    recent_logs: [...],
    completion_distribution: { completed, in_progress, not_started }
  }

GET /dashboard/intern/{id}
  Auth:    intern (own only), admin, supervisor
  Returns: {
    intern: { name, school, course },
    progress: { hours_rendered, remaining_hours, completion_pct, required_hours },
    today_log: { status, time_in, time_out, hours } | null,
    recent_logs: [...last 5]
  }
```

## Reports Endpoint
```
GET /reports/export
  Auth:    admin
  Query:   ?format=csv&from=YYYY-MM-DD&to=YYYY-MM-DD&intern_id=(optional)
  Returns: file download (CSV)
  Headers: Content-Disposition: attachment; filename="ojt_report_YYYYMMDD.csv"
```

## Frontend Axios Setup
```js
// src/api/axios.js
import axios from 'axios'

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL })

api.interceptors.request.use(config => {
  const token = localStorage.getItem('ojt_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('ojt_token')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

export default api
```

## Error Handling Pattern (Frontend)
```js
try {
  const { data } = await someApi.call()
  // handle success
} catch (err) {
  const message = err.response?.data?.error || 'Something went wrong'
  toast.error(message)
}
```

## Pagination Query Params (standard across all list endpoints)
```
?page=1          // current page (default: 1)
?per_page=20     // items per page (default: 20, max: 100)
?search=string   // search by name/email
?from=YYYY-MM-DD // date range start
?to=YYYY-MM-DD   // date range end
?status=pending  // filter by status
?sort=created_at // sort column
?order=desc      // sort direction
```
