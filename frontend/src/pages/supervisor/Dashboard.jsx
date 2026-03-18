import { useEffect, useState } from 'react'
import { Users, Clock, CheckCircle, AlertTriangle, Activity } from 'lucide-react'
import { dashboardApi } from '../../api/dashboardApi'
import { activityApi } from '../../api/activityApi'
import { supervisorsApi } from '../../api/supervisorsApi'
import Sidebar from '../../components/Sidebar'
import Header from '../../components/Header'
import StatCard from '../../components/ui/StatCard'
import Badge from '../../components/ui/Badge'
import { format } from 'date-fns'
import api from '../../api/axios'

const SkeletonRow = () => (
  <tr>
    {[...Array(5)].map((_, i) => (
      <td key={i} className="px-4 py-3">
        <div className="h-4 bg-gray-100 dark:bg-gray-700 rounded animate-pulse" />
      </td>
    ))}
  </tr>
)

const ACTION_LABELS = {
  time_in:      'Timed in',
  time_out:     'Timed out',
  log_approved: 'Log approved',
  log_rejected: 'Log rejected',
}

const SupervisorDashboard = () => {
  const [data, setData]         = useState(null)
  const [feed, setFeed]         = useState([])
  const [myInterns, setMyInterns] = useState([])
  const [loading, setLoading]   = useState(true)
  const [error, setError]       = useState('')

  useEffect(() => {
    const load = async () => {
      try {
        const [dashRes, feedRes] = await Promise.all([
          dashboardApi.supervisor(),
          activityApi.getFeed(8),
        ])
        setData(dashRes.data.data)
        setFeed(feedRes.data.data ?? [])

        try {
          const meRes      = await api.get('/supervisors/me')
          const supId      = meRes.data.data?.id
          if (supId) {
            const internsRes = await supervisorsApi.getAssigned(supId)
            setMyInterns((internsRes.data.data ?? []).slice(0, 5))
          }
        } catch { /* no supervisor profile yet — show empty interns list */ }
      } catch {
        setError('Failed to load dashboard data.')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const dist = data?.completion_distribution

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-[#0f1117]">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header title="Dashboard" />
        <main className="flex-1 overflow-y-auto p-6 space-y-6">

          {error && (
            <div className="px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-600">{error}</div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Total Interns"     value={loading ? '—' : data?.total_interns}   icon={Users}         color="indigo" />
            <StatCard label="Active Interns"    value={loading ? '—' : data?.active_interns}  icon={CheckCircle}   color="green"  />
            <StatCard label="Pending Approvals" value={loading ? '—' : data?.pending_logs}    icon={Clock}         color="yellow" />
            <StatCard label="Completing Soon"   value={loading ? '—' : data?.completing_soon} icon={AlertTriangle} color="red"    />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

            <div className="space-y-6">

              {/* Completion Distribution */}
              <div className="bg-white dark:bg-[#1e2433] rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm p-5">
                <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-200 mb-4">Completion Status</h2>
                {loading ? (
                  <div className="space-y-3">
                    {[...Array(3)].map((_, i) => <div key={i} className="h-10 bg-gray-100 dark:bg-gray-700 rounded animate-pulse" />)}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {[
                      { label: 'Completed',   value: dist?.completed,   color: 'bg-green-500' },
                      { label: 'In Progress', value: dist?.in_progress, color: 'bg-indigo-500' },
                      { label: 'Not Started', value: dist?.not_started, color: 'bg-gray-300' },
                    ].map(({ label, value, color }) => {
                      const total = (dist?.completed ?? 0) + (dist?.in_progress ?? 0) + (dist?.not_started ?? 0)
                      const pct   = total > 0 ? Math.round((value / total) * 100) : 0
                      return (
                        <div key={label}>
                          <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 mb-1">
                            <span>{label}</span><span>{value} ({pct}%)</span>
                          </div>
                          <div className="w-full bg-gray-100 dark:bg-gray-700 rounded-full h-2">
                            <div className={`${color} h-2 rounded-full transition-all duration-500`} style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>

              {/* My Interns */}
              <div className="bg-white dark:bg-[#1e2433] rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm overflow-hidden">
                <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-700">
                  <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-200">My Interns</h2>
                </div>
                <div className="divide-y divide-gray-50 dark:divide-gray-700/50">
                  {loading ? (
                    [...Array(3)].map((_, i) => <div key={i} className="px-5 py-3 h-12 bg-gray-50 dark:bg-gray-800/30 animate-pulse" />)
                  ) : !myInterns.length ? (
                    <p className="px-5 py-6 text-sm text-gray-400 text-center">No interns assigned.</p>
                  ) : myInterns.map((intern) => {
                    const pct = parseFloat(intern.completion_pct ?? 0)
                    return (
                      <div key={intern.id} className="px-5 py-3">
                        <div className="flex justify-between items-center mb-1">
                          <p className="text-sm font-medium text-gray-800 dark:text-gray-100">{intern.first_name} {intern.last_name}</p>
                          <span className="text-xs text-gray-400">{pct.toFixed(0)}%</span>
                        </div>
                        <div className="w-full bg-gray-100 dark:bg-gray-700 rounded-full h-1.5">
                          <div className={`h-1.5 rounded-full ${pct >= 100 ? 'bg-green-500' : pct >= 75 ? 'bg-yellow-400' : 'bg-indigo-500'}`}
                            style={{ width: `${Math.min(pct, 100)}%` }} />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

            </div>

            <div className="lg:col-span-2 space-y-6">

              {/* Recent Logs */}
              <div className="bg-white dark:bg-[#1e2433] rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm overflow-hidden">
                <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-700">
                  <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-200">Recent Attendance Logs</h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-gray-50 dark:bg-gray-800/50">
                      <tr>
                        {['Intern', 'Date', 'Time In', 'Hours', 'Status'].map((h) => (
                          <th key={h} className="px-4 py-3 text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {loading
                        ? [...Array(5)].map((_, i) => <SkeletonRow key={i} />)
                        : !data?.recent_logs?.length
                          ? <tr><td colSpan={5} className="px-4 py-12 text-center text-gray-400 text-sm">No attendance logs yet.</td></tr>
                          : data.recent_logs.map((log) => (
                            <tr key={log.id} className="border-t border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/40 transition-colors">
                              <td className="px-4 py-3 font-medium text-gray-800 dark:text-gray-100">{log.intern_name}</td>
                              <td className="px-4 py-3 text-gray-600 dark:text-gray-400">{format(new Date(log.log_date), 'MMM d, yyyy')}</td>
                              <td className="px-4 py-3 text-gray-600 dark:text-gray-400">{log.time_in ? format(new Date(log.time_in), 'h:mm a') : '—'}</td>
                              <td className="px-4 py-3 text-gray-600 dark:text-gray-400">{log.hours ? `${log.hours}h` : '—'}</td>
                              <td className="px-4 py-3"><Badge status={log.status} /></td>
                            </tr>
                          ))
                      }
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Activity Feed */}
              <div className="bg-white dark:bg-[#1e2433] rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm overflow-hidden">
                <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-700 flex items-center gap-2">
                  <Activity className="w-4 h-4 text-gray-400" />
                  <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-200">Activity Feed</h2>
                </div>
                <div className="divide-y divide-gray-50 dark:divide-gray-700/50">
                  {loading ? (
                    [...Array(3)].map((_, i) => (
                      <div key={i} className="px-5 py-3 flex gap-3">
                        <div className="w-7 h-7 rounded-full bg-gray-100 dark:bg-gray-700 animate-pulse shrink-0" />
                        <div className="flex-1 space-y-1.5">
                          <div className="h-3 bg-gray-100 dark:bg-gray-700 rounded animate-pulse w-3/4" />
                          <div className="h-2.5 bg-gray-100 dark:bg-gray-700 rounded animate-pulse w-1/2" />
                        </div>
                      </div>
                    ))
                  ) : !feed.length ? (
                    <p className="px-5 py-6 text-sm text-gray-400 text-center">No activity yet.</p>
                  ) : feed.map((item) => (
                    <div key={item.id} className="px-5 py-3 flex items-start gap-3">
                      <div className="w-7 h-7 rounded-full bg-indigo-100 dark:bg-indigo-900/40 flex items-center justify-center text-indigo-600 dark:text-indigo-400 text-xs font-bold shrink-0">
                        {(item.display_name ?? item.email)?.[0]?.toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs text-gray-700 dark:text-gray-300">
                          <span className="font-medium">{item.display_name ?? item.email}</span>
                          {' '}{ACTION_LABELS[item.action] ?? item.action}
                        </p>
                        {item.description && <p className="text-xs text-gray-400 truncate">{item.description}</p>}
                        <p className="text-xs text-gray-300 dark:text-gray-500 mt-0.5">{format(new Date(item.created_at), 'MMM d, h:mm a')}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          </div>
        </main>
      </div>
    </div>
  )
}

export default SupervisorDashboard
