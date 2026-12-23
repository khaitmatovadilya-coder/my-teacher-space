import { Fragment, useState } from 'react'
import { Modal } from '../../components/Modal.jsx'
import { Button, Field, Badge } from '../../components/ui.jsx'
import { fullName, fmtDate } from '../../utils/format.js'
import { addMinutes, toMinutes } from '../../utils/dates.js'
import { explainError } from '../../services/auth/authService.js'
import LinkedResources from '../Library/LinkedResources.jsx'

export function RescheduleModal({ lesson, lessons, groupName, onSave, onClose }) {
  const [v, setV] = useState({ date: lesson.date, startTime: lesson.startTime, endTime: lesson.endTime })
  const [err, setErr] = useState('')
  const clash = lessons.find((l) => l.id !== lesson.id && l.groupId === lesson.groupId && l.date === v.date && l.status !== 'cancelled' && toMinutes(l.startTime) < toMinutes(v.endTime) && toMinutes(l.endTime) > toMinutes(v.startTime))
  const save = async () => {
    if (!v.date || toMinutes(v.endTime) <= toMinutes(v.startTime)) return setErr('Choose a date and make sure the end time is after the start time.')
    try { await onSave(v); onClose() } catch (e) { setErr(explainError(e)) }
  }
  return (
    <Modal title={`Reschedule: ${groupName}`} onClose={onClose}>
      {err && <div className="alert error">{err}</div>}
      {clash && <div className="alert" style={{ background: 'var(--cream)' }}>This group already has a lesson at that time ({clash.startTime}–{clash.endTime}).</div>}
      <div className="form-grid">
        <div className="full"><Field label="Date"><input className="input" type="date" value={v.date} onChange={(e) => setV({ ...v, date: e.target.value })} /></Field></div>
        <Field label="Start"><input className="input" type="time" value={v.startTime} onChange={(e) => setV({ ...v, startTime: e.target.value, endTime: addMinutes(e.target.value, toMinutes(lesson.endTime) - toMinutes(lesson.startTime)) })} /></Field>
        <Field label="End"><input className="input" type="time" value={v.endTime} onChange={(e) => setV({ ...v, endTime: e.target.value })} /></Field>
      </div>
      <div className="row" style={{ justifyContent: 'flex-end' }}><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>Move lesson</Button></div>
    </Modal>
  )
}

const MARKS = [['present', 'Present'], ['late', 'Late'], ['absent', 'Absent']]
export function CompleteModal({ lesson, students, existing, onSave, onClose }) {
  const [marks, setMarks] = useState(() => Object.fromEntries(students.map((s) => [s.id, existing[s.id] || 'present'])))
  const [coveredTopic, setTopic] = useState(lesson.coveredTopic || lesson.topic)
  const [notes, setNotes] = useState(lesson.completionNotes || lesson.notes || '')
  const [homework, setHomework] = useState(lesson.homework || '')
  const [assign, setAssign] = useState(Boolean(lesson.homework?.trim()) || Boolean(lesson.homeworkId))
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const save = async () => {
    if (!coveredTopic.trim()) return setErr('Enter the topic that was covered.')
    setBusy(true); setErr('')
    try { await onSave({ marks, coveredTopic: coveredTopic.trim(), notes, homework, assignHomework: assign }); onClose() } catch (e) { setErr(explainError(e)); setBusy(false) }
  }
  return (
    <Modal title={lesson.status === 'completed' ? 'Edit completed lesson' : 'Complete lesson'} onClose={onClose} wide>
      {err && <div className="alert error">{err}</div>}
      <h3 className="card-title" style={{ marginBottom: 8 }}>Attendance ({fmtDate(lesson.date)})</h3>
      {students.length === 0 ? <p className="muted" style={{ marginBottom: 12 }}>This group has no active students, so no attendance will be saved.</p> : (
        <div className="list" style={{ marginBottom: 14 }}>{students.map((s) => (
          <div key={s.id} className="row"><div className="grow row-title">{fullName(s)}</div>
            <div className="chips">{MARKS.map(([k, l]) => <label key={k} className={`chip ${marks[s.id] === k ? 'on' : ''}`}><input type="radio" name={`m${s.id}`} checked={marks[s.id] === k} onChange={() => setMarks({ ...marks, [s.id]: k })} /> {l}</label>)}</div></div>))}</div>)}
      <Field label="Topic covered *"><input className="input" value={coveredTopic} onChange={(e) => setTopic(e.target.value)} /></Field>
      <Field label="Notes about the lesson"><textarea className="input" style={{ height: 70 }} value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
      <Field label="Homework"><textarea className="input" style={{ height: 70 }} value={homework} onChange={(e) => setHomework(e.target.value)} /></Field>
      <label className="chip" style={{ display: 'inline-block', marginBottom: 14 }}><input type="checkbox" checked={assign} onChange={(e) => setAssign(e.target.checked)} /> Also add this to Homework for the group</label>
      <div className="row" style={{ justifyContent: 'flex-end' }}><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Complete lesson'}</Button></div>
    </Modal>
  )
}

