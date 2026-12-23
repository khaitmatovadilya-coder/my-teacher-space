import { Modal } from '../../components/Modal.jsx'
import { Field, Button } from '../../components/ui.jsx'
import { useForm } from '../Students/Forms.jsx'
import { DEFAULT_STAGES } from '../../services/lessons/lessonService.js'
import { addMinutes, toMinutes } from '../../utils/dates.js'
import { todayISO } from '../../utils/format.js'

export default function LessonForm({ lesson, groups, defaultDate, onSave, onClose }) {
  const f = useForm(
    { groupId: '', date: defaultDate || todayISO(), startTime: '10:00', endTime: '11:00', topic: '', grammar: '', vocabulary: '', skills: '', materials: '', homework: '', notes: '', stages: DEFAULT_STAGES, ...lesson },
    (v) => ({
      ...(v.groupId ? {} : { groupId: 'Choose a group.' }), ...(v.date ? {} : { date: 'Choose the date.' }), ...(v.topic.trim() ? {} : { topic: 'Enter the lesson topic.' }),
      ...(v.startTime && v.endTime && toMinutes(v.endTime) > toMinutes(v.startTime) ? {} : { endTime: 'End time must be after the start time.' }),
      ...(v.stages.every((s) => Number(s.minutes) >= 0) ? {} : { stages: 'Stage minutes must be 0 or more.' }),
    }),
    (v) => onSave({ ...v, topic: v.topic.trim(), stages: v.stages.map((s) => ({ name: s.name, minutes: Number(s.minutes) || 0 })) }), onClose)
  const pickGroup = (e) => {
    const g = groups.find((x) => x.id === e.target.value)
    f.setV((p) => ({ ...p, groupId: e.target.value, ...(g?.lessonTime && !lesson ? { startTime: g.lessonTime, endTime: addMinutes(g.lessonTime, 60) } : {}) }))
  }
  const total = f.v.stages.reduce((s, x) => s + (Number(x.minutes) || 0), 0)
  const length = toMinutes(f.v.endTime) - toMinutes(f.v.startTime)
  const inp = (k, label, props = {}) => <Field label={label} error={f.errors[k]}><input className={`input ${f.errors[k] ? 'invalid' : ''}`} value={f.v[k]} onChange={f.set(k)} {...props} /></Field>
  return (
    <Modal title={lesson ? 'Edit lesson' : 'Add lesson'} onClose={onClose} wide>
      <form onSubmit={f.submit} noValidate>
        {f.err && <div className="alert error">{f.err}</div>}
        <div className="form-grid">
          <Field label="Group *" error={f.errors.groupId}><select className={`input ${f.errors.groupId ? 'invalid' : ''}`} value={f.v.groupId} onChange={pickGroup}><option value="">Choose a group…</option>{groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select></Field>
          {inp('date', 'Lesson date *', { type: 'date' })}
          {inp('startTime', 'Start time', { type: 'time' })}
          {inp('endTime', 'End time', { type: 'time' })}
          <div className="full">{inp('topic', 'Lesson topic *')}</div>
          {inp('grammar', 'Grammar')}{inp('vocabulary', 'Vocabulary')}{inp('skills', 'Skills')}{inp('materials', 'Materials')}
          <div className="full"><Field label="Homework"><textarea className="input" style={{ height: 64 }} value={f.v.homework} onChange={f.set('homework')} /></Field></div>
          <div className="full"><Field label="Teacher’s notes"><textarea className="input" style={{ height: 64 }} value={f.v.notes} onChange={f.set('notes')} /></Field></div>
          <div className="full"><Field label={`Lesson stages (${total} of ${length > 0 ? length : '?'} min)`} error={f.errors.stages}>
            <div className="form-grid">{f.v.stages.map((s, i) => (
              <div key={s.name} className="row"><span className="grow">{s.name}</span>
                <input className="input" style={{ width: 90 }} type="number" min="0" value={s.minutes} onChange={(e) => f.setV((p) => ({ ...p, stages: p.stages.map((x, j) => (j === i ? { ...x, minutes: e.target.value } : x)) }))} aria-label={`${s.name} minutes`} /></div>))}</div>
          </Field></div>
        </div>
        <div className="row" style={{ justifyContent: 'flex-end' }}><Button type="button" variant="ghost" onClick={onClose}>Cancel</Button><Button variant="primary" disabled={f.busy}>{f.busy ? 'Saving…' : 'Save lesson'}</Button></div>
      </form>
    </Modal>
  )
}
