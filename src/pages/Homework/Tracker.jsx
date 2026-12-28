import { useMemo, useState } from 'react'
import { Card, Badge, Empty } from '../../components/ui.jsx'
import { fullName, fmtDate, statusKey } from '../../utils/format.js'
import { currentMonth } from '../../utils/reports.js'

const NEXT = { not_checked: 'completed', completed: 'partial', partial: 'not_completed', not_completed: 'not_checked' }
const SYMBOL = { completed: '✓', partial: '½', not_completed: '✗', not_checked: '·' }
const TONE = { completed: 'bg-sage', partial: 'bg-lav', not_completed: 'bg-blush', not_checked: '' }
const LABEL = { completed: 'Completed', partial: 'Partially completed', not_completed: 'Not completed', not_checked: 'Not checked' }

// Трекер группы: ученики в строках, домашние задания месяца в столбцах. Клик по клетке меняет статус.
export default function Tracker({ groups, students, homework, statuses, onSet }) {
  const [groupId, setGroupId] = useState(groups[0]?.id || '')
  const [month, setMonth] = useState(currentMonth())
  const map = useMemo(() => Object.fromEntries(statuses.map((s) => [s.id, s])), [statuses])
  const hws = useMemo(() => homework.filter((h) => h.groupId === groupId && !h.studentId && (h.lessonDate || '').startsWith(month)).sort((a, b) => a.lessonDate.localeCompare(b.lessonDate)), [homework, groupId, month])
  const studs = useMemo(() => students.filter((s) => s.groupId === groupId && s.status === 'active').sort((a, b) => fullName(a).localeCompare(fullName(b))), [students, groupId])
  const st = (h, s) => map[statusKey(h.id, s.id)]

  return (
    <Card>
      <div className="toolbar">
        <select className="select" value={groupId} onChange={(e) => setGroupId(e.target.value)} aria-label="Group">{groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select>
        <input className="input" style={{ width: 170, height: 42 }} type="month" value={month} onChange={(e) => setMonth(e.target.value)} aria-label="Month" />
        <div className="legend">{Object.entries(LABEL).map(([k, l]) => <span key={k}><i style={{ background: k === 'completed' ? 'var(--sage-d)' : k === 'partial' ? 'var(--lav-d)' : k === 'not_completed' ? 'var(--blush-d)' : 'var(--line)' }} />{SYMBOL[k]} {l}</span>)}</div>
      </div>
      {studs.length === 0 ? <Empty>No active students in this group.</Empty> : hws.length === 0 ? <Empty>No group homework in this month. Assign homework in the “Assignments” tab.</Empty> : (
        <div className="table-wrap tracker"><table className="table">
          <thead><tr><th>Student</th>{hws.map((h) => <th key={h.id} title={h.topic} style={{ textAlign: 'center', minWidth: 78 }}>{fmtDate(h.lessonDate).replace(/ \d{4}$/, '')}<div className="row-sub" style={{ fontWeight: 600, maxWidth: 90, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{h.topic}</div></th>)}<th>Done</th></tr></thead>
          <tbody>
            {studs.map((s) => {
              const c = { completed: 0, partial: 0, not_completed: 0 }
              hws.forEach((h) => { const v = st(h, s)?.status; if (c[v] !== undefined) c[v]++ })
              const checked = c.completed + c.partial + c.not_completed
              const pct = checked ? Math.round(((c.completed + 0.5 * c.partial) / checked) * 100) : null
              return (
                <tr key={s.id}>
                  <td><b>{fullName(s)}</b></td>
                  {hws.map((h) => {
                    const d = st(h, s); const v = d?.status || 'not_checked'
                    return <td key={h.id} style={{ textAlign: 'center' }}>
                      <button type="button" className={`tr-cell ${TONE[v]}`} title={`${h.topic}: ${LABEL[v]}${d?.source === 'online' ? ` (checked online, ${d.score}%)` : ''}. Click to change.`}
                        aria-label={`${fullName(s)} ${h.topic}: ${LABEL[v]}`} onClick={() => onSet(h, s, NEXT[v], Boolean(d))}>
                        {SYMBOL[v]}{d?.source === 'online' && <span className="tr-score">{d.score}%</span>}</button></td>
                  })}
                  <td>{pct === null ? <span className="muted">—</span> : <Badge tone={pct >= 85 ? 'sage' : pct >= 60 ? 'cream' : 'blush'}>{pct}%</Badge>}</td>
                </tr>)
            })}
            <tr>
              <td className="row-sub"><b>Completed</b></td>
              {hws.map((h) => <td key={h.id} style={{ textAlign: 'center' }} className="row-sub">{studs.filter((s) => st(h, s)?.status === 'completed').length}/{studs.length}</td>)}
              <td />
            </tr>
          </tbody></table></div>)}
    </Card>
  )
}
