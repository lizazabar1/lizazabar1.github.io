'use client'
import Painting from './Painting'

import { useLayoutEffect, useRef, useState } from 'react'
import {usePaintingSwipe} from './usePaintingSwipe'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'

// Reuse the same immersive viewer from the home page and the gallery dialog.
export default function FullscreenArtwork({ onExit, src, title, he, left, right, leftIsNext = false }) {
  const dialog = useRef(null)
  const stage = useRef(null)
  const timer = useRef(null)
  const [quiet, setQuiet] = useState(false)
  const [zoom, setZoom] = useState(false)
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
    setZoom(false)
    direction()
    wake()
  }

  const swipe = usePaintingSwipe(src, () => move(left), () => move(right), null, true)

  function keys(event) {
    event.stopPropagation()
    if (event.altKey || event.ctrlKey || event.metaKey) return
    wake()
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault()
      move(event.key === 'ArrowLeft' ? left : right)
    }
  }

  function magnify(event) {
    const img = event.currentTarget
    const rect = img.getBoundingClientRect()
    const x = (event.clientX - rect.left) / rect.width
    const y = (event.clientY - rect.top) / rect.height
    setZoom(!zoom)
    if (!zoom) requestAnimationFrame(() => {
      img.parentElement?.scrollTo(x * img.width - innerWidth / 2, y * img.height - innerHeight / 2)
    })
  }

  return <dialog ref={dialog} className={'blackRoom' + (quiet ? ' quiet' : '')}
    aria-label={title || (he ? 'מסך מלא' : 'Full screen')} dir="ltr"
    onPointerMove={wake} onPointerDown={wake} onKeyDown={keys}
    onClose={event => { if (!event.currentTarget.open) onExit() }}>
    <div className="roomStage" ref={stage}>
      <div className="zoomArea" {...swipe}>
        <Painting size="large" key={src} className={zoom ? 'magnified' : ''} alt={title} src={src} onClick={magnify}/>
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
