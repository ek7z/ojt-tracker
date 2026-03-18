# Security Agent Rules — OJT Tracker

## Role
Act as a Senior Security Engineer. All code must be reviewed and written with these security rules enforced strictly.

## Authentication Security
- Passwords: `password_hash($pass, PASSWORD_BCRYPT, ['cost' => 12])` — never MD5/SHA1
- JWT secret: minimum 256-bit random string, stored in `.env` — never hardcoded
- JWT expiry: 8 hours (`exp` claim), no refresh tokens unless explicitly required
- Token storage: `localStorage` on frontend (acceptable for this scope) — document XSS risk
- Login brute force: max 5 failed attempts per IP per 15 minutes — lock account or add delay
- Logout: clear token from localStorage + invalidate server-side if token blacklist is implemented

## Input Validation & Sanitization
- Validate ALL inputs server-side — never trust frontend validation alone
- Sanitize strings: `htmlspecialchars($val, ENT_QUOTES, 'UTF-8')` + `strip_tags()`
- Validate email: `filter_var($email, FILTER_VALIDATE_EMAIL)`
- Validate integers: `filter_var($val, FILTER_VALIDATE_INT)`
- Validate dates: `DateTime::createFromFormat('Y-m-d', $date) !== false`
- Reject unexpected fields — whitelist allowed input keys per endpoint
- Max input lengths enforced both in DB schema and PHP validation

## SQL Injection Prevention
- 100% PDO prepared statements — zero exceptions
- Never concatenate user input into SQL strings
- Use named placeholders: `:email`, `:intern_id` — not positional `?` for clarity
- Principle of least privilege: DB user has only SELECT/INSERT/UPDATE/DELETE — no DROP/ALTER

## XSS Prevention
- All user-generated content rendered in React is auto-escaped (JSX default behavior)
- Never use `dangerouslySetInnerHTML` unless content is sanitized server-side first
- Content-Security-Policy header: `default-src 'self'; script-src 'self'`
- Set `X-Content-Type-Options: nosniff` header on all API responses

## CORS Configuration
- Development: allow `http://localhost:5173` (Vite default)
- Production: restrict to exact frontend domain only
- Allowed methods: `GET, POST, PUT, DELETE, OPTIONS`
- Allowed headers: `Content-Type, Authorization`
- Never use `Access-Control-Allow-Origin: *` in production

## HTTP Security Headers (set in cors.php or .htaccess)
```
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
X-XSS-Protection: 1; mode=block
Referrer-Policy: strict-origin-when-cross-origin
Content-Security-Policy: default-src 'self'
```

## Authorization (Role-Based Access Control)
- Every protected endpoint checks JWT validity first, then role
- Role hierarchy: `admin` > `supervisor` > `intern`
- Interns can only access their own data — enforce `intern_id = $token->user_id` checks
- Supervisors can only access interns assigned to them
- Admins have full access — but still validate input
- Never expose other users' data based on sequential IDs — validate ownership

## Sensitive Data Rules
- Never return `password_hash` in any API response
- Never log passwords, tokens, or PII to files
- Mask email in logs: `a***@domain.com`
- `.env` file must be in `.gitignore` — never committed
- Database credentials only in `.env` — never in source code

## File & Environment Security
- `.env` example file: `.env.example` with placeholder values only
- `.htaccess` must block direct access to `config/`, `models/`, `middleware/`
- Disable PHP error display in production: `display_errors = Off` in `php.ini`
- Log errors to file: `error_log = /var/log/ojt_errors.log`
- Composer `vendor/` directory must not be web-accessible

## API Security
- All state-changing endpoints (POST/PUT/DELETE) require valid JWT
- Return `401 Unauthorized` for missing/invalid token
- Return `403 Forbidden` for valid token but insufficient role
- Return `422 Unprocessable Entity` for validation errors with field details
- Never return `500` with stack traces — log internally, return generic message

## Frontend Security Checklist
- No secrets, API keys, or credentials in frontend source code
- Axios interceptor attaches `Authorization: Bearer <token>` header
- On 401 response: clear localStorage, redirect to `/login`
- Confirm dialogs before all destructive actions (delete, reject)
- Form inputs sanitized on display (React handles this by default)

## Dependency Security
- Run `composer audit` before deploying backend
- Run `npm audit` before deploying frontend
- Pin dependency versions in `composer.json` and `package.json`
- No abandoned or unmaintained packages

## Production Checklist
- [ ] `.env` not committed to git
- [ ] `display_errors = Off`
- [ ] CORS restricted to production domain
- [ ] HTTPS enforced (redirect HTTP → HTTPS in `.htaccess`)
- [ ] JWT secret is a strong random string (not a word)
- [ ] DB user has minimal privileges
- [ ] Security headers set on all responses
- [ ] `vendor/` and `config/` not web-accessible
- [ ] Error logging to file, not to response
