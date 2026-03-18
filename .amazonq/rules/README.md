# OJT Tracker — Agent Rules Guide

This folder contains rule files that act as **persistent instructions** for Amazon Q.
Reference them in your prompts using `@frontend.md`, `@backend.md`, etc.

---

## Rule Files

| File | Use When |
|------|----------|
| `frontend.md` | Building React components, pages, hooks, or any UI work |
| `backend.md` | Writing PHP controllers, models, routes, or API logic |
| `database.md` | Creating/modifying SQL schema, queries, or migrations |
| `security.md` | Reviewing code for vulnerabilities or writing auth logic |
| `ui-design.md` | Designing layouts, styling components, or fixing UI issues |
| `api-contract.md` | Integrating frontend with backend, writing API calls |

---

## How to Use

### Single focus
```
@frontend.md Build the InternDashboard page with progress card and recent logs table.
```

### Multi-focus
```
@frontend.md @api-contract.md Add the time-in/time-out buttons to the intern dashboard and wire them to the API.
```

### Full stack feature
```
@frontend.md @backend.md @database.md @security.md
Build the attendance approval feature:
- Admin table showing pending logs
- Approve/Reject buttons with confirmation modal
- PHP endpoint to update status and recalculate progress
```

### Design fix
```
@ui-design.md The dashboard stat cards look inconsistent. Fix spacing, colors, and icon sizes to match the design system.
```

### Security review
```
@security.md @backend.md Review the AuthController and AttendanceController for security issues.
```

---

## Project Stack Summary
- Frontend: React 18 + Tailwind CSS + Axios + React Hook Form
- Backend: PHP 8.1 + PDO + MySQL 8 + JWT
- Icons: lucide-react
- Build: Vite (frontend), Apache/Nginx (backend)

## Folder Structure
```
OJT-TRACKER/
├── frontend/          # React app (Vite)
├── backend/           # PHP REST API
└── .amazonq/rules/    # ← You are here
    ├── frontend.md
    ├── backend.md
    ├── database.md
    ├── security.md
    ├── ui-design.md
    ├── api-contract.md
    └── README.md
```
