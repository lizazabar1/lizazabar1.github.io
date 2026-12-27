'use client'

import { useEffect, useImperativeHandle, useRef, useState } from 'react'
import {usePaintingSwipe} from './usePaintingSwipe'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'

// Reuse the same immersive viewer from the home page and the gallery dialog.
export default function FullscreenArtwork({ ref, src, title, he, left, right, leftIsNext = false }) {
  const dialog = useRef(null)
  const timer = useRef(null)
  const native = useRef(false)
  const [quiet, setQuiet] = useState(false)
  const [zoom, setZoom] = useState(false)
  const prev = he ? 'הקודם' : 'Previous'
  const next = he ? 'הבא' : 'Next'

  function wake() {
    clearTimeout(timer.current)
    setQuiet(false)
    timer.current = setTimeout(() => setQuiet(true), 2600)
  }

  function leaveNative() {
    if (native.current && document.fullscreenElement === document.documentElement) {
      document.exitFullscreen().catch(() => {})
    }
    native.current = false
  }

  useImperativeHandle(ref, () => ({
    open() {
      dialog.current.showModal()
      wake()
      // Even without browser fullscreen the modal fills the available viewport.
      if (document.fullscreenEnabled && !document.fullscreenElement) {
        native.current = true
        document.documentElement.requestFullscreen().catch(() => { native.current = false })
      }
    }
  }), [])

  useEffect(() => {
    const panel = dialog.current
    const changed = () => {
      if (native.current && !document.fullscreenElement) {
        native.current = false
        if (panel.open) panel.close()
      }
    }
    document.addEventListener('fullscreenchange', changed)
    return () => {
      document.removeEventListener('fullscreenchange', changed)
      clearTimeout(timer.current)
      leaveNative()
    }
  }, [])

  function move(direction) {
    if (!direction) return
    setZoom(false)
    direction()
    wake()
  }

  const swipe = usePaintingSwipe(() => move(left), () => move(right), !zoom && !!left && !!right)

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
    onClose={() => { clearTimeout(timer.current); setZoom(false); leaveNative() }}>
    <div className="zoomArea" key={src}>
      <img {...swipe} className={zoom ? 'magnified' : ''} alt={title} src={src} onClick={magnify}/>
    </div>
    <button type="button" className="exitRoom" aria-label={he ? 'סגירה' : 'Close'}
      onClick={() => dialog.current.close()}><X/></button>
    {left && <button type="button" className="toLeft" aria-label={leftIsNext ? next : prev}
      onClick={() => move(left)}><ChevronLeft/></button>}
    {right && <button type="button" className="toRight" aria-label={leftIsNext ? prev : next}
      onClick={() => move(right)}><ChevronRight/></button>}
  </dialog>
}
