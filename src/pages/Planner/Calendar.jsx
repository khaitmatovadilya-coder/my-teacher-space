import { addDays, fmtDay, localISO, monthGrid, startOfWeek } from '../../utils/dates.js'
import { Empty } from '../../components/ui.jsx'

const TONES = ['sage', 'lav', 'cream', 'blush']
export const toneOf = (groups, id) => TONES[Math.max(0, groups.findIndex((g) => g.id === id)) % 4]
const byTime = (a, b) => a.startTime.localeCompare(b.startTime)

function Chip({ l, groups, onOpen, short }) {
  const g = groups.find((x) => x.id === l.groupId)
  return (
    <button type="button" className={`cal-chip bg-${toneOf(groups, l.groupId)} ${l.status}`} onClick={(e) => { e.stopPropagation(); onOpen(l) }} title={`${l.startTime} ${g?.name || ''}: ${l.topic}`}>
      {l.status === 'completed' ? '✓ ' : ''}{l.startTime}{short ? '' : ` ${g?.name || '?'}`}
    </button>
  )
}

export function MonthView({ cursor, lessons, groups, onOpen, onAdd }) {
  const today = localISO(new Date())
  const days = monthGrid(cursor)
  return (
    <div className="cal-wrap"><div className="cal-grid">
      {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <div key={d} className="cal-head">{d}</div>)}
      {days.map((d) => {
        const iso = localISO(d)
        const ls = lessons.filter((l) => l.date === iso).sort(byTime)
        return (
          <div key={iso} className={`cal-cell ${d.getMonth() !== cursor.getMonth() ? 'out' : ''} ${iso === today ? 'today' : ''}`} onClick={() => onAdd(iso)}>
            <div className="cal-num">{d.getDate()}</div>
            {ls.slice(0, 3).map((l) => <Chip key={l.id} l={l} groups={groups} onOpen={onOpen} />)}
            {ls.length > 3 && <div className="row-sub">+{ls.length - 3} more</div>}
          </div>)
      })}
    </div></div>
  )
}

export function WeekView({ cursor, lessons, groups, onOpen, onAdd }) {
  const start = startOfWeek(cursor)
  const today = localISO(new Date())
  return (
    <div className="week-grid">{Array.from({ length: 7 }, (_, i) => addDays(start, i)).map((d) => {
      const iso = localISO(d)
      const ls = lessons.filter((l) => l.date === iso).sort(byTime)
      return (
        <div key={iso} className={`week-col ${iso === today ? 'today' : ''}`}>
          <div className="row" style={{ justifyContent: 'space-between' }}><b>{fmtDay(d)}</b><button className="link" onClick={() => onAdd(iso)} aria-label={`Add lesson on ${iso}`}>+ Add</button></div>
          {ls.length === 0 ? <div className="row-sub">No lessons</div> : ls.map((l) => (
            <button key={l.id} type="button" className={`week-lesson bg-${toneOf(groups, l.groupId)} ${l.status}`} onClick={() => onOpen(l)}>
              <b>{l.startTime}–{l.endTime}</b><br />{groups.find((g) => g.id === l.groupId)?.name || '?'}<br /><span className="row-sub">{l.status === 'completed' ? `✓ ${l.coveredTopic}` : l.topic}</span></button>))}
        </div>)
    })}</div>
  )
}

export function DayView({ cursor, lessons, groups, onOpen, onAdd }) {
  const iso = localISO(cursor)
  const ls = lessons.filter((l) => l.date === iso).sort(byTime)
  return ls.length === 0 ? <Empty>No lessons on this day.<br /><button className="link" onClick={() => onAdd(iso)}>+ Add a lesson</button></Empty> : (
    <div className="stack">{ls.map((l) => (
      <button key={l.id} type="button" className={`week-lesson bg-${toneOf(groups, l.groupId)} ${l.status}`} style={{ fontSize: 16 }} onClick={() => onOpen(l)}>
        <b>{l.startTime}–{l.endTime}</b> · {groups.find((g) => g.id === l.groupId)?.name || '?'} · <span className="row-sub">{l.status}</span><br />{l.topic}</button>))}</div>
  )
}
