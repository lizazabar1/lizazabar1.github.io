'use client'

import {useEffect, useState} from 'react'

// Link stages to the stable source filenames, independent of titles and gallery order.
export const underpaintings = {
  '/images/icon.jpg': '/underpaint/icon.webp?v=aligned1',
  '/images/nov 24 - Copy.jpg': '/underpaint/above.webp?v=aligned1',
  '/images/oils-034.jpg': '/underpaint/oils-034.webp?v=aligned1',
}

export function usePaintingVersion(src, he) {
  const [selected, setSelected] = useState(null)
  const [ready, setReady] = useState(null)
  const [failed, setFailed] = useState(null)
  const early = underpaintings[src]

  useEffect(() => {
    setSelected(null)
    setReady(null)
    setFailed(null)
  }, [src])

  if (!early || failed === early) return {src}
  const active = selected === early && ready === early
  return {
    src, early, active,
    onLoad:() => setReady(early),
    onError:() => setFailed(early),
    toggle:() => setSelected(value => value === early ? null : early),
    label:active
      ? (he ? 'לחיצה לחזרה לציור הסופי' : 'Click to return to the finished painting')
      : (he ? 'לחיצה לצפייה בשלב שלפני צבעי השמן' : 'Click to see the underpainting'),
    stage:active ? (he ? 'לפני הוספת צבעי השמן' : 'Underpainting') : '',
  }
}
