'use client'

import {useEffect, useState} from 'react'
import {phoneView} from './usePaintingSwipe'

// Auto-advance only while the painting is visible on a phone and idle.
// A deliberate selection latches the pause until the viewer presses play.
export function useMobileSlideshow(canvas, choice, advance) {
  const [playing, setPlaying] = useState(true)
  useEffect(() => {
    if (!playing) return
    const mobile = matchMedia(phoneView)
    const image = canvas.current
    let visible = false
    let timer
    const touches = new Set()
    function schedule() {
      clearTimeout(timer)
      if (!mobile.matches || !visible || document.hidden || touches.size) return
      timer = setTimeout(() => {
        if (document.querySelector('dialog[open], .menuButton[aria-expanded="true"]')) {
          schedule()
          return
        }
        advance(choice + 1)
      }, 5000)
    }
    function press(e) { touches.add(e.pointerId); clearTimeout(timer) }
    function release(e) { touches.delete(e.pointerId); schedule() }
    function reset() { touches.clear(); schedule() }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio >= 0.85
      schedule()
    }, {threshold: 0.85})
    observer.observe(image)
    mobile.addEventListener('change', reset)
    document.addEventListener('visibilitychange', reset)
    document.addEventListener('pointerdown', press, true)
    document.addEventListener('pointerup', release, true)
    document.addEventListener('pointercancel', release, true)
    document.addEventListener('keydown', schedule, true)
    window.addEventListener('scroll', schedule, {passive:true})
    return () => {
      clearTimeout(timer)
      observer.disconnect()
      mobile.removeEventListener('change', reset)
      document.removeEventListener('visibilitychange', reset)
      document.removeEventListener('pointerdown', press, true)
      document.removeEventListener('pointerup', release, true)
      document.removeEventListener('pointercancel', release, true)
      document.removeEventListener('keydown', schedule, true)
      window.removeEventListener('scroll', schedule)
    }
  }, [canvas, playing, choice, advance])
  return [playing, setPlaying]
}
