'use client'
import Painting from './Painting'

import { useLayoutEffect, useRef, useState } from 'react'
import {usePaintingSwipe} from './usePaintingSwipe'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'

// Reuse the same immersive viewer from the home page and the gallery dialog.
export default function FullscreenArtwork({ onExit, version, title, he, left, right, leftIsNext = false }) {
  const dialog = useRef(null)
  const stage = useRef(null)
  const timer = useRef(null)
  const [quiet, setQuiet] = useState(false)
  const prev = he ? 'הקודם' : 'Previous'
  const next = he ? 'הבא' : 'Next'

  function wake() {
    clearTimeout(timer.current)
    setQuiet(false)
    timer.current = setTimeout(() => setQuiet(true), 2600)
  }

  useLayoutEffect(() => {
    const panel = dialog.current
    const surface = stage.current
    let entered = false
    panel.showModal()
    wake()
    // Only the artwork surface enters native fullscreen. The same image
    // fills the modal on browsers that do not support or allow fullscreen.
    const changed = () => {
      if (document.fullscreenElement === surface) entered = true
      else if (entered && panel.open) panel.close()
    }
    document.addEventListener('fullscreenchange', changed)
    if (document.fullscreenEnabled && !document.fullscreenElement && surface.requestFullscreen) {
      surface.requestFullscreen().catch(() => {})
    }
    return () => {
      document.removeEventListener('fullscreenchange', changed)
      clearTimeout(timer.current)
      if (document.fullscreenElement === surface) document.exitFullscreen().catch(() => {})
      if (panel.open) panel.close()
    }
  }, [])

  function move(direction) {
    if (!direction) return
    direction()
    wake()
  }

  const swipe = usePaintingSwipe(version.src, () => move(left), () => move(right), null, 'fullscreen', version.toggle)

  function keys(event) {
    event.stopPropagation()
    if (event.altKey || event.ctrlKey || event.metaKey) return
    wake()
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault()
      move(event.key === 'ArrowLeft' ? left : right)
    }
  }

  return <dialog ref={dialog} className={'blackRoom' + (quiet ? ' quiet' : '')}
    aria-label={title || (he ? 'מסך מלא' : 'Full screen')} dir="ltr"
    onPointerMove={wake} onPointerDown={wake} onKeyDown={keys}
    onClose={event => { if (!event.currentTarget.open) onExit() }}>
    <div className="roomStage" ref={stage}>
      <div className="zoomArea" {...swipe} title={version.label}
        role={version.toggle ? 'button' : undefined} tabIndex={version.toggle ? 0 : undefined}
        aria-label={version.label}
        onKeyDown={e=>{
          if (version.toggle && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault()
            if (!e.repeat) version.toggle()
          }
        }}>
        <Painting size="large" key={version.src} alt={[title, version.stage].filter(Boolean).join(' — ')} src={version.displayed} draggable={false}/>
      </div>
      <button type="button" className="exitRoom" aria-label={he ? 'סגירה' : 'Close'}
        onClick={onExit}><X/></button>
      {left && <button type="button" className="toLeft" aria-label={leftIsNext ? next : prev}
        onClick={() => move(left)}><ChevronLeft/></button>}
      {right && <button type="button" className="toRight" aria-label={leftIsNext ? prev : next}
        onClick={() => move(right)}><ChevronRight/></button>}
    </div>
  </dialog>
}
