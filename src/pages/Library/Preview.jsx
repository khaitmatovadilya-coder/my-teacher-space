import { useEffect, useState } from 'react'
import { Modal } from '../../components/Modal.jsx'
import { Badge, Button } from '../../components/ui.jsx'
import { getFileUrl, openResource } from '../../services/resources/resourceService.js'
import { fmtSize, metaOf } from '../../utils/resources.js'
import { explainError } from '../../services/auth/authService.js'

export default function Preview({ resource: r, groups, tests, lessons, onClose }) {
  const [url, setUrl] = useState('')
  const [err, setErr] = useState('')
  const m = metaOf(r)
  useEffect(() => {
    if (r.kind !== 'file') return undefined
    let live = true
    getFileUrl(r).then((u) => live && setUrl(u)).catch((e) => live && setErr(explainError(e)))
    return () => { live = false }
  }, [r.id]) // eslint-disable-line
  const open = () => openResource(r).catch((e) => setErr(explainError(e)))
  const names = (ids, list, f) => (ids || []).map((id) => list.find((x) => x.id === id)).filter(Boolean).map(f)
  const linked = [...names(r.links?.groupIds, groups, (g) => `Group: ${g.name}`), ...names(r.links?.testIds, tests, (t) => `Test: ${t.title}`), ...names(r.links?.lessonIds, lessons, (l) => `Lesson: ${l.date} ${l.topic}`)]
  return (
    <Modal title={`${m.icon} ${r.name}`} onClose={onClose} wide>
      <div className="row" style={{ flexWrap: 'wrap', marginBottom: 10 }}><Badge tone="lav">{r.category}</Badge><Badge tone="sage">{m.label}</Badge>{r.size && <Badge tone="cream">{fmtSize(r.size)}</Badge>}{(r.tags || []).map((t) => <Badge key={t} tone="blush">#{t}</Badge>)}</div>
      {r.description && <p className="muted" style={{ marginBottom: 10 }}>{r.description}</p>}
      {linked.length > 0 && <div className="row-sub" style={{ marginBottom: 10 }}>{linked.join(' · ')}</div>}
      {err && <div className="alert error">{err}</div>}
      {r.kind === 'link' && <p className="muted">{r.url}</p>}
      {r.kind === 'file' && url && ['jpg', 'png'].includes(r.fileType) && <img src={url} alt={r.name} style={{ maxWidth: '100%', maxHeight: '60vh', borderRadius: 12, display: 'block', marginBottom: 12 }} />}
      {r.kind === 'file' && url && r.fileType === 'pdf' && <iframe title={r.name} src={url} style={{ width: '100%', height: '60vh', border: '1px solid var(--line)', borderRadius: 12, marginBottom: 12 }} />}
      {r.kind === 'file' && url && r.fileType === 'html' && <iframe title={r.name} src={url} sandbox="allow-scripts" style={{ width: '100%', height: '60vh', border: '1px solid var(--line)', borderRadius: 12, marginBottom: 12 }} />}
      {r.kind === 'file' && ['docx', 'pptx', 'xlsx'].includes(r.fileType) && <p className="muted" style={{ marginBottom: 12 }}>This file type cannot be previewed here. Download it, or open it in the Microsoft Office viewer (the file link is sent to Microsoft).</p>}
      <div className="actions">
        <Button variant="primary" onClick={open}>{r.kind === 'link' ? 'Open link' : 'Open / Download'}</Button>
        {url && ['docx', 'pptx', 'xlsx'].includes(r.fileType) && <a className="btn ghost" href={`https://view.officeapps.live.com/op/view.aspx?src=${encodeURIComponent(url)}`} target="_blank" rel="noreferrer">Open in Office viewer</a>}
      </div>
    </Modal>
  )
}
