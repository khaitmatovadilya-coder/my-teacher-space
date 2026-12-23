import { useState } from 'react'
import { Card, Badge, Button } from '../../components/ui.jsx'
import { reportLines, toPlain, toWhatsApp, toPrintHtml, printHtml, TEACHER_AREAS, DOT } from '../../utils/reports.js'

const TONE = { green: 'sage', yellow: 'cream', red: 'blush' }
const RATINGS = [['', 'No data'], ['excellent', '🟢 Excellent progress'], ['attention', '🟡 Needs attention'], ['improve', '🔴 Needs improvement']]
const AREA_LABEL = { dictation: 'Dictation', speaking: 'Speaking', writing: 'Writing', classroom: 'Classroom activity' }

export default function ReportEditor({ report, setReport, schoolName, onSave, onRefresh, onDelete, notify, saving }) {
  const [lang, setLang] = useState(report.language || 'ru')
  const r = report
  const set = (patch) => setReport({ ...r, ...patch })
  const L = reportLines(r, lang)
  const copy = async (text, ok) => { try { await navigator.clipboard.writeText(text); notify(ok) } catch { notify('Copy failed. Select the text in the preview and copy it manually.', 'error') } }
  const changeLang = (l) => { setLang(l); set({ language: l }) }
  const att = r.attendance || { present: '', total: '' }

  return (
    <div className="stack">
      <Card title={`${r.studentName} · ${L.header[2][1]}`} action={r.id ? 'Delete report' : ''} onAction={onDelete}>
        <div className="row" style={{ flexWrap: 'wrap', marginBottom: 14 }}>
          <Badge tone="lav">{r.groupName || 'No group'}</Badge><Badge tone="sage">{r.level}</Badge>
          <span className="grow" />
          <select className="select" value={lang} onChange={(e) => changeLang(e.target.value)} aria-label="Report language"><option value="ru">Русский</option><option value="en">English</option></select>
          <Button className="sm" variant="ghost" onClick={onRefresh}>Refresh data</Button>
        </div>
        <div className="table-wrap"><table className="table">
          <thead><tr><th>Area</th><th>Data</th><th>Status</th></tr></thead>
          <tbody>{L.rows.map((x) => (
            <tr key={x.key}><td><b>{x.label}</b></td><td>{x.text}</td><td>{x.status ? <Badge tone={TONE[x.status]}>{DOT[x.status]} {x.statusLabel}</Badge> : '—'}</td></tr>))}</tbody>
        </table></div>
        <p className="row-sub" style={{ marginTop: 8 }}>{L.legend}</p>
      </Card>

      <Card title="Your input">
        <p className="muted" style={{ marginBottom: 12 }}>Attendance (from completed lessons), homework and tests are collected automatically; you can correct the attendance numbers. Fill in the rest yourself: anything left empty is shown as “no data”.</p>
        <div className="form-grid">
          <div className="field"><label>Lessons attended</label><input className="input" type="number" min="0" value={att.present} onChange={(e) => set({ attendance: { ...att, source: 'manual', present: e.target.value === '' ? '' : Number(e.target.value) } })} /></div>
          <div className="field"><label>Lessons held this month</label><input className="input" type="number" min="0" value={att.total} onChange={(e) => set({ attendance: { ...att, source: 'manual', total: e.target.value === '' ? '' : Number(e.target.value) } })} /></div>
          {TEACHER_AREAS.map((k) => {
            const x = r.ratings?.[k] || { rating: '', note: '' }
            const upd = (patch) => set({ ratings: { ...r.ratings, [k]: { ...x, ...patch } } })
            return (
              <div key={k} className="field"><label>{AREA_LABEL[k]}</label>
                <select className="input" value={x.rating} onChange={(e) => upd({ rating: e.target.value })}>{RATINGS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
                <input className="input" style={{ marginTop: 6 }} placeholder="Short note (optional)" value={x.note || ''} onChange={(e) => upd({ note: e.target.value })} /></div>)
          })}
          {[['strengths', 'Strengths'], ['improve', 'Areas to improve'], ['comment', 'Teacher’s comment'], ['recommendations', 'Recommendations']].map(([k, l]) => (
            <div key={k} className="field full"><label>{l}</label><textarea className="input" value={r.feedback?.[k] || ''} onChange={(e) => set({ feedback: { ...r.feedback, [k]: e.target.value } })} /></div>))}
        </div>
      </Card>

      <Card title="Share">
        <div className="actions">
          <Button variant="primary" onClick={onSave} disabled={saving}>{saving ? 'Saving…' : r.id ? 'Save changes' : 'Save report'}</Button>
          <Button variant="ghost" onClick={() => printHtml(toPrintHtml(r, lang, schoolName))}>Download PDF</Button>
          <Button variant="ghost" onClick={() => copy(toPlain(r, lang), 'Report text copied.')}>Copy report text</Button>
          <Button variant="ghost" onClick={() => copy(toWhatsApp(r, lang), 'WhatsApp text copied. Paste it into the chat.')}>Copy for WhatsApp</Button>
          <a className="btn ghost" href={`https://wa.me/?text=${encodeURIComponent(toWhatsApp(r, lang))}`} target="_blank" rel="noreferrer">Open WhatsApp</a>
        </div>
        <p className="row-sub" style={{ marginTop: 10 }}>“Download PDF” opens the print window: choose “Save as PDF” as the printer.</p>
        <pre className="report-preview">{toPlain(r, lang)}</pre>
      </Card>
    </div>
  )
}
