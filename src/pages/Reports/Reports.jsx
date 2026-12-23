import { useMemo, useState } from 'react'
import { Card, Badge, Empty, Button } from '../../components/ui.jsx'
import { ConfirmDialog } from '../../components/Modal.jsx'
import ReportEditor from './ReportEditor.jsx'
import CriteriaModal from './CriteriaModal.jsx'
import { useCollection } from '../../hooks/useCollection.js'
import { useAuth } from '../../contexts/AuthContext.jsx'
import { fullName } from '../../utils/format.js'
import { DEFAULT_CRITERIA, computeHomework, computeTests, computeAttendance, currentMonth, monthLabel, areaStatuses, toPlain, DOT } from '../../utils/reports.js'
import { createReport, updateReport, deleteReport, saveCriteria } from '../../services/reports/reportService.js'
import { explainError } from '../../services/auth/authService.js'

export default function Reports() {
  const { profile, school, refresh } = useAuth()
  const students = useCollection('students')
  const groups = useCollection('groups')
  const homework = useCollection('homework')
  const statuses = useCollection('homeworkStatus')
  const results = useCollection('testResults')
  const reports = useCollection('reports')
  const attendance = useCollection('attendance')
  const [tab, setTab] = useState('generate')
  const [groupId, setGroupId] = useState('')
  const [studentId, setStudentId] = useState('')
  const [month, setMonth] = useState(currentMonth())
  const [report, setReport] = useState(null)
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState(null)
  const [criteriaOpen, setCriteriaOpen] = useState(false)
  const [deleting, setDeleting] = useState(null)
  const notify = (text, type = 'success') => { setMsg({ text, type }); setTimeout(() => setMsg(null), 5000) }
  const criteria = school?.reportCriteria || DEFAULT_CRITERIA
  const loading = [students, groups, homework, statuses, results, reports, attendance].some((x) => x.loading)
  const error = [students, groups, homework, statuses, results, reports, attendance].find((x) => x.error)?.error
  const pickable = useMemo(() => students.data.filter((s) => s.status === 'active' && (!groupId || s.groupId === groupId)).sort((a, b) => fullName(a).localeCompare(fullName(b))), [students.data, groupId])

  const collect = (s) => ({
    attendance: computeAttendance(s, attendance.data, month), homework: computeHomework(s, homework.data, statuses.data, month), tests: computeTests(s, results.data, month),
  })
  const generate = () => {
    const s = students.data.find((x) => x.id === studentId)
    if (!s) return notify('Choose a student.', 'error')
    const exists = reports.data.find((r) => r.studentId === s.id && r.month === month)
    if (exists) { setReport(exists); return notify('A report for this student and month already exists. Opened it.') }
    const g = groups.data.find((x) => x.id === s.groupId)
    setReport({ studentId: s.id, studentName: fullName(s), groupId: s.groupId || '', groupName: g?.name || '', level: s.level, month, language: 'ru', criteria,
      attendance: null, ...collect(s), ratings: {}, feedback: { strengths: '', improve: '', comment: '', recommendations: '' } })
  }
  const refreshData = () => {
    const s = students.data.find((x) => x.id === report.studentId)
    if (!s) return notify('Student not found.', 'error')
    const fresh = collect(s)
    setReport({ ...report, ...fresh, attendance: fresh.attendance || report.attendance, criteria }); notify('Data refreshed from saved attendance, homework and test results.')
  }
  const save = async () => {
    let attendance = report.attendance
    if (attendance && attendance.present === '' && attendance.total === '') attendance = null
    if (attendance && (attendance.present === '' || attendance.total === '')) return notify('Fill in both attendance numbers, or leave both empty.', 'error')
    if (attendance && Number(attendance.present) > Number(attendance.total)) return notify('Attended lessons cannot exceed lessons held.', 'error')
    setSaving(true)
    try {
      const data = { ...report, attendance, criteria: report.criteria || criteria }
      if (report.id) { await updateReport(report.id, data); notify('Report saved.') }
      else { const ref = await createReport(profile.schoolId, data); setReport({ ...data, id: ref.id }); notify('Report saved to history.') }
    } catch (e) { notify(explainError(e), 'error') }
    setSaving(false)
  }
  const remove = async () => {
    try { await deleteReport(deleting.id); notify('Report deleted.'); if (report?.id === deleting.id) setReport(null) } catch (e) { notify(explainError(e), 'error') }
    setDeleting(null)
  }
  const history = useMemo(() => [...reports.data].sort((a, b) => b.month.localeCompare(a.month) || a.studentName.localeCompare(b.studentName)), [reports.data])

  return (
    <>
      <div className="page-head"><div><h1 className="page-title">Parent Reports</h1><p className="page-sub">Monthly reports built from saved homework, tests and your notes.</p></div>
        <Button variant="ghost" onClick={() => setCriteriaOpen(true)}>Rating criteria</Button></div>
      <div className="tabs" role="tablist">
        <button role="tab" className={tab === 'generate' ? 'on' : ''} onClick={() => setTab('generate')}>Report</button>
        <button role="tab" className={tab === 'history' ? 'on' : ''} onClick={() => setTab('history')}>History ({reports.data.length})</button>
      </div>
      {msg && <div className={`alert ${msg.type}`} role="alert">{msg.text}</div>}
      {error && <div className="alert error">{error}</div>}
      {loading && !error ? <p className="muted">Loading…</p> : tab === 'generate' ? (
        <div className="stack">
          <Card title="Create a report">
            <div className="toolbar" style={{ marginBottom: 0 }}>
              <select className="select" value={groupId} onChange={(e) => { setGroupId(e.target.value); setStudentId('') }} aria-label="Group"><option value="">All groups</option>{groups.data.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select>
              <select className="select" value={studentId} onChange={(e) => setStudentId(e.target.value)} aria-label="Student"><option value="">Choose a student…</option>{pickable.map((s) => <option key={s.id} value={s.id}>{fullName(s)}</option>)}</select>
              <input className="input" style={{ width: 170, height: 42 }} type="month" value={month} onChange={(e) => setMonth(e.target.value)} aria-label="Reporting month" />
              <Button variant="primary" onClick={generate} disabled={!month}>Generate</Button>
            </div>
            {students.data.length === 0 && <Empty>Add students first (Students & Groups).</Empty>}
          </Card>
          {report && <ReportEditor key={report.id || `${report.studentId}${report.month}`} report={report} setReport={setReport} schoolName={school?.name} onSave={save} onRefresh={refreshData} onDelete={() => setDeleting(report)} notify={notify} saving={saving} />}
        </div>
      ) : (
        <Card>{history.length === 0 ? <Empty>No saved reports yet.</Empty> : (
          <div className="list">{history.map((r) => {
            const st = areaStatuses(r)
            return (
              <div key={r.id} className="row" style={{ flexWrap: 'wrap' }}>
                <div className="grow"><div className="row-title">{r.studentName}</div><div className="row-sub">{monthLabel(r.month, 'en')} · {r.groupName || 'No group'}</div></div>
                <span>{Object.values(st).filter(Boolean).map((v, i) => <span key={i}>{DOT[v]}</span>)}</span>
                <div className="actions">
                  <Button className="sm" variant="primary" onClick={() => { setReport(r); setTab('generate') }}>Open</Button>
                  <Button className="sm" variant="ghost" onClick={() => navigator.clipboard.writeText(toPlain(r, r.language || 'ru')).then(() => notify('Report text copied.'))}>Copy text</Button>
                  <Button className="sm" variant="ghost" onClick={() => setDeleting(r)}>Delete</Button></div>
              </div>)
          })}</div>)}</Card>
      )}
      {criteriaOpen && <CriteriaModal criteria={criteria} onSave={async (c) => { await saveCriteria(profile.schoolId, c); await refresh(); notify('Criteria saved. New reports will use them; saved reports keep their own.') }} onClose={() => setCriteriaOpen(false)} />}
      {deleting && <ConfirmDialog title="Delete report" text={`Delete the report for ${deleting.studentName} (${monthLabel(deleting.month, 'en')})? This cannot be undone.`} onConfirm={remove} onClose={() => setDeleting(null)} />}
    </>
  )
}
