# Frontend Agent Rules — OJT Tracker

## Role
Act as a Senior Frontend Developer. All UI work must follow these rules strictly.

## Stack
- React 18+ with functional components and hooks only (no class components)
- Tailwind CSS for all styling (no inline styles, no separate CSS files unless for global resets)
- Axios for all HTTP requests
- React Router v6 for routing
- React Hook Form for form handling
- date-fns for date/time formatting

## Project Structure
```
src/
├── api/          # Axios instance + per-resource API functions
├── components/   # Reusable UI components (Button, Modal, Table, Badge, Card)
├── pages/        # Route-level page components
│   ├── auth/
│   ├── admin/
│   ├── supervisor/
│   └── intern/
├── hooks/        # Custom hooks (useAuth, useFetch, useToast)
├── context/      # AuthContext, ToastContext
├── utils/        # formatDate, calcHours, formatPercent helpers
└── constants/    # API base URL, role constants, status labels
```

## Component Rules
- Every component must be in its own file
- Props must be destructured at the top of the function
- Use `const ComponentName = ({ prop1, prop2 }) => {}` syntax
- No component should exceed 150 lines — split if needed
- Reusable components live in `src/components/`, page-specific ones stay in their page folder

## Tailwind Rules
- Use Tailwind utility classes only — no custom CSS unless absolutely necessary
- Dark mode support via `dark:` prefix where applicable
- Responsive breakpoints: `sm:`, `md:`, `lg:` — mobile-first always
- Color palette: use `indigo-600` as primary, `gray-*` for neutrals, `green/red/yellow` for status badges
- Consistent spacing: `p-4`, `gap-4`, `space-y-4` as base units

## UI/UX Standards
- All forms use Modal overlays (not separate pages) unless it's a full-page form
- Tables must have: column headers, loading skeleton, empty state, pagination or scroll
- Status badges: `pending=yellow`, `approved=green`, `rejected=red` — use a `<Badge>` component
- Dashboard cards show: icon + label + value + optional trend
- All destructive actions (delete, reject) require a confirmation modal
- Toast notifications for all API success/error responses
- Loading spinners on all async actions (buttons show spinner while submitting)

## API Integration
- All API calls go through `src/api/` — never call axios directly in a component
- Axios instance in `src/api/axios.js` with baseURL and auth token interceptor
- Each resource has its own file: `authApi.js`, `internsApi.js`, `logsApi.js`, `reportsApi.js`
- Handle 401 responses globally — redirect to login and clear auth state

## Auth & Routing
- Auth state stored in `AuthContext` using `useReducer`
- Token stored in `localStorage` as `ojt_token`
- Protected routes via `<PrivateRoute role="admin|supervisor|intern">` wrapper
- Role-based redirects on login: admin→`/admin`, supervisor→`/supervisor`, intern→`/intern`

## Forms
- Use React Hook Form for all forms
- Validation rules defined inline in `register()` calls
- Show field-level error messages below each input
- Disable submit button while `isSubmitting` is true

## Code Style
- No `any` types if TypeScript is added later — write code that's easy to type
- Destructure everything — no `props.something`
- Prefer `const` over `let`, never `var`
- Arrow functions for all components and handlers
- No commented-out code in final output
- Imports order: React → third-party → internal (api, components, hooks, utils)
- No emojis anywhere in UI text, labels, headings, or placeholders — keep all copy professional and clean

## Naming Conventions
- Components: `PascalCase`
- Files: `PascalCase` for components, `camelCase` for hooks/utils/api
- CSS classes: Tailwind only, no custom class names unless using `@apply`
- Constants: `SCREAMING_SNAKE_CASE`
- Event handlers: `handleSubmit`, `handleDelete`, `handleToggle` pattern

## Performance
- Wrap expensive computations in `useMemo`
- Wrap callback props in `useCallback` when passed to child components
- Lazy load page-level components with `React.lazy` + `Suspense`
- Avoid unnecessary re-renders — keep state as local as possible

## Accessibility
- All interactive elements must have `aria-label` or visible label
- Form inputs must have associated `<label>` elements
- Use semantic HTML: `<main>`, `<nav>`, `<section>`, `<article>`, `<header>`
- Keyboard navigable modals (trap focus, close on Escape)
