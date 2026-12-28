import { useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { Card, Field, Button, Empty } from '../../components/ui.jsx'
import QuestionEditor, { QTYPES, blankQuestion, validateQuestion } from './QuestionEditor.jsx'
import { useCollection } from '../../hooks/useCollection.js'
import { useAuth } from '../../contexts/AuthContext.jsx'
import { LEVELS, fullName } from '../../utils/format.js'
import { createTest, updateTest } from '../../services/tests/testService.js'
import { explainError } from '../../services/auth/authService.js'

const DEFAULTS = { title: '', description: '', level: 'A1', topic: '', timeLimit: 0, maxAttempts: 1, randomOrder: false, showCorrect: true, showResultsImmediately: true, passingScore: 60, questions: [], assignedGroupIds: [], assignedStudentIds: [], uiLanguage: 'ru', maxLeaves: 3 }

export default function TestBuilder() {
  const { id } = useParams()
  const navigate = useNavigate()
  const draft = useLocation().state?.draft
  const { profile } = useAuth()
  const tests = useCollection('tests')
  const groups = useCollection('groups')
  const students = useCollection('students')
  if (tests.loading || groups.loading || students.loading) return <p className="muted">Loading…</p>
  const existing = id ? tests.data.find((t) => t.id === id) : null
  if (id && !existing) return <Card><Empty>Test not found.<br /><br /><Button onClick={() => navigate('/tests')}>Back to tests</Button></Empty></Card>
  return <Builder key={id || 'new'} initial={existing || (draft ? { ...DEFAULTS, ...draft } : DEFAULTS)} id={id} groups={groups.data} students={students.data.filter((s) => s.status === 'active')} schoolId={profile.schoolId} navigate={navigate} />
}

function Builder({ initial, id, groups, students, schoolId, navigate }) {
  const [t, setT] = useState(initial)
  const [qErrors, setQErrors] = useState({})
  const [errors, setErrors] = useState({})
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setT((p) => ({ ...p, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))
  const toggle = (k, v) => setT((p) => ({ ...p, [k]: p[k].includes(v) ? p[k].filter((x) => x !== v) : [...p[k], v] }))
  const setQ = (i, q) => setT((p) => ({ ...p, questions: p.questions.map((x, j) => (j === i ? q : x)) }))
  const move = (i, d) => setT((p) => { const a = [...p.questions]; [a[i], a[i + d]] = [a[i + d], a[i]]; return { ...p, questions: a } })

  const save = async (e) => {
    e.preventDefault()
    const found = {}
    if (!t.title.trim()) found.title = 'Enter a test title.'
    const pass = Number(t.passingScore)
    if (Number.isNaN(pass) || pass < 0 || pass > 100) found.passingScore = 'Enter 0–100.'
    if (t.questions.length === 0) found.questions = 'Add at least one question.'
    const qe = {}
    t.questions.forEach((q, i) => { const m = validateQuestion(q); if (m) qe[q.id] = m })
    setErrors(found); setQErrors(qe)
    if (Object.keys(found).length || Object.keys(qe).length) return
    setBusy(true); setErr('')
    try {
      const data = { ...t, questions: t.questions.map(({ warn: _w, ...q }) => q), maxLeaves: Math.min(10, Math.max(1, Number(t.maxLeaves) || 3)), title: t.title.trim(), timeLimit: Number(t.timeLimit) || 0, maxAttempts: Number(t.maxAttempts) || 0, passingScore: pass }
      if (id) await updateTest(id, data); else await createTest(schoolId, data)
      navigate('/tests')
    } catch (ex) { setErr(explainError(ex)); setBusy(false) }
  }

  return (
    <form onSubmit={save} noValidate>
      <div className="page-head"><div><h1 className="page-title">{id ? 'Edit test' : 'Create test'}</h1><p className="page-sub">Questions are checked automatically; short answers without a key go to your review queue.</p></div>
        <div className="actions"><Button type="button" variant="ghost" onClick={() => navigate('/tests')}>Cancel</Button><Button variant="primary" disabled={busy}>{busy ? 'Saving…' : 'Save test'}</Button></div></div>
      {err && <div className="alert error">{err}</div>}
      <div className="stack">
        <Card title="Settings">
          <div className="form-grid">
            <div className="full"><Field label="Test title *" error={errors.title}><input className={`input ${errors.title ? 'invalid' : ''}`} value={t.title} onChange={set('title')} /></Field></div>
            <div className="full"><Field label="Description"><textarea className="input" value={t.description} onChange={set('description')} /></Field></div>
            <Field label="English level"><select className="input" value={t.level} onChange={set('level')}>{LEVELS.map((l) => <option key={l}>{l}</option>)}</select></Field>
            <Field label="Topic (e.g. Past Simple)"><input className="input" value={t.topic} onChange={set('topic')} /></Field>
            <Field label="Time limit, minutes (0 = none)"><input className="input" type="number" min="0" value={t.timeLimit} onChange={set('timeLimit')} /></Field>
            <Field label="Number of attempts (0 = unlimited)"><input className="input" type="number" min="0" value={t.maxAttempts} onChange={set('maxAttempts')} /></Field>
            <Field label="Test screen language"><select className="input" value={t.uiLanguage} onChange={set('uiLanguage')}><option value="ru">Русский</option><option value="en">English</option></select></Field>
            <Field label="Warnings before the test closes (student leaves the test)"><input className="input" type="number" min="1" max="10" value={t.maxLeaves || 3} onChange={set('maxLeaves')} /></Field>
            <Field label="Passing score, %" error={errors.passingScore}><input className="input" type="number" min="0" max="100" value={t.passingScore} onChange={set('passingScore')} /></Field>
          </div>
          <div className="chips" style={{ marginTop: 6 }}>
            {[['randomOrder', 'Random question order'], ['showCorrect', 'Show correct answers'], ['showResultsImmediately', 'Show results immediately']].map(([k, l]) => (
              <label key={k} className="chip"><input type="checkbox" checked={t[k]} onChange={set(k)} /> {l}</label>
            ))}
          </div>
        </Card>

        <Card title={`Questions (${t.questions.length})`}>
          {errors.questions && <div className="alert error">{errors.questions}</div>}
          <div className="stack">
            {t.questions.map((q, i) => <QuestionEditor key={q.id} q={q} index={i} total={t.questions.length} error={qErrors[q.id]} onChange={(nq) => setQ(i, nq)} onMove={(d) => move(i, d)} onRemove={() => setT((p) => ({ ...p, questions: p.questions.filter((x) => x.id !== q.id) }))} />)}
          </div>
          <div className="chips" style={{ marginTop: 14 }}>
            {Object.entries(QTYPES).map(([k, l]) => <Button key={k} type="button" className="sm" onClick={() => setT((p) => ({ ...p, questions: [...p.questions, blankQuestion(k)] }))}>+ {l}</Button>)}
          </div>
        </Card>

        <Card title="Assign to">
          <Field label="Groups"><div className="chips">{groups.length === 0 ? <span className="muted">No groups yet.</span> : groups.map((g) => <span key={g.id} role="button" tabIndex={0} className={`chip ${t.assignedGroupIds.includes(g.id) ? 'on' : ''}`} onClick={() => toggle('assignedGroupIds', g.id)} onKeyDown={(e) => e.key === 'Enter' && toggle('assignedGroupIds', g.id)}>{g.name}</span>)}</div></Field>
          <Field label="Individual students"><div className="chips">{students.length === 0 ? <span className="muted">No students yet.</span> : students.map((s) => <span key={s.id} role="button" tabIndex={0} className={`chip ${t.assignedStudentIds.includes(s.id) ? 'on' : ''}`} onClick={() => toggle('assignedStudentIds', s.id)} onKeyDown={(e) => e.key === 'Enter' && toggle('assignedStudentIds', s.id)}>{fullName(s)}</span>)}</div></Field>
        </Card>
      </div>
    </form>
  )
}
