import { useMemo, useState } from 'react'
import Icon from '../../components/Icon.jsx'
import { Card, Badge, Empty, Button, Field } from '../../components/ui.jsx'
import { Modal, ConfirmDialog } from '../../components/Modal.jsx'
import ResourceForm from './ResourceForms.jsx'
import Preview from './Preview.jsx'
import { useCollection } from '../../hooks/useCollection.js'
import { useAuth } from '../../contexts/AuthContext.jsx'
import { CATEGORIES, FILE_TYPES, metaOf, fmtSize } from '../../utils/resources.js'
import { uploadResource, createLinkResource, updateResource, setResourceFavorite, deleteResource, openResource, createFolder, renameFolder, deleteFolder } from '../../services/resources/resourceService.js'
import { explainError } from '../../services/auth/authService.js'

const TONES = ['sage', 'lav', 'cream', 'blush']
const TYPE_FILTERS = [['pdf', 'PDF'], ['docx', 'Word'], ['pptx', 'PowerPoint'], ['xlsx', 'Excel'], ['image', 'Images'], ['html', 'HTML'], ['link', 'Links']]

function FolderDialog({ folder, onSave, onClose }) {
  const [name, setName] = useState(folder?.name || '')
  const [err, setErr] = useState('')
  const save = async () => {
    if (!name.trim()) return setErr('Enter a folder name.')
    try { await onSave(name.trim()); onClose() } catch (e) { setErr(explainError(e)) }
  }
  return (
    <Modal title={folder ? 'Rename folder' : 'New folder'} onClose={onClose}>
      {err && <div className="alert error">{err}</div>}
      <Field label="Folder name"><input className="input" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && save()} autoFocus /></Field>
      <div className="row" style={{ justifyContent: 'flex-end' }}><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>Save</Button></div>
    </Modal>
  )
}

