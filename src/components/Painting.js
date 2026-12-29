'use client'
import {useId, useLayoutEffect, useRef, useState} from 'react'
import {underpaintings} from './usePaintingVersion'

export function PaintingThumbnail({src,size='view',...props}) {
 const early=underpaintings[src]
 if(!early)return <Painting src={src} size={size} {...props}/>
 return <StageThumbnail key={src} src={src} size={size} early={early} {...props}/>
}

function StageThumbnail({src,size,early,...props}) {
 const [finishedReady,setFinishedReady]=useState(false)
 const [earlyReady,setEarlyReady]=useState(false)
 return <span className="stageThumbnail">
   <Painting src={src} size={size} {...props} onLoad={()=>setFinishedReady(true)}/>
   <img className="stagePreview" alt="" aria-hidden="true" draggable={false}
     src={'/variants/'+size+early} loading={props.loading} decoding="async" fetchPriority="low"
     onLoad={()=>setEarlyReady(true)} data-ready={finishedReady && earlyReady}/>
   <StagePointer thumbnail/>
 </span>
}

export function ZoomPointer({src}) {
 return underpaintings[src] ? <StagePointer key={src} zoom/> : null
}

function StagePointer({zoom=false,thumbnail=false}) {
 const id=useId()
 const ref=useRef(null)
 useLayoutEffect(()=>{
   const icon=ref.current, surface=icon.parentElement
   const clear=()=>surface.removeAttribute('data-stage-pointer')
   function place(e){
     if(e.pointerType!=='mouse')return clear()
     // Gallery columns may be translated, so anchor thumbnail pointers locally.
     const rect=thumbnail?surface.getBoundingClientRect():{left:0,top:0}
     const x=e.clientX-rect.left-12, y=e.clientY-rect.top-(zoom?12:2)
     icon.style.transform='translate3d('+x+'px,'+y+'px,0)'
     surface.setAttribute('data-stage-pointer','')
   }
   surface.addEventListener('pointerenter',place)
   surface.addEventListener('pointermove',place)
   surface.addEventListener('pointerleave',clear)
   surface.addEventListener('pointercancel',clear)
   return ()=>{
     surface.removeEventListener('pointerenter',place)
     surface.removeEventListener('pointermove',place)
     surface.removeEventListener('pointerleave',clear)
     surface.removeEventListener('pointercancel',clear)
     clear()
   }
 },[zoom,thumbnail])
 const hand='M10 17V4a2.3 2.3 0 0 1 4.6 0v8a2.3 2.3 0 0 1 4.6 0v1.5a2.3 2.3 0 0 1 4.6 0v2a2.2 2.2 0 0 1 4.4 0v5c0 4-2.7 6-2.7 9H12c-.5-2-2-3.6-3.4-5.2l-5.4-6.7c-1.8-2.5 1-5.2 3.4-3.2Z'
 return <svg ref={ref} className="stagePointer" viewBox="0 0 32 32" width="32" height="32"
   aria-hidden="true" focusable="false" strokeLinejoin="round">
   <defs>
     <linearGradient id={id} x1="0" y1="0" x2="0.7" y2="1">
       <stop stopColor="#ff5849"/><stop offset=".45" stopColor="#ffca45"/>
       <stop offset=".73" stopColor="#36d6b6"/><stop offset="1" stopColor="#5492ff"/>
     </linearGradient>
   </defs>
   {zoom ? <g strokeLinecap="round">
     <path d="M19 19L28.5 28.5" stroke="white" strokeWidth="7"/>
     <path d="M19 19L28.5 28.5" stroke="#161616" strokeWidth="5"/>
     <circle cx="12" cy="12" r="10" fill="white" stroke="white" strokeWidth="3.5"/>
     <circle cx="12" cy="12" r="10" fill={'url(#'+id+')'} stroke="#161616" strokeWidth="1.8"/>
     <path d="M12 7v10m-5-5h10" stroke="#161616" strokeWidth="2"/>
   </g> : <>
   <path d={hand} stroke="white" strokeWidth="3.5"/>
   <path d={hand} stroke="#161616" strokeWidth="1.6" fill={'url(#'+id+')'}/>
   <path d="M14.6 12v4m4.6-2.5V17m4.6-1.5V18" stroke="#161616" strokeWidth="1.4" strokeLinecap="round"/>
   </>}
 </svg>
}

// Both viewers share one hint per direction, even when storage is unavailable.
const seenHints = new Set()
function StageHint({active, label}) {
 const ref=useRef(null)
 useLayoutEffect(()=>{
   const key=active?'liza.hint.finished':'liza.hint.underpaint'
   if(seenHints.has(key))return
   try {if(localStorage.getItem(key))return} catch {}
   const hint=ref.current, surface=hint.parentElement
   let timer
   function dismiss(){
     clearTimeout(timer)
     timer=undefined
     hint.hidden=true
   }
   function schedule(event){
     if(event && event.pointerType!=='mouse')return
     if(seenHints.has(key)||timer!==undefined)return
     if(!surface.hasAttribute('data-stage-pointer'))return
     timer=setTimeout(()=>{
       timer=undefined
       if(document.hidden || !surface.matches(':hover') || surface.hasAttribute('data-margin'))return
       hint.hidden=false
       seenHints.add(key)
       try {localStorage.setItem(key,'1')} catch {}
       timer=setTimeout(dismiss,1600)
     },500)
   }
   surface.addEventListener('pointermove',schedule)
   surface.addEventListener('pointerenter',schedule)
   surface.addEventListener('pointerleave',dismiss)
   surface.addEventListener('pointerdown',dismiss)
   schedule()
   return ()=>{
     dismiss()
     surface.removeEventListener('pointermove',schedule)
     surface.removeEventListener('pointerenter',schedule)
     surface.removeEventListener('pointerleave',dismiss)
     surface.removeEventListener('pointerdown',dismiss)
   }
 },[active])
 return <span className="stageHint" ref={ref} hidden aria-hidden="true" dir="auto">{label}</span>
}

// Keep the finished painting opaque underneath so the fade never exposes black.
export function ViewerPainting({version, title}) {
 const alt = [title, version.stage].filter(Boolean).join(' — ')
 return <>
   <Painting size="large" src={version.src} alt={alt} draggable={false}/>
   {version.early && <img className="underpainting" src={version.early}
     alt="" aria-hidden="true" draggable={false} fetchPriority="low"
     data-visible={version.active} onLoad={version.onLoad} onError={version.onError}/>}
   {version.early && <StagePointer/>}
   {version.early && <StageHint active={version.active} label={version.label}/>}
 </>
}

export default function Painting({src,size='view',...rest}){
 const [fallback,setFallback]=useState('')
 const file=src?.startsWith('/images/')?'/variants/'+size+'/'+encodeURIComponent(src.slice(8))+'.webp':src
 return <img {...rest} src={fallback===file?src:file} onError={()=>setFallback(file)} decoding="async"/>
}
