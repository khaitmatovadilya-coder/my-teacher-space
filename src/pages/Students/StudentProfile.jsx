import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { LineChart } from '../../components/Charts.jsx'
import { Card, Badge, Avatar, Empty, Button } from '../../components/ui.jsx'
import { StudentForm } from './Forms.jsx'
import { useCollection } from '../../hooks/useCollection.js'
import { fullName, fmtDate, HW_STATUS, statusKey } from '../../utils/format.js'
import { updateStudent } from '../../services/students/studentService.js'

// Разделы, которые заполнятся автоматически, когда появятся соответствующие модули.
const FUTURE = [
  ['Dictation Results', 'a later phase'],
  ['Speaking Performance', 'Phase 7 (Reports)'], ['Writing Performance', 'Phase 7 (Reports)'],
  ['Classroom Activity', 'a later phase'], ["Teacher's Comments", 'Phase 7 (Reports)'],
]

export default function StudentProfile() {
  const { id } = useParams()
  const navigate = useNavigate()
  const students = useCollection('students')
  const groups = useCollection('groups')
  const homework = useCollection('homework')
  const statuses = useCollection('homeworkStatus')
  const results = useCollection('testResults')
  const attendance = useCollection('attendance')
  const rewards = useCollection('rewards')
  const [editing, setEditing] = useState(false)

  if (students.loading || groups.loading) return <p className="muted">Loading…</p>
  const s = students.data.find((x) => x.id === id)
  if (!s) return (
    <Card><Empty>Student not found. They may have been removed.<br /><br /><Button onClick={() => navigate('/students')}>Back to students</Button></Empty></Card>
  )
  const group = groups.data.find((g) => g.id === s.groupId)
  const myHw = homework.data.filter((h) => h.studentId === s.id || (!h.studentId && h.groupId === s.groupId))
    .sort((a, b) => (b.lessonDate || '').localeCompare(a.lessonDate || ''))
  const myRes = results.data.filter((r) => r.studentId === s.id).sort((a, b) => (a.submittedAtMs || 0) - (b.submittedAtMs || 0))
  const myAtt = attendance.data.filter((a) => a.studentId === s.id).sort((a, b) => b.date.localeCompare(a.date))
  const attPct = myAtt.length ? Math.round((myAtt.filter((a) => a.status !== 'absent').length / myAtt.length) * 100) : null
  const myRew = rewards.data.filter((r) => r.studentId === s.id).sort((a, b) => b.date.localeCompare(a.date))
  const statusOf = (h) => statuses.data.find((x) => x.id === statusKey(h.id, s.id))?.status || 'not_checked'
  return (
    <>
      <div className="page-head">
        <div className="row"><Avatar name={fullName(s)} tone="lav" />
          <div><h1 className="page-title">{fullName(s)}</h1>
            <p className="page-sub">{group?.name || 'No group'} · {s.level}</p></div></div>
        <div className="actions">
          <Button variant="ghost" onClick={() => navigate('/students')}>Back</Button>
          <Button variant="primary" onClick={() => setEditing(true)}>Edit</Button>
        </div>
      </div>
      <div className="profile-grid">
        <Card title="General information">
          <dl className="kv">
            <dt>Status</dt><dd><Badge tone={s.status === 'active' ? 'sage' : 'cream'}>{s.status === 'active' ? 'Active' : 'Archived'}</Badge></dd>
            <dt>Group</dt><dd>{group?.name || 'No group'}</dd>
            <dt>English level</dt><dd>{s.level}</dd>
            <dt>Date of birth</dt><dd>{fmtDate(s.dateOfBirth)}</dd>
            <dt>Enrolled</dt><dd>{fmtDate(s.enrollmentDate)}</dd>
            <dt>Parent</dt><dd>{s.parentName || '—'}</dd>
            <dt>Parent contact</dt><dd>{s.parentContact || '—'}</dd>
            <dt>Notes</dt><dd>{s.notes || '—'}</dd>
          </dl>
        </Card>
        <Card title="Dollars">
          {myRew.length === 0 ? <Empty>No dollars yet. Give them on the Rewards board of a lesson (Lesson Planner).</Empty> : (<>
            <div className="money" style={{ marginBottom: 8 }}>${myRew.reduce((n, r) => n + r.total, 0)} <span className="row-sub">total</span></div>
            <div className="list">{myRew.slice(0, 8).map((r) => (
              <div key={r.id} className="row"><div className="grow row-title">{fmtDate(r.date)}</div><Badge tone="sage">${r.total}</Badge><span className="row-sub">${r.base}{r.bonus ? ` + $${r.bonus}` : ''}</span></div>))}</div></>)}
        </Card>
        <Card title="Attendance History">
          {myAtt.length === 0 ? <Empty>No attendance recorded yet. It is saved when you complete a lesson in the Lesson Planner.</Empty> : (<>
            <div style={{ marginBottom: 10 }}><Badge tone={attPct >= 85 ? 'sage' : attPct >= 70 ? 'cream' : 'blush'}>{attPct}% present</Badge> <span className="row-sub">{myAtt.length} lessons</span></div>
            <div className="list">{myAtt.slice(0, 10).map((a) => (
              <div key={a.id} className="row"><div className="grow row-title">{fmtDate(a.date)}</div><Badge tone={a.status === 'absent' ? 'blush' : a.status === 'late' ? 'cream' : 'sage'}>{a.status}</Badge></div>))}</div></>)}
        </Card>
        <Card title="Homework History">
          {myHw.length === 0 ? <Empty>No homework assigned yet.</Empty> : (
            <div className="list">
              {myHw.map((h) => (
                <div key={h.id} className="row">
                  <div className="grow"><div className="row-title">{h.topic}</div>
                    <div className="row-sub">{fmtDate(h.lessonDate)}{h.studentsBook ? ` · SB ${h.studentsBook}` : ''}{h.workbook ? ` · WB ${h.workbook}` : ''}</div></div>
                  <Badge tone={HW_STATUS[statusOf(h)].tone}>{HW_STATUS[statusOf(h)].label}</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
        <Card title="Test Results">
          {myRes.length === 0 ? <Empty>No tests taken yet.</Empty> : (
            <div className="list">{[...myRes].reverse().map((r) => (
              <div key={r.id} className="row"><div className="grow"><div className="row-title">{r.testTitle}</div><div className="row-sub">Attempt #{r.attemptNo}{r.submittedAtMs ? ` · ${new Date(r.submittedAtMs).toLocaleDateString('en-GB')}` : ''}</div></div>
                {r.pendingReview ? <Badge tone="cream">Needs review</Badge> : <Badge tone={r.passed ? 'sage' : 'blush'}>{r.percent}%</Badge>}</div>))}</div>)}
        </Card>
        <Card title="Progress Charts">
          {myRes.filter((r) => !r.pendingReview).length < 2 ? <Empty>The chart appears after two completed tests.</Empty>
            : <LineChart data={myRes.filter((r) => !r.pendingReview).slice(-8).map((r) => r.percent)} labels={myRes.filter((r) => !r.pendingReview).slice(-8).map((_, i) => `#${i + 1}`)} />}
        </Card>
        {FUTURE.map(([title, when]) => (
          <Card key={title} title={title}><Empty>No data yet. This fills in automatically in {when}.</Empty></Card>
        ))}
      </div>
      {editing && <StudentForm student={s} groups={groups.data} onSave={(d) => updateStudent(s.id, d)} onClose={() => setEditing(false)} />}
    </>
  )
}
