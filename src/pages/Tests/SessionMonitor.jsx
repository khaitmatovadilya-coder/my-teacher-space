import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Card, Badge, Button, Empty, ProgressBar } from '../../components/ui.jsx'
import { ConfirmDialog } from '../../components/Modal.jsx'
import { useCollection } from '../../hooks/useCollection.js'
import { useAuth } from '../../contexts/AuthContext.jsx'
import { joinUrl, setSessionStatus, resetStudent, syncResults } from '../../services/tests/sessionService.js'
import { explainError } from '../../services/auth/authService.js'

// Экран наблюдения: данные приходят в реальном времени (Firestore onSnapshot).
export default function SessionMonitor() {
  const { code } = useParams()
  const navigate = useNavigate()
  const { profile } = useAuth()
  const sessions = useCollection('testSessions')
  const attempts = useCollection('testAttempts')
  const results = useCollection('testResults')
  const [now, setNow] = useState(Date.now())
  const [resetting, setResetting] = useState(null)
  const [msg, setMsg] = useState(null)
  const notify = (text, type = 'success') => { setMsg({ text, type }); setTimeout(() => setMsg(null), 4000) }
  useEffect(() => { const iv = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(iv) }, [])
  const session = sessions.data.find((s) => s.id === code)
  const mine = useMemo(() => attempts.data.filter((a) => a.sessionId === code), [attempts.data, code])

  useEffect(() => { if (session) syncResults({ schoolId: profile.schoolId, attempts: mine, results: results.data, sessions: sessions.data }) }, [mine, results.data, session]) // eslint-disable-line

  if (sessions.loading || attempts.loading) return <p className="muted">Loading…</p>
  if (!session) return <Card><Empty>Session not found.<br /><br /><Button onClick={() => navigate('/tests')}>Back to tests</Button></Empty></Card>

  const byStudent = Object.fromEntries(mine.map((a) => [a.studentId, a]))
  const resOf = (a) => a && results.data.find((r) => r.id === a.id)
  const submitted = mine.filter((a) => a.status === 'submitted').length
  const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.max(0, s) % 60).padStart(2, '0')}`
  const run = async (fn, ok) => { try { await fn(); notify(ok) } catch (e) { notify(explainError(e), 'error') } }

  return (
    <>
      <div className="page-head"><div><h1 className="page-title">{session.testTitle}</h1><p className="page-sub">{session.groupName} · live view</p></div>
        <div className="actions"><Button variant="ghost" onClick={() => navigate('/tests')}>Back</Button>
          <Button variant="ghost" onClick={() => run(() => setSessionStatus(code, session.status === 'open' ? 'closed' : 'open'), 'Session updated.')}>{session.status === 'open' ? 'Close session' : 'Reopen session'}</Button></div></div>
      {msg && <div className={`alert ${msg.type}`} role="alert">{msg.text}</div>}
      <Card>
        <div className="row" style={{ flexWrap: 'wrap', gap: 24 }}>
          <div><div className="row-sub">Code for students</div><div className="code-big">{code}</div></div>
          <div className="grow"><div className="row-sub">Student link</div><div className="row-title" style={{ wordBreak: 'break-all', fontSize: 14 }}>{joinUrl(code)}</div>
            <Button className="sm" variant="ghost" onClick={() => run(() => navigator.clipboard.writeText(joinUrl(code)), 'Link copied.')}>Copy link</Button></div>
          <div><Badge tone={session.status === 'open' ? 'sage' : 'cream'}>{session.status === 'open' ? 'Open' : 'Closed'}</Badge>
            <div className="row-sub" style={{ marginTop: 6 }}>Joined {mine.length}/{session.roster.length} · finished {submitted}</div></div>
        </div>
      </Card>
      <div style={{ height: 20 }} />
      <Card title="Students">
        <div className="table-wrap"><table className="table">
          <thead><tr><th>Student</th><th>Status</th><th>Progress</th><th>Question</th><th>Time left</th><th>Left test</th><th /></tr></thead>
          <tbody>{session.roster.map((r) => {
            const a = byStudent[r.id]
            const res = resOf(a)
            const online = a && now - (a.lastSeenMs || 0) < 45000
            const timeLeft = a && session.timeLimit && a.status === 'in_progress' ? session.timeLimit * 60 - Math.floor((now - a.startedAtMs) / 1000) : null
            return (
              <tr key={r.id}>
                <td><b>{r.name}</b></td>
                <td>{!a ? <Badge tone="cream">Not joined</Badge> : a.status === 'submitted'
                  ? (res ? <Badge tone={res.passed ? 'sage' : 'blush'}>{res.percent}%{res.pendingReview ? ' · review' : ''}</Badge> : <Badge tone="lav">Submitted</Badge>)
                  : <span><i className="online-dot" style={{ background: online ? 'var(--good)' : 'var(--text-2)' }} />{online ? 'Working' : 'Offline'}</span>}</td>
                <td style={{ minWidth: 130 }}>{a ? <><ProgressBar value={((a.answeredCount || 0) / session.questionCount) * 100} color="var(--sage-d)" /><span className="row-sub">{a.answeredCount || 0}/{session.questionCount}</span></> : '—'}</td>
                <td>{a && a.status === 'in_progress' ? (a.currentIndex || 0) + 1 : '—'}</td>
                <td>{timeLeft !== null ? <Badge tone={timeLeft < 60 ? 'blush' : 'lav'}>{fmt(timeLeft)}</Badge> : '—'}</td>
                <td>{a?.leaveCount > 0 ? <Badge tone="blush">{a.leaveCount}×</Badge> : a ? '0' : '—'}</td>
                <td>{a && <Button className="sm" variant="ghost" onClick={() => setResetting({ r, a })}>Reset</Button>}</td>
              </tr>)
          })}</tbody></table></div>
      </Card>
      {resetting && <ConfirmDialog title="Reset student" confirmLabel="Reset" text={`Delete ${resetting.r.name}’s attempt so they can start again (for example from another device)? Their answers in this session are lost.`}
        onConfirm={() => { run(() => resetStudent(code, resetting.r.id, resetting.a.id), 'Student reset.'); setResetting(null) }} onClose={() => setResetting(null)} />}
    </>
  )
}
