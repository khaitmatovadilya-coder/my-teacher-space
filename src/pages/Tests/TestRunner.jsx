import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Card, Badge, Button, Empty, ProgressBar } from '../../components/ui.jsx'
import { Modal } from '../../components/Modal.jsx'
import { useCollection } from '../../hooks/useCollection.js'
import { useAuth } from '../../contexts/AuthContext.jsx'
import { fullName } from '../../utils/format.js'
import { LABELS } from '../../utils/labels.js'
import { shuffle } from '../../utils/grading.js'
import { Question, Extras, isAnswered } from './QuestionInput.jsx'
import { createAttempt, saveAnswers, submitAttempt } from '../../services/tests/testService.js'
import { explainError } from '../../services/auth/authService.js'

const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
export default function TestRunner() {
  const { testId } = useParams()
  const navigate = useNavigate()
  const { profile } = useAuth()
  const tests = useCollection('tests')
  const students = useCollection('students')
  const attempts = useCollection('testAttempts')
  const results = useCollection('testResults')
  const [studentId, setStudentId] = useState('')
  const [showAll, setShowAll] = useState(false)
  const [attempt, setAttempt] = useState(null)
  const [answers, setAnswers] = useState({})
  const [idx, setIdx] = useState(0)
  const [left, setLeft] = useState(null)
  const [confirm, setConfirm] = useState(false)
  const [result, setResult] = useState(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [leaves, setLeaves] = useState(0)
  const [leaveWarn, setLeaveWarn] = useState(false)
  const [closed, setClosed] = useState(false)
  const timer = useRef(null)
  const away = useRef(false)
  const test = tests.data.find((t) => t.id === testId)
  const L = LABELS[test?.uiLanguage] || LABELS.ru
  const limit = test?.maxLeaves > 0 ? test.maxLeaves : 3 // столько предупреждений даётся до закрытия теста
  const qs = useMemo(() => (attempt && test ? attempt.questionOrder.map((id) => test.questions.find((q) => q.id === id)).filter(Boolean) : []), [attempt, test])

  // Безопасное сохранение: сразу в браузер, с задержкой в Firebase. После F5 попытка продолжится.
  const storeKey = attempt && `mts_attempt_${attempt.id}`
  useEffect(() => {
    if (!attempt || result) return undefined
    try { localStorage.setItem(storeKey, JSON.stringify(answers)) } catch { /* ignore */ }
    clearTimeout(timer.current)
    timer.current = setTimeout(() => saveAnswers(attempt.id, answers, { leaveCount: leaves }).catch((e) => setErr(explainError(e))), 800)
    return () => clearTimeout(timer.current)
  }, [answers, leaves]) // eslint-disable-line

  const doSubmit = async () => {
    if (busy || result) return
    setBusy(true); setConfirm(false); setLeaveWarn(false)
    try {
      clearTimeout(timer.current)
      const graded = await submitAttempt({ schoolId: profile.schoolId, attempt, test, answers, leaveCount: leaves })
      try { localStorage.removeItem(storeKey) } catch { /* ignore */ }
      setResult(graded)
    } catch (e) { setErr(explainError(e)) }
    setBusy(false)
  }

  // Защита от выхода: предупреждение при закрытии/обновлении, учёт переключений на другую вкладку или окно
  useEffect(() => {
    if (!attempt || result) return undefined
    const out = () => { away.current = true }
    const back = () => { if (away.current) { away.current = false; setLeaves((n) => n + 1); setLeaveWarn(true) } }
    const vis = () => (document.hidden ? out() : back())
    const unload = (e) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('blur', out); window.addEventListener('focus', back)
    document.addEventListener('visibilitychange', vis); window.addEventListener('beforeunload', unload)
    return () => { window.removeEventListener('blur', out); window.removeEventListener('focus', back); document.removeEventListener('visibilitychange', vis); window.removeEventListener('beforeunload', unload) }
  }, [attempt, result])
  useEffect(() => { if (attempt && !result && leaves > limit) { setClosed(true); doSubmit() } }, [leaves]) // eslint-disable-line
  // кнопка "Назад" в браузере тоже считается выходом
  useEffect(() => {
    if (!attempt || result) return undefined
    window.history.pushState({ test: true }, '', window.location.href)
    const onPop = () => { window.history.pushState({ test: true }, '', window.location.href); setLeaves((n) => n + 1); setLeaveWarn(true) }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [attempt, result])

  useEffect(() => {
    if (!attempt || !test?.timeLimit || result) return undefined
    const tick = () => {
      const remaining = Math.max(0, test.timeLimit * 60 - Math.floor((Date.now() - attempt.startedAtMs) / 1000))
      setLeft(remaining)
      if (remaining === 0) doSubmit()
    }
    tick()
    const iv = setInterval(tick, 1000)
    return () => clearInterval(iv)
  }, [attempt, result]) // eslint-disable-line

  if (tests.loading || students.loading || attempts.loading || results.loading) return <p className="muted">Loading…</p>
  if (!test) return <Card><Empty>Test not found.<br /><br /><Button onClick={() => navigate('/tests')}>Back</Button></Empty></Card>

  const start = async () => {
    setErr('')
    const st = students.data.find((s) => s.id === studentId)
    if (!st) return setErr('Choose a student.')
    const open = attempts.data.find((a) => a.testId === test.id && a.studentId === st.id && a.status === 'in_progress')
    if (open) {
      let saved = open.answers || {}
      try { const raw = localStorage.getItem(`mts_attempt_${open.id}`); if (raw) saved = JSON.parse(raw) } catch { /* ignore */ }
      setAnswers(saved); setLeaves(open.leaveCount || 0); setAttempt(open); return
    }
    const done = results.data.filter((r) => r.testId === test.id && r.studentId === st.id).length
    if (test.maxAttempts > 0 && done >= test.maxAttempts) return setErr(`${fullName(st)} has used all ${test.maxAttempts} attempt(s).`)
    try {
      const ids = test.questions.map((q) => q.id)
      const a = await createAttempt(profile.schoolId, { testId: test.id, studentId: st.id, groupId: st.groupId, order: test.randomOrder ? shuffle(ids) : ids, attemptNo: done + 1 })
      setAnswers({}); setLeaves(0); setAttempt(a)
    } catch (e) { setErr(explainError(e)) }
  }

  // 1. Результат
  if (result) {
    const wrong = result.perQuestion.filter((x) => x.correct !== true)
    return (
      <div className="runner"><div className="runner-card">
        <h2 className="card-title" style={{ marginBottom: 14 }}>{test.title}</h2>
        {test.showResultsImmediately ? (<>
          <div className="stat bg-sage" style={{ marginBottom: 16 }}><div className="stat-val">{result.percent}%</div>
            <div className="stat-label">{result.score} / {result.maxScore} {L.score} · {result.passed ? L.passed : L.failed}{result.pendingReview ? ` (${L.pending})` : ''}</div></div>
          {closed && <div className="alert error">{L.closed}</div>}
          {leaves > 0 && <p className="muted" style={{ marginBottom: 12 }}>{L.left}: {leaves}</p>}
          {wrong.length > 0 && <h3 className="card-title" style={{ marginBottom: 10 }}>{L.mistakes} ({wrong.length})</h3>}
          <div className="list">{wrong.map((x) => (
            <div key={x.qid} className="lesson bg-blush"><div className="row-title">{x.text}</div>
              <div className="row-sub">{L.yours}: {x.answerText}</div>
              {test.showCorrect && !x.needsReview && <div className="row-sub">{L.correct}: {x.correctAnswer}</div>}</div>))}</div>
        </>) : <Empty>{L.hidden}</Empty>}
        <div style={{ marginTop: 18 }}><Button variant="primary" onClick={() => navigate('/tests')}>{L.done}</Button></div>
      </div></div>
    )
  }

  // 2. Выбор ученика (экран учителя)
  if (!attempt) {
    const assigned = students.data.filter((s) => s.status === 'active' && (test.assignedStudentIds?.includes(s.id) || test.assignedGroupIds?.includes(s.groupId)))
    const list = (showAll || assigned.length === 0 ? students.data.filter((s) => s.status === 'active') : assigned)
    return (
      <Card title={`Run test: ${test.title}`}>
        <p className="muted" style={{ marginBottom: 14 }}>{test.questions.length} questions{test.timeLimit ? ` · ${test.timeLimit} min` : ''}. Choose who is taking the test. A started attempt continues after a page refresh.</p>
        {err && <div className="alert error">{err}</div>}
        <div className="row" style={{ flexWrap: 'wrap' }}>
          <select className="input" style={{ maxWidth: 320 }} value={studentId} onChange={(e) => setStudentId(e.target.value)} aria-label="Student">
            <option value="">Choose a student…</option>{list.map((s) => <option key={s.id} value={s.id}>{fullName(s)}</option>)}
          </select>
          <Button variant="primary" onClick={start}>Start</Button><Button variant="ghost" onClick={() => navigate('/tests')}>Cancel</Button>
        </div>
        {assigned.length > 0 && <label className="chip" style={{ display: 'inline-block', marginTop: 12 }}><input type="checkbox" checked={showAll} onChange={(e) => setShowAll(e.target.checked)} /> Show all students</label>}
        {students.data.length === 0 && <Empty>Add students first.</Empty>}
      </Card>
    )
  }

  // 3. Прохождение
  const q = qs[idx]
  const answered = qs.filter((x) => isAnswered(answers[x.id])).length
  return (
    <div className="runner">
      <div className="runner-head"><span>{L.question} {idx + 1} {L.of} {qs.length}</span>{left !== null && <Badge tone={left < 60 ? 'blush' : 'lav'}>⏱ {fmt(left)}</Badge>}</div>
      <ProgressBar value={((idx + 1) / qs.length) * 100} color="var(--lav-d)" />
      {err && <div className="alert error" style={{ marginTop: 12 }}>{err}</div>}
      <div className="runner-card">
        {q.instruction && <div className="runner-instr">{q.instruction}</div>}
        <Extras q={q} />
        {q.image && <img className="runner-img" src={q.image} alt="" />}
        {q.type !== 'gaps' && <div className="runner-q">{q.text}</div>}
        <Question key={q.id} q={q} value={answers[q.id]} onChange={(v) => setAnswers((p) => ({ ...p, [q.id]: v }))} L={L} />
      </div>
      <div className="nav-row">
        <Button variant="ghost" disabled={idx === 0} onClick={() => setIdx(idx - 1)}>{L.back}</Button>
        <Button variant="primary" disabled={idx === qs.length - 1} onClick={() => setIdx(idx + 1)}>{L.next}</Button>
      </div>
      <div className="q-grid">{qs.map((x, i) => <button key={x.id} type="button" className={`q-num ${isAnswered(answers[x.id]) ? 'done' : ''} ${i === idx ? 'cur' : ''}`} onClick={() => setIdx(i)}>{i + 1}</button>)}</div>
      <div style={{ textAlign: 'center' }}><Button onClick={() => setConfirm(true)} disabled={busy}>{L.finish}</Button></div>
      {confirm && (
        <Modal title={L.confirmTitle} onClose={() => setConfirm(false)}>
          <p className="muted" style={{ marginBottom: 16 }}>{L.confirmText(answered, qs.length)}</p>
          <div className="row" style={{ justifyContent: 'flex-end' }}><Button variant="ghost" onClick={() => setConfirm(false)}>{L.keep}</Button><Button variant="primary" onClick={doSubmit}>{L.submit}</Button></div>
        </Modal>
      )}
      {leaveWarn && leaves <= limit && (
        <Modal title={L.leaveTitle} onClose={() => setLeaveWarn(false)}>
          <p className="muted" style={{ marginBottom: 16 }}>{L.leaveText(leaves, limit)}</p>
          <div className="row" style={{ justifyContent: 'flex-end' }}><Button variant="primary" onClick={() => setLeaveWarn(false)}>{L.ok}</Button></div>
        </Modal>
      )}
    </div>
  )
}