export function GenerateModal({ groups, month, onRun, onClose }) {
  const [groupId, setGroupId] = useState('')
  const [m, setM] = useState(month)
  const [msg, setMsg] = useState(null)
  const [busy, setBusy] = useState(false)
  const g = groups.find((x) => x.id === groupId)
  const run = async () => {
    if (!g) return setMsg({ type: 'error', text: 'Choose a group.' })
    if (!g.lessonDays?.length) return setMsg({ type: 'error', text: 'This group has no lesson days. Add them in Students & Groups → Edit group.' })
    setBusy(true)
    try { const n = await onRun(g, m); setMsg({ type: 'success', text: n ? `${n} lessons created.` : 'Nothing to create: all lessons of this month already exist.' }) } catch (e) { setMsg({ type: 'error', text: explainError(e) }) }
    setBusy(false)
  }
  return (
    <Modal title="Create lessons from group schedule" onClose={onClose}>
      <p className="muted" style={{ marginBottom: 12 }}>Uses the lesson days and time saved in the group. Existing lessons are not duplicated.</p>
      {msg && <div className={`alert ${msg.type}`}>{msg.text}</div>}
      <Field label="Group"><select className="input" value={groupId} onChange={(e) => setGroupId(e.target.value)}><option value="">Choose a group…</option>{groups.map((x) => <option key={x.id} value={x.id}>{x.name}{x.lessonDays?.length ? ` (${x.lessonDays.join(', ')} ${x.lessonTime || ''})` : ''}</option>)}</select></Field>
      <Field label="Month"><input className="input" type="month" value={m} onChange={(e) => setM(e.target.value)} /></Field>
      <div className="row" style={{ justifyContent: 'flex-end' }}><Button variant="ghost" onClick={onClose}>Close</Button><Button variant="primary" onClick={run} disabled={busy}>{busy ? 'Creating…' : 'Create lessons'}</Button></div>
    </Modal>
  )
}

export function LessonDetails({ lesson, group, students, attendance, resources = [], onBoard, onClose, onEdit, onReschedule, onComplete, onCancel, onDelete }) {
  const rows = [['Time', `${lesson.startTime}–${lesson.endTime}`], ['Grammar', lesson.grammar], ['Vocabulary', lesson.vocabulary], ['Skills', lesson.skills], ['Materials', lesson.materials], ['Homework', lesson.homework], ['Teacher’s notes', lesson.notes]].filter(([, v]) => v)
  const done = lesson.status === 'completed'
  const tone = { planned: 'lav', completed: 'sage', cancelled: 'cream' }[lesson.status]
  return (
    <Modal title={lesson.topic} onClose={onClose} wide>
      <div className="row" style={{ flexWrap: 'wrap', marginBottom: 12 }}><Badge tone="lav">{group?.name || 'Group removed'}</Badge><Badge tone="cream">{fmtDate(lesson.date)}</Badge><Badge tone={tone}>{lesson.status}</Badge></div>
      <dl className="kv" style={{ marginBottom: 14 }}>{rows.map(([k, v]) => <Fragment key={k}><dt>{k}</dt><dd>{v}</dd></Fragment>)}</dl>
      <LinkedResources resources={resources} />
      {lesson.stages?.length > 0 && <div className="chips" style={{ marginBottom: 14 }}>{lesson.stages.filter((s) => s.minutes > 0).map((s) => <span key={s.name} className="chip">{s.name} · {s.minutes} min</span>)}</div>}
      {done && (<div className="lesson bg-sage" style={{ marginBottom: 14 }}>
        <div className="row-title">Covered: {lesson.coveredTopic}</div>
        {lesson.completionNotes && <div className="row-sub">{lesson.completionNotes}</div>}
        {students.length > 0 && <div className="row-sub" style={{ marginTop: 6 }}>{students.map((s) => `${fullName(s)}: ${attendance[s.id] || '—'}`).join(' · ')}</div>}</div>)}
      <div className="actions">
        {lesson.status !== 'cancelled' && <Button variant="primary" onClick={onComplete}>{done ? 'Edit completion' : 'Complete lesson'}</Button>}
        {lesson.status !== 'cancelled' && <Button variant="ghost" onClick={onBoard}>💰 Rewards board</Button>}
        <Button variant="ghost" onClick={onEdit}>Edit</Button><Button variant="ghost" onClick={onReschedule}>Reschedule</Button>
        {!done && <Button variant="ghost" onClick={onCancel}>{lesson.status === 'cancelled' ? 'Restore' : 'Cancel lesson'}</Button>}
        <Button variant="ghost" onClick={onDelete}>Delete</Button>
      </div>
    </Modal>
  )
}
