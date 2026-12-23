import { Modal } from '../../components/Modal.jsx'
import { Field, Button } from '../../components/ui.jsx'
import { useForm } from '../Students/Forms.jsx'
import { LEVELS } from '../../utils/format.js'
import { fileToDataUrl } from '../../utils/image.js'

export const CATEGORIES = ['Grammar', 'Vocabulary', 'Speaking', 'Reading', 'Listening', 'Revision', 'Warm-up', 'Classroom Activities']
const MAX_HTML = 900000 // Firestore хранит документ до 1 МБ

export default function GameForm({ game, onSave, onClose }) {
  const f = useForm(
    { name: '', description: '', category: 'Grammar', level: 'A1', ageRange: '', textbook: '', topic: '', duration: 10, instructions: '', sourceType: 'html', url: '', html: '', previewImage: '', ...game },
    (v) => {
      const e = {}
      if (!v.name.trim()) e.name = 'Enter a game name.'
      if (v.sourceType === 'html') {
        if (!v.html.trim()) e.html = 'Upload an HTML file or paste the game code.'
        else if (new Blob([v.html]).size > MAX_HTML) e.html = 'The game file is too large (limit about 900 KB). Use a smaller file or the “Link” option.'
      } else if (!/^https:\/\//i.test(v.url.trim())) e.url = 'Enter a link that starts with https://'
      return e
    },
    (v) => onSave({ ...v, name: v.name.trim(), url: v.url.trim(), duration: Number(v.duration) || 0, html: v.sourceType === 'html' ? v.html : '' }), onClose)
  const readFile = async (file) => {
    const text = await file.text()
    f.setV((p) => ({ ...p, html: text, name: p.name || file.name.replace(/\.html?$/i, '') }))
  }
  return (
    <Modal title={game ? 'Edit game' : 'Add game'} onClose={onClose} wide>
      <form onSubmit={f.submit} noValidate>
        {f.err && <div className="alert error">{f.err}</div>}
        <div className="form-grid">
          <div className="full"><Field label="Game name *" error={f.errors.name}><input className={`input ${f.errors.name ? 'invalid' : ''}`} value={f.v.name} onChange={f.set('name')} /></Field></div>
          <div className="full"><Field label="Description"><textarea className="input" style={{ height: 64 }} value={f.v.description} onChange={f.set('description')} /></Field></div>
          <Field label="Category"><select className="input" value={f.v.category} onChange={f.set('category')}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
          <Field label="English level"><select className="input" value={f.v.level} onChange={f.set('level')}>{LEVELS.map((l) => <option key={l}>{l}</option>)}</select></Field>
          <Field label="Age range"><input className="input" value={f.v.ageRange} onChange={f.set('ageRange')} placeholder="8–10" /></Field>
          <Field label="Duration, minutes"><input className="input" type="number" min="0" value={f.v.duration} onChange={f.set('duration')} /></Field>
          <Field label="Textbook"><input className="input" value={f.v.textbook} onChange={f.set('textbook')} /></Field>
          <Field label="Topic"><input className="input" value={f.v.topic} onChange={f.set('topic')} /></Field>
          <div className="full"><Field label="Instructions for the teacher"><textarea className="input" style={{ height: 72 }} value={f.v.instructions} onChange={f.set('instructions')} /></Field></div>
          <div className="full"><Field label="Game source">
            <div className="chips">
              {[['html', 'HTML file / code (runs inside the platform)'], ['url', 'Link to a website']].map(([k, l]) => (
                <label key={k} className={`chip ${f.v.sourceType === k ? 'on' : ''}`}><input type="radio" name="src" checked={f.v.sourceType === k} onChange={() => f.setV((p) => ({ ...p, sourceType: k }))} /> {l}</label>))}
            </div>
          </Field></div>
          {f.v.sourceType === 'html' ? (
            <div className="full"><Field label="HTML game" error={f.errors.html}>
              <input className="input" style={{ paddingTop: 10, marginBottom: 8 }} type="file" accept=".html,.htm,text/html" onChange={(e) => e.target.files[0] && readFile(e.target.files[0])} />
              <textarea className={`input ${f.errors.html ? 'invalid' : ''}`} style={{ height: 150, fontFamily: 'monospace', fontSize: 12 }} value={f.v.html} onChange={f.set('html')} placeholder="…or paste the full HTML code here. You can edit words and questions directly in this code." />
            </Field></div>
          ) : (
            <div className="full"><Field label="Link (https://…)" error={f.errors.url}>
              <input className={`input ${f.errors.url ? 'invalid' : ''}`} value={f.v.url} onChange={f.set('url')} placeholder="https://" />
              <span className="row-sub">Some websites do not allow embedding. If the game stays blank, use “Open in new tab”.</span>
            </Field></div>
          )}
          <div className="full"><Field label="Preview picture (optional)">
            {f.v.previewImage ? <div className="row"><img src={f.v.previewImage} alt="" style={{ height: 70, borderRadius: 8 }} /><Button type="button" className="sm" variant="ghost" onClick={() => f.setV((p) => ({ ...p, previewImage: '' }))}>Remove</Button></div>
              : <input className="input" style={{ paddingTop: 10 }} type="file" accept="image/*" onChange={async (e) => { const file = e.target.files[0]; if (file) fileToDataUrl(file, 360, 0.7).then((u) => f.setV((p) => ({ ...p, previewImage: u }))) }} />}
          </Field></div>
        </div>
        <div className="row" style={{ justifyContent: 'flex-end' }}><Button type="button" variant="ghost" onClick={onClose}>Cancel</Button><Button variant="primary" disabled={f.busy}>{f.busy ? 'Saving…' : 'Save game'}</Button></div>
      </form>
    </Modal>
  )
}
