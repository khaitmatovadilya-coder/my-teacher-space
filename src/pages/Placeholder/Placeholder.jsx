import { Card, Empty } from '../../components/ui.jsx'

// Временная страница для разделов, которые будут созданы в следующих фазах.
export default function Placeholder({ title, phase, description }) {
  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">{title}</h1>
          <p className="page-sub">{description}</p>
        </div>
      </div>
      <Card>
        <Empty>
          <b style={{ color: 'var(--text)' }}>This section is coming in {phase}.</b>
          <p>The page and its navigation are already in place.</p>
        </Empty>
      </Card>
    </>
  )
}
