// Local-only preview. The published static site has no save endpoint.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {empty,revise} from '../utils/curation.mjs';

const site = fileURLToPath(new URL('../', import.meta.url));
const root = path.join(site, 'studio-dist');
const testing = process.argv.includes('--test-selection');
const port = testing ? 8762 : 8761;
const host = '127.0.0.1:'+port;
const list = testing ? path.join(root,'test-selection.json') : path.join(site,'public/additional-paintings.json');
const changes = testing ? path.join(root,'test-curation.json') : path.join(site,'lib/curation.json');
const sales = testing ? path.join(root,'test-sales.json') : path.join(site,'lib/sales.json');
const read = file => JSON.parse(fs.readFileSync(file,'utf8'));
const sources = new Map(read(path.join(root,'artworks.json')).map(item=>[item.src,item]));
if (testing && !fs.existsSync(list)) fs.writeFileSync(list,'[]');
if (testing && !fs.existsSync(changes)) fs.writeFileSync(changes,JSON.stringify(empty));
if (testing && !fs.existsSync(sales)) fs.writeFileSync(sales,'{}');
const files = new Set(fs.readdirSync(root,{recursive:true,withFileTypes:true})
  .filter(f=>f.isFile()).map(f=>path.relative(root,path.join(f.parentPath,f.name)).replaceAll('\\','/')));
const types = {'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css',
  '.txt':'text/plain; charset=utf-8','.woff2':'font/woff2','.json':'application/json',
  '.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml','.ico':'image/x-icon'};

http.createServer(async (req,res)=>{
  const fail = code => { res.writeHead(code); res.end(); };
  if (req.headers.host !== host) return fail(403);
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Frame-Options','DENY');
  let file;
  try { file=decodeURIComponent(req.url.split('?')[0].slice(1)) || 'index.html'; }
  catch { return fail(400); }
  if (file === 'additional-paintings.json') {
    try {
      if (req.method==='POST') {
        if (req.headers.origin !== 'http://'+host || req.headers['content-type'] !== 'application/json') return fail(403);
        let body='';
        req.setEncoding('utf8');
        for await (const chunk of req) {
          body+=chunk;
          if (body.length>2048) return fail(413);
        }
        const change=JSON.parse(body);
        const {src, selected}=change;
        if (!sources.has(src)) return fail(400);
        let target=changes, data;
        if (typeof change.sold === 'boolean') {
          target=sales;
          data=read(sales);
          if (Boolean(sources.get(src).metadata.sold) === change.sold) delete data[src];
          else data[src]=change.sold;
        } else if (typeof selected === 'boolean') {
          target=list;
          const choices=new Set(read(list));
          if (selected) choices.add(src);
          else choices.delete(src);
          data=[...choices];
        } else {
          data=revise(read(changes),sources.get(src),change);
        }
        fs.writeFileSync(target+'.tmp',JSON.stringify(data,null,2)+'\n');
        fs.renameSync(target+'.tmp',target);
      } else if (req.method!=='GET') return fail(405);
      const selected={selected:read(list), ...read(changes), sales:read(sales)};
      res.writeHead(200,{'Content-Type':'application/json','X-Local-Selection':'1'});
      res.end(JSON.stringify(selected));
    } catch (error) { console.error(error.message); fail(500); }
    return;
  }
  if (req.method!=='GET' && req.method!=='HEAD') return fail(405);
  if (!files.has(file)) file+='.html';
  if (!files.has(file)) return fail(404);
  res.writeHead(200,{'Content-Type':types[path.extname(file).toLowerCase()]||'application/octet-stream'});
  fs.createReadStream(path.join(root,file)).on('error',()=>res.destroy()).pipe(res);
}).listen(port,'127.0.0.1',()=>console.log('http://'+host+'/oil'));
