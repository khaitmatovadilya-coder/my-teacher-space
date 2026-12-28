import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Card, Badge, Empty, Button } from '../../components/ui.jsx'
import { ConfirmDialog } from '../../components/Modal.jsx'
import { joinUrl, setSessionStatus, deleteSession } from '../../services/tests/sessionService.js'
import { explainError } from '../../services/auth/authService.js'

export default function SessionsTab({ sessions, notify }) {
  const navigate = useNavigate()
  const [deleting, setDeleting] = useState(null)
  const rows = [...sessions].sort((a, b) => (b.createdAt?.seconds || 9e9) - (a.createdAt?.seconds || 9e9))
  const run = async (fn, msg) => { try { await fn(); if (msg) notify(msg) } catch (e) { notify(explainError(e), 'error') } }
  const copy = (s) => run(() => navigator.clipboard.writeText(joinUrl(s.id)), 'Student link copied.')
  return (
    <Card>
      {rows.length === 0 ? <Empty>No sessions yet. Press “Start session” on a test to let a group take it on their own devices.</Empty> : (
        <div className="list">{rows.map((s) => (
          <div key={s.id} className="row" style={{ flexWrap: 'wrap' }}>
            <div className="grow"><div className="row-title">{s.testTitle}</div><div className="row-sub">{s.kind === 'homework' ? 'Homework · ' : ''}{s.groupName} · code <b>{s.id}</b></div></div>
            <Badge tone={s.status === 'open' ? 'sage' : 'cream'}>{s.status === 'open' ? 'Open' : 'Closed'}</Badge>
            <div className="actions">
              <Button className="sm" variant="primary" onClick={() => navigate(`/tests/sessions/${s.id}`)}>Monitor</Button>
              <Button className="sm" variant="ghost" onClick={() => copy(s)}>Copy link</Button>
              <Button className="sm" variant="ghost" onClick={() => run(() => setSessionStatus(s.id, s.status === 'open' ? 'closed' : 'open'), s.status === 'open' ? 'Session closed.' : 'Session reopened.')}>{s.status === 'open' ? 'Close' : 'Reopen'}</Button>
              <Button className="sm" variant="ghost" onClick={() => setDeleting(s)}>Delete</Button>
            </div>
          </div>))}</div>)}
      {deleting && <ConfirmDialog title="Delete session" text={`Delete the session for “${deleting.testTitle}”? The link stops working. Results already saved are kept.`} onConfirm={() => { run(() => deleteSession(deleting.id), 'Session deleted.'); setDeleting(null) }} onClose={() => setDeleting(null)} />}
    </Card>
  )
}
