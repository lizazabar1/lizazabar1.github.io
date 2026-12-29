// Technical, colour-managed delivery renditions. Never change the source files.
import fs from 'node:fs'
import sharp from 'sharp'
import path from 'node:path'
import {createHash} from 'node:crypto'
const root=process.argv[2]||'dist'
const items=JSON.parse(fs.readFileSync(path.join(root,'artworks.json')))
const specs={small:[300,82],view:[1120,88],large:[3500,95]}
const total={original:0,small:0,view:0,large:0}
const cache=path.resolve('.next/cache/painting-webp-v1')
fs.mkdirSync(cache,{recursive:true})
for(const size in specs)fs.mkdirSync(path.join(root,'variants',size),{recursive:true})
sharp.concurrency(2)
const queue=items.slice()
async function worker(){
 while(queue.length){
  const {src}=queue.pop()
  if(!/^\/images\/[a-z0-9_. ()-]+\.jpe?g$/i.test(src))throw Error('Unexpected source')
  const buf=fs.readFileSync(path.join(root,src))
  total.original+=buf.length
  const key=createHash('sha256').update(buf).digest('hex')
  const image=sharp(buf,{limitInputPixels:90000000}).rotate().toColourspace('srgb')
  const {width,height,orientation}=await image.metadata()
  const [w,h]=orientation>=5?[height,width]:[width,height]
  for(const [name,[limit,quality]] of Object.entries(specs)){
    const out=path.join(root,'variants',name,path.basename(src)+'.webp')
    const tmp=path.join(cache,key+'-'+limit+'-'+quality+'.webp')
    if(!fs.existsSync(tmp))await image.clone().resize(limit,limit,{fit:'inside',withoutEnlargement:true})
      .webp({quality,effort:4,smartSubsample:true}).toFile(tmp)
    fs.copyFileSync(tmp,out)
    const d=await sharp(out).metadata()
    if(d.format!=='webp'||Math.max(d.width,d.height)!==Math.min(limit,Math.max(w,h))||
       Math.abs(d.width*h-d.height*w)>Math.max(w,h))throw Error('Dimensions: '+src)
    total[name]+=fs.statSync(out).size
  }
 }
}
await Promise.all([worker(),worker()])
console.log('Verified',items.length,'paintings in all three sizes',total)

// Use the aligned originals for the viewer only. Thumbnails use the same
// size limits as the corresponding finished paintings.
const stages=path.join(root,'underpaint')
for(const size of ['small','view']){
 const [limit,quality]=specs[size]
 const folder=path.join(root,'variants',size,'underpaint')
 fs.mkdirSync(folder,{recursive:true})
 for(const file of fs.readdirSync(stages).filter(f=>f.endsWith('.webp'))){
   await sharp(path.join(stages,file)).resize(limit,limit,{fit:'inside',withoutEnlargement:true})
     .webp({quality,effort:4,smartSubsample:true}).toFile(path.join(folder,file))
 }
}

