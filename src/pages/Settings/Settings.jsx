import { useState } from 'react'
import { Card } from '../../components/ui.jsx'
import DataCleanup from './DataCleanup.jsx'
import { useAuth } from '../../contexts/AuthContext.jsx'
import { saveTeacherSettings, explainError } from '../../services/auth/authService.js'

export default function Settings() {
  const { user, profile, school, refresh, logout, resetPassword } = useAuth()
  const [name, setName] = useState(profile.displayName || '')
  const [schoolName, setSchoolName] = useState(school?.name || '')
  const [msg, setMsg] = useState(null)
  const [busy, setBusy] = useState(false)

  const save = async (e) => {
    e.preventDefault()
    if (!name.trim() || !schoolName.trim()) return setMsg({ type: 'error', text: 'Name and school name cannot be empty.' })
    setBusy(true); setMsg(null)
    try {
      await saveTeacherSettings({ uid: user.uid, schoolId: profile.schoolId, displayName: name.trim(), schoolName: schoolName.trim() })
      await refresh()
      setMsg({ type: 'success', text: 'Settings saved.' })
    } catch (err) { setMsg({ type: 'error', text: explainError(err) }) }
    finally { setBusy(false) }
  }
  const sendReset = async () => {
    try { await resetPassword(profile.email); setMsg({ type: 'success', text: `Password reset link sent to ${profile.email}.` }) }
    catch (err) { setMsg({ type: 'error', text: explainError(err) }) }
  }

  return (
    <>
      <div className="page-head"><div><h1 className="page-title">Settings</h1><p className="page-sub">Your profile, school and account.</p></div></div>
      {msg && <div className={`alert ${msg.type}`} role="alert">{msg.text}</div>}
      <div className="settings-grid">
        <Card title="Teacher profile & school">
          <form onSubmit={save} noValidate>
            <div className="field"><label htmlFor="n">Your name</label><input id="n" className="input" value={name} onChange={(e) => setName(e.target.value)} /></div>
            <div className="field"><label htmlFor="s">School name</label><input id="s" className="input" value={schoolName} onChange={(e) => setSchoolName(e.target.value)} /></div>
            <button className="btn primary" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
          </form>
        </Card>
        <Card title="Account">
          <div className="field"><label>Email</label><input className="input" value={profile.email} disabled /></div>
          <div className="field"><label>Role</label><input className="input" value={profile.role} disabled /></div>
          <div className="row" style={{ flexWrap: 'wrap' }}>
            <button className="btn" onClick={sendReset}>Send password reset email</button>
            <button className="btn ghost" onClick={logout}>Sign out</button>
          </div>
        </Card>
      </div>
      <div style={{ marginTop: 20 }}><DataCleanup /></div>
    </>
  )
}
