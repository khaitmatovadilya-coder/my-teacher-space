import { useEffect, useState } from 'react'
import { Button } from './ui.jsx'

export function Modal({ title, onClose, children, wide }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="modal-back" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="card-head"><h2 className="card-title">{title}</h2>
          <button className="link" onClick={onClose} aria-label="Close">✕</button></div>
        {children}
      </div>
    </div>
  )
}

export function ConfirmDialog({ title, text, confirmLabel = 'Delete', onConfirm, onClose, busy }) {
  return (
    <Modal title={title} onClose={onClose}>
      <p className="muted" style={{ marginBottom: 18 }}>{text}</p>
      <div className="row" style={{ justifyContent: 'flex-end' }}>
        <Button variant="ghost" onClick={onClose}>Cancel</Button>
        <Button variant="primary" onClick={onConfirm} disabled={busy}>{busy ? 'Please wait…' : confirmLabel}</Button>
      </div>
    </Modal>
  )
}

// Подтверждение опасного действия: нужно набрать слово DELETE
export function ConfirmTyped({ title, text, word = 'DELETE', confirmLabel = 'Delete', onConfirm, onClose, busy }) {
  const [v, setV] = useState('')
  return (
    <Modal title={title} onClose={onClose}>
      <p className="muted" style={{ marginBottom: 12 }}>{text}</p>
      <p style={{ marginBottom: 8 }}>Type <b>{word}</b> to confirm:</p>
      <input className="input" value={v} onChange={(e) => setV(e.target.value)} autoFocus aria-label="Confirmation word" />
      <div className="row" style={{ justifyContent: 'flex-end', marginTop: 16 }}>
        <Button variant="ghost" onClick={onClose}>Cancel</Button>
        <Button variant="primary" onClick={onConfirm} disabled={busy || v.trim() !== word}>{busy ? 'Please wait…' : confirmLabel}</Button>
      </div>
    </Modal>
  )
}
