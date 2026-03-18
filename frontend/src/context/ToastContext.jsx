import { createContext, useCallback, useContext, useReducer } from 'react'
import { CheckCircle, XCircle, Info, X } from 'lucide-react'

const ToastContext = createContext(null)

const icons = { success: CheckCircle, error: XCircle, info: Info }
const colors = {
  success: 'bg-green-600',
  error:   'bg-red-600',
  info:    'bg-indigo-600',
}

const reducer = (state, action) => {
  if (action.type === 'ADD')    return [...state, action.toast]
  if (action.type === 'REMOVE') return state.filter((t) => t.id !== action.id)
  return state
}

export const ToastProvider = ({ children }) => {
  const [toasts, dispatch] = useReducer(reducer, [])

  const toast = useCallback((message, type = 'info') => {
    const id = Date.now()
    dispatch({ type: 'ADD', toast: { id, message, type } })
    setTimeout(() => dispatch({ type: 'REMOVE', id }), 4000)
  }, [])

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="fixed bottom-4 right-4 z-50 space-y-2">
        {toasts.map(({ id, message, type }) => {
          const Icon = icons[type] ?? Info
          return (
            <div key={id} className={`${colors[type]} text-white px-4 py-3 rounded-lg shadow-lg flex items-center gap-2 text-sm min-w-[240px] max-w-sm`}>
              <Icon className="w-4 h-4 shrink-0" />
              <span className="flex-1">{message}</span>
              <button onClick={() => dispatch({ type: 'REMOVE', id })} className="ml-1 opacity-70 hover:opacity-100">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}

export const useToast = () => useContext(ToastContext)
