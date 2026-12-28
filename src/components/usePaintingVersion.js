'use client'

import {useEffect, useState} from 'react'

// Link stages to the stable source filenames, independent of titles and gallery order.
const underpaintings = {
  '/images/icon.jpg': '/underpaint/icon.webp?v=aligned1',
  '/images/nov 24 - Copy.jpg': '/underpaint/above.webp?v=aligned1',
  '/images/oils-034.jpg': '/underpaint/oils-034.webp?v=aligned1',
}

export function usePaintingVersion(src, he) {
  const [selected, setSelected] = useState(null)
  const [failed, setFailed] = useState(null)
  const early = underpaintings[src]

  useEffect(() => {
    setSelected(null)
    setFailed(null)
    if (!early) return
    // Warm the cache only for the work being viewed. No extra gallery thumbnails.
    const preview = new Image()
    preview.fetchPriority = 'low'
    preview.onerror = () => setFailed(early)
    preview.src = early
    return () => { preview.onerror = null }
  }, [src, early])

  if (!early || failed === early) return {src, displayed:src}
  const active = selected === early
  return {
    src, displayed:active ? early : src, active,
    toggle:() => setSelected(value => value === early ? null : early),
    label:active
      ? (he ? 'לחיצה לחזרה לציור הסופי' : 'Click to return to the finished painting')
      : (he ? 'לחיצה לצפייה בשלב שלפני צבעי השמן' : 'Click to see the underpainting'),
    stage:active ? (he ? 'לפני הוספת צבעי השמן' : 'Underpainting') : '',
  }
}
