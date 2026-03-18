import { useEffect, useState, useCallback, useRef } from 'react'
import { Clock, LogIn, LogOut, Loader2, X, Trash2, AlertCircle, FileText, Plus, Printer } from 'lucide-react'
import { logsApi } from '../../api/logsApi'
import { leaveApi } from '../../api/leaveApi'
import { internsApi } from '../../api/internsApi'
import { useToast } from '../../context/ToastContext'
import Sidebar from '../../components/Sidebar'
import Header from '../../components/Header'
import Badge from '../../components/ui/Badge'
import Pagination from '../../components/ui/Pagination'
import BackToTop from '../../components/ui/BackToTop'
import { format } from 'date-fns'

const ConfirmModal = ({ message, onConfirm, onClose, confirmLabel = 'Confirm', danger = true }) => (
  <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
    <div className="bg-white dark:bg-[#1e2433] rounded-2xl shadow-xl w-full max-w-sm p-6">
      <div className="flex items-start gap-3 mb-5">
        <AlertCircle className={`w-5 h-5 shrink-0 mt-0.5 ${danger ? 'text-red-500' : 'text-indigo-500'}`} />
        <p className="text-sm text-gray-700 dark:text-gray-300">{message}</p>
      </div>
      <div className="flex justify-end gap-3">
        <button onClick={onClose} className="px-4 py-2 text-sm border border-gray-200 dark:border-gray-600 rounded-lg text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700">Cancel</button>
        <button onClick={onConfirm}
          className={`px-4 py-2 text-sm text-white rounded-lg font-medium ${danger ? 'bg-red-600 hover:bg-red-700' : 'bg-indigo-600 hover:bg-indigo-700'}`}>
          {confirmLabel}
        </button>
      </div>
    </div>
  </div>
)

const LogDetailModal = ({ log, onClose }) => (
  <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={onClose}>
    <div className="bg-white dark:bg-[#1e2433] rounded-2xl shadow-xl w-full max-w-sm" onClick={(e) => e.stopPropagation()}>
      <div className="flex justify-between items-center px-6 py-4 border-b border-gray-100 dark:border-gray-700">
        <h2 className="text-base font-semibold text-gray-800 dark:text-gray-100">Log Details</h2>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"><X className="w-5 h-5" /></button>
      </div>
      <div className="px-6 py-5 space-y-3 text-sm">
        {[['Date', format(new Date(log.log_date), 'MMMM d, yyyy')],
          ['Time In',  log.time_in  ? format(new Date(log.time_in),  'h:mm a') : '—'],
          ['Time Out', log.time_out ? format(new Date(log.time_out), 'h:mm a') : '—'],
          ['Hours',    log.hours ? `${log.hours}h` : '—'],
        ].map(([label, value]) => (
          <div key={label} className="flex justify-between">
            <span className="text-gray-500 dark:text-gray-400">{label}</span>
            <span className="text-gray-800 dark:text-gray-100 font-medium">{value}</span>
          </div>
        ))}
        <div className="flex justify-between items-center">
          <span className="text-gray-500 dark:text-gray-400">Status</span>
          <Badge status={log.status} />
        </div>
        <div className="pt-3 border-t border-gray-100 dark:border-gray-700">
          <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1.5">Remarks</p>
          {log.remarks
            ? <p className="text-sm text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-800/50 rounded-lg px-3 py-2">{log.remarks}</p>
            : <p className="text-sm text-gray-400 italic">No remarks.</p>}
        </div>
      </div>
    </div>
  </div>
)

