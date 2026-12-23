import { Field, Button } from '../../components/ui.jsx'
import { gapCount } from '../../utils/grading.js'
import { fileToDataUrl } from '../../utils/image.js'

export const QTYPES = { mcq: 'Multiple choice', tf: 'True / False', short: 'Short answer', gaps: 'Fill in the gaps', matching: 'Matching' }
let n = 0
export const newId = () => `q${Date.now().toString(36)}${n++}`
export const blankQuestion = (type) => ({
  id: newId(), type, text: '', instruction: '', points: 1,
  ...(type === 'mcq' ? { options: ['', ''], correctIndex: 0 } : {}),
  ...(type === 'tf' ? { correct: 'true' } : {}),
  ...(type === 'short' ? { acceptedAnswers: [] } : {}),
  ...(type === 'gaps' ? { gapAnswers: [''] } : {}),
  ...(type === 'matching' ? { pairs: [{ left: '', right: '' }, { left: '', right: '' }] } : {}),
})

export function validateQuestion(q) {
  if (!q.text.trim()) return 'Enter the question text.'
  if (q.type === 'mcq') {
    if (q.options.some((o) => !o.trim())) return 'Fill in all answer options (or remove empty ones).'
  }
  if (q.type === 'gaps') {
    if (gapCount(q.text) === 0) return 'Add at least one gap, written as ___ (three underscores).'
    if (q.gapAnswers.length !== gapCount(q.text) || q.gapAnswers.some((a) => !a.trim())) return 'Fill in the correct answer for every gap.'
  }
  if (q.type === 'matching' && q.pairs.some((p) => !p.left.trim() || !p.right.trim())) return 'Fill in both sides of every pair.'
  return ''
}

// Компонент объявлен на верхнем уровне, поэтому поля не теряют фокус при вводе.
export default function QuestionEditor({ q, index, total, error, onChange, onRemove, onMove }) {
  const set = (patch) => onChange({ ...q, ...patch })
  const setText = (text) => {
    if (q.type !== 'gaps') return set({ text })
    const c = gapCount(text)
    set({ text, gapAnswers: Array.from({ length: c }, (_, i) => q.gapAnswers[i] || '') })
  }
  return (
    <div className="card" style={{ background: 'var(--bg)', boxShadow: 'none' }}>
      <div className="row" style={{ marginBottom: 10 }}>
        <b className="grow">{index + 1}. {QTYPES[q.type]}</b>
        <Button type="button" className="sm" variant="ghost" onClick={() => onMove(-1)} disabled={index === 0} aria-label="Move up">↑</Button>
        <Button type="button" className="sm" variant="ghost" onClick={() => onMove(1)} disabled={index === total - 1} aria-label="Move down">↓</Button>
        <Button type="button" className="sm" variant="ghost" onClick={onRemove}>Remove</Button>
      </div>
      {q.warn && <div className="alert" style={{ background: 'var(--cream)' }}>Check this question: {q.warn}</div>}
      {error && <div className="alert error">{error}</div>}
      <Field label="Exercise instruction (shown above the question, optional)">
        <textarea className="input" style={{ height: 56 }} value={q.instruction || ''} onChange={(e) => set({ instruction: e.target.value })} />
      </Field>
      <div className="form-grid">
        <Field label="Points"><input className="input" type="number" min="0.5" step="0.5" value={q.points ?? 1} onChange={(e) => set({ points: Number(e.target.value) || 1 })} /></Field>
        <Field label="Picture (optional)">
          {q.image ? <div className="row"><img src={q.image} alt="" style={{ height: 64, borderRadius: 8 }} /><Button type="button" className="sm" variant="ghost" onClick={() => set({ image: '' })}>Remove</Button></div>
            : <input className="input" style={{ paddingTop: 10 }} type="file" accept="image/*" onChange={async (e) => { const f = e.target.files[0]; if (f) set({ image: await fileToDataUrl(f) }) }} />}
        </Field>
      </div>
      <Field label={q.type === 'gaps' ? 'Sentence (write ___ where the gap is)' : 'Question'}>
        <textarea className="input" value={q.text} onChange={(e) => setText(e.target.value)} placeholder={q.type === 'gaps' ? 'She ___ to school every day.' : ''} />
      </Field>
      {q.type === 'mcq' && (
        <Field label="Options (select the correct one)">
          {q.options.map((o, i) => (
            <div key={i} className="row" style={{ marginBottom: 6 }}>
              <input type="radio" name={`c${q.id}`} checked={q.correctIndex === i} onChange={() => set({ correctIndex: i })} aria-label={`Option ${i + 1} is correct`} />
              <input className="input" value={o} onChange={(e) => set({ options: q.options.map((x, j) => (j === i ? e.target.value : x)) })} />
              {q.options.length > 2 && <Button type="button" className="sm" variant="ghost" onClick={() => set({ options: q.options.filter((_, j) => j !== i), correctIndex: Math.min(q.correctIndex, q.options.length - 2) })}>✕</Button>}
            </div>
          ))}
          {q.options.length < 6 && <Button type="button" className="sm" onClick={() => set({ options: [...q.options, ''] })}>+ Add option</Button>}
        </Field>
      )}
      {q.type === 'tf' && (
        <Field label="Correct answer"><select className="input" value={q.correct} onChange={(e) => set({ correct: e.target.value })}><option value="true">True</option><option value="false">False</option></select></Field>
      )}
      {q.type === 'short' && (
        <Field label="Accepted answers (one per line, use / for alternatives). Leave empty to check by hand.">
          <textarea className="input" value={q.acceptedAnswers.join('\n')} onChange={(e) => set({ acceptedAnswers: e.target.value.split('\n').filter((l) => l.trim()) })} />
        </Field>
      )}
      {q.type === 'gaps' && (
        <Field label="Correct answers for each gap (use / for alternatives)">
          {q.gapAnswers.length === 0 ? <span className="muted">Add ___ to the sentence first.</span> : q.gapAnswers.map((a, i) => (
            <input key={i} className="input" style={{ marginBottom: 6 }} placeholder={`Gap ${i + 1}`} value={a} onChange={(e) => set({ gapAnswers: q.gapAnswers.map((x, j) => (j === i ? e.target.value : x)) })} />
          ))}
        </Field>
      )}
      {q.type === 'matching' && (
        <Field label="Pairs (left ↔ right)">
          {q.pairs.map((p, i) => (
            <div key={i} className="row" style={{ marginBottom: 6 }}>
              <input className="input" value={p.left} placeholder="Left" onChange={(e) => set({ pairs: q.pairs.map((x, j) => (j === i ? { ...x, left: e.target.value } : x)) })} />
              <input className="input" value={p.right} placeholder="Right" onChange={(e) => set({ pairs: q.pairs.map((x, j) => (j === i ? { ...x, right: e.target.value } : x)) })} />
              {q.pairs.length > 2 && <Button type="button" className="sm" variant="ghost" onClick={() => set({ pairs: q.pairs.filter((_, j) => j !== i) })}>✕</Button>}
            </div>
          ))}
          {q.pairs.length < 8 && <Button type="button" className="sm" onClick={() => set({ pairs: [...q.pairs, { left: '', right: '' }] })}>+ Add pair</Button>}
        </Field>
      )}
    </div>
  )
}
