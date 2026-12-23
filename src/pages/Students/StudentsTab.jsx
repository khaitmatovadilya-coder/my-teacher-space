import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Icon from '../../components/Icon.jsx'
import { Card, Badge, Avatar, Empty, Button } from '../../components/ui.jsx'
import { ConfirmDialog } from '../../components/Modal.jsx'
import { StudentForm } from './Forms.jsx'
import ImportStudents from './ImportStudents.jsx'
import { LEVELS, fullName } from '../../utils/format.js'
import { createStudent, createStudentsBulk, updateStudent, setStudentStatus } from '../../services/students/studentService.js'
import { explainError } from '../../services/auth/authService.js'
import { useAuth } from '../../contexts/AuthContext.jsx'

export default function StudentsTab({ students, groups, openAdd, onCloseAdd, notify }) {
  const { profile } = useAuth()
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [groupF, setGroupF] = useState('')
  const [levelF, setLevelF] = useState('')
  const [statusF, setStatusF] = useState('active')
  const [sort, setSort] = useState('name')
  const [editing, setEditing] = useState(null)
  const [archiving, setArchiving] = useState(null)
  const [importing, setImporting] = useState(false)
  const groupName = (id) => groups.find((g) => g.id === id)?.name || 'No group'

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase()
    return students
      .filter((s) => (statusF === 'all' || s.status === statusF)
        && (!groupF || (groupF === 'none' ? !s.groupId : s.groupId === groupF))
        && (!levelF || s.level === levelF)
        && (!t || `${fullName(s)} ${s.parentName || ''}`.toLowerCase().includes(t)))
      .sort((a, b) => (sort === 'new' ? (b.enrollmentDate || '').localeCompare(a.enrollmentDate || '') : fullName(a).localeCompare(fullName(b))))
  }, [students, q, groupF, levelF, statusF, sort])

  const save = async (data) => {
    if (editing?.id) { await updateStudent(editing.id, data); notify('Student updated.') }
    else { await createStudent(profile.schoolId, data); notify('Student added.') }
  }
  const archive = async () => {
    try { await setStudentStatus(archiving.id, 'archived'); notify(`${fullName(archiving)} archived.`) }
    catch (e) { notify(explainError(e), 'error') }
    setArchiving(null)
  }
  const restore = async (s) => {
    try { await setStudentStatus(s.id, 'active'); notify(`${fullName(s)} restored.`) } catch (e) { notify(explainError(e), 'error') }
  }

  return (
    <Card>
      <div className="toolbar">
        <label className="search"><Icon name="search" size={18} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or parent" aria-label="Search students" /></label>
        <select className="select" value={groupF} onChange={(e) => setGroupF(e.target.value)} aria-label="Filter by group">
          <option value="">All groups</option><option value="none">No group</option>
          {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </select>
        <select className="select" value={levelF} onChange={(e) => setLevelF(e.target.value)} aria-label="Filter by level">
          <option value="">All levels</option>{LEVELS.map((l) => <option key={l}>{l}</option>)}
        </select>
        <select className="select" value={statusF} onChange={(e) => setStatusF(e.target.value)} aria-label="Filter by status">
          <option value="active">Active</option><option value="archived">Archived</option><option value="all">All</option>
        </select>
        <select className="select" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort">
          <option value="name">Sort: Name</option><option value="new">Sort: Newest</option>
        </select>
        <Button variant="ghost" onClick={() => setImporting(true)}>Import</Button>
        <Button variant="primary" icon="plus" onClick={() => setEditing({})}>Add student</Button>
      </div>

      {rows.length === 0 ? (
        <Empty>{students.length === 0 ? 'No students yet. Add your first student to get started.' : 'No students match these filters.'}</Empty>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Student</th><th>Group</th><th>Level</th><th>Parent</th><th>Status</th><th /></tr></thead>
            <tbody>
              {rows.map((s) => (
                <tr key={s.id}>
                  <td><div className="row"><Avatar name={fullName(s) || '?'} tone="lav" /><button className="link" style={{ color: 'var(--text)', fontWeight: 800, fontSize: 15 }} onClick={() => navigate(`/students/${s.id}`)}>{fullName(s)}</button></div></td>
                  <td>{groupName(s.groupId)}</td>
                  <td><Badge tone="lav">{s.level}</Badge></td>
                  <td>{s.parentName || '—'}</td>
                  <td><Badge tone={s.status === 'active' ? 'sage' : 'cream'}>{s.status === 'active' ? 'Active' : 'Archived'}</Badge></td>
                  <td><div className="actions">
                    <Button className="sm" variant="ghost" onClick={() => navigate(`/students/${s.id}`)}>View</Button>
                    <Button className="sm" variant="ghost" onClick={() => setEditing(s)}>Edit</Button>
                    {s.status === 'active' ? <Button className="sm" variant="ghost" onClick={() => setArchiving(s)}>Archive</Button> : <Button className="sm" variant="ghost" onClick={() => restore(s)}>Restore</Button>}
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {(editing || openAdd) && (
        <StudentForm student={editing?.id ? editing : null} groups={groups} onSave={save} onClose={() => { setEditing(null); onCloseAdd() }} />
      )}
      {importing && <ImportStudents groups={groups} existing={students} onImport={async (rows) => { await createStudentsBulk(profile.schoolId, rows); notify(`${rows.length} students imported.`) }} onClose={() => setImporting(false)} />}
      {archiving && <ConfirmDialog title="Archive student" confirmLabel="Archive" text={`${fullName(archiving)} will be hidden from active lists. Their history is kept and you can restore them later.`} onConfirm={archive} onClose={() => setArchiving(null)} />}
    </Card>
  )
}
