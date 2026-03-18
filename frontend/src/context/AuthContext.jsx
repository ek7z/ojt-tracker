import { createContext, useReducer } from 'react'
import { TOKEN_KEY, USER_KEY } from '../constants'

export const AuthContext = createContext(null)

const initialState = {
  user:  JSON.parse(localStorage.getItem(USER_KEY) ?? 'null'),
  token: localStorage.getItem(TOKEN_KEY) ?? null,
}

const reducer = (state, action) => {
  if (!action || !action.type) return state

  switch (action.type) {
    case 'LOGIN': {
      const { token, user } = action.payload ?? {}
      if (!token || !user) return state
      localStorage.setItem(TOKEN_KEY, token)
      localStorage.setItem(USER_KEY, JSON.stringify(user))
      return { user, token }
    }
    case 'LOGOUT':
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem(USER_KEY)
      return { user: null, token: null }

    default:
      return state
  }
}

export const AuthProvider = ({ children }) => {
  const [state, dispatch] = useReducer(reducer, initialState)

  const login  = (payload) => dispatch({ type: 'LOGIN', payload })
  const logout = ()        => dispatch({ type: 'LOGOUT' })

  return (
    <AuthContext.Provider value={{ ...state, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}
