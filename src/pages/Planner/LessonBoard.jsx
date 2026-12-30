import { useEffect, useMemo, useRef, useState } from 'react'
import { Avatar, Badge, Button, Empty } from '../../components/ui.jsx'
import { fullName, fmtDate, HW_STATUS, statusKey } from '../../utils/format.js'
import { BASE_REWARD, BONUS_STEPS, ATT_LABEL, ATT_TONE, money } from '../../utils/rewards.js'
import { setReward, awardBaseToAll, setAttendanceMark, clearLessonRewards } from '../../services/rewards/rewardService.js'
import { saveStatus } from '../../services/homework/homeworkService.js'
import { explainError } from '../../services/auth/authService.js'

// Доска урока: список учеников с посещаемостью, домашним заданием и долларами за урок.
// Режим "Edit" для учителя, режим "Show" для показа ученикам в конце урока.
export default function LessonBoard({ schoolId, lesson, group, students, attendance, homework, statuses, rewards, onClose }) {
  const [edit, setEdit] = useState(true)
  const [err, setErr] = useState('')
  const [sure, setSure] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {}) }
  }, [onClose])
  const fullscreen = () => (document.fullscreenElement ? document.exitFullscreen() : ref.current?.requestFullscreen?.())?.catch?.(() => {})
  const run = async (fn) => { setErr(''); try { await fn() } catch (e) { setErr(explainError(e)) } }

  const rows = useMemo(() => [...students].sort((a, b) => fullName(a).localeCompare(fullName(b))).map((s) => {
    const att = attendance.find((a) => a.studentId === s.id)?.status || ''
    const rw = rewards.find((r) => r.studentId === s.id)
    // домашнее задание, которое проверяют на этом уроке: последнее заданное раньше даты урока
    const hw = homework.filter((h) => (h.studentId === s.id || (!h.studentId && h.groupId === lesson.groupId)) && (h.lessonDate || '') < lesson.date)
      .sort((a, b) => b.lessonDate.localeCompare(a.lessonDate))[0]
    const st = hw ? statuses.find((x) => x.id === statusKey(hw.id, s.id)) : null
    return { s, att, rw, hw, hwStatus: hw ? st?.status || 'not_checked' : '', hwExists: Boolean(st) }
  }), [students, attendance, rewards, homework, statuses, lesson])
  const total = rows.reduce((n, r) => n + (r.rw?.total || 0), 0)

  const base = (r) => r.rw?.base || 0
  const bonus = (r) => r.rw?.bonus || 0
  const save = (r, b, x) => run(() => setReward({ schoolId, lesson, studentId: r.s.id, base: b, bonus: x }))
  const giveAll = () => run(() => awardBaseToAll({ schoolId, lesson, items: rows.map((r) => ({ studentId: r.s.id, base: r.att === 'absent' ? 0 : BASE_REWARD, bonus: bonus(r) })) }))

  return (
    <div className="play-overlay" ref={ref}>
      <div className="play-bar">
        <b className="grow">{group?.name} · {lesson.coveredTopic || lesson.topic} · {fmtDate(lesson.date)}</b>
        <Button className="sm" variant={edit ? 'primary' : 'ghost'} onClick={() => setEdit(!edit)}>{edit ? 'Switch to Show mode' : 'Switch to Edit mode'}</Button>
        {edit && <Button className="sm" variant="ghost" onClick={giveAll}>Give {money(BASE_REWARD)} to everyone present</Button>}
        {edit && <Button className="sm" variant={sure ? 'primary' : 'ghost'} onClick={() => { if (!sure) { setSure(true); setTimeout(() => setSure(false), 4000); return } setSure(false); run(() => clearLessonRewards({ lesson, studentIds: rows.filter((r) => r.rw).map((r) => r.s.id) })) }}>{sure ? 'Click again to reset dollars' : 'Reset dollars'}</Button>}
        <Button className="sm" variant="ghost" onClick={fullscreen}>Full screen</Button>
        <Button className="sm" variant="primary" onClick={onClose}>Close</Button>
      </div>
      <div className={`board-body ${edit ? '' : 'show'}`}>
        {err && <div className="alert error">{err}</div>}
        {rows.length === 0 ? <Empty>This group has no active students.</Empty> : (
          <div className="board-list">
            <div className="board-row board-head"><div>Student</div><div>Attendance today</div><div>Homework</div><div>Dollars for the lesson</div></div>
            {rows.map((r) => (
              <div key={r.s.id} className="board-row">
                <div className="row"><Avatar name={fullName(r.s)} tone="lav" /><div className="board-name">{fullName(r.s)}</div></div>
                <div>
                  {edit ? <div className="chips">{Object.entries(ATT_LABEL).map(([k, l]) => <button key={k} type="button" className={`chip ${r.att === k ? 'on' : ''}`} onClick={() => run(() => setAttendanceMark({ schoolId, lesson, studentId: r.s.id, status: k }))}>{l}</button>)}</div>
                    : r.att ? <Badge tone={ATT_TONE[r.att]}>{ATT_LABEL[r.att]}</Badge> : <span className="muted">—</span>}
                </div>
                <div>
                  {!r.hw ? <span className="muted">—</span> : edit ? (
                    <select className="select" style={{ padding: '6px 34px 6px 12px' }} value={r.hwStatus} onChange={(e) => run(() => saveStatus({ schoolId, hw: r.hw, studentId: r.s.id, status: e.target.value, exists: r.hwExists }))} aria-label={`Homework for ${fullName(r.s)}`}>
                      {Object.entries(HW_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select>
                  ) : <Badge tone={HW_STATUS[r.hwStatus].tone}>{HW_STATUS[r.hwStatus].label}</Badge>}
                  {r.hw && <div className="row-sub">{r.hw.topic}</div>}
                </div>
                <div>
                  <div className="money">{r.rw ? money(r.rw.total) : '—'}</div>
                  {r.rw && <div className="row-sub">{money(base(r))} base{bonus(r) > 0 ? ` + ${money(bonus(r))} bonus` : ''}</div>}
                  {edit && (
                    <div className="chips" style={{ marginTop: 6 }}>
                      <button type="button" className={`chip ${base(r) > 0 ? 'on' : ''}`} onClick={() => save(r, base(r) > 0 ? 0 : BASE_REWARD, bonus(r))}>{money(BASE_REWARD)} base</button>
                      <button type="button" className="chip" onClick={() => save(r, base(r), Math.max(0, bonus(r) - 1))} aria-label="Minus 1 bonus">−1</button>
                      {BONUS_STEPS.map((n) => <button key={n} type="button" className="chip" onClick={() => save(r, base(r), bonus(r) + n)} aria-label={`Plus ${n} bonus`}>+{n}</button>)}
                      {bonus(r) > 0 && <button type="button" className="chip" onClick={() => save(r, base(r), 0)}>Reset bonus</button>}
                    </div>)}
                </div>
              </div>))}
            <div className="board-total">Total given today: <b>{money(total)}</b></div>
          </div>)}
      </div>
    </div>
  )
}
