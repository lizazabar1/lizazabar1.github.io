// Only transform the generated static export. Keep the source catalog intact.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {classify} from '../utils/curation.mjs';

const read = file=>JSON.parse(fs.readFileSync(file,'utf8'));
const write = (file,value)=>fs.writeFileSync(file, JSON.stringify(value,null,2)+'\n');
const site = fileURLToPath(new URL('../',import.meta.url));

export function publishCatalog(root,state) {
  const dir = path.resolve(root);
  if (!fs.existsSync(path.join(dir,'index.html')) || !fs.existsSync(path.join(dir,'_next'))
      || fs.realpathSync(dir) === fs.realpathSync(path.join(site,'public'))) throw Error('Expected a static export');
  const manifest=path.join(dir,'artworks.json');
  const extra=path.join(dir,'additional-paintings.json');
  const images=path.join(dir,'images');
  if (fs.realpathSync(images)!==path.join(fs.realpathSync(dir),'images')) throw Error('Unexpected image path');
  const removed=new Set(state.removed.map(src=>src.toLowerCase()));
  const keep=[];
  for (const art of read(manifest)) {
    if (!/^\/images\/[^/\\:]+\.(jpg|jpeg|webp|png)$/i.test(art.src)) throw Error('Unexpected source '+art.src);
    const file=path.join(images,path.basename(art.src));
    if (removed.has(art.src.toLowerCase())) {
      for (const f of [file,file+'.json']) if(fs.existsSync(f)) fs.unlinkSync(f);
    } else {
      const updated=classify(art,state);
      keep.push(updated);
      if (updated!==art) write(file+'.json',updated.metadata);
    }
  }
  write(manifest,keep);
  write(extra,read(extra).filter(src=>!removed.has(src.toLowerCase())));
}

if (process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  publishCatalog(path.join(site,'dist'),{
    ...read(path.join(site,'lib/curation.json')),
    sales:read(path.join(site,'lib/sales.json'))
  });
}
