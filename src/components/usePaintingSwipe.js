'use client'

import {useLayoutEffect, useRef, useState} from 'react'

export const phoneView = '(max-width: 767px), (max-width: 960px) and (max-height: 500px) and (pointer: coarse)'

const initial = {scale:1, x:0, y:0}
const point = e => ({x:e.clientX, y:e.clientY})
const clamp = (n, limit) => Math.max(-limit, Math.min(limit, n))

// Keep the point between the fingers fixed in the painting as the span changes.
function measure(points) {
  const [a,b] = points.values()
  if (!b) return {...a, span:1}
  return {x:(a.x+b.x)/2, y:(a.y+b.y)/2, span:Math.max(1, Math.hypot(a.x-b.x,a.y-b.y))}
}

function transform(surface, start, now, base) {
  const img = surface.querySelector('img')
  if (!img?.naturalWidth) return initial
  const rect = surface.getBoundingClientRect()
  const {width, height} = rect
  const scale = Math.max(1, Math.min(5, base.scale * now.span / start.span))
  if (scale === 1) return initial
  // object-fit: contain leaves space around the actual painted area.
  const fit = Math.min(width/img.naturalWidth, height/img.naturalHeight)
  function offset(axis, center, size, painted) {
    const value = now[axis]-center - (start[axis]-center-base[axis]) * scale/base.scale
    return clamp(value, Math.max(0, (painted*fit*scale-size)/2))
  }
  return {scale,
    x:offset('x', rect.left+width/2, width, img.naturalWidth),
    y:offset('y', rect.top+height/2, height, img.naturalHeight)}
}

export function usePaintingSwipe(src, left, right, onPinch, fullscreen = false) {
  const [detail,setDetail]=useState(null)
  const gesture = useRef({points:new Map(), view:initial})
  const g = gesture.current

  function show(surface, view) {
    g.view = view
    g.surface = surface
    surface.toggleAttribute('data-zoomed', view.scale > 1)
    if (view.scale === 1) surface.style.removeProperty('--painting-transform')
    else surface.style.setProperty('--painting-transform',
      'translate3d('+view.x+'px,'+view.y+'px,0) scale('+view.scale+')')
  }

  useLayoutEffect(() => {
    function reset() {
      g.points.clear()
      if (g.surface) show(g.surface, initial)
      g.surface = null
    }
    window.addEventListener('resize', reset)
    return () => {
      window.removeEventListener('resize', reset)
      reset()
    }
  }, [src, g])

  function rebase() {
    g.start = measure(g.points)
    g.base = g.view
  }

  function release(e) {
    if (!g.points.delete(e.pointerId)) return
    if (g.points.size) return rebase()
    if (g.blockClick || g.view.scale > 1) return
    const dx = e.clientX - g.start.x
    const dy = e.clientY - g.start.y
    if (Math.abs(dx) < 35 || Math.abs(dx) < 1.4*Math.abs(dy)) return
    g.blockClick = true
    if (dx > 0) left?.()
    else right?.()
  }

  return {
    'data-detail':src && detail===src ? 'true' : undefined,
    onPointerDown(e) {
      if (!src || e.button !== 0 || !matchMedia(phoneView).matches) return
      if (!g.points.size) g.blockClick = false
      g.points.set(e.pointerId, point(e))
      e.currentTarget.setPointerCapture(e.pointerId)
      if (g.points.size === 2) {
        g.blockClick = true
        setDetail(src)
        onPinch?.()
      }
      rebase()
    },
    onPointerMove(e) {
      if (!g.points.has(e.pointerId)) return
      g.points.set(e.pointerId, point(e))
      const now = measure(g.points)
      if (g.points.size === 1 && g.base.scale === 1) return
      if (Math.hypot(now.x-g.start.x, now.y-g.start.y) > 5) g.blockClick = true
      show(e.currentTarget, transform(e.currentTarget, g.start, now, g.base))
    },
    onPointerUp:release,
    onPointerCancel(e) {
      g.blockClick = true
      release(e)
    },
    onClickCapture(e) {
      if (!e.detail || !matchMedia(phoneView).matches) return
      if (!g.blockClick && !fullscreen && g.view.scale === 1) return
      e.preventDefault()
      e.stopPropagation()
      if (g.blockClick) return
      // Tap once to return to the whole work. Fullscreen also supports tap to enlarge.
      const p = point(e)
      show(e.currentTarget, g.view.scale > 1 ? initial :
        transform(e.currentTarget, {...p,span:1}, {...p,span:2}, initial))
    },
    onDragStart(e) {
      if (matchMedia(phoneView).matches) e.preventDefault()
    }
  }
}
