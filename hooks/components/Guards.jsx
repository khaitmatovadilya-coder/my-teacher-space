import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext.jsx'
import { Button } from './ui.jsx'

export const FullScreen = ({ children }) => <div className="center-screen"><div>{children}</div></div>

// Пускает только вошедших пользователей с готовым профилем.
export function RequireAuth({ children }) {
  const { loading, user, profile, error, logout } = useAuth()
  const location = useLocation()
  if (loading) return <FullScreen><p className="muted">Loading…</p></FullScreen>
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />
  if (!profile) {
    return (
      <FullScreen>
        <h1 className="page-title">Profile not found</h1>
        <p className="page-sub" style={{ margin: '8px 0 16px' }}>
          {error || 'Your account has no profile in this school yet. Ask your teacher to add you.'}
        </p>
        <Button onClick={logout}>Sign out</Button>
      </FullScreen>
    )
  }
  return children
}
