import { useState } from 'react'
import { Button } from '../../components/ui.jsx'
import { metaOf } from '../../utils/resources.js'
import { openResource } from '../../services/resources/resourceService.js'
import { explainError } from '../../services/auth/authService.js'

// Материалы библиотеки, привязанные к уроку или группе
export default function LinkedResources({ resources }) {
  const [err, setErr] = useState('')
  if (!resources.length) return null
  return (
    <div style={{ marginBottom: 14 }}>
      <h3 className="card-title" style={{ marginBottom: 8 }}>Materials from the library</h3>
      {err && <div className="alert error">{err}</div>}
      <div className="list">{resources.map((r) => (
        <div key={r.id} className="row"><span>{metaOf(r).icon}</span><div className="grow row-title">{r.name}</div>
          <Button className="sm" variant="ghost" onClick={() => openResource(r).catch((e) => setErr(explainError(e)))}>Open</Button></div>))}</div>
    </div>
  )
}
