import { useState } from 'react'
import { Modal } from '../../components/Modal.jsx'
import { Button } from '../../components/ui.jsx'
import { DEFAULT_CRITERIA } from '../../utils/reports.js'

const ROWS = [['attendance', 'Attendance, %'], ['homework', 'Homework completion, %'], ['tests', 'Test average, %']]

export default function CriteriaModal({ criteria, onSave, onClose }) {
  const [c, setC] = useState(() => JSON.parse(JSON.stringify(criteria)))
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k, g, v) => setC((p) => ({ ...p, [k]: { ...p[k], [g]: v } }))
  const save = async () => {
    const n = {}
    for (const [k] of ROWS) {
      const green = Number(c[k].green), yellow = Number(c[k].yellow)
      if ([green, yellow].some((x) => Number.isNaN(x) || x < 0 || x > 100)) return setErr('Use numbers from 0 to 100.')
      if (yellow > green) return setErr('Yellow limit cannot be higher than the green limit.')
      n[k] = { green, yellow }
    }
    setBusy(true); setErr('')
    try { await onSave(n); onClose() } catch (e) { setErr(e.message); setBusy(false) }
  }
  return (
    <Modal title="Rating criteria" onClose={onClose}>
      <p className="muted" style={{ marginBottom: 12 }}>🟢 green if the result is at least the green limit, 🟡 yellow if at least the yellow limit, otherwise 🔴 red. Teacher-rated areas (speaking, writing…) use your own choice.</p>
      {err && <div className="alert error">{err}</div>}
      {ROWS.map(([k, l]) => (
        <div key={k} className="form-grid" style={{ alignItems: 'end' }}>
          <div className="field"><label>{l}: green from</label><input className="input" type="number" min="0" max="100" value={c[k].green} onChange={(e) => set(k, 'green', e.target.value)} /></div>
          <div className="field"><label>yellow from</label><input className="input" type="number" min="0" max="100" value={c[k].yellow} onChange={(e) => set(k, 'yellow', e.target.value)} /></div>
        </div>))}
      <div className="row" style={{ justifyContent: 'space-between', marginTop: 8 }}>
        <Button variant="ghost" onClick={() => setC(JSON.parse(JSON.stringify(DEFAULT_CRITERIA)))}>Reset to defaults</Button>
        <div className="row"><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save'}</Button></div>
      </div>
    </Modal>
  )
}
