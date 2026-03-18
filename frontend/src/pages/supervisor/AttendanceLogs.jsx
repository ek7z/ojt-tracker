import { useEffect, useState, useCallback, useRef } from 'react'
import { CheckCircle, XCircle, Loader2, Search, Printer } from 'lucide-react'
import { logsApi } from '../../api/logsApi'
import { useToast } from '../../context/ToastContext'
import Sidebar from '../../components/Sidebar'
import Header from '../../components/Header'
import Badge from '../../components/ui/Badge'
import Pagination from '../../components/ui/Pagination'
import BackToTop from '../../components/ui/BackToTop'
import { format } from 'date-fns'

const inputCls = 'border border-gray-200 dark:border-gray-600 dark:bg-[#1e2433] dark:text-gray-100 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500'

const ApproveModal = ({ log, onClose, onDone }) => {
  const [remarks, setRemarks] = useState('')
  const [loading, setLoading] = useState(false)
  const toast = useToast()

  const handleApprove = async () => {
    setLoading(true)
    try {
      await logsApi.approve(log.id, { remarks: remarks.trim() || undefined })
      toast('Log approved.', 'success')
      onDone()
    } catch (err) {
      toast(err.response?.data?.error ?? 'Something went wrong.', 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-[#1e2433] rounded-2xl shadow-xl w-full max-w-sm p-6">
        <h2 className="text-base font-semibold text-gray-800 dark:text-gray-100 mb-1">Approve Log</h2>
        <p className="text-xs text-gray-400 mb-4">{log.intern_name} — {format(new Date(log.log_date), 'MMM d, yyyy')}</p>
        <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">Remarks (optional)</label>
        <textarea rows={3} value={remarks} onChange={(e) => setRemarks(e.target.value)}
          placeholder="Add a note..."
          className="w-full border border-gray-200 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none" />
        <div className="flex justify-end gap-3 mt-4">
          <button onClick={onClose} className="px-4 py-2 text-sm border border-gray-200 dark:border-gray-600 rounded-lg text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700">Cancel</button>
          <button onClick={handleApprove} disabled={loading}
            className="px-4 py-2 text-sm bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium disabled:opacity-50 flex items-center gap-2">
            {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />} Approve
          </button>
        </div>
      </div>
    </div>
  )
}

const RejectModal = ({ log, onClose, onDone }) => {
  const [remarks, setRemarks] = useState('')
  const [loading, setLoading] = useState(false)

  const handleReject = async () => {
    if (!remarks.trim()) return
    setLoading(true)
    try {
      await logsApi.reject(log.id, { remarks })
      onDone()
    } catch (err) {
      alert(err.response?.data?.error ?? 'Something went wrong.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-[#1e2433] rounded-2xl shadow-xl w-full max-w-sm p-6">
        <h2 className="text-base font-semibold text-gray-800 dark:text-gray-100 mb-4">Reject Log</h2>
        <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">Reason for rejection</label>
        <textarea rows={3} value={remarks} onChange={(e) => setRemarks(e.target.value)}
          placeholder="Enter reason..."
          className="w-full border border-gray-200 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none" />
        <div className="flex justify-end gap-3 mt-4">
          <button onClick={onClose} className="px-4 py-2 text-sm border border-gray-200 dark:border-gray-600 rounded-lg text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700">Cancel</button>
          <button onClick={handleReject} disabled={!remarks.trim() || loading}
            className="px-4 py-2 text-sm bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium disabled:opacity-50 flex items-center gap-2">
            {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />} Reject
          </button>
        </div>
      </div>
    </div>
  )
}

const AttendanceLogs = () => {
  const [logs, setLogs]       = useState([])
  const [meta, setMeta]       = useState(null)
  const [loading, setLoading] = useState(true)
  const [approveTarget, setApproveTarget] = useState(null)
  const [rejectTarget, setRejectTarget]   = useState(null)
  const [filters, setFilters] = useState({ status: '', from: '', to: '', search: '', page: 1 })
  const toast     = useToast()
  const scrollRef = useRef(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== ''))
      const res    = await logsApi.getAll(params)
      setLogs(res.data.data)
      setMeta(res.data.meta)
    } finally {
      setLoading(false)
    }
  }, [filters])

  useEffect(() => { load() }, [load])

  const setFilter = (key, val) => setFilters((f) => ({ ...f, [key]: val, page: 1 }))

  const handlePrint = () => {
    const rows = logs.map((l) => `
      <tr>
        <td>${l.intern_name}</td>
        <td>${format(new Date(l.log_date), 'MMM d, yyyy')}</td>
        <td>${l.time_in ? format(new Date(l.time_in), 'h:mm a') : '—'}</td>
        <td>${l.time_out ? format(new Date(l.time_out), 'h:mm a') : '—'}</td>
        <td>${l.hours ? l.hours + 'h' : '—'}</td>
        <td>${l.status}</td>
        <td>${l.remarks ?? '—'}</td>
      </tr>`).join('')
    const win = window.open('', '_blank')
    win.document.write(`<html><head><title>Attendance Logs</title>
      <style>body{font-family:sans-serif;font-size:12px;padding:20px}h2{margin-bottom:12px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #ddd;padding:6px 10px;text-align:left}th{background:#f3f4f6;font-weight:600;text-transform:uppercase;font-size:11px}tr:nth-child(even){background:#f9fafb}</style>
      </head><body><h2>Attendance Logs — ${new Date().toLocaleDateString()}</h2>
      <table><thead><tr><th>Intern</th><th>Date</th><th>Time In</th><th>Time Out</th><th>Hours</th><th>Status</th><th>Remarks</th></tr></thead>
      <tbody>${rows}</tbody></table></body></html>`)
    win.document.close()
    win.print()
  }

  const SkeletonRow = () => (
    <tr>{[...Array(7)].map((_, i) => <td key={i} className="px-4 py-3"><div className="h-4 bg-gray-100 dark:bg-gray-700 rounded animate-pulse" /></td>)}</tr>
  )

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-[#0f1117]">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header title="Attendance Logs" />
        <main ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-4">

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input type="text" placeholder="Search intern..." value={filters.search}
                onChange={(e) => setFilter('search', e.target.value)}
                className={`pl-9 pr-3 py-2 w-44 ${inputCls}`} />
            </div>
            <select value={filters.status} onChange={(e) => setFilter('status', e.target.value)} className={inputCls}>
              <option value="">All Status</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
            <input type="date" value={filters.from} onChange={(e) => setFilter('from', e.target.value)} className={inputCls} />
            <input type="date" value={filters.to}   onChange={(e) => setFilter('to',   e.target.value)} className={inputCls} />
            <button onClick={() => setFilters({ status: '', from: '', to: '', search: '', page: 1 })}
              className="px-3 py-2 text-sm text-gray-500 dark:text-gray-400 border border-gray-200 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700">
              Clear
            </button>
            <button onClick={handlePrint}
              className="ml-auto flex items-center gap-2 px-3 py-2 text-sm border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700">
              <Printer className="w-4 h-4" /> Print
            </button>
          </div>

          <div className="bg-white dark:bg-[#1e2433] rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 dark:bg-gray-800/50">
                  <tr>
                    {['Intern', 'Date', 'Time In', 'Time Out', 'Hours', 'Status', 'Actions'].map((h) => (
                      <th key={h} className="px-4 py-3 text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {loading
                    ? [...Array(5)].map((_, i) => <SkeletonRow key={i} />)
                    : !logs.length
                      ? <tr><td colSpan={7} className="px-4 py-12 text-center text-gray-400">No logs found.</td></tr>
                      : logs.map((log) => (
                        <tr key={log.id} className="border-t border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/40 transition-colors">
                          <td className="px-4 py-3">
                            <p className="font-medium text-gray-800 dark:text-gray-100">{log.intern_name}</p>
                            {log.hours_rendered != null && <p className="text-xs text-gray-400">{log.hours_rendered}h rendered</p>}
                          </td>
                          <td className="px-4 py-3 text-gray-600 dark:text-gray-400">{format(new Date(log.log_date), 'MMM d, yyyy')}</td>
                          <td className="px-4 py-3 text-gray-600 dark:text-gray-400">{log.time_in  ? format(new Date(log.time_in),  'h:mm a') : '—'}</td>
                          <td className="px-4 py-3 text-gray-600 dark:text-gray-400">{log.time_out ? format(new Date(log.time_out), 'h:mm a') : '—'}</td>
                          <td className="px-4 py-3 text-gray-600 dark:text-gray-400">{log.hours ? `${log.hours}h` : '—'}</td>
                          <td className="px-4 py-3"><Badge status={log.status} /></td>
                          <td className="px-4 py-3">
                            {log.status === 'pending' ? (
                              <div className="flex items-center gap-1.5">
                                <button onClick={() => setApproveTarget(log)}
                                  className="p-1.5 text-gray-400 hover:text-green-600 hover:bg-green-50 dark:hover:bg-green-900/30 rounded-lg transition-colors">
                                  <CheckCircle className="w-4 h-4" />
                                </button>
                                <button onClick={() => setRejectTarget(log)}
                                  className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors">
                                  <XCircle className="w-4 h-4" />
                                </button>
                              </div>
                            ) : <span className="text-xs text-gray-400">—</span>}
                          </td>
                        </tr>
                      ))
                  }
                </tbody>
              </table>
            </div>
            <Pagination meta={meta} page={filters.page} onPageChange={(p) => setFilters(f => ({ ...f, page: p }))} />
          </div>
        </main>
      </div>

      <BackToTop scrollRef={scrollRef} />
      {approveTarget && <ApproveModal log={approveTarget} onClose={() => setApproveTarget(null)} onDone={() => { setApproveTarget(null); load() }} />}
      {rejectTarget  && <RejectModal  log={rejectTarget}  onClose={() => setRejectTarget(null)}  onDone={() => { setRejectTarget(null);  load() }} />}
    </div>
  )
}

export default AttendanceLogs
