import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useCollection } from '../../hooks/useCollection.js'
import StudentsTab from './StudentsTab.jsx'
import GroupsTab from './GroupsTab.jsx'

export default function StudentsPage() {
  const students = useCollection('students')
  const groups = useCollection('groups')
  const location = useLocation()
  const navigate = useNavigate()
  const [tab, setTab] = useState(location.state?.open === 'group' ? 'groups' : 'students')
  const [openAdd, setOpenAdd] = useState(location.state?.open || '')
  const [msg, setMsg] = useState(null)
  const notify = (text, type = 'success') => { setMsg({ text, type }); setTimeout(() => setMsg(null), 4000) }

  // Кнопки Quick Actions на Dashboard открывают нужную форму
  useEffect(() => { if (location.state?.open) navigate(location.pathname, { replace: true, state: null }) }, []) // eslint-disable-line

  const error = students.error || groups.error
  const loading = students.loading || groups.loading
  return (
    <>
      <div className="page-head"><div><h1 className="page-title">Students & Groups</h1><p className="page-sub">Manage your groups and students.</p></div></div>
      <div className="tabs" role="tablist">
        <button role="tab" className={tab === 'students' ? 'on' : ''} onClick={() => setTab('students')}>Students ({students.data.filter((s) => s.status === 'active').length})</button>
        <button role="tab" className={tab === 'groups' ? 'on' : ''} onClick={() => setTab('groups')}>Groups ({groups.data.length})</button>
      </div>
      {msg && <div className={`alert ${msg.type}`} role="alert">{msg.text}</div>}
      {error && <div className="alert error">{error}</div>}
      {loading && !error ? <p className="muted">Loading…</p> : tab === 'students'
        ? <StudentsTab students={students.data} groups={groups.data} openAdd={openAdd === 'student'} onCloseAdd={() => setOpenAdd('')} notify={notify} />
        : <GroupsTab groups={groups.data} students={students.data} openAdd={openAdd === 'group'} onCloseAdd={() => setOpenAdd('')} notify={notify} />}
    </>
  )
}
