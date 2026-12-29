'use client'
import {useId, useState} from 'react'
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
 </span>
}

function StagePointer() {
 const id=useId()
 const hand='M10 17V4a2.3 2.3 0 0 1 4.6 0v8a2.3 2.3 0 0 1 4.6 0v1.5a2.3 2.3 0 0 1 4.6 0v2a2.2 2.2 0 0 1 4.4 0v5c0 4-2.7 6-2.7 9H12c-.5-2-2-3.6-3.4-5.2l-5.4-6.7c-1.8-2.5 1-5.2 3.4-3.2Z'
 return <svg className="stagePointer" viewBox="0 0 32 32" width="32" height="32"
   aria-hidden="true" focusable="false" strokeLinejoin="round">
   <defs>
     <linearGradient id={id} x1="0" y1="0" x2="0.7" y2="1">
       <stop stopColor="#ff5849"/><stop offset=".45" stopColor="#ffca45"/>
       <stop offset=".73" stopColor="#36d6b6"/><stop offset="1" stopColor="#5492ff"/>
     </linearGradient>
   </defs>
   <path d={hand} stroke="white" strokeWidth="3.5"/>
   <path d={hand} stroke="#161616" strokeWidth="1.6" fill={'url(#'+id+')'}/>
   <path d="M14.6 12v4m4.6-2.5V17m4.6-1.5V18" stroke="#161616" strokeWidth="1.4" strokeLinecap="round"/>
 </svg>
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
 </>
}

export default function Painting({src,size='view',...rest}){
 const [fallback,setFallback]=useState('')
 const file=src?.startsWith('/images/')?'/variants/'+size+'/'+encodeURIComponent(src.slice(8))+'.webp':src
 return <img {...rest} src={fallback===file?src:file} onError={()=>setFallback(file)} decoding="async"/>
}
