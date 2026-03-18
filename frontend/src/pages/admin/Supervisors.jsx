import { useEffect, useState, useCallback } from 'react'
import { Plus, Pencil, Trash2, Search, X, Loader2, AlertCircle, UserCog } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { supervisorsApi } from '../../api/supervisorsApi'
import { useToast } from '../../context/ToastContext'
import Sidebar from '../../components/Sidebar'
import Header from '../../components/Header'
import Pagination from '../../components/ui/Pagination'

const EMPTY_FORM = { first_name: '', last_name: '', email: '', password: '', department: '' }

const SupervisorFormModal = ({ supervisor, onClose, onSaved }) => {
  const isEdit = !!supervisor
  const toast  = useToast()
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    defaultValues: supervisor ?? EMPTY_FORM,
  })

  const onSubmit = async (data) => {
    try {
      if (isEdit) await supervisorsApi.update(supervisor.id, data)
      else        await supervisorsApi.create(data)
      toast(isEdit ? 'Supervisor updated.' : 'Supervisor added.', 'success')
      onSaved()
    } catch (err) {
      toast(err.response?.data?.error ?? 'Something went wrong.', 'error')
    }
  }

  const fields = [
    { name: 'first_name', label: 'First Name',  type: 'text',     required: true },
    { name: 'last_name',  label: 'Last Name',   type: 'text',     required: true },
    { name: 'email',      label: 'Email',       type: 'email',    required: !isEdit },
    { name: 'password',   label: 'Password',    type: 'password', required: !isEdit },
    { name: 'department', label: 'Department',  type: 'text',     required: true, full: true },
  ]

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white dark:bg-[#1e2433] rounded-2xl shadow-xl w-full max-w-md" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center px-6 py-4 border-b border-gray-100 dark:border-gray-700">
          <h2 className="text-base font-semibold text-gray-800 dark:text-gray-100">{isEdit ? 'Edit Supervisor' : 'Add Supervisor'}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={handleSubmit(onSubmit)} className="px-6 py-5 grid grid-cols-2 gap-4">
          {fields.map(({ name, label, type, required, full }) => {
            if (!required && isEdit) return null
            return (
              <div key={name} className={full ? 'col-span-2' : ''}>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">{label}</label>
                <input type={type}
                  className={`w-full border rounded-lg px-3 py-2 text-sm dark:bg-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${errors[name] ? 'border-red-300' : 'border-gray-200 dark:border-gray-600'}`}
                  {...register(name, { required: required ? `${label} is required.` : false })}
                />
                {errors[name] && <p className="text-xs text-red-500 mt-1">{errors[name].message}</p>}
              </div>
            )
          })}
          <div className="col-span-2 flex justify-end gap-3 pt-2 border-t border-gray-100 dark:border-gray-700">
            <button type="button" onClick={onClose} className="px-4 py-2 text-sm border border-gray-200 dark:border-gray-600 rounded-lg text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700">Cancel</button>
            <button type="submit" disabled={isSubmitting}
              className="px-4 py-2 text-sm bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium disabled:opacity-50 flex items-center gap-2">
              {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {isEdit ? 'Save Changes' : 'Add Supervisor'}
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

const Supervisors = () => {
  const [supervisors, setSupervisors] = useState([])
  const [meta, setMeta]               = useState(null)
  const [loading, setLoading]         = useState(true)
  const [search, setSearch]           = useState('')
  const [page, setPage]               = useState(1)
  const [modal, setModal]             = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const toast = useToast()

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await supervisorsApi.getAll({ search, page })
      setSupervisors(res.data.data)
      setMeta(res.data.meta)
    } finally {
      setLoading(false)
    }
  }, [search, page])

  useEffect(() => { load() }, [load])

  const handleDelete = async () => {
    try {
      await supervisorsApi.remove(deleteTarget.id)
      toast('Supervisor deleted.', 'success')
      setDeleteTarget(null)
      load()
    } catch (err) {
      toast(err.response?.data?.error ?? 'Failed to delete.', 'error')
    }
  }

  const SkeletonRow = () => (
    <tr>{[...Array(5)].map((_, i) => <td key={i} className="px-4 py-3"><div className="h-4 bg-gray-100 dark:bg-gray-700 rounded animate-pulse" /></td>)}</tr>
  )

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-[#0f1117]">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header title="Supervisors" />
        <main className="flex-1 overflow-y-auto p-6 space-y-4">

          <div className="flex items-center justify-between gap-3">
            <div className="relative w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input type="text" placeholder="Search supervisors..." value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1) }}
                className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 dark:border-gray-600 dark:bg-[#1e2433] dark:text-gray-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
            <button onClick={() => setModal('add')}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg transition-colors">
              <Plus className="w-4 h-4" /> Add Supervisor
            </button>
          </div>

          <div className="bg-white dark:bg-[#1e2433] rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 dark:bg-gray-800/50">
                  <tr>
                    {['Name', 'Email', 'Department', 'Status', 'Actions'].map((h) => (
                      <th key={h} className="px-4 py-3 text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {loading
                    ? [...Array(5)].map((_, i) => <SkeletonRow key={i} />)
                    : !supervisors.length
                      ? <tr><td colSpan={5} className="px-4 py-16 text-center">
                          <div className="flex flex-col items-center gap-3">
                            <div className="p-4 rounded-full bg-gray-100 dark:bg-gray-700"><UserCog className="w-8 h-8 text-gray-300 dark:text-gray-500" /></div>
                            <p className="text-sm text-gray-400">No supervisors found.</p>
                            <button onClick={() => setModal('add')} className="text-sm text-indigo-600 hover:text-indigo-700 font-medium">Add your first supervisor</button>
                          </div>
                        </td></tr>
                      : supervisors.map((sup) => (
                        <tr key={sup.id} className="border-t border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/40 transition-colors">
                          <td className="px-4 py-3 font-medium text-gray-800 dark:text-gray-100">{sup.first_name} {sup.last_name}</td>
                          <td className="px-4 py-3 text-gray-500 dark:text-gray-400">{sup.email}</td>
                          <td className="px-4 py-3 text-gray-600 dark:text-gray-400">{sup.department}</td>
                          <td className="px-4 py-3">
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${sup.is_active ? 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-400' : 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-400'}`}>
                              {sup.is_active ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <button onClick={() => setModal(sup)} className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 rounded-lg transition-colors">
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button onClick={() => setDeleteTarget(sup)} className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors">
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

      {modal        && <SupervisorFormModal supervisor={modal === 'add' ? null : modal} onClose={() => setModal(null)} onSaved={() => { setModal(null); load() }} />}
      {deleteTarget && <ConfirmModal message={`Delete ${deleteTarget.first_name} ${deleteTarget.last_name}? This cannot be undone.`} onConfirm={handleDelete} onClose={() => setDeleteTarget(null)} />}
    </div>
  )
}

export default Supervisors
