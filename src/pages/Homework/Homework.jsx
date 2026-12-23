import { Fragment, useMemo, useState } from 'react'
import Icon from '../../components/Icon.jsx'
import { Card, Badge, Empty, Button } from '../../components/ui.jsx'
import { ConfirmDialog } from '../../components/Modal.jsx'
import HomeworkForm from './HomeworkForm.jsx'
import { useCollection } from '../../hooks/useCollection.js'
import { useAuth } from '../../contexts/AuthContext.jsx'
import { fullName, fmtDate, HW_STATUS, assigneesOf, statusKey } from '../../utils/format.js'
import { createHomework, updateHomework, deleteHomework, saveStatus } from '../../services/homework/homeworkService.js'
import { explainError } from '../../services/auth/authService.js'

function HomeworkCard({ hw, group, students, statusMap, onEdit, onDelete, onStatus }) {
  const [open, setOpen] = useState(false)
  const people = assigneesOf(hw, students)
  const done = people.filter((s) => statusMap[statusKey(hw.id, s.id)]?.status === 'completed').length
  const rows = [['Student’s Book', hw.studentsBook], ['Workbook', hw.workbook], ['Page', hw.pageNumber], ['Exercise', hw.exerciseNumber], ['Instructions', hw.instructions], ['Deadline', hw.deadline && fmtDate(hw.deadline)]].filter(([, v]) => v)
  return (
    <Card>
      <div className="row" style={{ flexWrap: 'wrap' }}>
        <div className="grow">
          <div className="row-title" style={{ fontSize: 17 }}>{hw.topic}</div>
          <div className="row-sub">{fmtDate(hw.lessonDate)} · {group?.name || 'Group removed'} · {hw.studentId ? fullName(students.find((s) => s.id === hw.studentId) || {}) || 'Student' : 'Whole group'}</div>
        </div>
        <Badge tone="sage">{done}/{people.length} completed</Badge>
      </div>
      <dl className="kv" style={{ margin: '14px 0' }}>{rows.map(([k, v]) => <Fragment key={k}><dt>{k}</dt><dd>{v}</dd></Fragment>)}</dl>
      <div className="actions">
        <Button className="sm" onClick={() => setOpen(!open)}>{open ? 'Hide tracking' : 'Track completion'}</Button>
        <Button className="sm" variant="ghost" onClick={onEdit}>Edit</Button>
        <Button className="sm" variant="ghost" onClick={onDelete}>Delete</Button>
      </div>
      {open && (
        <div className="list" style={{ marginTop: 16 }}>
          {people.length === 0 ? <Empty>No active students in this group.</Empty> : people.map((s) => {
            const cur = statusMap[statusKey(hw.id, s.id)]?.status || 'not_checked'
            return (
              <div key={s.id} className="row">
                <div className="grow row-title">{fullName(s)}</div>
                <select className="select" value={cur} onChange={(e) => onStatus(hw, s, e.target.value)} aria-label={`Status for ${fullName(s)}`}>
                  {Object.entries(HW_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </select>
              </div>
            )
          })}
        </div>
      )}
    </Card>
  )
}

export default function Homework() {
  const { profile } = useAuth()
  const homework = useCollection('homework')
  const statuses = useCollection('homeworkStatus')
  const students = useCollection('students')
  const groups = useCollection('groups')
  const [groupF, setGroupF] = useState('')
  const [studentF, setStudentF] = useState('')
  const [dateF, setDateF] = useState('')
  const [q, setQ] = useState('')
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [msg, setMsg] = useState(null)
  const notify = (text, type = 'success') => { setMsg({ text, type }); setTimeout(() => setMsg(null), 4000) }

  const statusMap = useMemo(() => Object.fromEntries(statuses.data.map((s) => [statusKey(s.homeworkId, s.studentId), s])), [statuses.data])
  const rows = useMemo(() => {
    const t = q.trim().toLowerCase()
    const st = students.data.find((s) => s.id === studentF)
    return homework.data
      .filter((h) => (!groupF || h.groupId === groupF)
        && (!studentF || h.studentId === studentF || (!h.studentId && st && h.groupId === st.groupId))
        && (!dateF || h.lessonDate === dateF)
        && (!t || `${h.topic} ${h.studentsBook} ${h.workbook} ${h.instructions}`.toLowerCase().includes(t)))
      .sort((a, b) => (b.lessonDate || '').localeCompare(a.lessonDate || ''))
  }, [homework.data, students.data, groupF, studentF, dateF, q])

  const save = async (data) => {
    if (editing?.id) { await updateHomework(editing.id, data); notify('Homework updated.') }
    else { await createHomework(profile.schoolId, data); notify('Homework assigned.') }
  }
  const setStatus = async (hw, s, status) => {
    try { await saveStatus({ schoolId: profile.schoolId, hw, studentId: s.id, status, exists: Boolean(statusMap[statusKey(hw.id, s.id)]) }) }
    catch (e) { notify(explainError(e), 'error') }
  }
  const remove = async () => {
    try { await deleteHomework(profile.schoolId, deleting.id); notify('Homework deleted.') } catch (e) { notify(explainError(e), 'error') }
    setDeleting(null)
  }
  const error = homework.error || statuses.error || students.error || groups.error
  const loading = homework.loading || statuses.loading || students.loading || groups.loading

  return (
    <>
      <div className="page-head"><div><h1 className="page-title">Homework</h1><p className="page-sub">Assign homework, track completion and review the history.</p></div></div>
      {msg && <div className={`alert ${msg.type}`} role="alert">{msg.text}</div>}
      {error && <div className="alert error">{error}</div>}
      <div className="toolbar">
        <label className="search"><Icon name="search" size={18} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search topic or task" aria-label="Search homework" /></label>
        <select className="select" value={groupF} onChange={(e) => setGroupF(e.target.value)} aria-label="Filter by group"><option value="">All groups</option>{groups.data.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select>
        <select className="select" value={studentF} onChange={(e) => setStudentF(e.target.value)} aria-label="Filter by student"><option value="">All students</option>{students.data.filter((s) => !groupF || s.groupId === groupF).map((s) => <option key={s.id} value={s.id}>{fullName(s)}</option>)}</select>
        <input className="input" style={{ width: 160, height: 42 }} type="date" value={dateF} onChange={(e) => setDateF(e.target.value)} aria-label="Lesson date" />
        {dateF && <Button className="sm" variant="ghost" onClick={() => setDateF('')}>Clear date</Button>}
        <Button variant="primary" icon="plus" onClick={() => setEditing({})} disabled={groups.data.length === 0}>Assign homework</Button>
      </div>
      {loading && !error ? <p className="muted">Loading…</p> : rows.length === 0 ? (
        <Card><Empty>{groups.data.length === 0 ? 'Create a group first (Students & Groups), then you can assign homework.' : homework.data.length === 0 ? 'No homework yet. Assign the first one.' : 'No homework matches these filters.'}</Empty></Card>
      ) : (
        <div className="stack">
          {rows.map((h) => (
            <HomeworkCard key={h.id} hw={h} group={groups.data.find((g) => g.id === h.groupId)} students={students.data} statusMap={statusMap}
              onEdit={() => setEditing(h)} onDelete={() => setDeleting(h)} onStatus={setStatus} />
          ))}
        </div>
      )}
      {editing && <HomeworkForm hw={editing.id ? editing : null} groups={groups.data} students={students.data} onSave={save} onClose={() => setEditing(null)} />}
      {deleting && <ConfirmDialog title="Delete homework" text={`Delete “${deleting.topic}” and all completion marks? This cannot be undone.`} onConfirm={remove} onClose={() => setDeleting(null)} />}
    </>
  )
}