export default function Library() {
  const { profile, user } = useAuth()
  const resources = useCollection('resources')
  const folders = useCollection('folders')
  const groups = useCollection('groups')
  const lessons = useCollection('lessons')
  const tests = useCollection('tests')
  const [folderF, setFolderF] = useState('all')
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [type, setType] = useState('')
  const [favOnly, setFavOnly] = useState(false)
  const [form, setForm] = useState(null)       // { mode, resource? }
  const [preview, setPreview] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [folderDlg, setFolderDlg] = useState(null) // { folder? }
  const [delFolder, setDelFolder] = useState(null)
  const [msg, setMsg] = useState(null)
  const notify = (text, type = 'success') => { setMsg({ text, type }); setTimeout(() => setMsg(null), 5000) }
  const run = async (fn, ok) => { try { await fn(); if (ok) notify(ok) } catch (e) { notify(explainError(e), 'error') } }
  const error = [resources, folders, groups, lessons, tests].find((x) => x.error)?.error
  const loading = [resources, folders, groups, lessons, tests].some((x) => x.loading)
  const folderName = (id) => folders.data.find((f) => f.id === id)?.name

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase()
    const typeOf = (r) => (r.kind === 'link' ? 'link' : ['jpg', 'png'].includes(r.fileType) ? 'image' : r.fileType)
    return resources.data
      .filter((r) => (folderF === 'all' || (folderF === 'none' ? !r.folderId : r.folderId === folderF)) && (!cat || r.category === cat) && (!type || typeOf(r) === type) && (!favOnly || r.favorite)
        && (!t || `${r.name} ${r.description} ${(r.tags || []).join(' ')}`.toLowerCase().includes(t)))
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [resources.data, folderF, q, cat, type, favOnly])

  const saveForm = async (d) => {
    if (form.mode === 'upload') { await uploadResource({ schoolId: profile.schoolId, uid: user.uid, ...d }); notify('Uploaded.') }
    else if (form.mode === 'link') { await createLinkResource({ schoolId: profile.schoolId, uid: user.uid, ...d }); notify('Link added.') }
    else { await updateResource(form.resource.id, d); notify('Saved.') }
  }
  const removeFolder = async () => { await run(async () => { await deleteFolder(profile.schoolId, delFolder.id); if (folderF === delFolder.id) setFolderF('all') }, 'Folder deleted. Its files are now without a folder.'); setDelFolder(null) }
  const current = folders.data.find((f) => f.id === folderF)

  return (
    <>
      <div className="page-head"><div><h1 className="page-title">Resource Library</h1><p className="page-sub">Worksheets, presentations, tests and links, organised and searchable.</p></div>
        <div className="actions"><Button variant="ghost" onClick={() => setForm({ mode: 'link' })}>Add link</Button><Button variant="primary" icon="plus" onClick={() => setForm({ mode: 'upload' })}>Upload files</Button></div></div>
      {msg && <div className={`alert ${msg.type}`} role="alert">{msg.text}</div>}
      {error && <div className="alert error">{error}</div>}
      <div className="chips" style={{ marginBottom: 12 }}>
        {[['all', 'All'], ['none', 'No folder'], ...folders.data.sort((a, b) => a.name.localeCompare(b.name)).map((f) => [f.id, `📁 ${f.name}`])].map(([k, l]) => (
          <span key={k} role="button" tabIndex={0} className={`chip ${folderF === k ? 'on' : ''}`} onClick={() => setFolderF(k)} onKeyDown={(e) => e.key === 'Enter' && setFolderF(k)}>{l}</span>))}
        <Button className="sm" variant="ghost" onClick={() => setFolderDlg({})}>+ New folder</Button>
        {current && <><Button className="sm" variant="ghost" onClick={() => setFolderDlg({ folder: current })}>Rename</Button><Button className="sm" variant="ghost" onClick={() => setDelFolder(current)}>Delete folder</Button></>}
      </div>
      <div className="toolbar">
        <label className="search"><Icon name="search" size={18} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, tags, description" aria-label="Search library" /></label>
        <select className="select" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Category"><option value="">All categories</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
        <select className="select" value={type} onChange={(e) => setType(e.target.value)} aria-label="File type"><option value="">All types</option>{TYPE_FILTERS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        <label className={`chip ${favOnly ? 'on' : ''}`}><input type="checkbox" checked={favOnly} onChange={(e) => setFavOnly(e.target.checked)} /> ★ Favorites</label>
      </div>
      {loading && !error ? <p className="muted">Loading…</p> : rows.length === 0 ? (
        <Card><Empty>{resources.data.length === 0 ? 'Your library is empty. Upload a file or add a link to a document (for example on Google Drive).' : 'Nothing matches these filters.'}</Empty></Card>
      ) : (
        <div className="group-grid">{rows.map((r, i) => {
          const m = metaOf(r)
          return (
            <Card key={r.id} className="group-card">
              <div className="row">
                <div className={`res-icon bg-${TONES[i % 4]}`}>{m.icon}</div>
                <div className="grow" style={{ minWidth: 0 }}><div className="row-title" style={{ overflowWrap: 'anywhere' }}>{r.name}</div><div className="row-sub">{m.label}{r.size ? ` · ${fmtSize(r.size)}` : ''}{r.folderId && folderName(r.folderId) ? ` · 📁 ${folderName(r.folderId)}` : ''}</div></div>
                <button className="icon-btn" style={{ width: 38, height: 38 }} aria-label={r.favorite ? 'Remove from favorites' : 'Add to favorites'} onClick={() => run(() => setResourceFavorite(r.id, !r.favorite))}>{r.favorite ? '★' : '☆'}</button>
              </div>
              {r.description && <div className="row-sub">{r.description}</div>}
              <div className="row" style={{ flexWrap: 'wrap' }}><Badge tone="lav">{r.category}</Badge>{(r.tags || []).slice(0, 3).map((t) => <Badge key={t} tone="blush">#{t}</Badge>)}</div>
              <div className="actions"><Button className="sm" variant="primary" onClick={() => setPreview(r)}>Preview</Button>
                <Button className="sm" variant="ghost" onClick={() => run(() => openResource(r))}>{r.kind === 'link' ? 'Open' : 'Download'}</Button>
                <Button className="sm" variant="ghost" onClick={() => setForm({ mode: 'edit', resource: r })}>Edit</Button>
                <Button className="sm" variant="ghost" onClick={() => setDeleting(r)}>Delete</Button></div>
            </Card>)
        })}</div>
      )}
      {form && <ResourceForm mode={form.mode} resource={form.resource} folders={folders.data} lessons={[...lessons.data].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 60)} tests={tests.data} groups={groups.data} onSave={saveForm} onClose={() => setForm(null)} />}
      {preview && <Preview resource={preview} groups={groups.data} tests={tests.data} lessons={lessons.data} onClose={() => setPreview(null)} />}
      {folderDlg && <FolderDialog folder={folderDlg.folder} onSave={(name) => (folderDlg.folder ? renameFolder(folderDlg.folder.id, name) : createFolder(profile.schoolId, name))} onClose={() => setFolderDlg(null)} />}
      {deleting && <ConfirmDialog title="Delete material" text={`Delete “${deleting.name}”${deleting.kind === 'file' ? ' and its file' : ''}? This cannot be undone.`} onConfirm={() => { run(() => deleteResource(deleting), 'Deleted.'); setDeleting(null) }} onClose={() => setDeleting(null)} />}
      {delFolder && <ConfirmDialog title="Delete folder" confirmLabel="Delete folder" text={`Delete the folder “${delFolder.name}”? Its materials are kept and moved out of the folder.`} onConfirm={removeFolder} onClose={() => setDelFolder(null)} />}
    </>
  )
}
