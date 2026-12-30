import { useState } from 'react'
import { Card, Button, Field, Badge } from '../../components/ui.jsx'
import { ConfirmTyped } from '../../components/Modal.jsx'
import { useCollection } from '../../hooks/useCollection.js'
import { useAuth } from '../../contexts/AuthContext.jsx'
import { fullName } from '../../utils/format.js'
import { collectCleanup, runCleanup } from '../../services/cleanup/cleanupService.js'
import { explainError } from '../../services/auth/authService.js'

const KINDS = {
  results: { label: 'Test results (students can take the tests again)', filters: ['test', 'group', 'student'] },
  statuses: { label: 'Homework completion marks (the tracker)', filters: ['homework', 'group', 'student'] },
  attendance: { label: 'Attendance records', filters: ['group', 'student', 'dates'] },
  rewards: { label: 'Dollars', filters: ['group', 'student', 'dates'] },
  reports: { label: 'Saved parent reports', filters: ['month'] },
  sessions: { label: 'Closed test sessions (their links stop working)', filters: [] },
  student: { label: 'ALL activity of one student', filters: ['student'] },
  all: { label: 'ALL activity of the whole school', filters: [] },
}
const HELP = {
  student: 'Test results, attempts, homework marks, attendance and dollars of the chosen student. The student, groups, lessons, tests and homework assignments stay.',
  all: 'Test results, attempts, homework marks, attendance, dollars and saved reports of everyone. Students, groups, lessons, tests, homework assignments, games and materials stay.',
}

export default function DataCleanup() {
  const { profile } = useAuth()
  const groups = useCollection('groups')
  const students = useCollection('students')
  const tests = useCollection('tests')
  const homework = useCollection('homework')
  const [kind, setKind] = useState('results')
  const [f, setF] = useState({})
  const [preview, setPreview] = useState(null)
  const [confirm, setConfirm] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)
  const cfg = KINDS[kind]
  const set = (k) => (e) => { setF((p) => ({ ...p, [k]: e.target.value })); setPreview(null) }
  const clean = () => Object.fromEntries(Object.entries(f).filter(([, v]) => v))
  const sel = (key, label, opts) => (
    <Field label={label}><select className="input" value={f[key] || ''} onChange={set(key)}><option value="">All</option>{opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
  )

  const show = async () => {
    setMsg(null); setBusy(true)
    if (kind === 'student' && !f.studentId) { setBusy(false); return setMsg({ type: 'error', text: 'Choose a student.' }) }
    try { setPreview(await collectCleanup(kind, clean(), profile.schoolId)) } catch (e) { setMsg({ type: 'error', text: explainError(e) }) }
    setBusy(false)
  }
  const run = async () => {
    setBusy(true)
    try {
      const fresh = await collectCleanup(kind, clean(), profile.schoolId)
      const n = await runCleanup(fresh.items)
      setMsg({ type: 'success', text: `${n} record(s) deleted.` }); setPreview(null)
    } catch (e) { setMsg({ type: 'error', text: explainError(e) }) }
    setBusy(false); setConfirm(false)
  }

  return (
    <Card title="Clear data">
      <p className="muted" style={{ marginBottom: 14 }}>Delete history you no longer need, for example after a course ends or after test practice. You always see what will be deleted first. Deleted data cannot be restored.</p>
      {msg && <div className={`alert ${msg.type}`} role="alert">{msg.text}</div>}
      <div className="form-grid">
        <div className="full"><Field label="What to clear">
          <select className="input" value={kind} onChange={(e) => { setKind(e.target.value); setF({}); setPreview(null); setMsg(null) }} aria-label="What to clear">{Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select>
          {HELP[kind] && <span className="row-sub">{HELP[kind]}</span>}
        </Field></div>
        {cfg.filters.includes('test') && sel('testId', 'Only this test', tests.data.map((t) => [t.id, t.title]))}
        {cfg.filters.includes('homework') && sel('homeworkId', 'Only this homework', homework.data.map((h) => [h.id, `${h.lessonDate} ${h.topic}`]))}
        {cfg.filters.includes('group') && sel('groupId', 'Only this group', groups.data.map((g) => [g.id, g.name]))}
        {cfg.filters.includes('student') && sel('studentId', kind === 'student' ? 'Student' : 'Only this student', students.data.map((s) => [s.id, fullName(s)]))}
        {cfg.filters.includes('dates') && <>
          <Field label="From date"><input className="input" type="date" value={f.from || ''} onChange={set('from')} /></Field>
          <Field label="To date"><input className="input" type="date" value={f.to || ''} onChange={set('to')} /></Field></>}
        {cfg.filters.includes('month') && <Field label="Only this month (empty = all)"><input className="input" type="month" value={f.month || ''} onChange={set('month')} /></Field>}
      </div>
      <div className="row" style={{ flexWrap: 'wrap', marginTop: 6 }}>
        <Button variant="ghost" onClick={show} disabled={busy}>{busy && !confirm ? 'Counting…' : 'Show what will be deleted'}</Button>
        {preview && preview.total > 0 && <Button variant="primary" onClick={() => setConfirm(true)}>Delete {preview.total} record(s)</Button>}
      </div>
      {preview && (
        <div className="lesson bg-blush" style={{ marginTop: 14 }}>
          {preview.total === 0 ? 'Nothing to delete with these settings.' : (<>
            <div className="row-title">This will delete:</div>
            <div className="row" style={{ flexWrap: 'wrap', marginTop: 6 }}>{Object.entries(preview.parts).map(([l, n]) => <Badge key={l} tone="blush">{n} × {l}</Badge>)}</div></>)}
        </div>)}
      {confirm && <ConfirmTyped title="Delete data" busy={busy} text={`You are about to delete ${preview.total} record(s) permanently.`} onConfirm={run} onClose={() => setConfirm(false)} />}
    </Card>
  )
}
