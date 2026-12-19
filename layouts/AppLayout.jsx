import { useState, useEffect } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import { Avatar } from '../components/ui.jsx'
import { useAuth } from '../contexts/AuthContext.jsx'

export const NAV = [
  { to: '/', label: 'Dashboard', icon: 'dashboard' },
  { to: '/students', label: 'Students & Groups', icon: 'students' },
  { to: '/homework', label: 'Homework', icon: 'homework' },
  { to: '/tests', label: 'Tests & Results', icon: 'tests' },
  { to: '/games', label: 'Games & Activities', icon: 'games' },
  { to: '/reports', label: 'Parent Reports', icon: 'reports' },
  { to: '/planner', label: 'Lesson Planner', icon: 'planner' },
  { to: '/library', label: 'Resource Library', icon: 'library' },
  { to: '/settings', label: 'Settings', icon: 'settings' },
]

export default function AppLayout() {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const { profile, school, logout } = useAuth()
  useEffect(() => setOpen(false), [pathname]) // закрывать меню на мобильном после перехода

  return (
    <div className="app">
      <aside className={`sidebar ${open ? 'open' : ''}`} aria-label="Main navigation">
        <div className="logo">
          <div className="logo-mark"><Icon name="lesson" size={22} /></div>
          <div>
            <div className="logo-name">My Teacher Space</div>
            <div className="logo-tag">Teach smarter</div>
          </div>
        </div>
        <nav className="nav">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.to === '/'} className={({ isActive }) => (isActive ? 'active' : '')}>
              <Icon name={n.icon} /> {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="side-note">
          <b>{school?.name || 'My school'}</b>
          <span className="muted">Firebase connected</span>
        </div>
      </aside>
      <div className={`backdrop ${open ? 'show' : ''}`} onClick={() => setOpen(false)} />
      <div className="main">
        <header className="header">
          <button className="icon-btn menu-btn" onClick={() => setOpen(true)} aria-label="Open menu"><Icon name="menu" /></button>
          <label className="search">
            <Icon name="search" size={18} />
            <input type="search" placeholder="Search students, groups, homework…" aria-label="Search" />
          </label>
          <div className="header-right">
            <button className="icon-btn" aria-label="Notifications"><Icon name="bell" /><span className="dot" /></button>
            <button className="icon-btn" onClick={logout} aria-label="Sign out" title="Sign out"><Icon name="logout" /></button>
            <div className="profile">
              <Avatar name={profile.displayName || 'T'} tone="sage" />
              <div className="profile-text">
                <div className="profile-name">{profile.displayName}</div>
                <div className="profile-role">{profile.role === 'teacher' ? 'Admin / Teacher' : profile.role}</div>
              </div>
            </div>
          </div>
        </header>
        <main className="content"><Outlet /></main>
      </div>
    </div>
  )
}
