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

// Account for the black margins left by object-fit: contain.
function frame(surface) {
  const img = surface.querySelector('img')
  if (!img?.naturalWidth || !img.naturalHeight) return null
  const {left, top, width, height} = surface.getBoundingClientRect()
  if (!width || !height) return null
  const fit = Math.min(width/img.naturalWidth, height/img.naturalHeight)
  return {
    width, height, center:{x:left+width/2, y:top+height/2},
    paintedWidth:img.naturalWidth*fit, paintedHeight:img.naturalHeight*fit
  }
}

function outside(f, p, view = initial) {
  return !f || Math.abs(p.x-f.center.x-view.x)>f.paintedWidth*view.scale/2 ||
    Math.abs(p.y-f.center.y-view.y)>f.paintedHeight*view.scale/2
}

function transform(f, start, now, base, anchorToPainting = false) {
  if (!f) return initial
  const scale = Math.max(1, Math.min(5, base.scale * now.span / start.span))
  if (scale <= 1.000001) return initial
  function offset(axis, size, painted) {
    const center = f.center[axis]
    const value = now[axis]-center - (start[axis]-center-base[axis]) * scale/base.scale
    // A wheel zoom can keep a point fixed even on a narrow portrait with
    // black margins. Panning must not snap that position back to center.
    const bound = anchorToPainting ? painted : size
    return clamp(value, Math.max(0, (painted*scale-bound)/2))
  }
  return {scale,
    x:offset('x', f.width, f.paintedWidth),
    y:offset('y', f.height, f.paintedHeight)}
}

export function usePaintingSwipe(src, left, right, onPinch, mode = 'home', toggleVersion) {
  const viewer = mode !== 'home'
  const viewport = useRef(null)
  const [detail,setDetail]=useState(null)
  const gesture = useRef({points:new Map(), view:initial})
  const g = gesture.current

  function show(surface, view) {
    g.view = view
    g.surface = surface
    surface.removeAttribute('data-margin')
    surface.toggleAttribute('data-zoomed', view.scale > 1)
    if (view.scale === 1) surface.style.removeProperty('--painting-transform')
    else surface.style.setProperty('--painting-transform',
      'translate3d('+view.x+'px,'+view.y+'px,0) scale('+view.scale+')')
  }

  useLayoutEffect(() => {
    const surface = viewport.current
    function reset() {
      g.points.clear()
      // A swipe may change src before the browser sends its trailing click.
      // Clear blockClick only on the next pointer down.
      surface?.removeAttribute('data-margin')
      surface?.removeAttribute('data-hand')
      if (g.surface) show(g.surface, initial)
      g.surface = null
    }
    function wheel(e) {
      if (!e.deltaY || e.ctrlKey || e.metaKey || e.altKey || g.points.size) return
      const f = frame(surface)
      if (!f) return
      e.preventDefault()
      // Keep the painted point under the pointer fixed, including after a pan.
      const anchor = point(e)
      if (outside(f, anchor, g.view)) return
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? f.height : 1
      const factor = Math.exp(-clamp(e.deltaY * unit, 240) * 0.002)
      show(surface, transform(f, {...anchor,span:1}, {...anchor,span:factor}, g.view, true))
    }
    surface?.addEventListener('wheel', wheel, {passive:false})
    window.addEventListener('resize', reset)
    return () => {
      surface?.removeEventListener('wheel', wheel)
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
    if (g.blockClick || g.view.scale > 1 || e.pointerType === 'mouse') return
    const dx = e.clientX - g.start.x
    const dy = e.clientY - g.start.y
    if (Math.abs(dx) < 35 || Math.abs(dx) < 1.4*Math.abs(dy)) return
    g.blockClick = true
    if (dx > 0) left?.()
    else right?.()
  }

  function hover(e) {
    const surface = e.currentTarget
    if (e.pointerType !== 'mouse') {
      surface.removeAttribute('data-hand')
      return
    }
    const margin = outside(frame(surface), point(e), g.view)
    surface.toggleAttribute('data-margin', margin)
    if (!toggleVersion || margin) return
    const hand = surface.querySelector('.stagePointer')
    if (!hand) return
    // Keep the fingertip on the click point, independent of the image zoom.
    hand.style.transform = 'translate3d('+(e.clientX-12)+'px,'+(e.clientY-2)+'px,0)'
    surface.setAttribute('data-hand','')
  }

  return {
    ...(viewer ? {ref:viewport, onPointerEnter:hover,
      onPointerLeave:e=>e.currentTarget.removeAttribute('data-hand')} : {}),
    'data-versions':toggleVersion ? 'true' : undefined,
    'data-detail':src && detail===src ? 'true' : undefined,
    onPointerDown(e) {
      if (!src || e.button !== 0 || (!viewer && !matchMedia(phoneView).matches)) return
      g.pointerType = e.pointerType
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
      if (viewer) hover(e)
      if (!g.points.has(e.pointerId)) return
      g.points.set(e.pointerId, point(e))
      const now = measure(g.points)
      if (g.points.size === 1 && g.base.scale === 1) {
        if (e.pointerType === 'mouse' && Math.hypot(now.x-g.start.x, now.y-g.start.y)>5) g.blockClick = true
        return
      }
      if (Math.hypot(now.x-g.start.x, now.y-g.start.y) > 5) g.blockClick = true
      show(e.currentTarget, transform(frame(e.currentTarget), g.start, now, g.base, e.pointerType === 'mouse'))
    },
    onPointerUp:release,
    onPointerCancel(e) {
      g.blockClick = true
      release(e)
    },
    onLostPointerCapture(e) {
      if (!g.points.has(e.pointerId)) return
      g.blockClick = true
      release(e)
    },
    onClickCapture(e) {
      if (!e.detail) {
        if (toggleVersion) {
          e.preventDefault()
          e.stopPropagation()
          toggleVersion()
        }
        return
      }
      if (!viewer && !matchMedia(phoneView).matches) return
      const mouse = viewer && (e.nativeEvent.pointerType || g.pointerType || 'mouse') === 'mouse'
      const f = frame(e.currentTarget)
      const p = point(e)
      // A quick second click may arrive while the fullscreen image is decoding.
      const switchStage = toggleVersion && (!f || !outside(f,p,g.view)) && (mouse || g.view.scale === 1)
      if (!switchStage && !g.blockClick && g.view.scale === 1) {
        // Preserve taps on mobile and clicks on the black margins for details.
        if (mouse ? outside(f,p) : mode !== 'fullscreen') return
      }
      e.preventDefault()
      e.stopPropagation()
      if (g.blockClick) return
      if (switchStage) return toggleVersion()
      if (!f) return
      const target = mouse ? f.center : p
      show(e.currentTarget, g.view.scale > 1 ? initial :
        transform(f, {...p,span:1}, {...target,span:2}, initial))
    },
    onDragStart(e) {
      if (viewer || matchMedia(phoneView).matches) e.preventDefault()
    }
  }
}
