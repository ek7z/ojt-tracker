import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { User, Pencil, X, Loader2 } from 'lucide-react'
import { internsApi } from '../../api/internsApi'
import { useToast } from '../../context/ToastContext'
import Sidebar from '../../components/Sidebar'
import Header from '../../components/Header'

const EditProfileModal = ({ intern, onClose, onSaved }) => {
  const toast = useToast()
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    defaultValues: {
      first_name:     intern.first_name,
      last_name:      intern.last_name,
      school:         intern.school,
      course:         intern.course,
      required_hours: intern.required_hours,
    },
  })

  const onSubmit = async (data) => {
    try {
      await internsApi.update(intern.id, data)
      toast('Profile updated successfully.', 'success')
      onSaved()
    } catch (err) {
      toast(err.response?.data?.error ?? 'Failed to update profile.', 'error')
    }
  }

  const fields = [
    { name: 'first_name',     label: 'First Name',     type: 'text'   },
    { name: 'last_name',      label: 'Last Name',      type: 'text'   },
    { name: 'school',         label: 'School',         type: 'text',  full: true },
    { name: 'course',         label: 'Course',         type: 'text',  full: true },
    { name: 'required_hours', label: 'Required Hours', type: 'number' },
  ]

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white dark:bg-[#1e2433] rounded-2xl shadow-xl w-full max-w-md" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center px-6 py-4 border-b border-gray-100 dark:border-gray-700">
          <h2 className="text-base font-semibold text-gray-800 dark:text-gray-100">Edit Profile</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={handleSubmit(onSubmit)} className="px-6 py-5 grid grid-cols-2 gap-4">
          {fields.map(({ name, label, type, full }) => (
            <div key={name} className={full ? 'col-span-2' : ''}>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">{label}</label>
              <input type={type}
                className={`w-full border rounded-lg px-3 py-2 text-sm dark:bg-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${errors[name] ? 'border-red-300' : 'border-gray-200 dark:border-gray-600'}`}
                {...register(name, { required: `${label} is required.` })}
              />
              {errors[name] && <p className="text-xs text-red-500 mt-1">{errors[name].message}</p>}
            </div>
          ))}
          <div className="col-span-2 flex justify-end gap-3 pt-2 border-t border-gray-100 dark:border-gray-700">
            <button type="button" onClick={onClose} className="px-4 py-2 text-sm border border-gray-200 dark:border-gray-600 rounded-lg text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700">Cancel</button>
            <button type="submit" disabled={isSubmitting}
              className="px-4 py-2 text-sm bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium disabled:opacity-50 flex items-center gap-2">
              {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />} Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

const InternProfile = () => {
  const [intern, setIntern]   = useState(null)
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)

  const load = () => {
    setLoading(true)
    internsApi.getMyProfile()
      .then((res) => setIntern(res.data.data?.intern ?? null))
      .catch(() => {})
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const rows = intern ? [
    ['First Name',     intern.first_name],
    ['Last Name',      intern.last_name],
    ['School',         intern.school],
    ['Course',         intern.course],
    ['Required Hours', `${intern.required_hours}h`],
  ] : []

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-[#0f1117]">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header title="My Profile" />
        <main className="flex-1 overflow-y-auto p-6">
          <div className="max-w-lg">
            <div className="bg-white dark:bg-[#1e2433] rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm overflow-hidden">
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-gray-700">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-lg bg-indigo-50 dark:bg-indigo-900/30">
                    <User className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                  </div>
                  <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-100">Profile Information</h2>
                </div>
                {!loading && intern && (
                  <button onClick={() => setEditing(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 rounded-lg transition-colors">
                    <Pencil className="w-3.5 h-3.5" /> Edit
                  </button>
                )}
              </div>

              {loading ? (
                <div className="px-6 py-5 space-y-4">
                  {[...Array(5)].map((_, i) => <div key={i} className="h-5 bg-gray-100 dark:bg-gray-700 rounded animate-pulse" />)}
                </div>
              ) : !intern ? (
                <p className="px-6 py-8 text-sm text-gray-400 text-center">Profile not found.</p>
              ) : (
                <dl className="divide-y divide-gray-100 dark:divide-gray-700">
                  {rows.map(([label, value]) => (
                    <div key={label} className="px-6 py-3.5 flex justify-between items-center">
                      <dt className="text-sm text-gray-500 dark:text-gray-400">{label}</dt>
                      <dd className="text-sm font-medium text-gray-800 dark:text-gray-100 text-right max-w-[60%]">{value}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          </div>
        </main>
      </div>
      {editing && intern && (
        <EditProfileModal intern={intern} onClose={() => setEditing(false)} onSaved={() => { setEditing(false); load() }} />
      )}
    </div>
  )
}

export default InternProfile
