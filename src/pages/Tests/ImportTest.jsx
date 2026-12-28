import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Card, Badge, Button, Field, Empty } from '../../components/ui.jsx'
import { extractPages } from '../../utils/pdfText.js'
import { parseTestPages, parseKeyLines, keyPagesToLines, buildDraft, uid } from '../../utils/testParser.js'
import { QTYPES } from './QuestionEditor.jsx'

export default function ImportTest() {
  const navigate = useNavigate()
  const [testFile, setTestFile] = useState(null)
  const [keyFile, setKeyFile] = useState(null)
  const [keyText, setKeyText] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [draft, setDraft] = useState(null)

  const read = async () => {
    setErr(''); setDraft(null)
    if (!testFile) return setErr('Choose the test PDF first.')
    setBusy(true)
    try {
      const parsed = parseTestPages(await extractPages(testFile))
      if (parsed.questions.length === 0) throw new Error('No numbered questions were found. You can still create the test by hand.')
      let lines = []
      if (keyFile) lines = keyPagesToLines(await extractPages(keyFile))
      else if (keyText.trim()) lines = keyText.split('\n')
      const keyMap = parseKeyLines(lines)
      if (lines.length && Object.keys(keyMap).length === 0) setErr('The answer key was read but no answers were recognised. Check its format (lines like “1 back”).')
      setDraft(buildDraft(parsed, keyMap))
    } catch (e) { setErr(e.message || String(e)) }
    setBusy(false)
  }
  const readPack = async (file) => {
    setErr(''); setDraft(null)
    try {
      const data = JSON.parse(await file.text())
      if (data.format !== 'mts-test-v1' || !Array.isArray(data.test?.questions) || data.test.questions.length === 0) throw new Error('This is not a My Teacher Space test file.')
      setDraft({ ...data.test, questions: data.test.questions.map((q) => ({ ...q, id: q.id || uid() })) })
    } catch (e) { setErr(e.message || String(e)) }
  }
  const warns = draft ? draft.questions.filter((q) => q.warn) : []
  const answerOf = (q) => ({ gaps: () => q.gapAnswers.join(' | '), matching: () => q.pairs.map((p) => `${p.left} → ${p.right}`).join('; '), mcq: () => q.options[q.correctIndex], multi: () => q.correctIndexes.map((i) => q.options[i]).join(' | '), order: () => q.items.join(' → '), dropdown: () => q.gaps.map((g) => g.correct).join(' | '), bank: () => q.gapAnswers.join(' | '), essay: () => '(checked by teacher)', tf: () => (q.correct === 'true' ? 'True' : 'False') }[q.type]?.() || (q.acceptedAnswers || []).join(' / ') || '—')

  return (
    <>
      <div className="page-head"><div><h1 className="page-title">Import test from PDF</h1><p className="page-sub">Upload the test and (optionally) its answer key. You will review everything before saving.</p></div>
        <Button variant="ghost" onClick={() => navigate('/tests')}>Cancel</Button></div>
      <div className="stack">
        <Card title="Ready-made test file">
          <p className="muted" style={{ marginBottom: 12 }}>If you were given a test file (<b>.json</b>) prepared for this site, choose it here. It keeps the layout, pictures and points exactly as in the original.</p>
          <input className="input" style={{ paddingTop: 10 }} type="file" accept=".json,application/json" onChange={(e) => e.target.files[0] && readPack(e.target.files[0])} />
        </Card>
        <Card title="Or read a PDF">
          {err && <div className="alert error">{err}</div>}
          <div className="form-grid">
            <Field label="Test PDF *"><input className="input" style={{ paddingTop: 10 }} type="file" accept="application/pdf" onChange={(e) => setTestFile(e.target.files[0] || null)} /></Field>
            <Field label="Answer key PDF (optional)"><input className="input" style={{ paddingTop: 10 }} type="file" accept="application/pdf" onChange={(e) => setKeyFile(e.target.files[0] || null)} /></Field>
            <div className="full"><Field label="…or paste the answer key as text (exercise number on its own line, then lines like “1 back”)"><textarea className="input" style={{ height: 110 }} value={keyText} onChange={(e) => setKeyText(e.target.value)} disabled={Boolean(keyFile)} /></Field></div>
          </div>
          <Button variant="primary" onClick={read} disabled={busy}>{busy ? 'Reading…' : 'Read files'}</Button>
        </Card>
        {draft && (
          <Card title={`2. Review: ${draft.questions.length} questions found`}>
            <div style={{ marginBottom: 14 }}><Button variant="primary" onClick={() => navigate('/tests/new', { state: { draft: { ...draft, title: draft.title || testFile?.name.replace(/\.pdf$/i, '') || '' } } })}>Open in editor</Button></div>
            <div className="row" style={{ flexWrap: 'wrap', marginBottom: 12 }}>
              {Object.entries(QTYPES).map(([k, l]) => { const n = draft.questions.filter((q) => q.type === k).length; return n ? <Badge key={k} tone="lav">{n} × {l}</Badge> : null })}
              <Badge tone={warns.length ? 'blush' : 'sage'}>{warns.length ? `${warns.length} need attention` : 'All answers matched'}</Badge>
            </div>
            <p className="muted" style={{ marginBottom: 12 }}>Short answers without an answer key will be checked by hand. “Open in editor” lets you fix anything before saving.</p>
            {draft.questions.length === 0 ? <Empty>Nothing found.</Empty> : (
              <div className="table-wrap" style={{ maxHeight: 380, overflowY: 'auto' }}><table className="table">
                <thead><tr><th>#</th><th>Type</th><th>Question</th><th>Answer(s)</th></tr></thead>
                <tbody>{draft.questions.map((q, i) => <tr key={q.id}><td>{i + 1}</td><td>{QTYPES[q.type]}</td><td>{q.text}</td><td>{q.warn ? <Badge tone="blush">{q.warn}</Badge> : answerOf(q)}</td></tr>)}</tbody>
              </table></div>)}
          </Card>)}
      </div>
    </>
  )
}
