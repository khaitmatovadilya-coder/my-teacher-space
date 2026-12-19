// Переиспользуемые компоненты дизайн-системы.
import Icon from './Icon.jsx'

export function Card({ title, action, onAction, children, className = '' }) {
  return (
    <section className={`card ${className}`}>
      {(title || action) && (
        <div className="card-head">
          <h2 className="card-title">{title}</h2>
          {action && <button className="link" onClick={onAction}>{action}</button>}
        </div>
      )}
      {children}
    </section>
  )
}

export function StatCard({ icon, tone, value, label }) {
  return (
    <div className={`stat bg-${tone}`}>
      <div className="stat-ico"><Icon name={icon} /></div>
      <div className="stat-val">{value}</div>
      <div className="stat-label">{label}</div>
    </div>
  )
}

export const Badge = ({ tone = 'sage', children }) => <span className={`badge b-${tone}`}>{children}</span>

export function Avatar({ name, tone = 'lav' }) {
  const initials = name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase()
  return <div className={`avatar bg-${tone}`}>{initials}</div>
}

export function Button({ variant = '', icon, className = '', children, ...rest }) {
  return <button className={`btn ${variant} ${className}`.trim()} {...rest}>{icon && <Icon name={icon} size={18} />}{children}</button>
}

export const Empty = ({ children }) => <div className="empty">{children}</div>

export function ProgressBar({ value, color }) {
  return <div className="bar-track"><div className="bar-fill" style={{ width: `${value}%`, background: color }} /></div>
}

// Поле формы (обёртка с подписью и ошибкой). Компонент объявлен на верхнем уровне, поэтому фокус не теряется.
export function Field({ label, error, children }) {
  return (
    <div className="field">
      <label>{label}</label>
      {children}
      {error && <span className="field-error">{error}</span>}
    </div>
  )
}
