import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import Icon from '../../components/Icon.jsx'
import { useAuth } from '../../contexts/AuthContext.jsx'
import { explainError } from '../../services/auth/authService.js'
import { isFirebaseConfigured } from '../../services/firebase/config.js'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const TITLES = { login: 'Welcome back', register: 'Create your school space', reset: 'Reset password' }

function validate(mode, f) {
  const e = {}
  if (!EMAIL_RE.test(f.email.trim())) e.email = 'Enter a valid email.'
  if (mode !== 'reset' && f.password.length < 8) e.password = 'Use at least 8 characters.'
  if (mode === 'register') {
    if (!f.displayName.trim()) e.displayName = 'Enter your name.'
    if (!f.schoolName.trim()) e.schoolName = 'Enter your school name.'
    if (f.password !== f.confirm) e.confirm = 'Passwords do not match.'
  }
  return e
}

export default function AuthPage() {
  const { user, profile, login, register, resetPassword } = useAuth()
  const navigate = useNavigate()
  const [mode, setMode] = useState('login')
  const [f, setF] = useState({ email: '', password: '', confirm: '', displayName: '', schoolName: '' })
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState(null)
  const [busy, setBusy] = useState(false)

  if (user && profile) return <Navigate to="/" replace />
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const switchMode = (m) => { setMode(m); setErrors({}); setMessage(null) }

  const submit = async (e) => {
    e.preventDefault()
    const v = validate(mode, f)
    setErrors(v)
    if (Object.keys(v).length) return
    setBusy(true); setMessage(null)
    try {
      const email = f.email.trim()
      if (mode === 'login') { await login(email, f.password); navigate('/') }
      else if (mode === 'register') {
        await register({ email, password: f.password, displayName: f.displayName.trim(), schoolName: f.schoolName.trim() })
        navigate('/')
      } else {
        await resetPassword(email)
        setMessage({ type: 'success', text: 'If this email has an account, a reset link is on its way.' })
      }
    } catch (err) {
      setMessage({ type: 'error', text: explainError(err) })
    } finally { setBusy(false) }
  }

  // Это обычная функция, а не компонент: иначе поле пересоздаётся при каждой букве и теряет фокус.
  const field = (id, label, type = 'text', auto) => (
    <div className="field" key={id}>
      <label htmlFor={id}>{label}</label>
      <input id={id} className={`input ${errors[id] ? 'invalid' : ''}`} type={type} value={f[id]} onChange={set(id)} autoComplete={auto} />
      {errors[id] && <span className="field-error">{errors[id]}</span>}
    </div>
  )

  return (
    <div className="auth-wrap">
      <form className="auth-card" onSubmit={submit} noValidate>
        <div className="logo">
          <div className="logo-mark"><Icon name="lesson" size={22} /></div>
          <div><div className="logo-name">My Teacher Space</div><div className="logo-tag">Everything you need to teach smarter.</div></div>
        </div>
        <h1>{TITLES[mode]}</h1>
        <p className="page-sub">
          {mode === 'register' ? 'Teacher account. Students are added by you later.' : mode === 'reset' ? 'We will email you a link to set a new password.' : 'Sign in to continue.'}
        </p>
        {!isFirebaseConfigured && <div className="alert error">Firebase is not connected. Fill in .env.local and restart the app.</div>}
        {message && <div className={`alert ${message.type}`} role="alert">{message.text}</div>}
        {mode === 'register' && [field('displayName', 'Your name', 'text', 'name'), field('schoolName', 'School name')]}
        {field('email', 'Email', 'email', 'email')}
        {mode !== 'reset' && field('password', 'Password', 'password', mode === 'login' ? 'current-password' : 'new-password')}
        {mode === 'register' && field('confirm', 'Repeat password', 'password', 'new-password')}
        <button className="btn primary block" disabled={busy || !isFirebaseConfigured}>
          {busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : mode === 'register' ? 'Create account' : 'Send reset link'}
        </button>
        <div className="auth-links">
          {mode === 'login' ? (<>
            <button type="button" className="link" onClick={() => switchMode('register')}>Create account</button>
            <button type="button" className="link" onClick={() => switchMode('reset')}>Forgot password?</button>
          </>) : <button type="button" className="link" onClick={() => switchMode('login')}>Back to sign in</button>}
        </div>
      </form>
    </div>
  )
}
