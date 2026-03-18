import { useEffect, useState } from 'react'
import { Clock, CheckCircle, TrendingUp, Calendar, Award, ArrowRight } from 'lucide-react'
import { dashboardApi } from '../../api/dashboardApi'
import { internsApi } from '../../api/internsApi'
import { logsApi } from '../../api/logsApi'
import { useNavigate } from 'react-router-dom'
import Sidebar from '../../components/Sidebar'
import Header from '../../components/Header'
import StatCard from '../../components/ui/StatCard'
import Badge from '../../components/ui/Badge'
import useAuth from '../../hooks/useAuth'
import { format } from 'date-fns'

const SkeletonRow = () => (
  <tr>
    {[...Array(4)].map((_, i) => (
      <td key={i} className="px-4 py-3">
        <div className="h-4 bg-gray-100 dark:bg-gray-700 rounded animate-pulse" />
      </td>
    ))}
  </tr>
)

const InternDashboard = () => {
  const { user }                  = useAuth()
  const navigate                  = useNavigate()
  const [data, setData]           = useState(null)
  const [breakdown, setBreakdown] = useState(null)
  const [loading, setLoading]     = useState(true)
  const [error, setError]         = useState('')
  const [view, setView]           = useState('monthly')

  useEffect(() => {
    internsApi.getMyProfile()
      .then((res) => {
        const id = res.data.data?.intern?.id
        return Promise.all([dashboardApi.intern(id), logsApi.getBreakdown(id)])
      })
      .then(([dashRes, bkRes]) => {
        setData(dashRes.data.data)
        setBreakdown(bkRes.data.data)
      })
      .catch(() => setError('Failed to load dashboard data.'))
      .finally(() => setLoading(false))
  }, [])

  const progress = data?.progress
  const pct      = parseFloat(progress?.completion_pct ?? 0)
  const barColor = pct >= 100 ? 'bg-green-500' : pct >= 75 ? 'bg-yellow-400' : 'bg-indigo-600'

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-[#0f1117]">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header title="My Dashboard" />
        <main className="flex-1 overflow-y-auto p-6 space-y-6">

          {error && (
            <div className="px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-600">{error}</div>
          )}

          <div>
            <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-100">
              Welcome back, {data?.intern?.first_name ?? user?.email}
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
              {data?.intern?.school} — {data?.intern?.course}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Hours Rendered"  value={loading ? '—' : `${progress?.hours_rendered ?? 0}h`}  icon={Clock}        color="indigo" />
            <StatCard label="Remaining Hours" value={loading ? '—' : `${progress?.remaining_hours ?? 0}h`} icon={TrendingUp}    color="yellow" />
            <StatCard label="Required Hours"  value={loading ? '—' : `${data?.intern?.required_hours ?? 0}h`} icon={CheckCircle} color="green" />
            <StatCard label="Today"           value={loading ? '—' : data?.today_log ? 'Logged' : 'No log'} icon={Calendar}    color={data?.today_log ? 'green' : 'red'} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

            {/* Progress */}
            <div className="bg-white dark:bg-[#1e2433] rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm p-5 space-y-5">
              <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-200">OJT Progress</h2>

              {loading ? (
                <div className="space-y-3">
                  <div className="h-4 bg-gray-100 dark:bg-gray-700 rounded animate-pulse" />
                  <div className="h-2.5 bg-gray-100 dark:bg-gray-700 rounded-full animate-pulse" />
                </div>
              ) : (
                <>
                  <div className="flex justify-between items-center text-sm mb-1">
                    <span className="text-gray-600 dark:text-gray-300 font-medium">{pct.toFixed(1)}% Complete</span>
                    <span className="text-gray-400">{progress?.hours_rendered}h / {data?.intern?.required_hours}h</span>
                  </div>
                  <div className="w-full bg-gray-100 dark:bg-gray-700 rounded-full h-3">
                    <div className={`${barColor} h-3 rounded-full transition-all duration-500`} style={{ width: `${Math.min(pct, 100)}%` }} />
                  </div>
                  {pct >= 100 ? (
                    <div className="flex items-center gap-2 px-3 py-2 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
                      <Award className="w-4 h-4 text-green-600 shrink-0" />
                      <p className="text-xs text-green-700 dark:text-green-400 font-medium">OJT requirements completed!</p>
                    </div>
                  ) : (
                    <div className="px-3 py-2 bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-100 dark:border-indigo-800 rounded-lg">
                      <p className="text-xs text-indigo-700 dark:text-indigo-300">
                        You need <span className="font-semibold">{parseFloat(progress?.remaining_hours ?? 0).toFixed(2)}h</span> more to complete your OJT.
                      </p>
                    </div>
                  )}
                </>
              )}

              <div className="border-t border-gray-100 dark:border-gray-700 pt-4">
                <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">Today</p>
                {loading ? (
                  <div className="h-10 bg-gray-100 dark:bg-gray-700 rounded animate-pulse" />
                ) : data?.today_log ? (
                  <div className="space-y-1.5 text-sm">
                    {[['Time In', data.today_log.time_in ? format(new Date(data.today_log.time_in), 'h:mm a') : '—'],
                      ['Time Out', data.today_log.time_out ? format(new Date(data.today_log.time_out), 'h:mm a') : '—'],
                      ['Hours', data.today_log.hours ?? '—'],
                    ].map(([label, value]) => (
                      <div key={label} className="flex justify-between">
                        <span className="text-gray-500 dark:text-gray-400">{label}</span>
                        <span className="text-gray-800 dark:text-gray-100 font-medium">{value}</span>
                      </div>
                    ))}
                    <div className="flex justify-between items-center">
                      <span className="text-gray-500 dark:text-gray-400">Status</span>
                      <Badge status={data.today_log.status} />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <p className="text-sm text-gray-400">No attendance log for today.</p>
                    <button onClick={() => navigate('/intern/logs')}
                      className="flex items-center gap-1.5 text-sm text-indigo-600 hover:text-indigo-700 font-medium">
                      Go to My Logs <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="lg:col-span-2 space-y-6">

              {/* Hours Breakdown */}
              <div className="bg-white dark:bg-[#1e2433] rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm overflow-hidden">
                <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-200">Hours Breakdown</h2>
                  <div className="flex gap-1">
                    {['monthly', 'weekly'].map((v) => (
                      <button key={v} onClick={() => setView(v)}
                        className={`px-3 py-1 text-xs rounded-lg font-medium transition-colors ${
                          view === v ? 'bg-indigo-600 text-white' : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
                        }`}>
                        {v.charAt(0).toUpperCase() + v.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="p-5">
                  {loading ? (
                    <div className="space-y-2">{[...Array(4)].map((_, i) => <div key={i} className="h-8 bg-gray-100 dark:bg-gray-700 rounded animate-pulse" />)}</div>
                  ) : (() => {
                    const rows = view === 'monthly' ? (breakdown?.monthly ?? []) : (breakdown?.weekly ?? [])
                    if (!rows.length) return <p className="text-sm text-gray-400 text-center py-4">No approved hours yet.</p>
                    const max = Math.max(...rows.map((r) => parseFloat(r.hours)))
                    return (
                      <div className="space-y-2.5">
                        {rows.map((row, i) => {
                          const hrs   = parseFloat(row.hours)
                          const p     = max > 0 ? (hrs / max) * 100 : 0
                          const label = view === 'monthly' ? row.label : `Week of ${format(new Date(row.week_start), 'MMM d')}`
                          return (
                            <div key={i}>
                              <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 mb-1">
                                <span>{label}</span>
                                <span className="font-medium text-gray-700 dark:text-gray-300">{hrs.toFixed(1)}h</span>
                              </div>
                              <div className="w-full bg-gray-100 dark:bg-gray-700 rounded-full h-2">
                                <div className="bg-indigo-500 h-2 rounded-full transition-all duration-500" style={{ width: `${p}%` }} />
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    )
                  })()}
                </div>
              </div>

              {/* Recent Logs */}
              <div className="bg-white dark:bg-[#1e2433] rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm overflow-hidden">
                <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-700">
                  <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-200">Recent Logs</h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-gray-50 dark:bg-gray-800/50">
                      <tr>
                        {['Date', 'Time In', 'Time Out', 'Hours', 'Status'].map((h) => (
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
                              <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{format(new Date(log.log_date), 'MMM d, yyyy')}</td>
                              <td className="px-4 py-3 text-gray-600 dark:text-gray-400">{log.time_in ? format(new Date(log.time_in), 'h:mm a') : '—'}</td>
                              <td className="px-4 py-3 text-gray-600 dark:text-gray-400">{log.time_out ? format(new Date(log.time_out), 'h:mm a') : '—'}</td>
                              <td className="px-4 py-3 text-gray-600 dark:text-gray-400">{log.hours ? `${log.hours}h` : '—'}</td>
                              <td className="px-4 py-3"><Badge status={log.status} /></td>
                            </tr>
                          ))
                      }
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          </div>
        </main>
      </div>
    </div>
  )
}

export default InternDashboard
