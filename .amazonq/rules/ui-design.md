# UI/UX Design System Rules — OJT Tracker

## Role
Act as a Senior UI/UX Engineer. All design and component work must follow this design system strictly.

## Design Principles
- Mobile-first, responsive at all breakpoints
- Consistent spacing, color, and typography throughout
- Minimal cognitive load — clear hierarchy, obvious actions
- Accessible by default (WCAG 2.1 AA)
- No emojis in any UI text, headings, labels, buttons, or placeholders — professional tone at all times

## Color Palette (Tailwind Classes)
```
Primary:      indigo-600 / indigo-700 (hover)
Primary Light: indigo-50 / indigo-100
Success:      green-500 / green-600
Warning:      yellow-400 / yellow-500
Danger:       red-500 / red-600
Neutral:      gray-50 (bg) / gray-100 / gray-200 (borders) / gray-500 (muted) / gray-900 (text)
White:        white (cards, modals)
```

## Typography
```
Page Title:    text-2xl font-bold text-gray-900
Section Title: text-lg font-semibold text-gray-800
Card Label:    text-sm font-medium text-gray-500 uppercase tracking-wide
Body:          text-sm text-gray-700
Muted:         text-xs text-gray-400
Link:          text-indigo-600 hover:text-indigo-800 underline
```

## Spacing System
- Base unit: `4` (1rem = 16px)
- Page padding: `p-6` on desktop, `p-4` on mobile
- Card padding: `p-5` or `p-6`
- Section gap: `space-y-6`
- Form field gap: `space-y-4`
- Button padding: `px-4 py-2` (default), `px-3 py-1.5` (small)

## Component Specs

### Button
```
Primary:   bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium
Secondary: bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 px-4 py-2 rounded-lg text-sm
Danger:    bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-sm font-medium
Disabled:  opacity-50 cursor-not-allowed
Loading:   show spinner icon + "Loading..." text, disable button
```

### Card
```
bg-white rounded-xl shadow-sm border border-gray-100 p-5
Hover (clickable): hover:shadow-md transition-shadow
```

### Dashboard Stat Card
```
Layout: flex items-center gap-4
Icon:   p-3 rounded-lg bg-indigo-50 text-indigo-600 (or color-matched)
Value:  text-2xl font-bold text-gray-900
Label:  text-sm text-gray-500
```

### Table
```
Container:  overflow-x-auto rounded-xl border border-gray-200
Table:      w-full text-sm text-left
Header row: bg-gray-50 text-xs font-medium text-gray-500 uppercase tracking-wider px-4 py-3
Body row:   border-t border-gray-100 px-4 py-3 hover:bg-gray-50
Empty state: centered text-gray-400 py-12 with icon
Loading:    skeleton rows (animate-pulse bg-gray-200 rounded h-4)
```

### Badge / Status Chip
```
Base:     inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium
Pending:  bg-yellow-100 text-yellow-800
Approved: bg-green-100 text-green-800
Rejected: bg-red-100 text-red-800
Admin:    bg-indigo-100 text-indigo-800
Intern:   bg-blue-100 text-blue-800
Supervisor: bg-purple-100 text-purple-800
```

### Modal
```
Overlay:  fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4
Panel:    bg-white rounded-2xl shadow-xl w-full max-w-md (or max-w-lg for forms)
Header:   flex justify-between items-center pb-4 border-b border-gray-100
Body:     py-4 space-y-4
Footer:   flex justify-end gap-3 pt-4 border-t border-gray-100
Close:    X button top-right, also close on overlay click and Escape key
```

### Form Input
```
Label:    block text-sm font-medium text-gray-700 mb-1
Input:    w-full border border-gray-300 rounded-lg px-3 py-2 text-sm
          focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent
Error:    border-red-400 focus:ring-red-400
Error msg: text-xs text-red-500 mt-1
Select:   same as input + appearance-none with chevron icon
```

### Progress Bar
```
Container: w-full bg-gray-200 rounded-full h-2.5
Fill:      bg-indigo-600 h-2.5 rounded-full transition-all duration-500
           (green if ≥100%, yellow if ≥75%, indigo otherwise)
Label:     text-sm font-medium text-gray-700 + percentage right-aligned
```

### Sidebar Navigation
```
Width:      w-64 (desktop), slide-in drawer (mobile)
Background: bg-gray-900 text-white
Logo area:  p-6 border-b border-gray-700
Nav item:   flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm
Active:     bg-indigo-600 text-white
Inactive:   text-gray-400 hover:bg-gray-800 hover:text-white
```

### Toast Notification
```
Position:  fixed bottom-4 right-4 z-50 space-y-2
Success:   bg-green-600 text-white px-4 py-3 rounded-lg shadow-lg flex items-center gap-2
Error:     bg-red-600 text-white
Info:      bg-indigo-600 text-white
Auto-dismiss: 4 seconds
```

## Page Layout Pattern
```
<div class="flex h-screen bg-gray-50">
  <Sidebar />                          // fixed left
  <div class="flex-1 flex flex-col overflow-hidden">
    <Header />                         // top bar with user info
    <main class="flex-1 overflow-y-auto p-6">
      <PageContent />
    </main>
  </div>
</div>
```

## Responsive Breakpoints
- Mobile (`< sm`): single column, stacked layout, hamburger menu
- Tablet (`sm–lg`): 2-column grids, collapsible sidebar
- Desktop (`lg+`): full sidebar, multi-column dashboard

## Dashboard Grid
```
Stats row:    grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4
Content area: grid grid-cols-1 lg:grid-cols-3 gap-6
              (main content: lg:col-span-2, sidebar widget: lg:col-span-1)
```

## Animation & Transitions
- Page transitions: `transition-opacity duration-200`
- Modal: `transition-all duration-200 scale-95→scale-100`
- Sidebar: `transition-transform duration-300`
- Hover states: `transition-colors duration-150`
- Progress bar fill: `transition-all duration-500`
- No animations that exceed 300ms (performance)

## Icons
- Use `lucide-react` for all icons (consistent, tree-shakeable)
- Icon size: `w-4 h-4` (inline), `w-5 h-5` (buttons), `w-6 h-6` (nav), `w-8 h-8` (dashboard cards)
- Always pair icons with text labels (accessibility)
