import fs from 'node:fs'
import {release,manifest} from '../utils/manifest.mjs'
import sharp from 'sharp'
const api='https://firestore.googleapis.com/v1/projects/liza-art-journal-d71a/databases/(default)/documents/'
const get=async path=>{
 const r=await fetch(api+path,{signal:AbortSignal.timeout(25000),redirect:'error'})
 if(!r.ok)throw Error('Missing published artwork: '+r.status)
 return (await r.json()).fields
}
const seed=process.argv[2]==='--seed'
const doc=seed?null:await get('published/current')
const version=seed?1:Number(doc.revision.integerValue)
const body=seed?fs.readFileSync('../../sales-cloud/seed.json','utf8').trim():doc.body.stringValue
const items=JSON.parse(body)
if(!Number.isSafeInteger(version)||version<1||release(items)!==body)throw Error('Invalid public snapshot')
const write=(p,value)=>fs.writeFileSync(p,JSON.stringify(value,null,2)+'\n')
for(const w of items){
 const file='public'+w.src
 if(fs.existsSync(file))continue
 if(!w.parts)throw Error('Image missing')
 const buffers=[]
 for(let i=0;i<w.parts;i++){
  const data=await get('uploads/'+w.src.slice(8)+'/pieces/'+i)
  buffers.push(Buffer.from(data.image.bytesValue,'base64'))
 }
 const input=Buffer.concat(buffers)
 const probe=sharp(input,{limitInputPixels:20000000})
 const info=await probe.metadata()
 if(info.format!=='jpeg'||info.width!==w.px||info.height!==w.py||info.exif||info.xmp)throw Error('Unexpected image')
 await probe.stats()
 fs.writeFileSync(file,input,{flag:'wx'})
}
const data=manifest(items)
write('public/artworks.json',data.artworks)
write('public/additional-paintings.json',data.additional)
write('lib/oil-series.json',data.series)
write('public/release.json',{version})
console.log('Public version',version,'paintings',items.length)
