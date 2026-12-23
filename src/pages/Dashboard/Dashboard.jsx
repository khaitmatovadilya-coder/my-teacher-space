import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import Icon from '../../components/Icon.jsx'
import { Card, StatCard, Badge, Avatar, Empty, ProgressBar } from '../../components/ui.jsx'
import { LineChart } from '../../components/Charts.jsx'
import { useCollection } from '../../hooks/useCollection.js'
import { fullName, tsToDate, timeAgo, assigneesOf, statusKey, todayISO } from '../../utils/format.js'

const QUICK = [
  { label: 'Add Student', icon: 'students', tone: 'sage', to: '/students', open: 'student' },
  { label: 'Create Group', icon: 'group', tone: 'lav', to: '/students', open: 'group' },
  { label: 'Assign Homework', icon: 'homework', tone: 'cream', to: '/homework' },
  { label: 'Create Test', icon: 'tests', tone: 'blush', to: '/tests' },
  { label: 'Add Lesson', icon: 'planner', tone: 'sage', to: '/planner' },
  { label: 'Generate Report', icon: 'reports', tone: 'lav', to: '/reports' },
]

export default function Dashboard() {
  const [groupId, setGroupId] = useState('all')
  const navigate = useNavigate()
  const students = useCollection('students')
  const groups = useCollection('groups')
  const homework = useCollection('homework')
  const statuses = useCollection('homeworkStatus')
  const results = useCollection('testResults')
  const lessons = useCollection('lessons')
  const attendance = useCollection('attendance')

  const view = useMemo(() => {
    const active = students.data.filter((s) => s.status === 'active')
    const pool = groupId === 'all' ? active : active.filter((s) => s.groupId === groupId)
    const gs = groupId === 'all' ? groups.data : groups.data.filter((g) => g.id === groupId)
    const ids = new Set(gs.map((g) => g.id))
    const recent = [
      ...students.data.filter((s) => groupId === 'all' || s.groupId === groupId).map((s) => ({ icon: 'students', tone: 'sage', text: `Student added: ${fullName(s)}`, date: tsToDate(s.createdAt) })),
      ...groups.data.filter((g) => ids.has(g.id)).map((g) => ({ icon: 'group', tone: 'lav', text: `Group created: ${g.name}`, date: tsToDate(g.createdAt) })),
      ...homework.data.filter((h) => ids.has(h.groupId)).map((h) => ({ icon: 'homework', tone: 'cream', text: `Homework assigned: ${h.topic}`, date: tsToDate(h.createdAt) })),
    ].sort((a, b) => b.date - a.date).slice(0, 6)
    // ожидают проверки: назначено ученикам, но ещё не отмечено преподавателем
    const checked = new Set(statuses.data.filter((x) => x.status !== 'not_checked').map((x) => statusKey(x.homeworkId, x.studentId)))
    const pending = homework.data.filter((h) => ids.has(h.groupId))
      .reduce((n, h) => n + assigneesOf(h, students.data).filter((s) => s.status === 'active' && !checked.has(statusKey(h.id, s.id))).length, 0)
    const res = results.data.filter((r) => !r.pendingReview && (groupId === 'all' || r.groupId === groupId))
    const mean = (a) => Math.round(a.reduce((x, y) => x + y, 0) / a.length)
    const months = {}
    res.forEach((r) => { const d = new Date(r.submittedAtMs || Date.now()); const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; (months[k] ||= []).push(r.percent) })
    const keys = Object.keys(months).sort().slice(-6)
    const trend = { labels: keys.map((k) => new Date(`${k}-01T00:00:00`).toLocaleString('en', { month: 'short' })), data: keys.map((k) => mean(months[k])) }
    const today = lessons.data.filter((l) => l.date === todayISO() && l.status !== 'cancelled' && ids.has(l.groupId)).sort((a, b) => a.startTime.localeCompare(b.startTime))
    // ученики, которым нужно внимание: низкая посещаемость, много невыполненных домашних, низкий последний тест
    const attention = []
    pool.forEach((st) => {
      const a = attendance.data.filter((x) => x.studentId === st.id)
      const rate = a.length >= 3 ? Math.round((a.filter((x) => x.status !== 'absent').length / a.length) * 100) : null
      const missed = statuses.data.filter((x) => x.studentId === st.id && x.status === 'not_completed').length
      const last = results.data.filter((r) => r.studentId === st.id && !r.pendingReview).sort((x, y) => (y.submittedAtMs || 0) - (x.submittedAtMs || 0))[0]
      const reason = rate !== null && rate < 75 ? `Attendance ${rate}%` : missed >= 3 ? `Homework not done ${missed}×` : last && last.percent < 60 ? `Last test ${last.percent}%` : ''
      if (reason) attention.push({ id: st.id, name: fullName(st), group: groups.data.find((g) => g.id === st.groupId)?.name || '', reason })
    })
    return { today, attention, avg: res.length ? mean(res.map((r) => r.percent)) : null, trend, pending, total: pool.length, groups: gs, active: gs.filter((g) => g.status === 'active').length, recent, active_students: active }
  }, [students.data, groups.data, homework.data, statuses.data, results.data, lessons.data, attendance.data, groupId])

  const error = students.error || groups.error || homework.error || statuses.error || results.error || lessons.error || attendance.error
  const loading = students.loading || groups.loading || homework.loading || statuses.loading || results.loading || lessons.loading || attendance.loading
  const count = (id) => view.active_students.filter((s) => s.groupId === id).length
  const max = Math.max(1, ...view.groups.map((g) => count(g.id)))

  return (
    <>
      <div className="page-head">
        <div><h1 className="page-title">Good morning 🌿</h1><p className="page-sub">Everything you need to teach smarter.</p></div>
        <select className="select" value={groupId} onChange={(e) => setGroupId(e.target.value)} aria-label="Select group">
          <option value="all">Whole school</option>
          {groups.data.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </select>
      </div>
      {error && <div className="alert error">{error}</div>}
      {loading && !error && <p className="muted">Loading…</p>}

      <div className="stats">
        <StatCard icon="students" tone="sage" value={view.total} label="Total Students" />
        <StatCard icon="group" tone="lav" value={view.active} label="Active Groups" />
        <StatCard icon="clock" tone="cream" value={view.today.length} label="Today's Lessons" />
        <StatCard icon="homework" tone="blush" value={view.pending} label="Pending Homework" />
        <StatCard icon="tests" tone="sage" value={view.avg === null ? '—' : `${view.avg}%`} label="Average Test Score" />
      </div>

      <div className="grid-2">
        <Card title="Student Progress" action="View results" onAction={() => navigate('/tests')}>
          {view.trend.data.length < 2 ? <Empty>The trend appears after test results from at least two different months.</Empty> : <LineChart data={view.trend.data} labels={view.trend.labels} />}
        </Card>
        <Card title="Today's Schedule" action="Open planner" onAction={() => navigate('/planner')}>{view.today.length === 0 ? <Empty>No lessons today.</Empty> : (
            <div className="list">{view.today.map((l) => (
              <div key={l.id} className="row lesson bg-lav"><div className="time">{l.startTime}</div><div className="grow"><div className="row-title">{groups.data.find((g) => g.id === l.groupId)?.name || '?'}</div><div className="row-sub">{l.topic}</div></div>
                <Badge tone={l.status === 'completed' ? 'sage' : 'lav'}>{l.status === 'completed' ? 'done' : `${students.data.filter((s) => s.groupId === l.groupId && s.status === 'active').length} students`}</Badge></div>))}</div>)}</Card>
      </div>

      <div className="grid-3">
        <Card title="Group Performance" action="All groups" onAction={() => navigate('/students')}>
          {view.groups.length === 0 ? <Empty>No groups yet. Create your first group.</Empty> : (
            <div className="list">
              {view.groups.map((g) => (
                <div key={g.id}>
                  <div className="row" style={{ justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
                    <span className="row-title">{g.name}</span><span className="muted">{count(g.id)} students</span>
                  </div>
                  <ProgressBar value={(count(g.id) / max) * 100} color="var(--sage-d)" />
                </div>
              ))}
              <p className="row-sub">Open Tests & Results → Analytics for group averages.</p>
            </div>
          )}
        </Card>
        <Card title="Students Who Need Attention" action="View all" onAction={() => navigate('/students')}>
          {view.attention.length === 0 ? <Empty>No one needs attention right now. Low attendance, missed homework or low test scores will show up here.</Empty> : (
            <div className="list">{view.attention.slice(0, 6).map((a) => (
              <div key={a.id} className="row"><Avatar name={a.name} tone="blush" /><div className="grow"><div className="row-title">{a.name}</div><div className="row-sub">{a.group}</div></div><Badge tone="blush">{a.reason}</Badge></div>))}</div>)}
        </Card>
        <Card title="Quick Actions">
          <div className="quick">
            {QUICK.map((q) => (
              <button key={q.label} className={`bg-${q.tone}`} onClick={() => navigate(q.to, { state: q.open ? { open: q.open } : null })}>
                <Icon name={q.icon} /> {q.label}
              </button>
            ))}
          </div>
        </Card>
      </div>

      <Card title="Recent Activity">
        {view.recent.length === 0 ? <Empty>Nothing yet. Add a group or a student to get started.</Empty> : (
          <div className="list">
            {view.recent.map((a, i) => (
              <div key={i} className="row">
                <div className={`activity-ico bg-${a.tone}`}><Icon name={a.icon} size={18} /></div>
                <div className="grow row-title" style={{ fontWeight: 600 }}>{a.text}</div>
                <Badge tone="cream">{timeAgo(a.date)}</Badge>
              </div>
            ))}
          </div>
        )}
      </Card>
    </>
  )
}
