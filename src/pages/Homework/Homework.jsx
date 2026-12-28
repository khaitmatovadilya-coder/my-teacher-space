import { Fragment, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Icon from '../../components/Icon.jsx'
import { Card, Badge, Empty, Button } from '../../components/ui.jsx'
import { ConfirmDialog } from '../../components/Modal.jsx'
import HomeworkForm from './HomeworkForm.jsx'
import Tracker from './Tracker.jsx'
import { useCollection } from '../../hooks/useCollection.js'
import { useAuth } from '../../contexts/AuthContext.jsx'
import { fullName, fmtDate, HW_STATUS, assigneesOf, statusKey } from '../../utils/format.js'
import { createHomework, updateHomework, deleteHomework, saveStatus } from '../../services/homework/homeworkService.js'
import { createSession, setSessionStatus, deleteSession, joinUrl, syncResults } from '../../services/tests/sessionService.js'
import { explainError } from '../../services/auth/authService.js'

function HomeworkCard({ hw, group, students, statusMap, test, session, attempts, results, onEdit, onDelete, onStatus, onPublish, onToggle, onCopy, onMonitor }) {
  const [open, setOpen] = useState(false)
  const people = assigneesOf(hw, students)
  const done = people.filter((s) => statusMap[statusKey(hw.id, s.id)]?.status === 'completed').length
  const rows = [['Student’s Book', hw.studentsBook], ['Workbook', hw.workbook], ['Page', hw.pageNumber], ['Exercise', hw.exerciseNumber], ['Instructions', hw.instructions], ['Deadline', hw.deadline && fmtDate(hw.deadline)]].filter(([, v]) => v)
  const submitted = session ? attempts.filter((a) => a.sessionId === session.id && a.status === 'submitted').length : 0
  const avg = session ? (() => { const r = results.filter((x) => x.sessionId === session.id && !x.pendingReview); return r.length ? Math.round(r.reduce((n, x) => n + x.percent, 0) / r.length) : null })() : null
  return (
    <Card>
      <div className="row" style={{ flexWrap: 'wrap' }}>
        <div className="grow">
          <div className="row-title" style={{ fontSize: 17 }}>{hw.topic}</div>
          <div className="row-sub">{fmtDate(hw.lessonDate)} · {group?.name || 'Group removed'} · {hw.studentId ? fullName(students.find((s) => s.id === hw.studentId) || {}) || 'Student' : 'Whole group'}</div>
        </div>
        <Badge tone="sage">{done}/{people.length} completed</Badge>
      </div>
      {rows.length > 0 && <dl className="kv" style={{ margin: '14px 0' }}>{rows.map(([k, v]) => <Fragment key={k}><dt>{k}</dt><dd>{v}</dd></Fragment>)}</dl>}
      {hw.testId && (
        <div className="lesson bg-lav" style={{ margin: '12px 0' }}>
          <div className="row" style={{ flexWrap: 'wrap' }}>
            <div className="grow"><div className="row-title">💻 Online task{test ? `: ${test.title}` : ' (the test was deleted)'}</div>
              <div className="row-sub">Students do it on the site; the site checks it and marks “Completed” from {hw.hwPass || 70}%.</div></div>
            {!hw.sessionCode && test && <Button className="sm" variant="primary" onClick={onPublish}>Publish for students</Button>}
          </div>
          {hw.sessionCode && session && (
            <div className="row" style={{ flexWrap: 'wrap', marginTop: 8 }}>
              <div>Code <b>{session.id}</b></div>
              <Badge tone={session.status === 'open' ? 'sage' : 'cream'}>{session.status === 'open' ? 'Open' : 'Closed'}</Badge>
              <Badge tone="lav">{submitted}/{session.roster.length} submitted{avg !== null ? ` · avg ${avg}%` : ''}</Badge>
              <span className="grow" />
              <Button className="sm" variant="ghost" onClick={onCopy}>Copy link</Button>
              <Button className="sm" variant="ghost" onClick={onMonitor}>Monitor</Button>
              <Button className="sm" variant="ghost" onClick={onToggle}>{session.status === 'open' ? 'Close' : 'Reopen'}</Button>
            </div>)}
        </div>)}
      <div className="actions">
        <Button className="sm" onClick={() => setOpen(!open)}>{open ? 'Hide tracking' : 'Track completion'}</Button>
        <Button className="sm" variant="ghost" onClick={onEdit}>Edit</Button>
        <Button className="sm" variant="ghost" onClick={onDelete}>Delete</Button>
      </div>
      {open && (
        <div className="list" style={{ marginTop: 16 }}>
          {people.length === 0 ? <Empty>No active students in this group.</Empty> : people.map((s) => {
            const d = statusMap[statusKey(hw.id, s.id)]
            const cur = d?.status || 'not_checked'
            return (
              <div key={s.id} className="row">
                <div className="grow row-title">{fullName(s)}{d?.source === 'online' && <span className="row-sub"> · checked online, {d.score}%</span>}</div>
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
  const navigate = useNavigate()
  const homework = useCollection('homework')
  const statuses = useCollection('homeworkStatus')
  const students = useCollection('students')
  const groups = useCollection('groups')
  const tests = useCollection('tests')
  const sessions = useCollection('testSessions')
  const attempts = useCollection('testAttempts')
  const results = useCollection('testResults')
  const [tab, setTab] = useState('list')
  const [groupF, setGroupF] = useState('')
  const [studentF, setStudentF] = useState('')
  const [dateF, setDateF] = useState('')
  const [q, setQ] = useState('')
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [msg, setMsg] = useState(null)
  const notify = (text, type = 'success') => { setMsg({ text, type }); setTimeout(() => setMsg(null), 4000) }

  // Результаты онлайн-заданий записываются, когда учитель открывает этот раздел, и ставят статусы в трекере
  useEffect(() => {
    if ([attempts, sessions, results].some((x) => x.loading)) return
    syncResults({ schoolId: profile.schoolId, attempts: attempts.data, results: results.data, sessions: sessions.data })
  }, [attempts.data, results.data, sessions.data]) // eslint-disable-line

  const statusMap = useMemo(() => Object.fromEntries(statuses.data.map((s) => [s.id, s])), [statuses.data])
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
  const setStatus = async (hw, s, status, exists) => {
    try { await saveStatus({ schoolId: profile.schoolId, hw, studentId: s.id, status, exists: exists ?? Boolean(statusMap[statusKey(hw.id, s.id)]) }) }
    catch (e) { notify(explainError(e), 'error') }
  }
  const publish = async (hw) => {
    try {
      const test = tests.data.find((t) => t.id === hw.testId)
      const group = groups.data.find((g) => g.id === hw.groupId)
      if (!test || !group) return notify('The test or the group no longer exists.', 'error')
      const code = await createSession(profile.schoolId, test, group, students.data, { kind: 'homework', homeworkId: hw.id, hwPass: hw.hwPass || 70, deadline: hw.deadline || '', studentId: hw.studentId || '' })
      await updateHomework(hw.id, { sessionCode: code })
      notify('Published. Copy the link and send it to the students.')
    } catch (e) { notify(explainError(e), 'error') }
  }
  const run = async (fn, ok) => { try { await fn(); if (ok) notify(ok) } catch (e) { notify(explainError(e), 'error') } }
  const remove = async () => {
    try { if (deleting.sessionCode) await deleteSession(deleting.sessionCode).catch(() => {}); await deleteHomework(profile.schoolId, deleting.id); notify('Homework deleted.') } catch (e) { notify(explainError(e), 'error') }
    setDeleting(null)
  }
  const error = [homework, statuses, students, groups, tests, sessions, attempts, results].find((x) => x.error)?.error
  const loading = [homework, statuses, students, groups].some((x) => x.loading)

  return (
    <>
      <div className="page-head"><div><h1 className="page-title">Homework</h1><p className="page-sub">Assign homework, let students do it online, and track completion by group.</p></div></div>
      <div className="tabs" role="tablist">
        <button role="tab" className={tab === 'list' ? 'on' : ''} onClick={() => setTab('list')}>Assignments</button>
        <button role="tab" className={tab === 'tracker' ? 'on' : ''} onClick={() => setTab('tracker')}>Group tracker</button>
      </div>
      {msg && <div className={`alert ${msg.type}`} role="alert">{msg.text}</div>}
      {error && <div className="alert error">{error}</div>}
      {loading && !error ? <p className="muted">Loading…</p> : tab === 'tracker' ? (
        groups.data.length === 0 ? <Card><Empty>Create a group first.</Empty></Card> : <Tracker groups={groups.data} students={students.data} homework={homework.data} statuses={statuses.data} onSet={setStatus} />
      ) : (<>
        <div className="toolbar">
          <label className="search"><Icon name="search" size={18} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search topic or task" aria-label="Search homework" /></label>
          <select className="select" value={groupF} onChange={(e) => setGroupF(e.target.value)} aria-label="Filter by group"><option value="">All groups</option>{groups.data.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select>
          <select className="select" value={studentF} onChange={(e) => setStudentF(e.target.value)} aria-label="Filter by student"><option value="">All students</option>{students.data.filter((s) => !groupF || s.groupId === groupF).map((s) => <option key={s.id} value={s.id}>{fullName(s)}</option>)}</select>
          <input className="input" style={{ width: 160, height: 42 }} type="date" value={dateF} onChange={(e) => setDateF(e.target.value)} aria-label="Lesson date" />
          {dateF && <Button className="sm" variant="ghost" onClick={() => setDateF('')}>Clear date</Button>}
          <Button variant="primary" icon="plus" onClick={() => setEditing({})} disabled={groups.data.length === 0}>Assign homework</Button>
        </div>
        {rows.length === 0 ? (
          <Card><Empty>{groups.data.length === 0 ? 'Create a group first (Students & Groups), then you can assign homework.' : homework.data.length === 0 ? 'No homework yet. Assign the first one.' : 'No homework matches these filters.'}</Empty></Card>
        ) : (
          <div className="stack">
            {rows.map((h) => {
              const session = h.sessionCode ? sessions.data.find((x) => x.id === h.sessionCode) : null
              return <HomeworkCard key={h.id} hw={h} group={groups.data.find((g) => g.id === h.groupId)} students={students.data} statusMap={statusMap}
                test={tests.data.find((t) => t.id === h.testId)} session={session} attempts={attempts.data} results={results.data}
                onEdit={() => setEditing(h)} onDelete={() => setDeleting(h)} onStatus={setStatus} onPublish={() => publish(h)}
                onCopy={() => run(() => navigator.clipboard.writeText(joinUrl(h.sessionCode)), 'Student link copied.')}
                onToggle={() => run(() => setSessionStatus(h.sessionCode, session.status === 'open' ? 'closed' : 'open'), 'Updated.')}
                onMonitor={() => navigate(`/tests/sessions/${h.sessionCode}`)} />
            })}
          </div>)}
      </>)}
      {editing && <HomeworkForm hw={editing.id ? editing : null} groups={groups.data} students={students.data} tests={tests.data} onSave={save} onClose={() => setEditing(null)} />}
      {deleting && <ConfirmDialog title="Delete homework" text={`Delete “${deleting.topic}” and all completion marks${deleting.sessionCode ? ' and the online task link' : ''}? This cannot be undone.`} onConfirm={remove} onClose={() => setDeleting(null)} />}
    </>
  )
}
