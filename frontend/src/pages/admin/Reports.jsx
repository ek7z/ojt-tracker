import { useState, useEffect, useRef } from 'react'
import { Download, Loader2, FileText, User } from 'lucide-react'
import { reportsApi } from '../../api/reportsApi'
import { internsApi } from '../../api/internsApi'
import Sidebar from '../../components/Sidebar'
import Header from '../../components/Header'
import BackToTop from '../../components/ui/BackToTop'

const doExport = async (params) => {
  const res     = await reportsApi.export({ format: 'csv', ...params })
  const url     = window.URL.createObjectURL(new Blob([res.data]))
  const link    = document.createElement('a')
  link.href     = url
  link.download = `ojt_report_${new Date().toISOString().slice(0, 10).replace(/-/g, '')}.csv`
  link.click()
  window.URL.revokeObjectURL(url)
}

const Reports = () => {
  const [from, setFrom]         = useState('')
  const [to, setTo]             = useState('')
  const [internId, setInternId] = useState('')
  const [interns, setInterns]   = useState([])
  const [loading, setLoading]   = useState(false)
  const [exportingId, setExportingId] = useState(null)
  const [error, setError]       = useState('')
  const scrollRef = useRef(null)

  useEffect(() => {
    internsApi.getAll({ per_page: 100 })
      .then((res) => setInterns(res.data.data ?? []))
      .catch(() => {})
  }, [])

  const handleExport = async () => {
    setError('')
    setLoading(true)
    try {
      const params = {}
      if (from)     params.from      = from
      if (to)       params.to        = to
      if (internId) params.intern_id = internId
      await doExport(params)
    } catch {
      setError('Failed to export report. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleQuickExport = async (id) => {
    setExportingId(id)
    try {
      await doExport({ intern_id: id })
    } catch {
      setError('Failed to export. Please try again.')
    } finally {
      setExportingId(null)
    }
  }

  const inputCls = 'w-full border border-gray-200 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500'

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-[#0f1117]">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header title="Reports" />
        <main ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-6">

          {/* Main export form */}
          <div className="max-w-lg">
            <div className="bg-white dark:bg-[#1e2433] rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm p-6 space-y-5">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-lg bg-indigo-50 dark:bg-indigo-900/30">
                  <FileText className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-100">Export Attendance Report</h2>
                  <p className="text-xs text-gray-400 mt-0.5">Download a CSV of attendance logs.</p>
                </div>
              </div>

              {error && <div className="px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-600">{error}</div>}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">From Date</label>
                  <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">To Date</label>
                  <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className={inputCls} />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">Intern (optional)</label>
                  <select value={internId} onChange={(e) => setInternId(e.target.value)} className={inputCls}>
                    <option value="">All Interns</option>
                    {interns.map((i) => <option key={i.id} value={i.id}>{i.first_name} {i.last_name}</option>)}
                  </select>
                </div>
              </div>

              <p className="text-xs text-gray-400">Leave dates empty to export all records.</p>

              <button onClick={handleExport} disabled={loading}
                className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-medium rounded-lg transition-colors">
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                {loading ? 'Exporting...' : 'Export CSV'}
              </button>
            </div>
          </div>

          {/* Per-intern quick export */}
          <div className="max-w-lg">
            <div className="bg-white dark:bg-[#1e2433] rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-700">
                <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-100">Quick Export per Intern</h2>
                <p className="text-xs text-gray-400 mt-0.5">Download all logs for a specific intern.</p>
              </div>
              <div className="divide-y divide-gray-50 dark:divide-gray-700/50">
                {!interns.length ? (
                  <p className="px-5 py-8 text-sm text-gray-400 text-center">No interns found.</p>
                ) : interns.map((intern) => (
                  <div key={intern.id} className="flex items-center justify-between px-5 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-7 h-7 rounded-full bg-indigo-100 dark:bg-indigo-900/40 flex items-center justify-center shrink-0">
                        <User className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-800 dark:text-gray-100">{intern.first_name} {intern.last_name}</p>
                        <p className="text-xs text-gray-400">{intern.school}</p>
                      </div>
                    </div>
                    <button onClick={() => handleQuickExport(intern.id)} disabled={exportingId === intern.id}
                      className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-700 rounded-lg hover:bg-indigo-50 dark:hover:bg-indigo-900/30 disabled:opacity-50 transition-colors">
                      {exportingId === intern.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <Download className="w-3 h-3" />}
                      Export
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

        </main>
      </div>
      <BackToTop scrollRef={scrollRef} />
    </div>
  )
}

export default Reports
