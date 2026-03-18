import { Navigate } from 'react-router-dom'
import useAuth from '../hooks/useAuth'

const PrivateRoute = ({ children, role }) => {
  const { user, token } = useAuth()

  if (!token || !user) return <Navigate to="/login" replace />

  if (role && user.role !== role) return <Navigate to="/login" replace />

  return children
}

export default PrivateRoute
