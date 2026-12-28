// A release is constructed from public artwork fields only. Never serialize a journal record.
export const fields=['src','ref','title','en','technique','techEn','year','month','height','width','kind','additional','sold','home','position','night','red','book','hidden','sequence','px','py','parts']
export function clean(w){
 const result={}
 for(const key of fields){
   const v=w[key]
   if(key==='month'){
     // Keep older releases and year-only entries byte-compatible.
     if(v===undefined||v==='')continue
     if(typeof v!=='string'||!/^(0[1-9]|1[0-2])$/.test(v)||!w.year)throw Error('month')
   }else if(['additional','sold','night','red','book','hidden'].includes(key)){
     if(typeof v!=='boolean')throw Error(key)
   }else if(['home','position','sequence','px','py','parts'].includes(key)){
     if(!Number.isSafeInteger(v)||v<0||v>(key==='parts'?12:1000000))throw Error(key)
   }else if(typeof v!=='string'||v.length>250||/[\u0000-\u001f]/.test(v))throw Error(key)
   result[key]=v
 }
 if(!/^\/images\/[a-zA-Z0-9_. ()-]+\.jpe?g$/i.test(w.src)||!['Oil','Mixed technique','Additional'].includes(w.kind))throw Error('image')
 if(w.parts&&!/^\/images\/art-[0-9a-f]{32}\.jpg$/.test(w.src))throw Error('upload')
 if(!/^(\d{4})?$/.test(w.year)||![w.width,w.height].every(s=>/^(\d{1,5}([.,]\d{1,3})?)?$/.test(s)))throw Error('dimensions')
 return result
}
export function release(draft){
 const items=draft.map(clean).filter(w=>!w.hidden)
 if(!items.some(w=>w.home)||new Set(items.map(w=>w.src.toLowerCase())).size!==items.length)throw Error('home')
 const body=JSON.stringify(items)
 if(new TextEncoder().encode(body).length>880000)throw Error('size')
 return body
}
export function manifest(items){
 const artworks=items.map(w=>({
   src:w.src,metadata:{
    title:{he:w.title,en:w.en},technique:{he:w.technique,en:w.techEn},width:w.width,height:w.height,year:w.year,
    ...(w.month?{month:w.month}:{}),
    categories:[w.kind,...(w.home?['Best']:[])],reference:w.ref,sold:w.sold,
    pixelWidth:w.px||undefined,pixelHeight:w.py||undefined,
    homeOrder:w.home,position:w.position,
    ...(w.book?{series:'lighthouse',sequence:w.sequence||undefined}:{})
   }
 }))
 const paths=filter=>items.filter(filter).map(w=>w.src)
 return {artworks,additional:paths(w=>w.additional&&!w.book),series:{night:paths(w=>w.night),'red-flowers':paths(w=>w.red)}}
}
