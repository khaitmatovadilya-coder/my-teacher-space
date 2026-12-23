import { useState } from 'react'
import { Modal } from '../../components/Modal.jsx'
import { Field, Button } from '../../components/ui.jsx'
import { LEVELS, DAYS, GROUP_STATUS, todayISO } from '../../utils/format.js'
import { explainError } from '../../services/auth/authService.js'

export function useForm(initial, validate, onSave, onClose) {
  const [v, setV] = useState(initial)
  const [errors, setErrors] = useState({})
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setV((p) => ({ ...p, [k]: e.target.value }))
  const submit = async (e) => {
    e.preventDefault()
    const found = validate(v)
    setErrors(found)
    if (Object.keys(found).length) return
    setBusy(true); setErr('')
    try { await onSave(v); onClose() } catch (ex) { setErr(explainError(ex)); setBusy(false) }
  }
  return { v, setV, set, errors, err, busy, submit }
}

export function GroupForm({ group, teacherName, onSave, onClose }) {
  const f = useForm(
    { name: '', course: '', level: 'A1', ageRange: '', lessonDays: [], lessonTime: '', startDate: todayISO(), teacher: teacherName, status: 'active', ...group },
    (v) => ({ ...(v.name.trim() ? {} : { name: 'Enter a group name.' }) }),
    (v) => onSave({ ...v, name: v.name.trim() }), onClose)
  const toggleDay = (d) => f.setV((p) => ({ ...p, lessonDays: p.lessonDays.includes(d) ? p.lessonDays.filter((x) => x !== d) : [...p.lessonDays, d] }))
  return (
    <Modal title={group ? 'Edit group' : 'Create group'} onClose={onClose} wide>
      <form onSubmit={f.submit} noValidate>
        {f.err && <div className="alert error">{f.err}</div>}
        <div className="form-grid">
          <div className="full"><Field label="Group name *" error={f.errors.name}><input className={`input ${f.errors.name ? 'invalid' : ''}`} value={f.v.name} onChange={f.set('name')} placeholder="Family & Friends 2" /></Field></div>
          <Field label="Course / textbook"><input className="input" value={f.v.course} onChange={f.set('course')} /></Field>
          <Field label="English level"><select className="input" value={f.v.level} onChange={f.set('level')}>{LEVELS.map((l) => <option key={l}>{l}</option>)}</select></Field>
          <Field label="Age range"><input className="input" value={f.v.ageRange} onChange={f.set('ageRange')} placeholder="8–10" /></Field>
          <Field label="Lesson time"><input className="input" type="time" value={f.v.lessonTime} onChange={f.set('lessonTime')} /></Field>
          <div className="full"><Field label="Lesson days"><div className="chips">{DAYS.map((d) => <span key={d} role="button" tabIndex={0} className={`chip ${f.v.lessonDays.includes(d) ? 'on' : ''}`} onClick={() => toggleDay(d)} onKeyDown={(e) => e.key === 'Enter' && toggleDay(d)}>{d}</span>)}</div></Field></div>
          <Field label="Start date"><input className="input" type="date" value={f.v.startDate} onChange={f.set('startDate')} /></Field>
          <Field label="Teacher"><input className="input" value={f.v.teacher} onChange={f.set('teacher')} /></Field>
          <Field label="Status"><select className="input" value={f.v.status} onChange={f.set('status')}>{Object.entries(GROUP_STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
        </div>
        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" disabled={f.busy}>{f.busy ? 'Saving…' : 'Save group'}</Button>
        </div>
      </form>
    </Modal>
  )
}

export function StudentForm({ student, groups, defaultGroupId = '', onSave, onClose }) {
  const f = useForm(
    { firstName: '', lastName: '', dateOfBirth: '', groupId: defaultGroupId, level: 'A1', enrollmentDate: todayISO(), parentName: '', parentContact: '', notes: '', ...student },
    (v) => ({ ...(v.firstName.trim() ? {} : { firstName: 'Enter a first name.' }), ...(v.lastName.trim() ? {} : { lastName: 'Enter a last name.' }) }),
    (v) => onSave({ ...v, firstName: v.firstName.trim(), lastName: v.lastName.trim() }), onClose)
  return (
    <Modal title={student ? 'Edit student' : 'Add student'} onClose={onClose} wide>
      <form onSubmit={f.submit} noValidate>
        {f.err && <div className="alert error">{f.err}</div>}
        <div className="form-grid">
          <Field label="First name *" error={f.errors.firstName}><input className={`input ${f.errors.firstName ? 'invalid' : ''}`} value={f.v.firstName} onChange={f.set('firstName')} /></Field>
          <Field label="Last name *" error={f.errors.lastName}><input className={`input ${f.errors.lastName ? 'invalid' : ''}`} value={f.v.lastName} onChange={f.set('lastName')} /></Field>
          <Field label="Date of birth (optional)"><input className="input" type="date" value={f.v.dateOfBirth} onChange={f.set('dateOfBirth')} /></Field>
          <Field label="Enrollment date"><input className="input" type="date" value={f.v.enrollmentDate} onChange={f.set('enrollmentDate')} /></Field>
          <Field label="Group"><select className="input" value={f.v.groupId} onChange={f.set('groupId')}><option value="">No group</option>{groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select></Field>
          <Field label="English level"><select className="input" value={f.v.level} onChange={f.set('level')}>{LEVELS.map((l) => <option key={l}>{l}</option>)}</select></Field>
          <Field label="Parent name"><input className="input" value={f.v.parentName} onChange={f.set('parentName')} /></Field>
          <Field label="Parent contact"><input className="input" value={f.v.parentContact} onChange={f.set('parentContact')} placeholder="Phone or email" /></Field>
          <div className="full"><Field label="Additional notes"><textarea className="input" value={f.v.notes} onChange={f.set('notes')} /></Field></div>
        </div>
        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" disabled={f.busy}>{f.busy ? 'Saving…' : 'Save student'}</Button>
        </div>
      </form>
    </Modal>
  )
}
