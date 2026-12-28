import { useMemo } from 'react'
import { GAP, shuffle } from '../../utils/grading.js'

export const setAt = (arr, n, i, v) => Array.from({ length: n }, (_, k) => (k === i ? v : (arr || [])[k] || ''))
export const isAnswered = (v) => (Array.isArray(v) ? v.some((x) => x !== '' && x !== null && x !== undefined) : v !== undefined && v !== null && v !== '')

// Текст-отрывок и аудио над вопросом (для Reading / Listening)
export function Extras({ q }) {
  return (
    <>
      {q.audioUrl && <audio className="runner-audio" controls preload="none" src={q.audioUrl} aria-label="Audio" />}
      {q.passage && <div className="runner-passage">{q.passage}</div>}
    </>
  )
}

const sel = { width: 'auto', minWidth: 120, height: 38, display: 'inline-block', margin: '0 6px' }

export function Question({ q, value, onChange, L }) {
  const rights = useMemo(() => (q.type === 'matching' ? (q.rights || shuffle(q.pairs.map((p) => p.right), q.id.length / 7)) : []), [q])
  const pool = useMemo(() => (q.type === 'order' ? (q.pool || shuffle(q.items, q.id.length / 5)) : []), [q])
  const bank = useMemo(() => (q.type === 'bank' ? (q.bank.length ? shuffle(q.bank, q.id.length / 3) : []) : []), [q])
  const parts = ['gaps', 'dropdown', 'bank'].includes(q.type) ? q.text.split(GAP) : []
  const n = Math.max(parts.length - 1, 0)

  if (q.type === 'mcq') return q.options.map((o, i) => (
    <label key={i} className={`chip ${String(value) === String(i) ? 'on' : ''}`} style={{ display: 'block', margin: '8px 0', padding: '12px 16px' }}>
      <input type="radio" name={q.id} checked={String(value) === String(i)} onChange={() => onChange(i)} /> {o}
    </label>
  ))
  if (q.type === 'multi') {
    const chosen = Array.isArray(value) ? value.map(Number) : []
    const toggle = (i) => onChange(chosen.includes(i) ? chosen.filter((x) => x !== i) : [...chosen, i])
    return (<>
      <div className="row-sub" style={{ marginBottom: 6 }}>{L.multiHint}</div>
      {q.options.map((o, i) => (
        <label key={i} className={`chip ${chosen.includes(i) ? 'on' : ''}`} style={{ display: 'block', margin: '8px 0', padding: '12px 16px' }}>
          <input type="checkbox" checked={chosen.includes(i)} onChange={() => toggle(i)} /> {o}
        </label>))}
    </>)
  }
  if (q.type === 'tf') return <div className="chips">{[['true', L.t], ['false', L.f]].map(([v, l]) => <label key={v} className={`chip ${value === v ? 'on' : ''}`} style={{ padding: '12px 24px' }}><input type="radio" name={q.id} checked={value === v} onChange={() => onChange(v)} /> {l}</label>)}</div>
  if (q.type === 'short') return <input className="input" style={{ height: 54 }} value={value || ''} onChange={(e) => onChange(e.target.value)} placeholder={L.type} autoComplete="off" />
  if (q.type === 'essay') return <textarea className="input" style={{ height: 180, fontSize: 16 }} value={value || ''} onChange={(e) => onChange(e.target.value)} placeholder={L.essay} />
  if (q.type === 'gaps') {
    return <p className="runner-q" style={{ lineHeight: 2.4 }}>{parts.map((p, i) => <span key={i}>{p}{i < n && <input className="input" style={{ width: 150, height: 38, display: 'inline-block', margin: '0 6px' }} value={(value || [])[i] || ''} onChange={(e) => onChange(setAt(value, n, i, e.target.value))} aria-label={`${i + 1}`} autoComplete="off" />}</span>)}</p>
  }
  if (q.type === 'dropdown' || q.type === 'bank') {
    return <p className="runner-q" style={{ lineHeight: 2.4 }}>{parts.map((p, i) => (
      <span key={i}>{p}{i < n && (
        <select className="input" style={sel} value={(value || [])[i] || ''} onChange={(e) => onChange(setAt(value, n, i, e.target.value))} aria-label={`${i + 1}`}>
          <option value="">{L.choose}</option>{(q.type === 'dropdown' ? q.gaps[i]?.options || [] : bank).map((o) => <option key={o} value={o}>{o}</option>)}
        </select>)}</span>))}
    </p>
  }
  if (q.type === 'order') {
    const chosen = Array.isArray(value) ? value : []
    // слово можно взять столько раз, сколько оно встречается в ответе
    const left = [...pool]
    chosen.forEach((c) => { const k = left.indexOf(c); if (k >= 0) left.splice(k, 1) })
    return (<>
      <div className="row-sub" style={{ marginBottom: 6 }}>{L.orderHint}</div>
      <div className="order-line" aria-label="Your order">{chosen.length === 0 ? <span className="muted">…</span> : chosen.map((c, i) => <button key={`${c}${i}`} type="button" className="chip on" onClick={() => onChange(chosen.filter((_, j) => j !== i))}>{c}</button>)}</div>
      <div className="chips" style={{ marginTop: 10 }}>{left.map((c, i) => <button key={`${c}${i}`} type="button" className="chip" style={{ padding: '10px 16px' }} onClick={() => onChange([...chosen, c])}>{c}</button>)}</div>
      {chosen.length > 0 && <button type="button" className="link" style={{ marginTop: 8 }} onClick={() => onChange([])}>{L.clear}</button>}
    </>)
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
