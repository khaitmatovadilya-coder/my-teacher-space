import { useMemo, useState } from 'react'
import { Card, Badge, Empty, Button } from '../../components/ui.jsx'
import { Modal } from '../../components/Modal.jsx'
import { fullName } from '../../utils/format.js'

export default function ResultsTab({ results, tests, students, groups }) {
  const [testF, setTestF] = useState('')
  const [groupF, setGroupF] = useState('')
  const [studentF, setStudentF] = useState('')
  const [open, setOpen] = useState(null)
  const name = (id) => fullName(students.find((s) => s.id === id) || {}) || 'Removed student'
  const rows = useMemo(() => results
    .filter((r) => (!testF || r.testId === testF) && (!groupF || r.groupId === groupF) && (!studentF || r.studentId === studentF))
    .sort((a, b) => (b.submittedAtMs || 0) - (a.submittedAtMs || 0)), [results, testF, groupF, studentF])
  const test = open && tests.find((t) => t.id === open.testId)
  return (
    <Card>
      <div className="toolbar">
        <select className="select" value={testF} onChange={(e) => setTestF(e.target.value)} aria-label="Test"><option value="">All tests</option>{tests.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}</select>
        <select className="select" value={groupF} onChange={(e) => setGroupF(e.target.value)} aria-label="Group"><option value="">All groups</option>{groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select>
        <select className="select" value={studentF} onChange={(e) => setStudentF(e.target.value)} aria-label="Student"><option value="">All students</option>{students.map((s) => <option key={s.id} value={s.id}>{fullName(s)}</option>)}</select>
      </div>
      {rows.length === 0 ? <Empty>No results yet. Run a test to see results here.</Empty> : (
        <div className="table-wrap"><table className="table">
          <thead><tr><th>Student</th><th>Test</th><th>Attempt</th><th>Score</th><th>Result</th><th>Date</th><th /></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.id}><td>{name(r.studentId)}</td><td>{r.testTitle}</td><td>#{r.attemptNo}{r.leaveCount > 0 && <> <Badge tone="blush">left {r.leaveCount}×</Badge></>}</td><td><b>{r.percent}%</b> <span className="muted">({r.score}/{r.maxScore})</span></td>
              <td>{r.pendingReview ? <Badge tone="cream">Needs review</Badge> : <Badge tone={r.passed ? 'sage' : 'blush'}>{r.passed ? 'Passed' : 'Not passed'}</Badge>}</td>
              <td>{r.submittedAtMs ? new Date(r.submittedAtMs).toLocaleDateString('en-GB') : '—'}</td>
              <td><Button className="sm" variant="ghost" onClick={() => setOpen(r)}>Details</Button></td></tr>))}</tbody>
      </table></div>)}
      {open && (
        <Modal title={`${name(open.studentId)} · ${open.testTitle}`} onClose={() => setOpen(null)} wide>
          <p className="muted" style={{ marginBottom: 12 }}>Attempt #{open.attemptNo} · {open.percent}%{open.leaveCount > 0 ? ` · left the test ${open.leaveCount}×` : ''}{test ? ` · passing score ${test.passingScore}%` : ''}</p>
          <div className="list">{open.perQuestion.map((x) => (
            <div key={x.qid} className={`lesson bg-${x.needsReview ? 'cream' : x.correct ? 'sage' : 'blush'}`}>
              <div className="row-title">{x.text}</div><div className="row-sub">Answer: {x.answerText}</div>
              {!x.correct && <div className="row-sub">Correct: {x.correctAnswer}</div>}</div>))}</div>
        </Modal>)}
    </Card>
  )
}
