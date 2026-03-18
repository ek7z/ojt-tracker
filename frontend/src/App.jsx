import { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { ToastProvider } from './context/ToastContext'
import PrivateRoute from './components/PrivateRoute'

const Login               = lazy(() => import('./pages/auth/Login'))
const AdminDashboard      = lazy(() => import('./pages/admin/Dashboard'))
const AdminInterns        = lazy(() => import('./pages/admin/Interns'))
const AdminLogs           = lazy(() => import('./pages/admin/AttendanceLogs'))
const AdminReports        = lazy(() => import('./pages/admin/Reports'))
const AdminSupervisors    = lazy(() => import('./pages/admin/Supervisors'))
const AdminLeaveRequests  = lazy(() => import('./pages/admin/LeaveRequests'))

const SupervisorDashboard = lazy(() => import('./pages/supervisor/Dashboard'))
const SupervisorLogs      = lazy(() => import('./pages/supervisor/AttendanceLogs'))
const SupervisorInterns   = lazy(() => import('./pages/supervisor/Interns'))
const InternDashboard     = lazy(() => import('./pages/intern/Dashboard'))
const InternMyLogs        = lazy(() => import('./pages/intern/MyLogs'))
const InternProfile       = lazy(() => import('./pages/intern/Profile'))

const Spinner = () => (
  <div className="min-h-screen flex items-center justify-center bg-gray-50">
    <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
  </div>
)

const App = () => (
  <AuthProvider>
    <ToastProvider>
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Suspense fallback={<Spinner />}>
        <Routes>
          <Route path="/login" element={<Login />} />

          {/* Admin */}
          <Route path="/admin"          element={<PrivateRoute role="admin"><AdminDashboard /></PrivateRoute>} />
          <Route path="/admin/interns"      element={<PrivateRoute role="admin"><AdminInterns /></PrivateRoute>} />
          <Route path="/admin/supervisors"   element={<PrivateRoute role="admin"><AdminSupervisors /></PrivateRoute>} />
          <Route path="/admin/logs"          element={<PrivateRoute role="admin"><AdminLogs /></PrivateRoute>} />
          <Route path="/admin/reports"       element={<PrivateRoute role="admin"><AdminReports /></PrivateRoute>} />
          <Route path="/admin/leave"          element={<PrivateRoute role="admin"><AdminLeaveRequests /></PrivateRoute>} />

          {/* Supervisor */}
          <Route path="/supervisor"         element={<PrivateRoute role="supervisor"><SupervisorDashboard /></PrivateRoute>} />
          <Route path="/supervisor/interns"  element={<PrivateRoute role="supervisor"><SupervisorInterns /></PrivateRoute>} />
          <Route path="/supervisor/logs"     element={<PrivateRoute role="supervisor"><SupervisorLogs /></PrivateRoute>} />

          {/* Intern */}
          <Route path="/intern"         element={<PrivateRoute role="intern"><InternDashboard /></PrivateRoute>} />
          <Route path="/intern/logs"    element={<PrivateRoute role="intern"><InternMyLogs /></PrivateRoute>} />
          <Route path="/intern/profile" element={<PrivateRoute role="intern"><InternProfile /></PrivateRoute>} />

          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
    </ToastProvider>
  </AuthProvider>
)

export default App