const LeaveModal = ({ onClose, onDone }) => {
  const [date, setDate]     = useState('')
  const [reason, setReason] = useState('')
  const [loading, setLoading] = useState(false)
  const toast = useToast()

  const handleSubmit = async () => {
    if (!date || !reason.trim()) return
    setLoading(true)
    try {
      await leaveApi.submit({ request_date: date, reason: reason.trim() })
      toast('Leave request submitted.', 'success')
      onDone()
    } catch (err) {
      toast(err.response?.data?.error ?? 'Something went wrong.', 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-[#1e2433] rounded-2xl shadow-xl w-full max-w-sm">
        <div className="flex justify-between items-center px-6 py-4 border-b border-gray-100 dark:border-gray-700">
          <h2 className="text-base font-semibold text-gray-800 dark:text-gray-100">File Leave Request</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"><X className="w-5 h-5" /></button>
        </div>
        <div className="px-6 py-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Date</label>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)}
              className="w-full border border-gray-200 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Reason</label>
            <textarea rows={4} value={reason} onChange={(e) => setReason(e.target.value)}
              placeholder="Explain the reason for your leave..."
              className="w-full border border-gray-200 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none" />
          </div>
          <div className="flex justify-end gap-3 pt-1 border-t border-gray-100 dark:border-gray-700">
            <button onClick={onClose} className="px-4 py-2 text-sm border border-gray-200 dark:border-gray-600 rounded-lg text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700">Cancel</button>
            <button onClick={handleSubmit} disabled={!date || !reason.trim() || loading}
              className="px-4 py-2 text-sm bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium disabled:opacity-50 flex items-center gap-2">
              {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />} Submit
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

const MyLogs = () => {
  const [tab, setTab]             = useState('logs') // 'logs' | 'leave'
  const [logs, setLogs]           = useState([])
  const [meta, setMeta]           = useState(null)
  const [loading, setLoading]     = useState(true)
  const [internId, setInternId]   = useState(null)
  const [todayLog, setTodayLog]   = useState(null)
  const [timingIn, setTimingIn]   = useState(false)
  const [timingOut, setTimingOut] = useState(false)
  const [page, setPage]           = useState(1)
  const [deletingId, setDeletingId]         = useState(null)
  const [confirmDelete, setConfirmDelete]   = useState(null)
  const [confirmTimeOut, setConfirmTimeOut] = useState(false)
  const [actionError, setActionError]       = useState('')
  const [selectedLog, setSelectedLog]       = useState(null)
  const [showLeaveModal, setShowLeaveModal] = useState(false)

  // Leave requests state
  const [leaves, setLeaves]         = useState([])
  const [leaveMeta, setLeaveMeta]   = useState(null)
  const [leavePage, setLeavePage]   = useState(1)
  const [leaveLoading, setLeaveLoading] = useState(false)
  const [cancelTarget, setCancelTarget] = useState(null)

  const toast     = useToast()
  const scrollRef = useRef(null)
  const today     = format(new Date(), 'yyyy-MM-dd')

  useEffect(() => {
    internsApi.getMyProfile()
      .then((res) => setInternId(res.data.data?.intern?.id))
      .catch(() => {})
  }, [])

  const loadLogs = useCallback(async () => {
    if (!internId) return
    setLoading(true)
    try {
      const res = await logsApi.getByIntern(internId, { page })
      setLogs(res.data.data)
      setMeta(res.data.meta)
      setTodayLog(res.data.data.find((l) => l.log_date === today) ?? null)
    } finally {
      setLoading(false)
    }
  }, [internId, page, today])

  const loadLeaves = useCallback(async () => {
    setLeaveLoading(true)
    try {
      const res = await leaveApi.getMy({ page: leavePage })
      setLeaves(res.data.data ?? [])
      setLeaveMeta(res.data.meta)
    } finally {
      setLeaveLoading(false)
    }
  }, [leavePage])

  useEffect(() => { loadLogs() }, [loadLogs])
  useEffect(() => { if (tab === 'leave') loadLeaves() }, [tab, loadLeaves])

  const handleTimeIn = async () => {
    setActionError('')
    setTimingIn(true)
    try {
      await logsApi.timeIn({ date: today, time_in: format(new Date(), 'HH:mm') })
      toast('Time in recorded.', 'success')
      loadLogs()
    } catch (err) {
      setActionError(err.response?.data?.error ?? 'Something went wrong.')
    } finally {
      setTimingIn(false)
    }
  }

  const handleTimeOut = async () => {
    setConfirmTimeOut(false)
    setActionError('')
    setTimingOut(true)
    try {
      await logsApi.timeOut({ log_id: todayLog.id, time_out: format(new Date(), 'HH:mm') })
      toast('Time out recorded.', 'success')
      loadLogs()
    } catch (err) {
      setActionError(err.response?.data?.error ?? 'Something went wrong.')
    } finally {
      setTimingOut(false)
    }
  }

  const handleDeleteLog = async (log) => {
    setDeletingId(log.id)
    try {
      await logsApi.deletePending(log.id)
      toast('Log deleted.', 'success')
      setConfirmDelete(null)
      loadLogs()
    } catch (err) {
      toast(err.response?.data?.error ?? 'Something went wrong.', 'error')
    } finally {
      setDeletingId(null)
    }
  }

  const handleCancelLeave = async (req) => {
    try {
      await leaveApi.cancel(req.id)
      toast('Leave request cancelled.', 'success')
      setCancelTarget(null)
      loadLeaves()
    } catch (err) {
      toast(err.response?.data?.error ?? 'Something went wrong.', 'error')
    }
  }

  const handlePrint = () => {
    const rows = logs.map((l) => `
      <tr>
        <td>${format(new Date(l.log_date), 'MMM d, yyyy')}</td>
        <td>${l.time_in ? format(new Date(l.time_in), 'h:mm a') : '—'}</td>
        <td>${l.time_out ? format(new Date(l.time_out), 'h:mm a') : '—'}</td>
        <td>${l.hours ? l.hours + 'h' : '—'}</td>
        <td>${l.status}</td>
        <td>${l.remarks ?? '—'}</td>
      </tr>`).join('')
    const win = window.open('', '_blank')
    win.document.write(`<html><head><title>My Attendance Logs</title>
      <style>body{font-family:sans-serif;font-size:12px;padding:20px}h2{margin-bottom:12px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #ddd;padding:6px 10px;text-align:left}th{background:#f3f4f6;font-weight:600;text-transform:uppercase;font-size:11px}tr:nth-child(even){background:#f9fafb}</style>
      </head><body><h2>My Attendance Logs — ${new Date().toLocaleDateString()}</h2>
      <table><thead><tr><th>Date</th><th>Time In</th><th>Time Out</th><th>Hours</th><th>Status</th><th>Remarks</th></tr></thead>
      <tbody>${rows}</tbody></table></body></html>`)
    win.document.close()
    win.print()
  }

  const SkeletonRow = ({ cols }) => (
    <tr>{[...Array(cols)].map((_, i) => <td key={i} className="px-4 py-3"><div className="h-4 bg-gray-100 dark:bg-gray-700 rounded animate-pulse" /></td>)}</tr>
  )

  return (
    <>
    <div className="flex h-screen bg-gray-50 dark:bg-[#0f1117]">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header title="My Attendance Logs" />
        <main ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-5">

          {/* Time In / Out Card */}
          <div className="bg-white dark:bg-[#1e2433] rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm p-5">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-lg bg-indigo-50 dark:bg-indigo-900/30">
                  <Clock className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-800 dark:text-gray-100">Today — {format(new Date(), 'MMMM d, yyyy')}</p>
                  {todayLog ? (
                    <p className="text-xs text-gray-400 mt-0.5">
                      Time In: {format(new Date(todayLog.time_in), 'h:mm a')}
                      {todayLog.time_out && ` · Time Out: ${format(new Date(todayLog.time_out), 'h:mm a')}`}
                      {todayLog.hours && ` · ${todayLog.hours}h`}
                    </p>
                  ) : (
                    <p className="text-xs text-gray-400 mt-0.5">No log for today yet.</p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                {actionError && <p className="text-xs text-red-500">{actionError}</p>}
                {!todayLog && (
                  <button onClick={handleTimeIn} disabled={timingIn}
                    className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-medium rounded-lg transition-colors">
                    {timingIn ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogIn className="w-4 h-4" />} Time In
                  </button>
                )}
                {todayLog && !todayLog.time_out && (
                  <button onClick={() => setConfirmTimeOut(true)} disabled={timingOut}
                    className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white text-sm font-medium rounded-lg transition-colors">
                    {timingOut ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogOut className="w-4 h-4" />} Time Out
                  </button>
                )}
                {todayLog && todayLog.time_out && <Badge status={todayLog.status} />}
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex items-center gap-1 border-b border-gray-200 dark:border-gray-700">
            {[['logs', 'Attendance History'], ['leave', 'Leave Requests']].map(([key, label]) => (
              <button key={key} onClick={() => setTab(key)}
                className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                  tab === key
                    ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                    : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
                }`}>
                {label}
              </button>
            ))}
          </div>

          {/* Attendance Logs Tab */}
          {tab === 'logs' && (
            <div className="bg-white dark:bg-[#1e2433] rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-200">Attendance History</h2>
                <button onClick={handlePrint}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-gray-500 dark:text-gray-400 border border-gray-200 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700">
                  <Printer className="w-3.5 h-3.5" /> Print
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-gray-50 dark:bg-gray-800/50">
                    <tr>
                      {['Date', 'Time In', 'Time Out', 'Hours', 'Status', 'Remarks', ''].map((h) => (
                        <th key={h} className="px-4 py-3 text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {loading
                      ? [...Array(5)].map((_, i) => <SkeletonRow key={i} cols={7} />)
                      : !logs.length
                        ? <tr><td colSpan={7} className="px-4 py-12 text-center text-gray-400">No attendance logs yet.</td></tr>
                        : logs.map((log) => (
                          <tr key={log.id} onClick={() => setSelectedLog(log)}
                            className="border-t border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/40 transition-colors cursor-pointer">
                            <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{format(new Date(log.log_date), 'MMM d, yyyy')}</td>
                            <td className="px-4 py-3 text-gray-600 dark:text-gray-400">{log.time_in  ? format(new Date(log.time_in),  'h:mm a') : '—'}</td>
                            <td className="px-4 py-3 text-gray-600 dark:text-gray-400">{log.time_out ? format(new Date(log.time_out), 'h:mm a') : '—'}</td>
                            <td className="px-4 py-3 text-gray-600 dark:text-gray-400">{log.hours ? `${log.hours}h` : '—'}</td>
                            <td className="px-4 py-3"><Badge status={log.status} /></td>
                            <td className="px-4 py-3 text-gray-400 text-xs">{log.remarks ?? '—'}</td>
                            <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                              {log.status === 'pending' && (
                                <button onClick={() => setConfirmDelete(log)} disabled={deletingId === log.id}
                                  className="p-1.5 text-gray-300 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors disabled:opacity-40">
                                  {deletingId === log.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                                </button>
                              )}
                            </td>
                          </tr>
                        ))
                    }
                  </tbody>
                </table>
              </div>
              <Pagination meta={meta} page={page} onPageChange={setPage} />
            </div>
          )}

          {/* Leave Requests Tab */}
          {tab === 'leave' && (
            <div className="bg-white dark:bg-[#1e2433] rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-gray-400" />
                  <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-200">Leave Requests</h2>
                </div>
                <button onClick={() => setShowLeaveModal(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors">
                  <Plus className="w-3.5 h-3.5" /> File Request
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-gray-50 dark:bg-gray-800/50">
                    <tr>
                      {['Date', 'Reason', 'Status', 'Remarks', ''].map((h) => (
                        <th key={h} className="px-4 py-3 text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {leaveLoading
                      ? [...Array(3)].map((_, i) => <SkeletonRow key={i} cols={5} />)
                      : !leaves.length
                        ? <tr><td colSpan={5} className="px-4 py-12 text-center text-gray-400">No leave requests yet.</td></tr>
                        : leaves.map((req) => (
                          <tr key={req.id} className="border-t border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/40 transition-colors">
                            <td className="px-4 py-3 text-gray-700 dark:text-gray-300 whitespace-nowrap">{format(new Date(req.request_date), 'MMM d, yyyy')}</td>
                            <td className="px-4 py-3 text-gray-600 dark:text-gray-400 max-w-[240px]">
                              <p className="truncate">{req.reason}</p>
                            </td>
                            <td className="px-4 py-3"><Badge status={req.status} /></td>
                            <td className="px-4 py-3 text-gray-400 text-xs">{req.remarks ?? '—'}</td>
                            <td className="px-4 py-3">
                              {req.status === 'pending' && (
                                <button onClick={() => setCancelTarget(req)}
                                  className="p-1.5 text-gray-300 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors">
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </td>
                          </tr>
                        ))
                    }
                  </tbody>
                </table>
              </div>
              <Pagination meta={leaveMeta} page={leavePage} onPageChange={setLeavePage} />
            </div>
          )}

        </main>
      </div>
    </div>

    <BackToTop scrollRef={scrollRef} />

    {selectedLog    && <LogDetailModal log={selectedLog} onClose={() => setSelectedLog(null)} />}
    {showLeaveModal && <LeaveModal onClose={() => setShowLeaveModal(false)} onDone={() => { setShowLeaveModal(false); loadLeaves() }} />}
    {confirmDelete  && (
      <ConfirmModal
        message={`Delete the log for ${format(new Date(confirmDelete.log_date), 'MMM d, yyyy')}? This cannot be undone.`}
        onConfirm={() => handleDeleteLog(confirmDelete)}
        onClose={() => setConfirmDelete(null)}
        confirmLabel="Delete"
      />
    )}
    {cancelTarget && (
      <ConfirmModal
        message={`Cancel your leave request for ${format(new Date(cancelTarget.request_date), 'MMM d, yyyy')}?`}
        onConfirm={() => handleCancelLeave(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        confirmLabel="Cancel Request"
      />
    )}
    {confirmTimeOut && (
      <ConfirmModal
        message="Are you sure you want to time out now?"
        onConfirm={handleTimeOut}
        onClose={() => setConfirmTimeOut(false)}
        confirmLabel="Time Out"
        danger={false}
      />
    )}
    </>
  )
}

export default MyLogs
