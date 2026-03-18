import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { LogOut, ChevronDown, KeyRound, AlertCircle, X, Loader2, Moon, Sun } from 'lucide-react'
import { useForm } from 'react-hook-form'
import useAuth from '../hooks/useAuth'
import { useToast } from '../context/ToastContext'
import api from '../api/axios'

const LogoutConfirmModal = ({ onConfirm, onClose }) => (
  <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
    <div className="bg-white dark:bg-[#1e2433] rounded-2xl shadow-xl w-full max-w-sm p-6">
      <div className="flex items-start gap-3 mb-5">
        <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-semibold text-gray-800 dark:text-gray-100">Sign out?</p>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">You will be redirected to the login page.</p>
        </div>
      </div>
      <div className="flex justify-end gap-3">
        <button onClick={onClose} className="px-4 py-2 text-sm border border-gray-200 dark:border-gray-600 rounded-lg text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700">Cancel</button>
        <button onClick={onConfirm} className="px-4 py-2 text-sm bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium">Sign out</button>
      </div>
    </div>
  </div>
)

const getStrength = (pw) => {
  if (!pw) return 0
  let s = 0
  if (pw.length >= 8)               s++
  if (/[A-Z]/.test(pw))             s++
  if (/[0-9]/.test(pw))             s++
  if (/[^A-Za-z0-9]/.test(pw))      s++
  return s
}

const StrengthBar = ({ password }) => {
  const s = getStrength(password)
  const labels = ['', 'Weak', 'Fair', 'Good', 'Strong']
  const colors = ['', 'bg-red-500', 'bg-yellow-400', 'bg-blue-500', 'bg-green-500']
  if (!password) return null
  return (
    <div className="mt-1.5 space-y-1">
      <div className="flex gap-1">
        {[1,2,3,4].map((i) => (
          <div key={i} className={`h-1 flex-1 rounded-full transition-all duration-300 ${i <= s ? colors[s] : 'bg-gray-200 dark:bg-gray-600'}`} />
        ))}
      </div>
      <p className={`text-xs ${s <= 1 ? 'text-red-500' : s === 2 ? 'text-yellow-500' : s === 3 ? 'text-blue-500' : 'text-green-500'}`}>
        {labels[s]}
      </p>
    </div>
  )
}

