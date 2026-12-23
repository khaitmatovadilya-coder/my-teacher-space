import { useMemo, useState } from 'react'
import Icon from '../../components/Icon.jsx'
import { Card, Badge, Empty, Button } from '../../components/ui.jsx'
import { ConfirmDialog } from '../../components/Modal.jsx'
import GameForm, { CATEGORIES } from './GameForm.jsx'
import PlayOverlay from './PlayOverlay.jsx'
import { SAMPLE_GAMES } from './samples/index.js'
import { useCollection } from '../../hooks/useCollection.js'
import { useAuth } from '../../contexts/AuthContext.jsx'
import { LEVELS } from '../../utils/format.js'
import { createGame, updateGame, deleteGame, duplicateGame, setFavorite } from '../../services/games/gameService.js'
import { explainError } from '../../services/auth/authService.js'

const TONES = ['sage', 'lav', 'cream', 'blush']

export default function Games() {
  const { profile } = useAuth()
  const games = useCollection('games')
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [level, setLevel] = useState('')
  const [favOnly, setFavOnly] = useState(false)
  const [editing, setEditing] = useState(null)
  const [playing, setPlaying] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [msg, setMsg] = useState(null)
  const [busy, setBusy] = useState(false)
  const notify = (text, type = 'success') => { setMsg({ text, type }); setTimeout(() => setMsg(null), 4000) }
  const run = async (fn, ok) => { try { await fn(); if (ok) notify(ok) } catch (e) { notify(explainError(e), 'error') } }

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase()
    return games.data
      .filter((g) => (!cat || g.category === cat) && (!level || g.level === level) && (!favOnly || g.favorite)
        && (!t || `${g.name} ${g.description} ${g.topic} ${g.textbook}`.toLowerCase().includes(t)))
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [games.data, q, cat, level, favOnly])

  const save = async (data) => {
    if (editing?.id) { await updateGame(editing.id, data); notify('Game updated.') }
    else { await createGame(profile.schoolId, data); notify('Game added.') }
  }
  const addSamples = async () => {
    setBusy(true)
    await run(async () => { for (const g of SAMPLE_GAMES) await createGame(profile.schoolId, g) }, 'Sample games added.')
    setBusy(false)
  }

  return (
    <>
      <div className="page-head"><div><h1 className="page-title">Games & Activities</h1><p className="page-sub">Your library of interactive games. Press Play to show a game on the board.</p></div>
        <Button variant="primary" icon="plus" onClick={() => setEditing({})}>Add game</Button></div>
      {msg && <div className={`alert ${msg.type}`} role="alert">{msg.text}</div>}
      {games.error && <div className="alert error">{games.error}</div>}
      <div className="toolbar">
        <label className="search"><Icon name="search" size={18} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search games" aria-label="Search games" /></label>
        <select className="select" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Category"><option value="">All categories</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
        <select className="select" value={level} onChange={(e) => setLevel(e.target.value)} aria-label="Level"><option value="">All levels</option>{LEVELS.map((l) => <option key={l}>{l}</option>)}</select>
        <label className={`chip ${favOnly ? 'on' : ''}`}><input type="checkbox" checked={favOnly} onChange={(e) => setFavOnly(e.target.checked)} /> ★ Favorites</label>
      </div>
      {games.loading ? <p className="muted">Loading…</p> : rows.length === 0 ? (
        <Card><Empty>
          {games.data.length === 0 ? (<>No games yet. Add your own HTML game, or start with three ready-made ones.<br /><br />
            <Button variant="primary" onClick={addSamples} disabled={busy}>{busy ? 'Adding…' : 'Add sample games'}</Button></>) : 'No games match these filters.'}
        </Empty></Card>
      ) : (
        <div className="group-grid">{rows.map((g, i) => (
          <Card key={g.id} className="group-card">
            {g.previewImage ? <img className="game-prev" src={g.previewImage} alt="" /> : <div className={`game-prev bg-${TONES[i % 4]}`}>{g.category.slice(0, 1)}</div>}
            <div className="row"><div className="grow"><div className="row-title" style={{ fontSize: 17 }}>{g.name}</div><div className="row-sub">{g.topic || g.textbook || '—'}</div></div>
              <button className="icon-btn" style={{ width: 38, height: 38 }} aria-label={g.favorite ? 'Remove from favorites' : 'Add to favorites'} onClick={() => run(() => setFavorite(g.id, !g.favorite))}>{g.favorite ? '★' : '☆'}</button></div>
            {g.description && <div className="row-sub">{g.description}</div>}
            <div className="row" style={{ flexWrap: 'wrap' }}><Badge tone="lav">{g.category}</Badge><Badge tone="sage">{g.level}</Badge>{g.duration > 0 && <Badge tone="cream">{g.duration} min</Badge>}{g.sourceType === 'url' && <Badge tone="blush">link</Badge>}</div>
            <div className="actions"><Button className="sm" variant="primary" onClick={() => setPlaying(g)}>▶ Play</Button>
              <Button className="sm" variant="ghost" onClick={() => setEditing(g)}>Edit</Button>
              <Button className="sm" variant="ghost" onClick={() => run(() => duplicateGame(profile.schoolId, g), 'Game duplicated.')}>Duplicate</Button>
              <Button className="sm" variant="ghost" onClick={() => setDeleting(g)}>Delete</Button></div>
          </Card>))}</div>
      )}
      {editing && <GameForm game={editing.id ? editing : null} onSave={save} onClose={() => setEditing(null)} />}
      {playing && <PlayOverlay game={playing} onClose={() => setPlaying(null)} />}
      {deleting && <ConfirmDialog title="Delete game" text={`Delete “${deleting.name}”? This cannot be undone.`} onConfirm={() => { run(() => deleteGame(deleting.id), 'Game deleted.'); setDeleting(null) }} onClose={() => setDeleting(null)} />}
    </>
  )
}
