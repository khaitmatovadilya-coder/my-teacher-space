import { Modal } from '../../components/Modal.jsx'
import { Field, Button } from '../../components/ui.jsx'
import { useForm } from '../Students/Forms.jsx'
import { fullName, todayISO } from '../../utils/format.js'

export default function HomeworkForm({ hw, groups, students, tests = [], onSave, onClose }) {
  const f = useForm(
    { groupId: '', studentId: '', lessonDate: todayISO(), topic: '', studentsBook: '', workbook: '', pageNumber: '', exerciseNumber: '', instructions: '', deadline: '', testId: '', hwPass: 70, ...hw },
    (v) => ({
      ...(v.groupId ? {} : { groupId: 'Choose a group.' }),
      ...(v.lessonDate ? {} : { lessonDate: 'Choose the lesson date.' }),
      ...(v.topic.trim() ? {} : { topic: 'Enter a topic.' }),
      ...(v.studentsBook.trim() || v.workbook.trim() || v.instructions.trim() || v.testId ? {} : { instructions: 'Fill in at least one: Student’s Book, Workbook, instructions or an online task.' }),
    }),
    (v) => onSave({ ...v, topic: v.topic.trim(), hwPass: Number(v.hwPass) || 70 }), onClose)
  const inGroup = students.filter((s) => s.status === 'active' && s.groupId === f.v.groupId)
  const input = (k, label, props = {}) => (
    <Field label={label} error={f.errors[k]}><input className={`input ${f.errors[k] ? 'invalid' : ''}`} value={f.v[k]} onChange={f.set(k)} {...props} /></Field>
  )
  return (
    <Modal title={hw ? 'Edit homework' : 'Assign homework'} onClose={onClose} wide>
      <form onSubmit={f.submit} noValidate>
        {f.err && <div className="alert error">{f.err}</div>}
        <div className="form-grid">
          <Field label="Group *" error={f.errors.groupId}>
            <select className={`input ${f.errors.groupId ? 'invalid' : ''}`} value={f.v.groupId} onChange={(e) => f.setV((p) => ({ ...p, groupId: e.target.value, studentId: '' }))}>
              <option value="">Choose a group…</option>{groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
            </select>
          </Field>
          <Field label="Student (optional, otherwise whole group)">
            <select className="input" value={f.v.studentId} onChange={f.set('studentId')} disabled={!f.v.groupId}>
              <option value="">Whole group</option>{inGroup.map((s) => <option key={s.id} value={s.id}>{fullName(s)}</option>)}
            </select>
          </Field>
          {input('lessonDate', 'Lesson date *', { type: 'date' })}
          {input('deadline', 'Deadline', { type: 'date' })}
          <div className="full">{input('topic', 'Subject / topic *', { placeholder: 'Present Continuous' })}</div>
          {input('studentsBook', 'Student’s Book', { placeholder: 'p. 45, ex. 3–5' })}
          {input('workbook', 'Workbook', { placeholder: 'p. 32, ex. 1–2' })}
          {input('pageNumber', 'Page number (other)')}
          {input('exerciseNumber', 'Exercise number (other)')}
          <div className="full"><Field label="Additional instructions" error={f.errors.instructions}>
            <textarea className={`input ${f.errors.instructions ? 'invalid' : ''}`} value={f.v.instructions} onChange={f.set('instructions')} placeholder="Learn 10 new words" />
          </Field></div>
          <div className="full"><Field label="Online task (optional): students do it on the site and it is checked automatically">
            <select className="input" value={f.v.testId} onChange={f.set('testId')}><option value="">No online task</option>{tests.map((t) => <option key={t.id} value={t.id}>{t.title} ({t.questions.length} tasks)</option>)}</select>
            <span className="row-sub">Create the exercises in Tests & Results first. After saving, press “Publish for students” on the homework card to get the link.</span>
          </Field></div>
          {f.v.testId && <Field label="Mark “Completed” from this score, %"><input className="input" type="number" min="1" max="100" value={f.v.hwPass} onChange={f.set('hwPass')} /></Field>}
        </div>
        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" disabled={f.busy}>{f.busy ? 'Saving…' : 'Save homework'}</Button>
        </div>
      </form>
    </Modal>
  )
}
