import { NavLink, useNavigate } from 'react-router-dom'
import { LayoutDashboard, Users, ClipboardList, FileText, UserCircle, UserCog, CalendarOff } from 'lucide-react'
import useAuth from '../hooks/useAuth'

const adminNav = [
  { to: '/admin',              label: 'Dashboard',       icon: LayoutDashboard },
  { to: '/admin/interns',      label: 'Interns',         icon: Users },
  { to: '/admin/supervisors',  label: 'Supervisors',     icon: UserCog },
  { to: '/admin/logs',         label: 'Attendance Logs', icon: ClipboardList },
  { to: '/admin/leave',        label: 'Leave Requests',  icon: CalendarOff },
  { to: '/admin/reports',      label: 'Reports',         icon: FileText },
]

const internNav = [
  { to: '/intern',         label: 'Dashboard', icon: LayoutDashboard },
  { to: '/intern/logs',    label: 'My Logs',   icon: ClipboardList },
  { to: '/intern/profile', label: 'Profile',   icon: UserCircle },
]

const supervisorNav = [
  { to: '/supervisor',         label: 'Dashboard',       icon: LayoutDashboard },
  { to: '/supervisor/interns', label: 'My Interns',      icon: Users },
  { to: '/supervisor/logs',    label: 'Attendance Logs', icon: ClipboardList },
]

const navByRole  = { admin: adminNav, intern: internNav, supervisor: supervisorNav }
const homeByRole = { admin: '/admin', intern: '/intern', supervisor: '/supervisor' }

const Sidebar = () => {
  const { user }  = useAuth()
  const navigate  = useNavigate()
  const nav       = navByRole[user?.role] ?? []

  return (
    <aside className="w-64 shrink-0 bg-gray-900 flex flex-col h-screen sticky top-0">
      {/* Logo */}
      <button
        onClick={() => navigate(homeByRole[user?.role] ?? '/login')}
        className="px-6 py-5 border-b border-gray-700 text-left hover:bg-gray-800 transition-colors"
      >
        <img src="/images/companylogo.png" alt="Logo" className="h-8 w-auto object-contain brightness-0 invert" />
      </button>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {nav.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/admin' || to === '/intern' || to === '/supervisor'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors
               ${isActive ? 'bg-indigo-600 text-white' : 'text-gray-400 hover:bg-gray-800 hover:text-white'}`
            }
          >
            <Icon className="w-4 h-4 shrink-0" />
            {label}
          </NavLink>
        ))}
      </nav>
    </aside>
  )
}

export default Sidebar
