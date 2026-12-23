import { useMemo, useState } from 'react'
import { Card, Badge, Empty, Button } from '../../components/ui.jsx'
import { ConfirmDialog } from '../../components/Modal.jsx'
import { MonthView, WeekView, DayView } from './Calendar.jsx'
import LessonForm from './LessonForm.jsx'
import LessonBoard from './LessonBoard.jsx'
import { RescheduleModal, CompleteModal, GenerateModal, LessonDetails } from './Dialogs.jsx'
import { useCollection } from '../../hooks/useCollection.js'
import { useAuth } from '../../contexts/AuthContext.jsx'
import { addDays, fmtDay, fmtMonth, localISO, startOfWeek } from '../../utils/dates.js'
import { fmtDate } from '../../utils/format.js'
import { createLesson, updateLesson, deleteLesson, completeLesson, setLessonStatus, generateFromSchedule } from '../../services/lessons/lessonService.js'
import { explainError } from '../../services/auth/authService.js'

export default function Planner() {
  const { profile } = useAuth()
  const lessons = useCollection('lessons')
  const groups = useCollection('groups')
  const students = useCollection('students')
  const attendance = useCollection('attendance')
  const resources = useCollection('resources')
  const homework = useCollection('homework')
  const statuses = useCollection('homeworkStatus')
  const rewards = useCollection('rewards')
  const [boardId, setBoardId] = useState(null)
  const [view, setView] = useState('month')
  const [cursor, setCursor] = useState(new Date())
  const [groupF, setGroupF] = useState('')
  const [form, setForm] = useState(null)
  const [detailId, setDetailId] = useState(null)
  const [resched, setResched] = useState(null)
  const [completing, setCompleting] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [gen, setGen] = useState(false)
  const [msg, setMsg] = useState(null)
  const notify = (text, type = 'success') => { setMsg({ text, type }); setTimeout(() => setMsg(null), 4000) }
  const run = async (fn, ok) => { try { await fn(); if (ok) notify(ok) } catch (e) { notify(explainError(e), 'error') } }

  const shown = useMemo(() => lessons.data.filter((l) => !groupF || l.groupId === groupF), [lessons.data, groupF])
  const detail = detailId && lessons.data.find((l) => l.id === detailId)
  const attOf = (lessonId) => Object.fromEntries(attendance.data.filter((a) => a.lessonId === lessonId).map((a) => [a.studentId, a.status]))
  const groupStudents = (gid) => students.data.filter((s) => s.groupId === gid && s.status === 'active')
  const error = lessons.error || groups.error || students.error || attendance.error
  const loading = lessons.loading || groups.loading || students.loading || attendance.loading

  const move = (dir) => setCursor((c) => (view === 'month' ? new Date(c.getFullYear(), c.getMonth() + dir, 1) : addDays(c, dir * (view === 'week' ? 7 : 1))))
  const title = view === 'month' ? fmtMonth(cursor) : view === 'week' ? `${fmtDay(startOfWeek(cursor))} – ${fmtDay(addDays(startOfWeek(cursor), 6))}` : fmtDay(cursor)
  const save = async (data) => {
    if (form?.lesson?.id) { await updateLesson(form.lesson.id, data); notify('Lesson updated.') }
    else { await createLesson(profile.schoolId, data); notify('Lesson added.') }
  }
  const history = useMemo(() => shown.filter((l) => l.status === 'completed').sort((a, b) => b.date.localeCompare(a.date)), [shown])

  return (
    <>
      <div className="page-head"><div><h1 className="page-title">Lesson Planner</h1><p className="page-sub">Plan lessons, mark attendance and keep each group’s history.</p></div>
        <div className="actions"><Button variant="ghost" onClick={() => setGen(true)} disabled={groups.data.length === 0}>From group schedule</Button>
          <Button variant="primary" icon="plus" onClick={() => setForm({ date: localISO(cursor) })} disabled={groups.data.length === 0}>Add lesson</Button></div></div>
      {msg && <div className={`alert ${msg.type}`} role="alert">{msg.text}</div>}
      {error && <div className="alert error">{error}</div>}
      <div className="toolbar">
        <div className="tabs" role="tablist" style={{ marginBottom: 0 }}>{[['month', 'Month'], ['week', 'Week'], ['day', 'Day'], ['history', 'History']].map(([k, l]) => <button key={k} role="tab" className={view === k ? 'on' : ''} onClick={() => setView(k)}>{l}</button>)}</div>
        {view !== 'history' && <><Button className="sm" variant="ghost" onClick={() => move(-1)} aria-label="Previous">‹</Button><b style={{ minWidth: 150, textAlign: 'center' }}>{title}</b><Button className="sm" variant="ghost" onClick={() => move(1)} aria-label="Next">›</Button><Button className="sm" variant="ghost" onClick={() => setCursor(new Date())}>Today</Button></>}
        <select className="select" style={{ marginLeft: 'auto' }} value={groupF} onChange={(e) => setGroupF(e.target.value)} aria-label="Group"><option value="">All groups</option>{groups.data.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select>
      </div>
      {loading && !error ? <p className="muted">Loading…</p> : groups.data.length === 0 ? <Card><Empty>Create a group first (Students & Groups), then you can plan lessons.</Empty></Card> : (
        <Card>
          {view === 'month' && <MonthView cursor={cursor} lessons={shown} groups={groups.data} onOpen={(l) => setDetailId(l.id)} onAdd={(d) => setForm({ date: d })} />}
          {view === 'week' && <WeekView cursor={cursor} lessons={shown} groups={groups.data} onOpen={(l) => setDetailId(l.id)} onAdd={(d) => setForm({ date: d })} />}
          {view === 'day' && <DayView cursor={cursor} lessons={shown} groups={groups.data} onOpen={(l) => setDetailId(l.id)} onAdd={(d) => setForm({ date: d })} />}
          {view === 'history' && (history.length === 0 ? <Empty>No completed lessons yet. Open a lesson and press “Complete lesson”.</Empty> : (
            <div className="list">{history.map((l) => (
              <button key={l.id} type="button" className="row lesson bg-sage" style={{ textAlign: 'left', border: 0, cursor: 'pointer' }} onClick={() => setDetailId(l.id)}>
                <div className="grow"><div className="row-title">{l.coveredTopic}</div><div className="row-sub">{fmtDate(l.date)} · {groups.data.find((g) => g.id === l.groupId)?.name || '?'}{l.completionNotes ? ` · ${l.completionNotes}` : ''}</div></div>
                <Badge tone="lav">{Object.values(attOf(l.id)).filter((s) => s !== 'absent').length}/{Object.keys(attOf(l.id)).length} present</Badge></button>))}</div>))}
        </Card>)}

      {form && <LessonForm lesson={form.lesson} groups={groups.data} defaultDate={form.date} onSave={save} onClose={() => setForm(null)} />}
      {detail && <LessonDetails lesson={detail} resources={resources.data.filter((r) => r.links?.lessonIds?.includes(detail.id))} group={groups.data.find((g) => g.id === detail.groupId)} students={groupStudents(detail.groupId)} attendance={attOf(detail.id)} onClose={() => setDetailId(null)}
        onEdit={() => { setForm({ lesson: detail }); setDetailId(null) }} onReschedule={() => { setResched(detail); setDetailId(null) }} onComplete={() => { setCompleting(detail); setDetailId(null) }} onBoard={() => { setBoardId(detail.id); setDetailId(null) }}
        onCancel={() => { run(() => setLessonStatus(detail.id, detail.status === 'cancelled' ? 'planned' : 'cancelled'), detail.status === 'cancelled' ? 'Lesson restored.' : 'Lesson cancelled.'); setDetailId(null) }}
        onDelete={() => { setDeleting(detail); setDetailId(null) }} />}
      {boardId && lessons.data.find((l) => l.id === boardId) && (() => {
        const bl = lessons.data.find((l) => l.id === boardId)
        return <LessonBoard schoolId={profile.schoolId} lesson={bl} group={groups.data.find((g) => g.id === bl.groupId)} students={groupStudents(bl.groupId)}
          attendance={attendance.data.filter((a) => a.lessonId === bl.id)} homework={homework.data} statuses={statuses.data} rewards={rewards.data.filter((r) => r.lessonId === bl.id)} onClose={() => setBoardId(null)} />
      })()}
      {resched && <RescheduleModal lesson={resched} lessons={lessons.data} groupName={groups.data.find((g) => g.id === resched.groupId)?.name || ''} onSave={async (v) => { await updateLesson(resched.id, v); notify('Lesson moved.') }} onClose={() => setResched(null)} />}
      {completing && <CompleteModal lesson={completing} students={groupStudents(completing.groupId)} existing={attOf(completing.id)} onClose={() => setCompleting(null)}
        onSave={async (d) => { await completeLesson({ schoolId: profile.schoolId, lesson: completing, students: groupStudents(completing.groupId), ...d }); notify('Lesson completed and attendance saved.') }} />}
      {gen && <GenerateModal groups={groups.data} month={localISO(cursor).slice(0, 7)} onRun={(g, m) => generateFromSchedule({ schoolId: profile.schoolId, group: g, month: m, lessons: lessons.data })} onClose={() => setGen(false)} />}
      {deleting && <ConfirmDialog title="Delete lesson" text={`Delete “${deleting.topic}” (${fmtDate(deleting.date)})?${deleting.status === 'completed' ? ' Its attendance records will be deleted too.' : ''} This cannot be undone.`} onConfirm={() => { run(() => deleteLesson(profile.schoolId, deleting.id), 'Lesson deleted.'); setDeleting(null) }} onClose={() => setDeleting(null)} />}
    </>
  )
}
