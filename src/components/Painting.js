'use client'
import {useState} from 'react'
export default function Painting({src,size='view',...rest}){
 const [fallback,setFallback]=useState('')
 const file=src?.startsWith('/images/')?'/variants/'+size+'/'+encodeURIComponent(src.slice(8))+'.webp':src
 return <img {...rest} src={fallback===file?src:file} onError={()=>setFallback(file)} decoding="async"/>
}
