import { useEffect, useRef, useState } from 'react'
import { Button } from '../../components/ui.jsx'

// Режим презентации: игра открывается поверх всей страницы. Esc или кнопка Exit закрывают её.
// Свой HTML запускается в изолированной рамке (sandbox без allow-same-origin): игра не видит данные платформы.
export default function PlayOverlay({ game, onClose }) {
  const ref = useRef(null)
  const [showInfo, setShowInfo] = useState(false)
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
      if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {})
    }
  }, [onClose])
  const fullscreen = () => (document.fullscreenElement ? document.exitFullscreen() : ref.current?.requestFullscreen?.())?.catch?.(() => {})
  const isHtml = game.sourceType !== 'url'
  return (
    <div className="play-overlay" ref={ref}>
      <div className="play-bar">
        <b className="grow">{game.name}</b>
        {game.instructions && <Button className="sm" variant="ghost" onClick={() => setShowInfo(!showInfo)}>Instructions</Button>}
        {!isHtml && <a className="btn sm ghost" href={game.url} target="_blank" rel="noreferrer">Open in new tab</a>}
        <Button className="sm" variant="ghost" onClick={fullscreen}>Full screen</Button>
        <Button className="sm" variant="primary" onClick={onClose}>Exit</Button>
      </div>
      {showInfo && <div className="play-info">{game.instructions}</div>}
      {isHtml
        ? <iframe className="play-frame" title={game.name} sandbox="allow-scripts" srcDoc={game.html} />
        : <iframe className="play-frame" title={game.name} src={game.url} sandbox="allow-scripts allow-same-origin allow-forms allow-popups" />}
    </div>
  )
}
