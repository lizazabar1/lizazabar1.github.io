'use client'

import {useEffect, useRef} from 'react'
import {phoneView} from './usePaintingSwipe'

export const jerusalemImage = '/images/fall 25.jpg'
export function worldUrl(he, view = '', work = 'jerusalem') {
  return '/' + work + '/world' + (he ? '' : '-en') + '.html?v=' + (work === 'kapara' ? 10 : 9) + (view ? '#' + view : '')
}

function createRoom(he, preparing, work) {
  const room = document.createElement('dialog')
  const frame = document.createElement('iframe')
  room.className = 'jerusalemRoom'
  frame.title = work === 'kapara' ? (he ? 'כפרה' : 'The cow') : (he ? 'מעל הרי ירושלים' : 'Above the mountains of Jerusalem')
  room.setAttribute('aria-label', frame.title)
  room.inert = preparing
  frame.allowFullscreen = true
  frame.dataset.view = preparing ? 'pending' : 'enter'
  frame.src = worldUrl(he,'',work)
  room.append(frame)
  document.body.append(room)
  return {room,frame}
}

// Wait for the large picture. Keep the iframe attached so opening it reuses
// downloads, decoded textures and the first WebGL frame, even mid-load.
export function useWorld(he, surface, enabled = true, slideshow = false, work = 'jerusalem') {
  const prepared = useRef(null)
  useEffect(()=>{
    const connection = navigator.connection
    if (!enabled || !window.HTMLDialogElement?.prototype.showModal ||
        connection?.saveData || ['slow-2g','2g'].includes(connection?.effectiveType) ||
        (slideshow && matchMedia(phoneView).matches)) return
    const image = surface.current?.querySelector('img')
    if (!image) return
    let idle, timer, cancelled = false
    function discard() {
      prepared.current?.room.remove()
      prepared.current = null
    }
    function prepare() {
      if (cancelled || document.hidden || prepared.current || document.querySelector('.jerusalemRoom[open]')) return
      const entry = createRoom(he, true, work)
      prepared.current = entry
      function failed() {
        if (prepared.current === entry) discard()
      }
      entry.frame.addEventListener('load', ()=>{
        if (!entry.frame.contentDocument?.getElementById('worldUI')) failed()
      }, {once:true})
      entry.frame.addEventListener('worldFailed',failed,{once:true})
    }
    function schedule() {
      if (document.hidden || !image.complete || !image.naturalWidth) return
      if (window.requestIdleCallback) idle = requestIdleCallback(prepare,{timeout:1200})
      else timer = setTimeout(prepare,200)
    }
    image.addEventListener('load',schedule)
    document.addEventListener('visibilitychange',schedule)
    schedule()
    return ()=>{
      cancelled = true
      clearTimeout(timer)
      if (idle !== undefined) cancelIdleCallback(idle)
      image.removeEventListener('load',schedule)
      document.removeEventListener('visibilitychange',schedule)
      discard()
    }
  },[he,surface,enabled,slideshow,work])
  return (event,view)=>openWorld(event,he,view,prepared,work)
}

// Fullscreen needs the initiating click. Keep the same surface while the
// original painting gives way to WebGL, including the timed transition.
function openWorld(event, he, view = '', prepared, work) {
  const url = worldUrl(he, view, work)
  if (event.currentTarget.tagName === 'A' &&
      (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)) return
  event.preventDefault()
  if (!window.HTMLDialogElement?.prototype.showModal) {
    window.location.assign(url)
    return
  }
  const {room,frame} = prepared.current || createRoom(he,false,work)
  prepared.current = null
  room.inert = false
  frame.dataset.view = view || 'enter'
  room.showModal()
  frame.focus()
  // If native fullscreen is unavailable the modal still fills the viewport.
  if (document.fullscreenEnabled && !document.fullscreenElement) {
    frame.requestFullscreen({navigationUI:'hide'}).catch(()=>{})
  }
  frame.dispatchEvent(new Event('enterWorld'))
  // The gallery page stays mounted. Do not push a duplicate route or ask
  // Next to replay its history when dismissing the scene.
  let leaving = false
  function dismiss() {
    window.removeEventListener('popstate', dismiss)
    window.removeEventListener('pagehide', dismiss)
    if (room.open) room.close()
    room.remove()
  }
  async function leave(toPainting) {
    if (leaving || !room.open) return
    leaving = true
    // Let the iframe finish its click and fullscreen exit before removing it.
    await new Promise(resolve=>setTimeout(resolve, 0))
    if (document.fullscreenElement === frame) {
      try { await document.exitFullscreen() } catch { /* already exiting */ }
    }
    if (!room.open) return
    dismiss()
    if (toPainting && !view) window.location.assign('/enter')
  }
  frame.addEventListener('returnToPainting', ()=>leave(true))
  frame.addEventListener('load', ()=>{
    if (!room.open || leaving) return
    if (!frame.contentDocument?.getElementById('worldUI')) {
      dismiss()
      window.location.replace(url)
    } else frame.contentWindow.focus()
  })
  room.addEventListener('cancel', e=>{e.preventDefault();leave(false)})
  window.addEventListener('popstate', dismiss)
  window.addEventListener('pagehide', dismiss)
}

