import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Card, Badge, Empty, Button } from '../../components/ui.jsx'
import { ConfirmDialog } from '../../components/Modal.jsx'
import ResultsTab from './ResultsTab.jsx'
import ReviewTab from './ReviewTab.jsx'
import AnalyticsTab from './AnalyticsTab.jsx'
import SessionsTab from './SessionsTab.jsx'
import { useCollection } from '../../hooks/useCollection.js'
import { useAuth } from '../../contexts/AuthContext.jsx'
import { duplicateTest, deleteTest } from '../../services/tests/testService.js'
import { createSession, syncResults } from '../../services/tests/sessionService.js'
import { Modal } from '../../components/Modal.jsx'
import { explainError } from '../../services/auth/authService.js'

export default function Tests() {
  const { profile } = useAuth()
  const navigate = useNavigate()
  const tests = useCollection('tests')
  const results = useCollection('testResults')
  const students = useCollection('students')
  const groups = useCollection('groups')
  const sessions = useCollection('testSessions')
  const attempts = useCollection('testAttempts')
  const [starting, setStarting] = useState(null)
  const [groupPick, setGroupPick] = useState('')
  const [tab, setTab] = useState('tests')
  const [deleting, setDeleting] = useState(null)
  const [msg, setMsg] = useState(null)
  const notify = (text, type = 'success') => { setMsg({ text, type }); setTimeout(() => setMsg(null), 4000) }
  // Результаты завершённых сессий записываются, когда учитель открывает этот раздел
  useEffect(() => { if (!attempts.loading && !sessions.loading && !results.loading) syncResults({ schoolId: profile.schoolId, attempts: attempts.data, results: results.data, sessions: sessions.data }) }, [attempts.data, results.data, sessions.data]) // eslint-disable-line
  const startSession = async () => {
    const g = groups.data.find((x) => x.id === groupPick)
    if (!g) return notify('Choose a group.', 'error')
    try { const code = await createSession(profile.schoolId, starting, g, students.data); setStarting(null); navigate(`/tests/sessions/${code}`) } catch (e) { notify(explainError(e), 'error') }
  }
  const error = tests.error || sessions.error || results.error || students.error || groups.error
  const loading = tests.loading || results.loading || students.loading || groups.loading
  const pending = results.data.filter((r) => r.pendingReview).length

  const dup = async (t) => { try { await duplicateTest(profile.schoolId, t); notify('Test duplicated.') } catch (e) { notify(explainError(e), 'error') } }
  const remove = async () => { try { await deleteTest(deleting.id); notify('Test deleted. Saved results are kept.') } catch (e) { notify(explainError(e), 'error') } setDeleting(null) }
  const assignedTo = (t) => [...(t.assignedGroupIds || []).map((id) => groups.data.find((g) => g.id === id)?.name), ...(t.assignedStudentIds || []).map((id) => { const s = students.data.find((x) => x.id === id); return s && `${s.firstName} ${s.lastName}` })].filter(Boolean)

  return (
    <>
      <div className="page-head"><div><h1 className="page-title">Tests & Results</h1><p className="page-sub">Create tests, run them, review answers and see analytics.</p></div>
        <div className="actions"><Button variant="ghost" onClick={() => navigate('/tests/import')}>Import from PDF</Button>
          <Button variant="primary" icon="plus" onClick={() => navigate('/tests/new')}>Create test</Button></div></div>
      <div className="tabs" role="tablist">
        {[['tests', `Tests (${tests.data.length})`], ['sessions', `Sessions${sessions.data.filter((x) => x.status === 'open').length ? ` (${sessions.data.filter((x) => x.status === 'open').length})` : ''}`], ['results', 'Results'], ['review', `Review queue${pending ? ` (${pending})` : ''}`], ['analytics', 'Analytics']].map(([k, l]) => <button key={k} role="tab" className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}
      </div>
      {msg && <div className={`alert ${msg.type}`} role="alert">{msg.text}</div>}
      {error && <div className="alert error">{error}</div>}
      {loading && !error ? <p className="muted">Loading…</p> : tab === 'tests' ? (
        tests.data.length === 0 ? <Card><Empty>No tests yet. Create your first test.</Empty></Card> : (
          <div className="group-grid">{[...tests.data].sort((a, b) => a.title.localeCompare(b.title)).map((t) => (
            <Card key={t.id} className="group-card">
              <div className="row"><div className="grow"><div className="row-title" style={{ fontSize: 17 }}>{t.title}</div><div className="row-sub">{t.topic || 'No topic'}</div></div><Badge tone="lav">{t.level}</Badge></div>
              <div className="row" style={{ flexWrap: 'wrap' }}><Badge tone="sage">{t.questions.length} questions</Badge>{t.timeLimit > 0 && <Badge tone="cream">{t.timeLimit} min</Badge>}<Badge tone="blush">pass {t.passingScore}%</Badge></div>
              <div className="row-sub">{assignedTo(t).length ? `Assigned: ${assignedTo(t).join(', ')}` : 'Not assigned yet'}</div>
              <div className="actions"><Button className="sm" variant="primary" onClick={() => { setStarting(t); setGroupPick('') }}>Start session</Button>
                <Button className="sm" variant="ghost" onClick={() => navigate(`/tests/${t.id}/run`)}>Run here</Button>
                <Button className="sm" variant="ghost" onClick={() => navigate(`/tests/${t.id}/edit`)}>Edit</Button>
                <Button className="sm" variant="ghost" onClick={() => dup(t)}>Duplicate</Button>
                <Button className="sm" variant="ghost" onClick={() => setDeleting(t)}>Delete</Button></div>
            </Card>))}</div>)
      ) : tab === 'sessions' ? <SessionsTab sessions={sessions.data} notify={notify} />
        : tab === 'results' ? <ResultsTab results={results.data} tests={tests.data} students={students.data} groups={groups.data} schoolId={profile.schoolId} />
        : tab === 'review' ? <ReviewTab results={results.data} tests={tests.data} students={students.data} notify={notify} />
        : <AnalyticsTab results={results.data} tests={tests.data} students={students.data} groups={groups.data} />}
      {starting && (
        <Modal title={`Start session: ${starting.title}`} onClose={() => setStarting(null)}>
          <p className="muted" style={{ marginBottom: 12 }}>Students open a link or enter a code on their own devices and choose their name from the group list.</p>
          <select className="input" value={groupPick} onChange={(e) => setGroupPick(e.target.value)} aria-label="Group"><option value="">Choose a group…</option>{groups.data.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select>
          <div className="row" style={{ justifyContent: 'flex-end', marginTop: 16 }}><Button variant="ghost" onClick={() => setStarting(null)}>Cancel</Button><Button variant="primary" onClick={startSession}>Start</Button></div>
        </Modal>)}
      {deleting && <ConfirmDialog title="Delete test" text={`Delete “${deleting.title}”? Results already saved are kept. This cannot be undone.`} onConfirm={remove} onClose={() => setDeleting(null)} />}
    </>
  )
}
