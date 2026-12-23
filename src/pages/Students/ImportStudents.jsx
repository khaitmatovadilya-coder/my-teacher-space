import { useState } from 'react'
import { Modal } from '../../components/Modal.jsx'
import { Field, Button, Badge } from '../../components/ui.jsx'
import { LEVELS } from '../../utils/format.js'
import { parseStudents, readTextFile, TEMPLATE_CSV } from '../../utils/studentImport.js'
import { explainError } from '../../services/auth/authService.js'

const TONE = { ok: 'sage', warn: 'cream', dup: 'lav', error: 'blush' }
const LABEL = { ok: 'OK', warn: 'Check', dup: 'Duplicate', error: 'Error' }

export default function ImportStudents({ groups, existing, onImport, onClose }) {
  const [text, setText] = useState('')
  const [groupId, setGroupId] = useState('')
  const [level, setLevel] = useState('A1')
  const [lastFirst, setLastFirst] = useState(false)
  const [rows, setRows] = useState(null)
  const [include, setInclude] = useState({})
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const preview = (src = text) => {
    setErr('')
    const parsed = parseStudents(src, { groups, existing, defaultGroupId: groupId, defaultLevel: level, lastFirst })
    if (!parsed.length) { setRows(null); return setErr('Paste a list or choose a file first.') }
    setRows(parsed)
    setInclude(Object.fromEntries(parsed.map((r) => [r.n, r.status === 'ok' || r.status === 'warn'])))
  }
  const readFile = async (file) => {
    try { const t = await readTextFile(file); setText(t); preview(t) } catch (e) { setErr(`Could not read the file: ${e.message}`) }
  }
  const template = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([TEMPLATE_CSV], { type: 'text/csv;charset=utf-8' }))
    a.download = 'students-template.csv'; a.click(); URL.revokeObjectURL(a.href)
  }
  const chosen = rows ? rows.filter((r) => include[r.n] && r.status !== 'error') : []
  const run = async () => {
    setBusy(true); setErr('')
    try { await onImport(chosen); onClose() } catch (e) { setErr(explainError(e)); setBusy(false) }
  }
  const groupName = (id) => groups.find((g) => g.id === id)?.name || 'No group'

  return (
    <Modal title="Import students" onClose={onClose} wide>
      {err && <div className="alert error">{err}</div>}
      <p className="muted" style={{ marginBottom: 12 }}>Paste a list (you can copy cells straight from Excel or Google Sheets) or choose a CSV file. Columns: first name, last name, group, level, parent name, parent contact, date of birth, notes. A list of just names works too, one per line.</p>
      <div className="form-grid">
        <Field label="Default group (used when the list has no group)"><select className="input" value={groupId} onChange={(e) => setGroupId(e.target.value)}><option value="">No group</option>{groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select></Field>
        <Field label="Default level"><select className="input" value={level} onChange={(e) => setLevel(e.target.value)}>{LEVELS.map((l) => <option key={l}>{l}</option>)}</select></Field>
        <div className="full"><Field label="List of students"><textarea className="input" style={{ height: 120 }} value={text} onChange={(e) => { setText(e.target.value); setRows(null) }} placeholder={'Anna Kim\nBoris Lee\nCara Wu'} /></Field></div>
        <div className="full row" style={{ flexWrap: 'wrap' }}>
          <input className="input" style={{ paddingTop: 10, maxWidth: 320 }} type="file" accept=".csv,.tsv,.txt,text/csv,text/plain" onChange={(e) => e.target.files[0] && readFile(e.target.files[0])} aria-label="CSV file" />
          <Button type="button" variant="ghost" className="sm" onClick={template}>Download template</Button>
          <label className={`chip ${lastFirst ? 'on' : ''}`}><input type="checkbox" checked={lastFirst} onChange={(e) => { setLastFirst(e.target.checked); setRows(null) }} /> Full names are “Last First”</label>
        </div>
      </div>
      <div style={{ margin: '12px 0' }}><Button variant="primary" onClick={() => preview()}>Preview</Button></div>
      {rows && (<>
        <div className="row" style={{ flexWrap: 'wrap', marginBottom: 8 }}>{['ok', 'warn', 'dup', 'error'].map((k) => { const n = rows.filter((r) => r.status === k).length; return n ? <Badge key={k} tone={TONE[k]}>{n} {LABEL[k]}</Badge> : null })}</div>
        <div className="table-wrap" style={{ maxHeight: 300, overflowY: 'auto' }}><table className="table">
          <thead><tr><th /><th>#</th><th>Student</th><th>Group</th><th>Level</th><th>Check</th></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.n}>
              <td><input type="checkbox" disabled={r.status === 'error'} checked={Boolean(include[r.n]) && r.status !== 'error'} onChange={(e) => setInclude({ ...include, [r.n]: e.target.checked })} aria-label={`Include ${r.firstName}`} /></td>
              <td>{r.n}</td><td><b>{r.firstName} {r.lastName}</b></td><td>{groupName(r.groupId)}</td><td>{r.level}</td>
              <td>{r.note ? <Badge tone={TONE[r.status]}>{r.note}</Badge> : r.warnings.length ? <span className="row-sub">{r.warnings.join(' ')}</span> : <Badge tone="sage">OK</Badge>}</td></tr>))}</tbody>
        </table></div>
        <div className="row" style={{ justifyContent: 'flex-end', marginTop: 14 }}><Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={run} disabled={busy || chosen.length === 0}>{busy ? 'Importing…' : `Import ${chosen.length} student${chosen.length === 1 ? '' : 's'}`}</Button></div>
      </>)}
    </Modal>
  )
}
