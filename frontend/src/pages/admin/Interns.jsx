import { useEffect, useState, useCallback } from 'react'
import { Plus, Pencil, Trash2, Search, X, Loader2, AlertCircle, Users, UserCog, ToggleLeft, ToggleRight, Eye } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { internsApi } from '../../api/internsApi'
import { logsApi } from '../../api/logsApi'
import { supervisorsApi } from '../../api/supervisorsApi'
import { useToast } from '../../context/ToastContext'
import Sidebar from '../../components/Sidebar'
import Header from '../../components/Header'
import Badge from '../../components/ui/Badge'
import Pagination from '../../components/ui/Pagination'
import { format } from 'date-fns'

const InternProfileModal = ({ intern, onClose }) => {
  const [logs, setLogs]       = useState([])
  const [loading, setLoading] = useState(true)
  const pct      = parseFloat(intern.completion_pct ?? 0)
  const barColor = pct >= 100 ? 'bg-green-500' : pct >= 75 ? 'bg-yellow-400' : 'bg-indigo-600'

  useEffect(() => {
    logsApi.getByIntern(intern.id, { per_page: 5 })
      .then((r) => setLogs(r.data.data ?? []))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white dark:bg-[#1e2433] rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center px-6 py-4 border-b border-gray-100 dark:border-gray-700">
          <h2 className="text-base font-semibold text-gray-800 dark:text-gray-100">Intern Profile</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"><X className="w-5 h-5" /></button>
        </div>
        <div className="px-6 py-5 space-y-5">
          <div className="grid grid-cols-2 gap-3 text-sm">
            {[['Name', `${intern.first_name} ${intern.last_name}`],
              ['Email', intern.email],
              ['School', intern.school],
              ['Course', intern.course],
              ['Required Hours', `${intern.required_hours}h`],
            ].map(([label, value]) => (
              <div key={label} className={label === 'School' || label === 'Course' || label === 'Email' ? 'col-span-2' : ''}>
                <p className="text-xs text-gray-400 mb-0.5">{label}</p>
                <p className="text-gray-800 dark:text-gray-100 font-medium">{value}</p>
              </div>
            ))}
          </div>
          <div className="border-t border-gray-100 dark:border-gray-700 pt-4">
            <div className="flex justify-between text-sm mb-2">
              <span className="text-gray-600 dark:text-gray-300 font-medium">{pct.toFixed(1)}% Complete</span>
              <span className="text-gray-400">{intern.hours_rendered}h / {intern.required_hours}h</span>
            </div>
            <div className="w-full bg-gray-100 dark:bg-gray-700 rounded-full h-2.5">
              <div className={`${barColor} h-2.5 rounded-full transition-all duration-500`} style={{ width: `${Math.min(pct, 100)}%` }} />
            </div>
            <p className="text-xs text-gray-400 mt-1.5">{parseFloat(intern.remaining_hours ?? 0).toFixed(2)}h remaining</p>
          </div>
          <div className="border-t border-gray-100 dark:border-gray-700 pt-4">
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">Recent Logs</p>
            {loading ? (
              <div className="space-y-2">{[...Array(3)].map((_, i) => <div key={i} className="h-8 bg-gray-100 dark:bg-gray-700 rounded animate-pulse" />)}</div>
            ) : !logs.length ? (
              <p className="text-sm text-gray-400">No logs yet.</p>
            ) : (
              <div className="space-y-1.5">
                {logs.map((log) => (
                  <div key={log.id} className="flex items-center justify-between text-sm px-3 py-2 bg-gray-50 dark:bg-gray-800/50 rounded-lg">
                    <span className="text-gray-600 dark:text-gray-300">{format(new Date(log.log_date), 'MMM d, yyyy')}</span>
                    <span className="text-gray-500 dark:text-gray-400">{log.hours ? `${log.hours}h` : 'No time-out'}</span>
                    <Badge status={log.status} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

const AssignSupervisorModal = ({ intern, onClose }) => {
  const toast = useToast()
  const [supervisors, setSupervisors] = useState([])
  const [assigned, setAssigned]       = useState([])
  const [loading, setLoading]         = useState(true)
  const [actionId, setActionId]       = useState(null)

  useEffect(() => {
    Promise.all([supervisorsApi.getList(), supervisorsApi.getInternSups(intern.id)])
      .then(([sRes, aRes]) => {
        setSupervisors(sRes.data.data ?? [])
        setAssigned((aRes.data.data ?? []).map((s) => s.id))
      })
      .finally(() => setLoading(false))
  }, [])

  const toggle = async (supId) => {
    setActionId(supId)
    try {
      if (assigned.includes(supId)) {
        await supervisorsApi.unassign(supId, intern.id)
        setAssigned((a) => a.filter((x) => x !== supId))
        toast('Supervisor unassigned.', 'info')
      } else {
        await supervisorsApi.assign(supId, intern.id)
        setAssigned((a) => [...a, supId])
        toast('Supervisor assigned.', 'success')
      }
    } catch (err) {
      toast(err.response?.data?.error ?? 'Something went wrong.', 'error')
    } finally {
      setActionId(null)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white dark:bg-[#1e2433] rounded-2xl shadow-xl w-full max-w-sm" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center px-6 py-4 border-b border-gray-100 dark:border-gray-700">
          <h2 className="text-base font-semibold text-gray-800 dark:text-gray-100">Assign Supervisor</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"><X className="w-5 h-5" /></button>
        </div>
        <div className="px-6 py-2 border-b border-gray-100 dark:border-gray-700">
          <p className="text-xs text-gray-500 dark:text-gray-400 py-2">{intern.first_name} {intern.last_name}</p>
        </div>
        <div className="px-6 py-4 space-y-2 max-h-72 overflow-y-auto">
          {loading ? (
            [...Array(3)].map((_, i) => <div key={i} className="h-10 bg-gray-100 dark:bg-gray-700 rounded animate-pulse" />)
          ) : !supervisors.length ? (
            <p className="text-sm text-gray-400 text-center py-4">No supervisors available.</p>
          ) : supervisors.map((sup) => {
            const isAssigned = assigned.includes(sup.id)
            return (
              <div key={sup.id} className="flex items-center justify-between p-3 rounded-lg border border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50">
                <div>
                  <p className="text-sm font-medium text-gray-800 dark:text-gray-100">{sup.first_name} {sup.last_name}</p>
                  <p className="text-xs text-gray-400">{sup.department}</p>
                </div>
                <button onClick={() => toggle(sup.id)} disabled={actionId === sup.id}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors disabled:opacity-50 ${
                    isAssigned ? 'bg-red-50 text-red-600 hover:bg-red-100 dark:bg-red-900/30 dark:text-red-400'
                               : 'bg-indigo-50 text-indigo-600 hover:bg-indigo-100 dark:bg-indigo-900/30 dark:text-indigo-400'
                  }`}>
                  {actionId === sup.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : isAssigned ? 'Unassign' : 'Assign'}
                </button>
              </div>
            )
          })}
        </div>
        <div className="px-6 py-4 border-t border-gray-100 dark:border-gray-700">
          <button onClick={onClose} className="w-full px-4 py-2 text-sm border border-gray-200 dark:border-gray-600 rounded-lg text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700">Done</button>
        </div>
      </div>
    </div>
  )
}

const EMPTY_FORM = { first_name: '', last_name: '', email: '', password: '', school: '', course: '', required_hours: 486 }

const InternFormModal = ({ intern, onClose, onSaved }) => {
  const isEdit = !!intern
  const toast  = useToast()
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    defaultValues: intern ?? EMPTY_FORM,
  })

  const onSubmit = async (data) => {
    try {
      if (isEdit) await internsApi.update(intern.id, data)
      else        await internsApi.create(data)
      toast(isEdit ? 'Intern updated successfully.' : 'Intern added successfully.', 'success')
      onSaved()
    } catch (err) {
      toast(err.response?.data?.error ?? 'Something went wrong.', 'error')
    }
  }

  const fields = [
    { name: 'first_name',     label: 'First Name',    type: 'text',     required: true },
    { name: 'last_name',      label: 'Last Name',     type: 'text',     required: true },
    { name: 'email',          label: 'Email',         type: 'email',    required: !isEdit },
    { name: 'password',       label: 'Password',      type: 'password', required: !isEdit },
    { name: 'school',         label: 'School',        type: 'text',     required: true },
    { name: 'course',         label: 'Course',        type: 'text',     required: true },
    { name: 'required_hours', label: 'Required Hours',type: 'number',   required: true },
  ]

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white dark:bg-[#1e2433] rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center px-6 py-4 border-b border-gray-100 dark:border-gray-700">
          <h2 className="text-base font-semibold text-gray-800 dark:text-gray-100">{isEdit ? 'Edit Intern' : 'Add Intern'}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={handleSubmit(onSubmit)} className="px-6 py-5 grid grid-cols-2 gap-4">
          {fields.map(({ name, label, type, required }) => {
            if (!required && isEdit) return null
            return (
              <div key={name} className={name === 'school' || name === 'course' ? 'col-span-2' : ''}>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">{label}</label>
                <input type={type}
                  className={`w-full border rounded-lg px-3 py-2 text-sm dark:bg-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent
                    ${errors[name] ? 'border-red-300' : 'border-gray-200 dark:border-gray-600'}`}
                  {...register(name, { required: required ? `${label} is required.` : false })}
                />
                {errors[name] && <p className="text-xs text-red-500 mt-1">{errors[name].message}</p>}
              </div>
            )
          })}
          <div className="col-span-2 flex justify-end gap-3 pt-2 border-t border-gray-100 dark:border-gray-700 mt-2">
            <button type="button" onClick={onClose} className="px-4 py-2 text-sm border border-gray-200 dark:border-gray-600 rounded-lg text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700">Cancel</button>
            <button type="submit" disabled={isSubmitting}
              className="px-4 py-2 text-sm bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium disabled:opacity-50 flex items-center gap-2">
              {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {isEdit ? 'Save Changes' : 'Add Intern'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

const ConfirmModal = ({ message, onConfirm, onClose }) => (
  <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
    <div className="bg-white dark:bg-[#1e2433] rounded-2xl shadow-xl w-full max-w-sm p-6">
      <div className="flex items-start gap-3 mb-5">
        <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
        <p className="text-sm text-gray-700 dark:text-gray-300">{message}</p>
      </div>
      <div className="flex justify-end gap-3">
        <button onClick={onClose} className="px-4 py-2 text-sm border border-gray-200 dark:border-gray-600 rounded-lg text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700">Cancel</button>
        <button onClick={onConfirm} className="px-4 py-2 text-sm bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium">Delete</button>
      </div>
    </div>
  </div>
)

const Interns = () => {
  const [interns, setInterns]   = useState([])
  const [meta, setMeta]         = useState(null)
  const [loading, setLoading]   = useState(true)
  const [search, setSearch]     = useState('')
  const [page, setPage]         = useState(1)
  const [modal, setModal]               = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [assignTarget, setAssignTarget] = useState(null)
  const [viewTarget, setViewTarget]     = useState(null)
  const [togglingId, setTogglingId]     = useState(null)
  const toast = useToast()

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await internsApi.getAll({ search, page })
      setInterns(res.data.data)
      setMeta(res.data.meta)
    } finally {
      setLoading(false)
    }
  }, [search, page])

  useEffect(() => { load() }, [load])

  const handleDelete = async () => {
    await internsApi.remove(deleteTarget.id)
    setDeleteTarget(null)
    load()
  }

  const handleToggleActive = async (intern) => {
    setTogglingId(intern.id)
    try {
      await internsApi.toggleActive(intern.id)
      toast(intern.is_active ? 'Intern deactivated.' : 'Intern activated.', 'success')
      load()
    } catch (err) {
      toast(err.response?.data?.error ?? 'Something went wrong.', 'error')
    } finally {
      setTogglingId(null)
    }
  }

  const SkeletonRow = () => (
    <tr>{[...Array(6)].map((_, i) => <td key={i} className="px-4 py-3"><div className="h-4 bg-gray-100 dark:bg-gray-700 rounded animate-pulse" /></td>)}</tr>
  )

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-[#0f1117]">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header title="Interns" />
        <main className="flex-1 overflow-y-auto p-6 space-y-4">

          <div className="flex items-center justify-between gap-3">
            <div className="relative w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input type="text" placeholder="Search interns..." value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1) }}
                className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 dark:border-gray-600 dark:bg-[#1e2433] dark:text-gray-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
            <button onClick={() => setModal('add')}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg transition-colors">
              <Plus className="w-4 h-4" /> Add Intern
            </button>
          </div>

          <div className="bg-white dark:bg-[#1e2433] rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 dark:bg-gray-800/50">
                  <tr>
                    {['Name', 'Email', 'School / Course', 'Progress', 'Status', 'Actions'].map((h) => (
                      <th key={h} className="px-4 py-3 text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {loading
                    ? [...Array(5)].map((_, i) => <SkeletonRow key={i} />)
                    : !interns.length
                      ? <tr><td colSpan={6} className="px-4 py-16 text-center">
                          <div className="flex flex-col items-center gap-3">
                            <div className="p-4 rounded-full bg-gray-100 dark:bg-gray-700">
                              <Users className="w-8 h-8 text-gray-300 dark:text-gray-500" />
                            </div>
                            <p className="text-sm text-gray-400">No interns found.</p>
                            <button onClick={() => setModal('add')} className="text-sm text-indigo-600 hover:text-indigo-700 font-medium">Add your first intern</button>
                          </div>
                        </td></tr>
                      : interns.map((intern) => (
                        <tr key={intern.id} className="border-t border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/40 transition-colors">
                          <td className="px-4 py-3 font-medium text-gray-800 dark:text-gray-100">{intern.first_name} {intern.last_name}</td>
                          <td className="px-4 py-3 text-gray-500 dark:text-gray-400">{intern.email}</td>
                          <td className="px-4 py-3 text-gray-600 dark:text-gray-400">
                            <p className="truncate max-w-[180px]">{intern.school}</p>
                            <p className="text-xs text-gray-400 truncate max-w-[180px]">{intern.course}</p>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <div className="w-20 bg-gray-100 dark:bg-gray-700 rounded-full h-1.5">
                                <div className="bg-indigo-600 h-1.5 rounded-full" style={{ width: `${Math.min(intern.completion_pct ?? 0, 100)}%` }} />
                              </div>
                              <span className="text-xs text-gray-500 dark:text-gray-400">{parseFloat(intern.completion_pct ?? 0).toFixed(0)}%</span>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <Badge status={intern.is_active ? 'approved' : 'rejected'} />
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <button onClick={() => setViewTarget(intern)} className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg transition-colors" title="View Profile">
                                <Eye className="w-4 h-4" />
                              </button>
                              <button onClick={() => setModal(intern)} className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 rounded-lg transition-colors" title="Edit">
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button onClick={() => setAssignTarget(intern)} className="p-1.5 text-gray-400 hover:text-purple-600 hover:bg-purple-50 dark:hover:bg-purple-900/30 rounded-lg transition-colors" title="Assign Supervisor">
                                <UserCog className="w-4 h-4" />
                              </button>
                              <button onClick={() => handleToggleActive(intern)} disabled={togglingId === intern.id}
                                className={`p-1.5 rounded-lg transition-colors disabled:opacity-40 ${
                                  intern.is_active
                                    ? 'text-gray-400 hover:text-yellow-600 hover:bg-yellow-50 dark:hover:bg-yellow-900/30'
                                    : 'text-gray-400 hover:text-green-600 hover:bg-green-50 dark:hover:bg-green-900/30'
                                }`} title={intern.is_active ? 'Deactivate' : 'Activate'}>
                                {togglingId === intern.id
                                  ? <Loader2 className="w-4 h-4 animate-spin" />
                                  : intern.is_active ? <ToggleRight className="w-4 h-4" /> : <ToggleLeft className="w-4 h-4" />}
                              </button>
                              <button onClick={() => setDeleteTarget(intern)} className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors" title="Delete">
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                  }
                </tbody>
              </table>
            </div>
            <Pagination meta={meta} page={page} onPageChange={setPage} />
          </div>
        </main>
      </div>

      {viewTarget   && <InternProfileModal intern={viewTarget} onClose={() => setViewTarget(null)} />}
      {modal        && <InternFormModal intern={modal === 'add' ? null : modal} onClose={() => setModal(null)} onSaved={() => { setModal(null); load() }} />}
      {deleteTarget && <ConfirmModal message={`Delete ${deleteTarget.first_name} ${deleteTarget.last_name}? This cannot be undone.`} onConfirm={handleDelete} onClose={() => setDeleteTarget(null)} />}
      {assignTarget && <AssignSupervisorModal intern={assignTarget} onClose={() => setAssignTarget(null)} />}
    </div>
  )
}

export default Interns
