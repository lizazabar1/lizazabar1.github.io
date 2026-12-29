'use client'

import {useEffect, useRef} from 'react'

export const jerusalemImage = '/images/fall 25.jpg'
export function worldUrl(he, view = '') {
  return '/jerusalem/world' + (he ? '' : '-en') + '.html' + (view ? '#' + view : '')
}

// Fullscreen needs the initiating click. Keep the same surface while the
// original painting gives way to WebGL, including the timed transition.
export function openWorld(event, he, view = '') {
  const url = worldUrl(he, view)
  if (event.currentTarget.tagName === 'A' &&
      (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)) return
  event.preventDefault()
  if (!window.HTMLDialogElement?.prototype.showModal) {
    window.location.assign(url)
    return
  }
  const room = document.createElement('dialog')
  const frame = document.createElement('iframe')
  room.className = 'jerusalemRoom'
  frame.title = he ? 'מעל הרי ירושלים' : 'Above the mountains of Jerusalem'
  room.setAttribute('aria-label', frame.title)
  frame.allowFullscreen = true
  frame.src = url
  room.append(frame)
  document.body.append(room)
  room.showModal()
  frame.focus()
  // If native fullscreen is unavailable the modal still fills the viewport.
  if (document.fullscreenEnabled && !document.fullscreenElement) {
    frame.requestFullscreen({navigationUI:'hide'}).catch(()=>{})
  }
  const fromHome = !view
  const previous = window.location.href
  history.pushState({jerusalemRoom:true}, '', previous)
  function dismiss() {
    window.removeEventListener('popstate', dismiss)
    window.removeEventListener('pagehide', dismiss)
    if (document.fullscreenElement === frame) document.exitFullscreen().catch(()=>{})
    room.close()
    room.remove()
  }
  function leave(toPainting) {
    dismiss()
    if (toPainting && fromHome) window.location.replace('/enter')
    else if (history.state?.jerusalemRoom) history.back()
  }
  frame.addEventListener('returnToPainting', ()=>leave(true))
  frame.addEventListener('load', ()=>{
    if (!room.open) return
    if (!frame.contentDocument?.getElementById('worldUI')) {
      dismiss()
      window.location.replace(url)
    } else frame.contentWindow.focus()
  })
  room.addEventListener('cancel', e=>{e.preventDefault();leave(false)})
  window.addEventListener('popstate', dismiss)
  window.addEventListener('pagehide', dismiss)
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
