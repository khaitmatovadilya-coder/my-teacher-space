import { Card, Empty } from '../../components/ui.jsx'
import { useAuth } from '../../contexts/AuthContext.jsx'

// Кабинет ученика. Наполнится в Phase 4–5 (домашние задания и тесты).
export default function StudentHome() {
  const { profile, logout } = useAuth()
  return (
    <div className="content">
      <div className="page-head">
        <div><h1 className="page-title">Hi, {profile.displayName}</h1><p className="page-sub">Your student space</p></div>
        <button className="btn ghost" onClick={logout}>Sign out</button>
      </div>
      <Card><Empty>Homework, tests and games will appear here soon.</Empty></Card>
    </div>
  )
}
