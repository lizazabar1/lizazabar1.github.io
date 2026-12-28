'use client'
import {useState} from 'react'

// Keep the finished painting opaque underneath so the fade never exposes black.
export function ViewerPainting({version, title}) {
 const alt = [title, version.stage].filter(Boolean).join(' — ')
 return <>
   <Painting size="large" src={version.src} alt={alt} draggable={false}/>
   {version.early && <img className="underpainting" src={version.early}
     alt="" aria-hidden="true" draggable={false} fetchPriority="low"
     data-visible={version.active} onLoad={version.onLoad} onError={version.onError}/>}
 </>
}

export default function Painting({src,size='view',...rest}){
 const [fallback,setFallback]=useState('')
 const file=src?.startsWith('/images/')?'/variants/'+size+'/'+encodeURIComponent(src.slice(8))+'.webp':src
 return <img {...rest} src={fallback===file?src:file} onError={()=>setFallback(file)} decoding="async"/>
}
