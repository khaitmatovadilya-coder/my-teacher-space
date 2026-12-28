import { Field, Button } from '../../components/ui.jsx'
import { gapCount } from '../../utils/grading.js'
import { fileToDataUrl } from '../../utils/image.js'

export const QTYPES = {
  mcq: 'Multiple choice', multi: 'Multiple select (several correct)', tf: 'True / False', short: 'Short answer', essay: 'Essay / long answer (checked by you)',
  gaps: 'Fill in the gaps', dropdown: 'Choose in the sentence (dropdown)', bank: 'Fill gaps from a word bank', matching: 'Matching', order: 'Put in the right order',
}
let n = 0
export const newId = () => `q${Date.now().toString(36)}${n++}`
export const blankQuestion = (type) => ({
  id: newId(), type, text: '', instruction: '', points: 1, passage: '', audioUrl: '',
  ...(type === 'mcq' ? { options: ['', ''], correctIndex: 0 } : {}),
  ...(type === 'multi' ? { options: ['', '', ''], correctIndexes: [0] } : {}),
  ...(type === 'tf' ? { correct: 'true' } : {}),
  ...(type === 'short' ? { acceptedAnswers: [] } : {}),
  ...(type === 'gaps' ? { gapAnswers: [''] } : {}),
  ...(type === 'dropdown' ? { gaps: [{ options: [], optionsText: '', correct: '' }] } : {}),
  ...(type === 'bank' ? { bank: [], bankText: '', gapAnswers: [''] } : {}),
  ...(type === 'order' ? { items: ['', ''] } : {}),
  ...(type === 'matching' ? { pairs: [{ left: '', right: '' }, { left: '', right: '' }] } : {}),
})
const GAP_TYPES = ['gaps', 'dropdown', 'bank']

