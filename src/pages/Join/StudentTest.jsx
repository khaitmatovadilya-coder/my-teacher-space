import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { onAuthStateChanged, signInAnonymously } from 'firebase/auth'
import { auth, isFirebaseConfigured } from '../../services/firebase/config.js'
import { Badge, Button, ProgressBar } from '../../components/ui.jsx'
import { Modal } from '../../components/Modal.jsx'
import { Question, Extras, isAnswered } from '../Tests/QuestionInput.jsx'
import { LABELS } from '../../utils/labels.js'
import { loadJoinContext, startAttempt, saveProgress, submitStudent, getKey, gradeWithKey } from '../../services/tests/sessionService.js'

const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
const Page = ({ children }) => <div className="join-page">{children}</div>

// Страница ученика: вход по коду, выбор имени, прохождение. Без аккаунта и пароля (анонимный вход Firebase).
export default function StudentTest() {
  const { code: urlCode } = useParams()
  const navigate = useNavigate()
  const [user, setUser] = useState(null)
  const [codeInput, setCodeInput] = useState(urlCode || '')
  const [ctx, setCtx] = useState(null)       // { session, pub, attempt }
  const [stage, setStage] = useState('auth') // auth | enter | pick | run | result
  const [err, setErr] = useState('')
  const [name, setName] = useState('')
  const [attempt, setAttempt] = useState(null)
  const [answers, setAnswers] = useState({})
  const [idx, setIdx] = useState(0)
  const [leaves, setLeaves] = useState(0)
  const [leaveWarn, setLeaveWarn] = useState(false)
  const [closed, setClosed] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [left, setLeft] = useState(null)
  const [result, setResult] = useState(null)
  const [busy, setBusy] = useState(false)
  const away = useRef(false)
  const timer = useRef(null)
  const latest = useRef({})
  const session = ctx?.session
  const L = LABELS[session?.uiLanguage] || LABELS.ru
  const enforce = session?.kind !== 'homework' // домашнее задание можно выполнять без запрета выходить
  const limit = session?.maxLeaves > 0 ? session.maxLeaves : 3 // столько предупреждений даётся до закрытия теста
  const qs = useMemo(() => (attempt && ctx ? attempt.questionOrder.map((id) => ctx.pub.questions.find((q) => q.id === id)).filter(Boolean) : []), [attempt, ctx])
  const answered = qs.filter((q) => isAnswered(answers[q.id])).length
  latest.current = { answers, leaves, idx, answered }

  // 1. Анонимный вход
  useEffect(() => {
    if (!isFirebaseConfigured) { setErr('Firebase is not connected.'); return undefined }
    return onAuthStateChanged(auth, (u) => {
      if (u) setUser(u)
      else signInAnonymously(auth).catch((e) => setErr(e.code === 'auth/operation-not-allowed' ? 'Anonymous sign-in is turned off in Firebase (Authentication → Sign-in method → Anonymous).' : e.message))
    })
  }, [])

  const showResult = async (sess, att) => {
    try {
      const key = await getKey(sess.code)
      setResult(gradeWithKey(key, sess, att.answers || {}))
    } catch (e) { setErr(e.message) }
    setStage('result')
  }

  // 2. Загрузка сессии
  const open = async (code) => {
    setErr('')
    try {
      const c = await loadJoinContext(code.trim().toUpperCase(), user.uid)
      if (!c) return setErr(L === LABELS.ru ? 'Код не найден. Проверь код или ссылку.' : 'Code not found.')
      setCtx(c)
      if (c.attempt?.status === 'submitted') { setAttempt(c.attempt); setAnswers(c.attempt.answers || {}); setLeaves(c.attempt.leaveCount || 0); return showResult(c.session, c.attempt) }
      if (c.attempt) {
        let saved = c.attempt.answers || {}
        try { const raw = localStorage.getItem(`mts_join_${c.attempt.id}`); if (raw) saved = JSON.parse(raw) } catch { /* ignore */ }
        setAnswers(saved); setLeaves(c.attempt.leaveCount || 0); setIdx(c.attempt.currentIndex || 0); setAttempt(c.attempt); return setStage('run')
      }
      if (c.session.status !== 'open') return setErr('This test session is closed.')
      setStage('pick')
    } catch (e) { setErr(e.message) }
  }
  useEffect(() => {
    if (!user) return
    if (user.isAnonymous === false) return
    if (urlCode) open(urlCode); else setStage('enter')
  }, [user]) // eslint-disable-line

  const start = async () => {
    const student = session.roster.find((r) => r.id === name)
    if (!student) return setErr('Choose your name.')
    setBusy(true); setErr('')
    try { const a = await startAttempt({ session, pub: ctx.pub, student, uid: user.uid }); setAttempt(a); setAnswers({}); setStage('run') }
    catch (e) { setErr(e.code === 'permission-denied' ? (L === LABELS.ru ? 'Это имя уже занято на другом устройстве. Скажи учителю.' : 'This name is already taken on another device. Tell your teacher.') : e.message) }
    setBusy(false)
  }

  const doSubmit = async () => {
    if (busy || result) return
    setBusy(true); setConfirm(false); setLeaveWarn(false); clearTimeout(timer.current)
    try {
      const { answers: a, leaves: l, answered: n } = latest.current
      await submitStudent(attempt.id, { answers: a, leaveCount: l, answeredCount: n })
      try { localStorage.removeItem(`mts_join_${attempt.id}`) } catch { /* ignore */ }
      await showResult(session, { ...attempt, answers: a })
    } catch (e) { setErr(e.message) }
    setBusy(false)
  }

  // Автосохранение (в браузер сразу, в Firebase с задержкой) и "пульс" для экрана учителя
  useEffect(() => {
    if (stage !== 'run') return undefined
    try { localStorage.setItem(`mts_join_${attempt.id}`, JSON.stringify(answers)) } catch { /* ignore */ }
    clearTimeout(timer.current)
    timer.current = setTimeout(() => saveProgress(attempt.id, { answers, leaveCount: leaves, currentIndex: idx, answeredCount: answered }).catch((e) => setErr(e.message)), 800)
    return () => clearTimeout(timer.current)
  }, [answers, leaves, idx, stage]) // eslint-disable-line
  useEffect(() => {
    if (stage !== 'run') return undefined
    const iv = setInterval(() => { const l = latest.current; saveProgress(attempt.id, { answers: l.answers, leaveCount: l.leaves, currentIndex: l.idx, answeredCount: l.answered }).catch(() => {}) }, 15000)
    return () => clearInterval(iv)
  }, [stage]) // eslint-disable-line

  // Защита от выхода
  useEffect(() => {
    if (stage !== 'run' || !enforce) return undefined
    const out = () => { away.current = true }
    const back = () => { if (away.current) { away.current = false; setLeaves((n) => n + 1); setLeaveWarn(true) } }
    const vis = () => (document.hidden ? out() : back())
    const unload = (e) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('blur', out); window.addEventListener('focus', back)
    document.addEventListener('visibilitychange', vis); window.addEventListener('beforeunload', unload)
    return () => { window.removeEventListener('blur', out); window.removeEventListener('focus', back); document.removeEventListener('visibilitychange', vis); window.removeEventListener('beforeunload', unload) }
  }, [stage])
  useEffect(() => { if (stage === 'run' && enforce && leaves > limit) { setClosed(true); doSubmit() } }, [leaves]) // eslint-disable-line
  // кнопка "Назад" в браузере тоже считается выходом
  useEffect(() => {
    if (stage !== 'run' || !enforce) return undefined
    window.history.pushState({ test: true }, '', window.location.href)
    const onPop = () => { window.history.pushState({ test: true }, '', window.location.href); setLeaves((n) => n + 1); setLeaveWarn(true) }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [stage, enforce]) // eslint-disable-line
  useEffect(() => {
    if (stage !== 'run' || !session.timeLimit) return undefined
    const tick = () => { const r = Math.max(0, session.timeLimit * 60 - Math.floor((Date.now() - attempt.startedAtMs) / 1000)); setLeft(r); if (r === 0) doSubmit() }
    tick(); const iv = setInterval(tick, 1000)
    return () => clearInterval(iv)
  }, [stage]) // eslint-disable-line

  // ---------- экраны ----------
  if (user && user.isAnonymous === false) return <Page><div className="runner-card"><h2 className="card-title">You are signed in as a teacher</h2><p className="muted" style={{ margin: '10px 0 16px' }}>Open the student link in another browser or a private window, so your teacher session is not replaced.</p><Button onClick={() => navigate('/')}>Back to my space</Button></div></Page>
  if (stage === 'auth') return <Page><div className="runner-card"><p className="muted">{err || 'Loading…'}</p></div></Page>
  if (stage === 'enter') return (
    <Page><div className="runner-card"><h2 className="card-title" style={{ marginBottom: 14 }}>Код теста / Test code</h2>
      {err && <div className="alert error">{err}</div>}
      <input className="input" style={{ height: 54, fontSize: 20, textTransform: 'uppercase', letterSpacing: 3 }} value={codeInput} onChange={(e) => setCodeInput(e.target.value)} maxLength={8} autoComplete="off" />
      <div style={{ marginTop: 14 }}><Button variant="primary" onClick={() => open(codeInput)} disabled={codeInput.trim().length < 8}>OK</Button></div></div></Page>
  )
  if (stage === 'pick') return (
    <Page><div className="runner-card"><h2 className="card-title">{session.testTitle}</h2>
      <p className="muted" style={{ margin: '6px 0 16px' }}>{session.kind === 'homework' ? (L === LABELS.ru ? 'Домашнее задание' : 'Homework') : session.groupName} · {session.questionCount} {L.question.toLowerCase()}{session.timeLimit ? ` · ${session.timeLimit} min` : ''}{session.deadline ? ` · ${L === LABELS.ru ? 'до' : 'due'} ${session.deadline}` : ''}</p>
      {err && <div className="alert error">{err}</div>}
      <select className="input" value={name} onChange={(e) => setName(e.target.value)} aria-label="Name">
        <option value="">{L === LABELS.ru ? 'Выбери своё имя…' : 'Choose your name…'}</option>{session.roster.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select>
      <div style={{ marginTop: 14 }}><Button variant="primary" onClick={start} disabled={busy}>{L === LABELS.ru ? 'Начать тест' : 'Start test'}</Button></div></div></Page>
  )
  if (stage === 'result') {
    const wrong = result ? result.perQuestion.filter((x) => x.correct !== true) : []
    const q = (id) => ctx.pub.questions.find((x) => x.id === id)
    return (
      <Page><div className="runner"><div className="runner-card">
        <h2 className="card-title" style={{ marginBottom: 14 }}>{session.testTitle}</h2>
        {err && <div className="alert error">{err}</div>}
        {closed && <div className="alert error">{L.closed}</div>}
        {result && session.showResultsImmediately ? (<>
          <div className="stat bg-sage" style={{ marginBottom: 16 }}><div className="stat-val">{result.percent}%</div>
            <div className="stat-label">{result.score} / {result.maxScore} {L.score} · {result.percent >= session.passingScore ? L.passed : L.failed}{result.pendingReview ? ` (${L.pending})` : ''}</div></div>
          {wrong.length > 0 && <h3 className="card-title" style={{ marginBottom: 10 }}>{L.mistakes} ({wrong.length})</h3>}
          <div className="list">{wrong.map((x) => (
            <div key={x.qid} className="lesson bg-blush"><div className="row-title">{q(x.qid)?.instruction ? `${q(x.qid).instruction} ` : ''}{x.text}</div>
              <div className="row-sub">{L.yours}: {x.answerText}</div>
              {session.showCorrect && !x.needsReview && <div className="row-sub">{L.correct}: {x.correctAnswer}</div>}</div>))}</div>
        </>) : <p className="muted">{L.hidden}</p>}
      </div></div></Page>
    )
  }

  // прохождение
  const q = qs[idx]
  return (
    <Page><div className="runner">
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
      <div className="nav-row"><Button variant="ghost" disabled={idx === 0} onClick={() => setIdx(idx - 1)}>{L.back}</Button><Button variant="primary" disabled={idx === qs.length - 1} onClick={() => setIdx(idx + 1)}>{L.next}</Button></div>
      <div className="q-grid">{qs.map((x, i) => <button key={x.id} type="button" className={`q-num ${isAnswered(answers[x.id]) ? 'done' : ''} ${i === idx ? 'cur' : ''}`} onClick={() => setIdx(i)}>{i + 1}</button>)}</div>
      <div style={{ textAlign: 'center' }}><Button onClick={() => setConfirm(true)} disabled={busy}>{L.finish}</Button></div>
      {confirm && <Modal title={L.confirmTitle} onClose={() => setConfirm(false)}><p className="muted" style={{ marginBottom: 16 }}>{L.confirmText(answered, qs.length)}</p>
        <div className="row" style={{ justifyContent: 'flex-end' }}><Button variant="ghost" onClick={() => setConfirm(false)}>{L.keep}</Button><Button variant="primary" onClick={doSubmit}>{L.submit}</Button></div></Modal>}
      {leaveWarn && enforce && leaves <= limit && <Modal title={L.leaveTitle} onClose={() => setLeaveWarn(false)}><p className="muted" style={{ marginBottom: 16 }}>{L.leaveText(leaves, limit)}</p>
        <div className="row" style={{ justifyContent: 'flex-end' }}><Button variant="primary" onClick={() => setLeaveWarn(false)}>{L.ok}</Button></div></Modal>}
    </div></Page>
  )
}
