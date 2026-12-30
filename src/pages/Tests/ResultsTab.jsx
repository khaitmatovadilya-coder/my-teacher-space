import { useMemo, useState } from 'react'
import { Card, Badge, Empty, Button } from '../../components/ui.jsx'
import { Modal, ConfirmDialog, ConfirmTyped } from '../../components/Modal.jsx'
import { deleteResults, zeroResult } from '../../services/cleanup/cleanupService.js'
import { explainError } from '../../services/auth/authService.js'
import { fullName } from '../../utils/format.js'

export default function ResultsTab({ results, tests, students, groups, schoolId }) {
  const [testF, setTestF] = useState('')
  const [groupF, setGroupF] = useState('')
  const [studentF, setStudentF] = useState('')
  const [open, setOpen] = useState(null)
  const [zeroing, setZeroing] = useState(null)
  const [deleting, setDeleting] = useState(null) // список результатов для удаления
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)
  const flash = (text, type = 'success') => { setMsg({ text, type }); setTimeout(() => setMsg(null), 5000) }
  const name = (id) => fullName(students.find((s) => s.id === id) || {}) || 'Removed student'
  const rows = useMemo(() => results
    .filter((r) => (!testF || r.testId === testF) && (!groupF || r.groupId === groupF) && (!studentF || r.studentId === studentF))
    .sort((a, b) => (b.submittedAtMs || 0) - (a.submittedAtMs || 0)), [results, testF, groupF, studentF])
  const test = open && tests.find((t) => t.id === open.testId)
  const doDelete = async () => {
    setBusy(true)
    try { await deleteResults(deleting.map((r) => r.id), schoolId); flash(`${deleting.length} result(s) deleted. The students can take the test again.`) } catch (e) { flash(explainError(e), 'error') }
    setBusy(false); setDeleting(null)
  }
  const doZero = async () => {
    setBusy(true)
    try { await zeroResult(zeroing); flash('Score set to 0.') } catch (e) { flash(explainError(e), 'error') }
    setBusy(false); setZeroing(null)
  }
  return (
    <Card>
      <div className="toolbar">
        <select className="select" value={testF} onChange={(e) => setTestF(e.target.value)} aria-label="Test"><option value="">All tests</option>{tests.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}</select>
        <select className="select" value={groupF} onChange={(e) => setGroupF(e.target.value)} aria-label="Group"><option value="">All groups</option>{groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select>
        <select className="select" value={studentF} onChange={(e) => setStudentF(e.target.value)} aria-label="Student"><option value="">All students</option>{students.map((s) => <option key={s.id} value={s.id}>{fullName(s)}</option>)}</select>
        {rows.length > 0 && <Button className="sm" variant="ghost" style={{ marginLeft: 'auto' }} onClick={() => setDeleting(rows)}>Delete shown ({rows.length})</Button>}
      </div>
      {msg && <div className={`alert ${msg.type}`} role="alert">{msg.text}</div>}
      {rows.length === 0 ? <Empty>No results yet. Run a test to see results here.</Empty> : (
        <div className="table-wrap"><table className="table">
          <thead><tr><th>Student</th><th>Test</th><th>Attempt</th><th>Score</th><th>Result</th><th>Date</th><th /></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.id}><td>{name(r.studentId)}</td><td>{r.testTitle}</td><td>#{r.attemptNo}{r.leaveCount > 0 && <> <Badge tone="blush">left {r.leaveCount}×</Badge></>}</td><td><b>{r.percent}%</b> <span className="muted">({r.score}/{r.maxScore})</span></td>
              <td>{r.pendingReview ? <Badge tone="cream">Needs review</Badge> : <Badge tone={r.passed ? 'sage' : 'blush'}>{r.passed ? 'Passed' : 'Not passed'}</Badge>}</td>
              <td>{r.submittedAtMs ? new Date(r.submittedAtMs).toLocaleDateString('en-GB') : '—'}</td>
              <td><div className="actions"><Button className="sm" variant="ghost" onClick={() => setOpen(r)}>Details</Button>
                <Button className="sm" variant="ghost" onClick={() => setZeroing(r)}>Zero</Button>
                <Button className="sm" variant="ghost" onClick={() => setDeleting([r])}>Delete</Button></div></td></tr>))}</tbody>
      </table></div>)}
      {open && (
        <Modal title={`${name(open.studentId)} · ${open.testTitle}`} onClose={() => setOpen(null)} wide>
          <p className="muted" style={{ marginBottom: 12 }}>Attempt #{open.attemptNo} · {open.percent}%{open.leaveCount > 0 ? ` · left the test ${open.leaveCount}×` : ''}{test ? ` · passing score ${test.passingScore}%` : ''}</p>
          <div className="list">{open.perQuestion.map((x) => (
            <div key={x.qid} className={`lesson bg-${x.needsReview ? 'cream' : x.correct ? 'sage' : 'blush'}`}>
              <div className="row-title">{x.text}</div><div className="row-sub">Answer: {x.answerText}</div>
              {!x.correct && <div className="row-sub">Correct: {x.correctAnswer}</div>}</div>))}</div>
        </Modal>)}
      {zeroing && <ConfirmDialog title="Set score to zero" confirmLabel="Set to 0" busy={busy} text={`Set all points of ${name(zeroing.studentId)} in “${zeroing.testTitle}” to 0? The record stays, the student cannot retake it. This cannot be undone.`} onConfirm={doZero} onClose={() => setZeroing(null)} />}
      {deleting && (deleting.length === 1
        ? <ConfirmDialog title="Delete result" busy={busy} text={`Delete the result of ${name(deleting[0].studentId)} in “${deleting[0].testTitle}”? The student will be able to take the test again. This cannot be undone.`} onConfirm={doDelete} onClose={() => setDeleting(null)} />
        : <ConfirmTyped title="Delete results" busy={busy} text={`Delete ${deleting.length} results shown in the table? The students will be able to take these tests again. This cannot be undone.`} onConfirm={doDelete} onClose={() => setDeleting(null)} />)}
    </Card>
  )
}
