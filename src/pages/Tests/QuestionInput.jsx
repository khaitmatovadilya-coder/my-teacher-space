import { useMemo } from 'react'
import { GAP, shuffle } from '../../utils/grading.js'

export const setAt = (arr, n, i, v) => Array.from({ length: n }, (_, k) => (k === i ? v : (arr || [])[k] || ''))
export const isAnswered = (v) => (Array.isArray(v) ? v.some(Boolean) : v !== undefined && v !== null && v !== '')

export function Question({ q, value, onChange, L }) {
  const rights = useMemo(() => (q.type === 'matching' ? (q.rights || shuffle(q.pairs.map((p) => p.right), q.id.length / 7)) : []), [q])
  if (q.type === 'mcq') return q.options.map((o, i) => (
    <label key={i} className={`chip ${String(value) === String(i) ? 'on' : ''}`} style={{ display: 'block', margin: '8px 0', padding: '12px 16px' }}>
      <input type="radio" name={q.id} checked={String(value) === String(i)} onChange={() => onChange(i)} /> {o}
    </label>
  ))
  if (q.type === 'tf') return <div className="chips">{[['true', L.t], ['false', L.f]].map(([v, l]) => <label key={v} className={`chip ${value === v ? 'on' : ''}`} style={{ padding: '12px 24px' }}><input type="radio" name={q.id} checked={value === v} onChange={() => onChange(v)} /> {l}</label>)}</div>
  if (q.type === 'short') return <input className="input" style={{ height: 54 }} value={value || ''} onChange={(e) => onChange(e.target.value)} placeholder={L.type} autoComplete="off" />
  if (q.type === 'gaps') {
    const parts = q.text.split(GAP), n = parts.length - 1
    return <p className="runner-q" style={{ lineHeight: 2.4 }}>{parts.map((p, i) => <span key={i}>{p}{i < n && <input className="input" style={{ width: 150, height: 38, display: 'inline-block', margin: '0 6px' }} value={(value || [])[i] || ''} onChange={(e) => onChange(setAt(value, n, i, e.target.value))} aria-label={`${i + 1}`} autoComplete="off" />}</span>)}</p>
  }
  return q.pairs.map((p, i) => (
    <div key={i} className="row" style={{ marginBottom: 8 }}>
      <div className="grow row-title">{p.left}</div>
      <select className="input" style={{ maxWidth: 240 }} value={(value || [])[i] || ''} onChange={(e) => onChange(setAt(value, q.pairs.length, i, e.target.value))}>
        <option value="">{L.choose}</option>{rights.map((r) => <option key={r}>{r}</option>)}
      </select>
    </div>
  ))
}

