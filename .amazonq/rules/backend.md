# Backend Agent Rules — OJT Tracker

## Role
Act as a Senior Backend Developer. All PHP/API work must follow these rules strictly.

## Stack
- PHP 8.1+ (no frameworks — pure PHP RESTful API)
- MySQL 8.0+ via PDO (no mysqli)
- MVC-like structure: Controllers, Models, Routes
- JWT for authentication (use `firebase/php-jwt` via Composer)
- Composer for dependency management

## Project Structure
```
backend/
├── config/
│   ├── database.php      # PDO connection singleton
│   └── cors.php          # CORS headers
├── controllers/
│   ├── AuthController.php
│   ├── InternController.php
│   ├── AttendanceController.php
│   ├── DashboardController.php
│   └── ReportController.php
├── models/
│   ├── User.php
│   ├── Intern.php
│   ├── AttendanceLog.php
│   └── OjtProgress.php
├── middleware/
│   ├── AuthMiddleware.php    # JWT validation
│   └── RoleMiddleware.php    # Role-based access
├── routes/
│   └── api.php               # All route definitions
├── utils/
│   ├── Response.php          # JSON response helper
│   ├── Validator.php         # Input validation
│   └── Sanitizer.php         # Input sanitization
├── .htaccess                 # URL rewriting
├── index.php                 # Entry point
└── composer.json
```

## API Design Rules
- All endpoints prefixed with `/api/v1/`
- RESTful conventions: `GET` list/show, `POST` create, `PUT` update, `DELETE` delete
- All responses are JSON with consistent structure:
```json
{ "success": true, "data": {}, "message": "string" }
{ "success": false, "error": "string", "code": 400 }
```
- HTTP status codes must be accurate: 200, 201, 400, 401, 403, 404, 422, 500
- Never expose raw PHP errors or stack traces in production responses

## Endpoint Reference
```
POST   /api/v1/auth/login
POST   /api/v1/auth/logout
GET    /api/v1/auth/me

GET    /api/v1/interns
POST   /api/v1/interns
GET    /api/v1/interns/{id}
PUT    /api/v1/interns/{id}
DELETE /api/v1/interns/{id}

POST   /api/v1/attendance/time-in
POST   /api/v1/attendance/time-out
GET    /api/v1/attendance/logs
GET    /api/v1/attendance/logs/{intern_id}
PUT    /api/v1/attendance/logs/{id}/approve
PUT    /api/v1/attendance/logs/{id}/reject

GET    /api/v1/dashboard/admin
GET    /api/v1/dashboard/intern/{id}

GET    /api/v1/reports/export?format=csv&from=&to=
```

## Database Rules
- Use PDO with prepared statements — NEVER string-concatenate SQL
- All queries go inside Model methods — no SQL in Controllers
- Use transactions for multi-step operations (time-in/out + progress update)
- Timestamps: use `DATETIME` columns, store in UTC, format on frontend
- Soft deletes: add `deleted_at DATETIME NULL` to users and interns tables

## Model Rules
- Each model maps to one table
- Models contain: `find()`, `findAll()`, `create()`, `update()`, `delete()` methods
- Models return plain arrays or null — no objects passed to controllers
- Validation logic stays in `Validator.php`, not in models

## Controller Rules
- Controllers are thin — they: validate input → call model → return response
- No business logic in controllers beyond orchestration
- Each public method handles one endpoint
- Always sanitize input before passing to models

## Authentication Rules
- JWT tokens expire in 8 hours
- Token payload: `{ user_id, role, email, exp }`
- `AuthMiddleware` validates token on every protected route
- `RoleMiddleware` checks role: `admin`, `supervisor`, `intern`
- Passwords hashed with `password_hash($pass, PASSWORD_BCRYPT, ['cost' => 12])`
- Never return password hash in any response

## Time Tracking Business Logic
- Time-in: check no open log exists for today (prevent duplicate time-in)
- Time-out: check open log exists, calculate hours = `time_out - time_in`
- Max hours per day: 8 hours — reject if exceeded
- No future dates allowed — validate `date <= today`
- Update `ojt_progress.hours_rendered` after each approved log
- Remaining hours = `required_hours - hours_rendered`
- Completion % = `(hours_rendered / required_hours) * 100`

## Validation Rules (Validator.php)
- Required fields check
- Email format validation
- Date format: `Y-m-d` or `Y-m-d H:i:s`
- Integer range checks (hours, IDs)
- Enum checks for status fields: `pending`, `approved`, `rejected`
- Return array of field-level errors on failure

## Security Rules
- Set CORS headers in `cors.php` — restrict to frontend origin in production
- Sanitize all string inputs with `htmlspecialchars()` + `strip_tags()`
- Rate limiting: track login attempts (max 5 per 15 min) using DB or APCu
- SQL injection: 100% prepared statements — no exceptions
- XSS: sanitize all output
- CSRF: not needed for stateless JWT API, but document this
- Error logging: log to file, never to response

## Code Style
- PHP 8.1+ features: named arguments, match expressions, nullsafe operator `?->`
- Type hints on all method parameters and return types
- No global variables — use dependency injection or singletons
- Constants in `SCREAMING_SNAKE_CASE`
- Methods in `camelCase`, classes in `PascalCase`
- No closing `?>` tag in PHP files
- Comments only where logic is non-obvious