const ChangePasswordModal = ({ onClose }) => {
  const toast = useToast()
  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm()
  const newPw = watch('new_password', '')

  const onSubmit = async (data) => {
    try {
      await api.post('/auth/change-password', {
        current_password: data.current_password,
        new_password:     data.new_password,
      })
      toast('Password changed successfully.', 'success')
      onClose()
    } catch (err) {
      toast(err.response?.data?.error ?? 'Failed to change password.', 'error')
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-[#1e2433] rounded-2xl shadow-xl w-full max-w-sm">
        <div className="flex justify-between items-center px-6 py-4 border-b border-gray-100 dark:border-gray-700">
          <h2 className="text-base font-semibold text-gray-800 dark:text-gray-100">Change Password</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={handleSubmit(onSubmit)} className="px-6 py-5 space-y-4">
          {[['current_password','Current Password'], ['new_password','New Password'], ['confirm_password','Confirm New Password']].map(([name, label]) => (
            <div key={name}>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">{label}</label>
              <input type="password"
                className={`w-full border rounded-lg px-3 py-2 text-sm dark:bg-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${errors[name] ? 'border-red-300' : 'border-gray-200 dark:border-gray-600'}`}
                {...register(name, {
                  required: `${label} is required.`,
                  ...(name === 'new_password' && { minLength: { value: 8, message: 'Minimum 8 characters.' } }),
                  ...(name === 'confirm_password' && { validate: (v) => v === watch('new_password') || 'Passwords do not match.' }),
                })}
              />
              {name === 'new_password' && <StrengthBar password={newPw} />}
              {errors[name] && <p className="text-xs text-red-500 mt-1">{errors[name].message}</p>}
            </div>
          ))}
          <div className="flex justify-end gap-3 pt-2 border-t border-gray-100 dark:border-gray-700">
            <button type="button" onClick={onClose} className="px-4 py-2 text-sm border border-gray-200 dark:border-gray-600 rounded-lg text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700">Cancel</button>
            <button type="submit" disabled={isSubmitting}
              className="px-4 py-2 text-sm bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium disabled:opacity-50 flex items-center gap-2">
              {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />} Save
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

const Header = ({ title }) => {
  const { user, logout }           = useAuth()
  const navigate                    = useNavigate()
  const toast                       = useToast()
  const [open, setOpen]             = useState(false)
  const [showLogout, setShowLogout] = useState(false)
  const [showChangePw, setShowChangePw] = useState(false)
  const [dark, setDark]             = useState(() => localStorage.getItem('ojt_dark') === '1')
  const dropdownRef                 = useRef(null)

  // Apply dark mode class
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    localStorage.setItem('ojt_dark', dark ? '1' : '0')
  }, [dark])

  useEffect(() => {
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [])

  // Session expiry — warn 10 min before, auto-logout at expiry
  useEffect(() => {
    const token = localStorage.getItem('ojt_token')
    if (!token) return
    try {
      const { exp } = JSON.parse(atob(token.split('.')[1]))
      const now     = Date.now()
      const expMs   = exp * 1000
      const warnAt  = expMs - 10 * 60 * 1000

      const timers = []
      if (warnAt > now) {
        timers.push(setTimeout(() =>
          toast('Your session will expire in 10 minutes. Please save your work.', 'info'),
          warnAt - now
        ))
      }
      if (expMs > now) {
        timers.push(setTimeout(() => {
          toast('Session expired. Please log in again.', 'error')
          logout()
          navigate('/login', { replace: true })
        }, expMs - now))
      }
      return () => timers.forEach(clearTimeout)
    } catch { /* invalid token */ }
  }, [])

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <>
      <header className="h-14 bg-white dark:bg-[#1e2433] border-b border-gray-100 dark:border-gray-700 px-6 flex items-center justify-between shrink-0">
        <h1 className="text-base font-semibold text-gray-800 dark:text-gray-100">{title}</h1>

        <div className="flex items-center gap-2">
          <button onClick={() => setDark((v) => !v)}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            aria-label="Toggle dark mode">
            {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <div className="relative" ref={dropdownRef}>
          <button onClick={() => setOpen((v) => !v)}
            className="flex items-center gap-2 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-lg px-2 py-1.5 transition-colors"
            aria-label="Profile menu">
            <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center text-white text-sm font-bold shrink-0">
              {user?.email?.[0]?.toUpperCase()}
            </div>
            <ChevronDown className={`w-3.5 h-3.5 text-gray-400 transition-transform duration-150 ${open ? 'rotate-180' : ''}`} />
          </button>

          {open && (
            <div className="absolute right-0 top-full mt-2 w-56 bg-white dark:bg-[#1e2433] rounded-xl shadow-lg border border-gray-100 dark:border-gray-700 z-50 overflow-hidden">
              <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-700">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-indigo-600 flex items-center justify-center text-white text-sm font-bold shrink-0">
                    {user?.email?.[0]?.toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-800 dark:text-gray-100 truncate">{user?.email}</p>
                    <p className="text-xs text-gray-400 capitalize mt-0.5">{user?.role}</p>
                  </div>
                </div>
              </div>
              <div className="p-1.5 space-y-0.5">
                <button onClick={() => { setShowChangePw(true); setOpen(false) }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                  <KeyRound className="w-4 h-4" /> Change Password
                </button>
                <button onClick={() => { setShowLogout(true); setOpen(false) }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors">
                  <LogOut className="w-4 h-4" /> Sign out
                </button>
              </div>
            </div>
          )}
        </div>
        </div>
      </header>

      {showLogout   && <LogoutConfirmModal onConfirm={handleLogout} onClose={() => setShowLogout(false)} />}
      {showChangePw && <ChangePasswordModal onClose={() => setShowChangePw(false)} />}
    </>
  )
}

export default Header