export function validateQuestion(q) {
  if (!q.text.trim() && q.type !== 'essay') return 'Enter the question text.'
  if (q.type === 'essay' && !q.text.trim() && !q.passage?.trim()) return 'Enter the task (what the student should write).'
  if (q.audioUrl && !/^https:\/\//i.test(q.audioUrl.trim())) return 'The audio link must start with https://'
  if (q.type === 'mcq' && q.options.some((o) => !o.trim())) return 'Fill in all answer options (or remove empty ones).'
  if (q.type === 'multi') {
    if (q.options.some((o) => !o.trim())) return 'Fill in all answer options (or remove empty ones).'
    if (!q.correctIndexes?.length) return 'Tick at least one correct answer.'
  }
  if (GAP_TYPES.includes(q.type)) {
    const c = gapCount(q.text)
    if (c === 0) return 'Add at least one gap, written as ___ (three underscores).'
    if (q.type === 'gaps' && (q.gapAnswers.length !== c || q.gapAnswers.some((a) => !a.trim()))) return 'Fill in the correct answer for every gap.'
    if (q.type === 'dropdown') {
      if (q.gaps.length !== c) return 'The number of gaps changed. Check the options below.'
      const bad = q.gaps.findIndex((g) => g.options.length < 2 || !g.options.includes(g.correct))
      if (bad >= 0) return `Gap ${bad + 1}: enter at least two options and choose the correct one.`
    }
    if (q.type === 'bank') {
      if (q.bank.length < 2) return 'Enter at least two words in the word bank.'
      const bad = q.gapAnswers.findIndex((a) => !q.bank.includes(a))
      if (q.gapAnswers.length !== c || bad >= 0) return 'Choose the correct word from the bank for every gap.'
    }
  }
  if (q.type === 'order' && (q.items.length < 2 || q.items.some((x) => !x.trim()))) return 'Enter at least two items, all filled in.'
  if (q.type === 'matching' && q.pairs.some((p) => !p.left.trim() || !p.right.trim())) return 'Fill in both sides of every pair.'
  return ''
}

const csv = (s) => s.split(',').map((x) => x.trim()).filter(Boolean)

// Компонент объявлен на верхнем уровне, поэтому поля не теряют фокус при вводе.
export default function QuestionEditor({ q, index, total, error, onChange, onRemove, onMove }) {
  const set = (patch) => onChange({ ...q, ...patch })
  const setText = (text) => {
    if (!GAP_TYPES.includes(q.type)) return set({ text })
    const c = gapCount(text)
    if (q.type === 'gaps') return set({ text, gapAnswers: Array.from({ length: c }, (_, i) => q.gapAnswers[i] || '') })
    if (q.type === 'bank') return set({ text, gapAnswers: Array.from({ length: c }, (_, i) => q.gapAnswers[i] || '') })
    return set({ text, gaps: Array.from({ length: c }, (_, i) => q.gaps[i] || { options: [], optionsText: '', correct: '' }) })
  }
  const setGap = (i, patch) => set({ gaps: q.gaps.map((g, j) => (j === i ? { ...g, ...patch } : g)) })
  const label = q.type === 'essay' ? 'Task (what should the student write about?)' : GAP_TYPES.includes(q.type) ? 'Sentence (write ___ where the gap is)' : 'Question'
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
        <div className="full"><Field label="Reading text shown above the question (optional)"><textarea className="input" style={{ height: 70 }} value={q.passage || ''} onChange={(e) => set({ passage: e.target.value })} /></Field></div>
        <div className="full"><Field label="Audio link for listening (https://…mp3, optional)"><input className="input" value={q.audioUrl || ''} onChange={(e) => set({ audioUrl: e.target.value })} placeholder="https://" /></Field></div>
      </div>
      <Field label={label}>
        <textarea className="input" value={q.text} onChange={(e) => setText(e.target.value)} placeholder={GAP_TYPES.includes(q.type) ? 'She ___ to school every day.' : ''} />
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
          {q.options.length < 8 && <Button type="button" className="sm" onClick={() => set({ options: [...q.options, ''] })}>+ Add option</Button>}
        </Field>
      )}
      {q.type === 'multi' && (
        <Field label="Options (tick ALL correct answers)">
          {q.options.map((o, i) => (
            <div key={i} className="row" style={{ marginBottom: 6 }}>
              <input type="checkbox" checked={q.correctIndexes.includes(i)} onChange={() => set({ correctIndexes: q.correctIndexes.includes(i) ? q.correctIndexes.filter((x) => x !== i) : [...q.correctIndexes, i].sort() })} aria-label={`Option ${i + 1} is correct`} />
              <input className="input" value={o} onChange={(e) => set({ options: q.options.map((x, j) => (j === i ? e.target.value : x)) })} />
              {q.options.length > 3 && <Button type="button" className="sm" variant="ghost" onClick={() => set({ options: q.options.filter((_, j) => j !== i), correctIndexes: q.correctIndexes.filter((x) => x !== i).map((x) => (x > i ? x - 1 : x)) })}>✕</Button>}
            </div>
          ))}
          {q.options.length < 8 && <Button type="button" className="sm" onClick={() => set({ options: [...q.options, ''] })}>+ Add option</Button>}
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
      {q.type === 'essay' && <p className="row-sub">The student writes a text. It goes to your review queue (Tests → Review queue), where you give the points.</p>}
      {q.type === 'gaps' && (
        <Field label="Correct answers for each gap (use / for alternatives)">
          {q.gapAnswers.length === 0 ? <span className="muted">Add ___ to the sentence first.</span> : q.gapAnswers.map((a, i) => (
            <input key={i} className="input" style={{ marginBottom: 6 }} placeholder={`Gap ${i + 1}`} value={a} onChange={(e) => set({ gapAnswers: q.gapAnswers.map((x, j) => (j === i ? e.target.value : x)) })} />
          ))}
        </Field>
      )}
      {q.type === 'dropdown' && (
        <Field label="For each gap: the choices (separated by commas) and the correct one">
          {q.gaps.length === 0 ? <span className="muted">Add ___ to the sentence first.</span> : q.gaps.map((g, i) => (
            <div key={i} className="row" style={{ marginBottom: 6, flexWrap: 'wrap' }}>
              <b>{i + 1}.</b>
              <input className="input" style={{ flex: 2, minWidth: 180 }} placeholder="go, goes, going" value={g.optionsText ?? g.options.join(', ')} onChange={(e) => { const options = csv(e.target.value); setGap(i, { optionsText: e.target.value, options, correct: options.includes(g.correct) ? g.correct : '' }) }} />
              <select className="input" style={{ flex: 1, minWidth: 120 }} value={g.correct} onChange={(e) => setGap(i, { correct: e.target.value })}><option value="">Correct…</option>{g.options.map((o) => <option key={o}>{o}</option>)}</select>
            </div>))}
        </Field>
      )}
      {q.type === 'bank' && (<>
        <Field label="Word bank (separated by commas; students choose from these words)">
          <input className="input" value={q.bankText ?? q.bank.join(', ')} placeholder="went, saw, ate, took" onChange={(e) => { const bank = csv(e.target.value); set({ bankText: e.target.value, bank, gapAnswers: q.gapAnswers.map((a) => (bank.includes(a) ? a : '')) }) }} />
        </Field>
        <Field label="Correct word for each gap">
          {q.gapAnswers.length === 0 ? <span className="muted">Add ___ to the sentence first.</span> : q.gapAnswers.map((a, i) => (
            <select key={i} className="input" style={{ marginBottom: 6 }} value={a} onChange={(e) => set({ gapAnswers: q.gapAnswers.map((x, j) => (j === i ? e.target.value : x)) })} aria-label={`Gap ${i + 1}`}><option value="">Gap {i + 1}…</option>{q.bank.map((o) => <option key={o}>{o}</option>)}</select>))}
        </Field>
      </>)}
      {q.type === 'order' && (
        <Field label="Items in the CORRECT order (students will see them shuffled)">
          {q.items.map((it, i) => (
            <div key={i} className="row" style={{ marginBottom: 6 }}>
              <b>{i + 1}.</b>
              <input className="input" value={it} onChange={(e) => set({ items: q.items.map((x, j) => (j === i ? e.target.value : x)) })} />
              {q.items.length > 2 && <Button type="button" className="sm" variant="ghost" onClick={() => set({ items: q.items.filter((_, j) => j !== i) })}>✕</Button>}
            </div>))}
          {q.items.length < 12 && <Button type="button" className="sm" onClick={() => set({ items: [...q.items, ''] })}>+ Add item</Button>}
          <p className="row-sub" style={{ marginTop: 6 }}>Example: words of a sentence (I / like / apples) or sentences of a story.</p>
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
