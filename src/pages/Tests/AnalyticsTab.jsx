import { useMemo } from 'react'
import { Card, Empty, ProgressBar, StatCard } from '../../components/ui.jsx'
import { fullName } from '../../utils/format.js'

const avg = (a) => (a.length ? Math.round(a.reduce((s, x) => s + x, 0) / a.length) : null)
const color = (v) => (v >= 80 ? 'var(--sage-d)' : v >= 60 ? 'var(--cream-d)' : 'var(--blush-d)')

function Bars({ items, empty }) {
  if (items.length === 0) return <Empty>{empty}</Empty>
  return <div className="list">{items.map((i) => <div key={i.label}><div className="row" style={{ justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}><span className="row-title">{i.label}</span><span className="muted">{i.value}%{i.note ? ` · ${i.note}` : ''}</span></div><ProgressBar value={i.value} color={color(i.value)} /></div>)}</div>
}

// Аналитика считается только по сохранённым результатам (без непроверенных).
export default function AnalyticsTab({ results, tests, students, groups }) {
  const a = useMemo(() => {
    const done = results.filter((r) => !r.pendingReview)
    const by = (keyFn, labelFn) => {
      const m = {}
      done.forEach((r) => { const k = keyFn(r); if (k) (m[k] ||= []).push(r.percent) })
      return Object.entries(m).map(([k, v]) => ({ label: labelFn(k), value: avg(v), note: `${v.length} result(s)` })).sort((x, y) => x.value - y.value)
    }
    const q = {}
    done.forEach((r) => r.perQuestion.forEach((x) => {
      if (x.correct === null) return
      const o = (q[`${r.testId}|${x.qid}`] ||= { text: x.text, test: r.testTitle, total: 0, wrong: 0, answers: {} })
      o.total++
      if (x.correct !== true) { o.wrong++; o.answers[x.answerText] = (o.answers[x.answerText] || 0) + 1 }
    }))
    const qs = Object.values(q).filter((x) => x.total >= 2)
    const difficult = qs.map((x) => ({ label: x.text.slice(0, 60), value: Math.round((1 - x.wrong / x.total) * 100), note: x.test })).sort((x, y) => x.value - y.value).slice(0, 5)
    const mistakes = qs.filter((x) => x.wrong > 0).map((x) => ({ text: x.text, top: Object.entries(x.answers).sort((p, s) => s[1] - p[1])[0] })).sort((p, s) => s.top[1] - p.top[1]).slice(0, 5)
    const topics = by((r) => r.topic, (k) => k).filter((x) => x.value < 70)
    return {
      count: done.length, mean: avg(done.map((r) => r.percent)),
      groups: by((r) => r.groupId, (k) => groups.find((g) => g.id === k)?.name || 'No group'),
      students: by((r) => r.studentId, (k) => fullName(students.find((s) => s.id === k) || {}) || 'Removed student'),
      tests: by((r) => r.testId, (k) => tests.find((t) => t.id === k)?.title || 'Deleted test'),
      difficult, mistakes, topics,
    }
  }, [results, tests, students, groups])

  if (a.count === 0) return <Card><Empty>No results yet. Analytics appear after the first test is completed.</Empty></Card>
  return (
    <div className="stack">
      <div className="stats" style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}><StatCard icon="tests" tone="sage" value={`${a.mean}%`} label="Average score" /><StatCard icon="check" tone="lav" value={a.count} label="Completed tests" /></div>
      <div className="grid-3">
        <Card title="Group performance"><Bars items={a.groups} empty="No data." /></Card>
        <Card title="Individual progress"><Bars items={a.students} empty="No data." /></Card>
        <Card title="By test"><Bars items={a.tests} empty="No data." /></Card>
      </div>
      <div className="grid-3">
        <Card title="Most difficult questions"><Bars items={a.difficult} empty="Needs at least 2 answers per question." /></Card>
        <Card title="Common mistakes">{a.mistakes.length === 0 ? <Empty>No repeated mistakes yet.</Empty> : <div className="list">{a.mistakes.map((m, i) => <div key={i}><div className="row-title">{m.text.slice(0, 70)}</div><div className="row-sub">Most common wrong answer: “{m.top[0]}” ({m.top[1]}×)</div></div>)}</div>}</Card>
        <Card title="Topics that need revision">{a.topics.length === 0 ? <Empty>All topics are above 70%.</Empty> : <Bars items={a.topics} empty="" />}</Card>
      </div>
    </div>
  )
}
