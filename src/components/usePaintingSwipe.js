'use client'

import {useRef} from 'react'

export const phoneView = '(max-width: 767px), (max-width: 960px) and (max-height: 500px) and (pointer: coarse)'

// Leave vertical scrolling and pinch zoom to the browser. A swipe must not
// also activate the tap action (fullscreen, zoom, or the artwork caption).
export function usePaintingSwipe(left, right, enabled = true) {
  const start = useRef(null)
  const swiped = useRef(false)
  return {
    onPointerDown(e) {
      swiped.current = false
      start.current = null
      if (!enabled || !e.isPrimary || e.button !== 0 || !matchMedia(phoneView).matches) return
      start.current = {x:e.clientX, y:e.clientY, id:e.pointerId}
      e.currentTarget.setPointerCapture(e.pointerId)
    },
    onPointerCancel() { start.current = null },
    onPointerUp(e) {
      const p = start.current
      start.current = null
      if (!p || p.id !== e.pointerId || !enabled) return
      const dx = e.clientX - p.x
      const dy = e.clientY - p.y
      if (Math.abs(dx) < 35 || Math.abs(dx) < 1.4 * Math.abs(dy)) return
      swiped.current = true
      // Drag right to bring the painting on the left into view.
      if (dx > 0) left?.()
      else right?.()
    },
    onClickCapture(e) {
      if (swiped.current && e.detail !== 0) {
        e.preventDefault()
        e.stopPropagation()
        swiped.current = false
      }
    },
    onDragStart(e) {
      if (enabled && matchMedia(phoneView).matches) e.preventDefault()
    }
  }
}