export function JerusalemThumbnail({title, gallery = false, paused = false}) {
  const clipUrl = format => gallery
    ? '/jerusalem/orbit-gallery.' + format + '?v=2'
    : '/jerusalem/orbit.' + format
  const posterSize = gallery ? 'view' : 'small'
  const video = useRef(null)
  useEffect(()=>{
    const clip = video.current
    if (paused) {
      clip.pause()
      return
    }
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    let inView = false
    function sync() {
      if (!inView || document.hidden || reduced.matches || document.querySelector('dialog[open]')) {
        clip.pause()
        if (reduced.matches && clip.currentTime) clip.currentTime = 0
      } else {
        clip.play().catch(()=>{}) // The poster remains if autoplay is blocked.
      }
    }
    const observer = new IntersectionObserver(([entry])=>{
      inView = entry.isIntersecting
      sync()
    })
    observer.observe(clip)
    const overlays = new MutationObserver(sync)
    overlays.observe(document.body,{childList:true})
    reduced.addEventListener('change',sync)
    document.addEventListener('visibilitychange',sync)
    document.addEventListener('fullscreenchange',sync)
    return ()=>{
      observer.disconnect()
      overlays.disconnect()
      reduced.removeEventListener('change',sync)
      document.removeEventListener('visibilitychange',sync)
      document.removeEventListener('fullscreenchange',sync)
    }
  },[paused])
  return <video ref={video} muted playsInline loop disablePictureInPicture
    aria-label={title} draggable={false} preload="none"
    className={gallery ? 'block w-full h-auto object-cover pointer-events-none' : undefined}
    style={gallery ? {aspectRatio:'2461 / 3364'} : undefined}
    poster={'/variants/'+posterSize+'/fall%2025.jpg.webp'}>
    <source src={clipUrl('mp4')} type="video/mp4"/>
    <source src={clipUrl('webm')} type="video/webm"/>
  </video>
}

// Use the same faceted cursor on the selected work and the gallery entry points.
export function DiamondCursor() {
  const ref = useRef(null)
  useEffect(() => {
    const gem = ref.current
    const surface = gem.parentElement
    const pen = gem.getContext('2d')
    if (!pen) return
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    function spinGem(now) {
     const phase=reduced.matches ? .21 : now*.00094;
     const ring=(radius,y,shift)=>Array.from({length:8},(_,i)=>{
       const a=phase+i*Math.PI/4+shift;
       return [17+radius*Math.sin(a),y+radius*.22*Math.cos(a),Math.cos(a)*radius]
     });
     const table=ring(8.7,5,0),rim=ring(15,12,Math.PI/8),tip=[17,31,0];
     pen.setTransform(3,0,0,3,0,0);pen.clearRect(0,0,34,34);
     function face(points,fill){
       pen.beginPath();for(const [x,y] of points)pen.lineTo(x,y);
       pen.closePath();pen.fillStyle=fill;pen.fill();
       pen.strokeStyle='rgba(247,250,233,.78)';pen.lineWidth=.48;pen.stroke();
     }
     for(let i=0;i<8;i++){
       const j=(i+1)%8;
       const shine=phase+i*Math.PI/4;
       const light=40+48*Math.pow(.5+.5*Math.cos(shine*3+.5),2);
       if(rim[i][2]+rim[j][2]>=0)face([rim[i],rim[j],tip],'hsl(191,46%,'+light+'%)');
       face([table[i],table[j],rim[i]],'hsl(183,47%,'+(103-light*.55)+'%)');
       if(rim[i][2]+rim[j][2]>-6)face([rim[i],rim[j],table[j]],'hsl(40,65%,'+(55+light*.47)+'%)');
     }
     face(table,'#f4fffe');
     if (!reduced.matches) frame = requestAnimationFrame(spinGem)
    }
    function hide() {
      cancelAnimationFrame(frame)
      gem.hidden = true
      surface.classList.remove('diamondActive')
    }
    function move(e) {
      if (e.pointerType !== 'mouse') return
      gem.style.transform = 'translate3d(' + (e.clientX-17) + 'px,' + (e.clientY-16) + 'px,0)'
      if (!gem.hidden) return
      gem.hidden = false
      surface.classList.add('diamondActive')
      spinGem(performance.now())
    }
    surface.addEventListener('pointermove', move)
    surface.addEventListener('pointerenter', move)
    surface.addEventListener('pointerleave', hide)
    window.addEventListener('blur', hide)
    window.addEventListener('scroll', hide, true)
    return () => {
      hide()
      surface.removeEventListener('pointermove', move)
      surface.removeEventListener('pointerenter', move)
      surface.removeEventListener('pointerleave', hide)
      window.removeEventListener('blur', hide)
      window.removeEventListener('scroll', hide, true)
    }
  }, [])
  return <canvas ref={ref} className="diamondCursor" width="102" height="102" hidden aria-hidden="true"/>
}
