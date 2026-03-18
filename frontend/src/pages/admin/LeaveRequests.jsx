import { useEffect, useState, useCallback, useRef } from 'react'
import { CheckCircle, XCircle, Loader2, FileText, X } from 'lucide-react'
import { leaveApi } from '../../api/leaveApi'
import { useToast } from '../../context/ToastContext'
import Sidebar from '../../components/Sidebar'
import Header from '../../components/Header'
import Badge from '../../components/ui/Badge'
import Pagination from '../../components/ui/Pagination'
import BackToTop from '../../components/ui/BackToTop'
import { format } from 'date-fns'

const ReviewModal = ({ request, action, onClose, onDone }) => {
  const [remarks, setRemarks] = useState('')
  const [loading, setLoading] = useState(false)
  const toast = useToast()
  const isReject = action === 'reject'

  const handleSubmit = async () => {
    if (isReject && !remarks.trim()) return
    setLoading(true)
    try {
      if (isReject) await leaveApi.reject(request.id, { remarks })
      else          await leaveApi.approve(request.id, { remarks: remarks.trim() || undefined })
      toast(`Leave request ${isReject ? 'rejected' : 'approved'}.`, 'success')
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
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-base font-semibold text-gray-800 dark:text-gray-100">
            {isReject ? 'Reject' : 'Approve'} Leave Request
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"><X className="w-5 h-5" /></button>
        </div>
        <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">
          {request.intern_name} — {format(new Date(request.request_date), 'MMM d, yyyy')}
        </p>
        <div className="mb-4 px-3 py-2.5 bg-gray-50 dark:bg-gray-800/50 rounded-lg">
          <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Reason</p>
          <p className="text-sm text-gray-700 dark:text-gray-300">{request.reason}</p>
        </div>
        <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
          Remarks {isReject ? '(required)' : '(optional)'}
        </label>
        <textarea rows={3} value={remarks} onChange={(e) => setRemarks(e.target.value)}
          placeholder={isReject ? 'Reason for rejection...' : 'Add a note...'}
          className="w-full border border-gray-200 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none" />
        <div className="flex justify-end gap-3 mt-4">
          <button onClick={onClose} className="px-4 py-2 text-sm border border-gray-200 dark:border-gray-600 rounded-lg text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700">Cancel</button>
          <button onClick={handleSubmit} disabled={(isReject && !remarks.trim()) || loading}
            className={`px-4 py-2 text-sm text-white rounded-lg font-medium disabled:opacity-50 flex items-center gap-2 ${isReject ? 'bg-red-600 hover:bg-red-700' : 'bg-green-600 hover:bg-green-700'}`}>
            {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            {isReject ? 'Reject' : 'Approve'}
          </button>
        </div>
      </div>
    </div>
  )
}

const LeaveRequests = () => {
  const [requests, setRequests] = useState([])
  const [meta, setMeta]         = useState(null)
  const [loading, setLoading]   = useState(true)
  const [reviewTarget, setReviewTarget] = useState(null) // { request, action }
  const [filters, setFilters]   = useState({ status: '', page: 1 })
  const toast     = useToast()
  const scrollRef = useRef(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== ''))
      const res    = await leaveApi.getAll(params)
      setRequests(res.data.data ?? [])
      setMeta(res.data.meta)
    } finally {
      setLoading(false)
    }
  }, [filters])

  useEffect(() => { load() }, [load])

  const SkeletonRow = () => (
    <tr>{[...Array(5)].map((_, i) => <td key={i} className="px-4 py-3"><div className="h-4 bg-gray-100 dark:bg-gray-700 rounded animate-pulse" /></td>)}</tr>
  )

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-[#0f1117]">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header title="Leave Requests" />
        <main ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-4">

          <div className="flex items-center gap-3">
            <select value={filters.status} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value, page: 1 }))}
              className="border border-gray-200 dark:border-gray-600 dark:bg-[#1e2433] dark:text-gray-100 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500">
              <option value="">All Status</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          <div className="bg-white dark:bg-[#1e2433] rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-700 flex items-center gap-2">
              <FileText className="w-4 h-4 text-gray-400" />
              <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-200">Leave Requests</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 dark:bg-gray-800/50">
                  <tr>
                    {['Intern', 'Date', 'Reason', 'Status', 'Actions'].map((h) => (
                      <th key={h} className="px-4 py-3 text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {loading
                    ? [...Array(5)].map((_, i) => <SkeletonRow key={i} />)
                    : !requests.length
                      ? <tr><td colSpan={5} className="px-4 py-12 text-center text-gray-400">No leave requests found.</td></tr>
                      : requests.map((req) => (
                        <tr key={req.id} className="border-t border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/40 transition-colors">
                          <td className="px-4 py-3 font-medium text-gray-800 dark:text-gray-100">{req.intern_name}</td>
                          <td className="px-4 py-3 text-gray-600 dark:text-gray-400 whitespace-nowrap">{format(new Date(req.request_date), 'MMM d, yyyy')}</td>
                          <td className="px-4 py-3 text-gray-600 dark:text-gray-400 max-w-[260px]">
                            <p className="truncate">{req.reason}</p>
                            {req.remarks && <p className="text-xs text-gray-400 truncate mt-0.5">Remarks: {req.remarks}</p>}
                          </td>
                          <td className="px-4 py-3"><Badge status={req.status} /></td>
                          <td className="px-4 py-3">
                            {req.status === 'pending' && (
                              <div className="flex items-center gap-1.5">
                                <button onClick={() => setReviewTarget({ request: req, action: 'approve' })}
                                  className="p-1.5 text-gray-400 hover:text-green-600 hover:bg-green-50 dark:hover:bg-green-900/30 rounded-lg transition-colors">
                                  <CheckCircle className="w-4 h-4" />
                                </button>
                                <button onClick={() => setReviewTarget({ request: req, action: 'reject' })}
                                  className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors">
                                  <XCircle className="w-4 h-4" />
                                </button>
                              </div>
                            )}
                            {req.status !== 'pending' && <span className="text-xs text-gray-400">—</span>}
                          </td>
                        </tr>
                      ))
                  }
                </tbody>
              </table>
            </div>
            <Pagination meta={meta} page={filters.page} onPageChange={(p) => setFilters((f) => ({ ...f, page: p }))} />
          </div>
        </main>
      </div>

      <BackToTop scrollRef={scrollRef} />
      {reviewTarget && (
        <ReviewModal
          request={reviewTarget.request}
          action={reviewTarget.action}
          onClose={() => setReviewTarget(null)}
          onDone={() => { setReviewTarget(null); load() }}
        />
      )}
    </div>
  )
}

export default LeaveRequests
