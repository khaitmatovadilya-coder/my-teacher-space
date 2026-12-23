import { useState } from 'react'
import { Modal } from '../../components/Modal.jsx'
import { Field, Button, ProgressBar } from '../../components/ui.jsx'
import { CATEGORIES, validateFile, fmtSize, parseTags } from '../../utils/resources.js'
import { explainError } from '../../services/auth/authService.js'

export function LinkPicker({ label, options, value, onChange }) {
  const [pick, setPick] = useState('')
  const name = (id) => options.find((o) => o.id === id)?.label || '(removed)'
  return (
    <Field label={label}>
      <div className="chips" style={{ marginBottom: 6 }}>{value.map((id) => <span key={id} className="chip on">{name(id)} <button type="button" className="link" onClick={() => onChange(value.filter((x) => x !== id))} aria-label="Remove">✕</button></span>)}</div>
      <select className="input" value={pick} onChange={(e) => { if (e.target.value) onChange([...value, e.target.value]); setPick('') }}>
        <option value="">Add…</option>{options.filter((o) => !value.includes(o.id)).map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}</select>
    </Field>
  )
}

const empty = { name: '', category: 'Worksheets', folderId: '', tags: '', description: '', url: '', links: { lessonIds: [], testIds: [], groupIds: [] } }

// mode: 'upload' | 'link' | 'edit'
export default function ResourceForm({ mode, resource, folders, lessons, tests, groups, onSave, onClose }) {
  const [v, setV] = useState(resource ? { ...empty, ...resource, tags: (resource.tags || []).join(', '), links: { ...empty.links, ...(resource.links || {}) } } : empty)
  const [files, setFiles] = useState([])
  const [progress, setProgress] = useState({})
  const [errors, setErrors] = useState({})
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [touched, setTouched] = useState(false)
  const isLink = mode === 'link' || (mode === 'edit' && resource?.kind === 'link')
  const set = (k) => (e) => { if (k === 'name') setTouched(true); setV((p) => ({ ...p, [k]: e.target.value })) }
  const setLinks = (k) => (ids) => setV((p) => ({ ...p, links: { ...p.links, [k]: ids } }))

  const pickFiles = (list) => {
    const arr = [...list]
    const bad = arr.map(validateFile).filter(Boolean)
    setErrors((p) => ({ ...p, files: bad.join(' ') }))
    const ok = arr.filter((f) => !validateFile(f))
    setFiles(ok)
    if (!touched) setV((p) => ({ ...p, name: ok.length === 1 ? ok[0].name.replace(/\.[^.]+$/, '') : '' }))
  }
  const submit = async (e) => {
    e.preventDefault()
    const found = {}
    if (mode === 'upload' && files.length === 0) found.files = errors.files || 'Choose at least one file.'
    if ((mode !== 'upload') && !v.name.trim()) found.name = 'Enter a name.'
    if (mode === 'upload' && files.length === 1 && !v.name.trim()) found.name = 'Enter a name.'
    if (isLink && !/^https?:\/\//i.test(v.url.trim())) found.url = 'Enter a link that starts with https://'
    setErrors(found)
    if (Object.keys(found).length) return
    setBusy(true); setErr('')
    try {
      const base = { category: v.category, folderId: v.folderId, tags: parseTags(v.tags), description: v.description.trim(), links: v.links }
      if (mode === 'upload') {
        for (const file of files) await onSave({ ...base, file, name: files.length === 1 ? v.name.trim() : file.name.replace(/\.[^.]+$/, ''), onProgress: (p) => setProgress((x) => ({ ...x, [file.name]: p })) })
      } else await onSave({ ...base, name: v.name.trim(), ...(isLink ? { url: v.url.trim() } : {}) })
      onClose()
    } catch (ex) { setErr(explainError(ex)); setBusy(false) }
  }
  const title = { upload: 'Upload files', link: 'Add a link', edit: 'Edit information' }[mode]
  return (
    <Modal title={title} onClose={onClose} wide>
      <form onSubmit={submit} noValidate>
        {err && <div className="alert error">{err}</div>}
        <div className="form-grid">
          {mode === 'upload' && <div className="full"><Field label="Files (PDF, DOCX, PPTX, XLSX, JPG, PNG, HTML, up to 25 MB each)" error={errors.files}>
            <input className="input" style={{ paddingTop: 10 }} type="file" multiple accept=".pdf,.docx,.pptx,.xlsx,.jpg,.jpeg,.png,.html,.htm" onChange={(e) => pickFiles(e.target.files)} />
            {files.map((f) => <div key={f.name} className="row-sub" style={{ marginTop: 4 }}>{f.name} · {fmtSize(f.size)}{progress[f.name] !== undefined && <ProgressBar value={progress[f.name] * 100} color="var(--sage-d)" />}</div>)}
          </Field></div>}
          {(mode !== 'upload' || files.length <= 1) && <div className="full"><Field label="Name *" error={errors.name}><input className={`input ${errors.name ? 'invalid' : ''}`} value={v.name} onChange={set('name')} /></Field></div>}
          {isLink && <div className="full"><Field label="Link (https://…)" error={errors.url}><input className={`input ${errors.url ? 'invalid' : ''}`} value={v.url} onChange={set('url')} placeholder="https://drive.google.com/…" /></Field></div>}
          <Field label="Category"><select className="input" value={v.category} onChange={set('category')}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
          <Field label="Folder"><select className="input" value={v.folderId} onChange={set('folderId')}><option value="">No folder</option>{folders.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select></Field>
          <div className="full"><Field label="Tags (separated by commas)"><input className="input" value={v.tags} onChange={set('tags')} placeholder="unit 5, past simple" /></Field></div>
          <div className="full"><Field label="Description"><textarea className="input" style={{ height: 64 }} value={v.description} onChange={set('description')} /></Field></div>
          <LinkPicker label="Linked groups" options={groups.map((g) => ({ id: g.id, label: g.name }))} value={v.links.groupIds} onChange={setLinks('groupIds')} />
          <LinkPicker label="Linked tests" options={tests.map((t) => ({ id: t.id, label: t.title }))} value={v.links.testIds} onChange={setLinks('testIds')} />
          <div className="full"><LinkPicker label="Linked lessons" options={lessons.map((l) => ({ id: l.id, label: `${l.date} · ${l.topic}` }))} value={v.links.lessonIds} onChange={setLinks('lessonIds')} /></div>
        </div>
        <div className="row" style={{ justifyContent: 'flex-end' }}><Button type="button" variant="ghost" onClick={onClose}>Cancel</Button><Button variant="primary" disabled={busy}>{busy ? 'Saving…' : mode === 'upload' ? 'Upload' : 'Save'}</Button></div>
      </form>
    </Modal>
  )
}
