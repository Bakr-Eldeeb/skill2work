import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve,extname,sep} from 'node:path';
const root=fileURLToPath(new URL('../dist/skill2work/browser/',import.meta.url)).replace(/[/\\]$/,'');
const port=Number(process.env.PORT??4200);
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.ico':'image/x-icon','.woff2':'font/woff2','.woff':'font/woff'};
const server=createServer(async(req,res)=>{
 try {
  const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
  let file=resolve(root,'.'+path);
  if(file!==root&&!file.startsWith(root+sep)){res.writeHead(403);res.end();return;}
  if(!(await stat(file).catch(()=>null))?.isFile())file=resolve(root,'index.html');
  const info=await stat(file);
  const etag='"'+info.size.toString(16)+'-'+Math.floor(info.mtimeMs).toString(16)+'"';
  const immutable=/[-.][A-Z0-9]{8}\.(?:js|css|woff2?|svg|webp|png)$/i.test(file);
  const cacheControl=path.includes('/assets/demo-profile/')?'private, no-store':immutable?'public, max-age=31536000, immutable':file.endsWith('index.html')||file.endsWith('s2w-cache.js')?'no-cache':'public, max-age=3600, must-revalidate';
  const headers={'Content-Type':types[extname(file)]??'application/octet-stream','X-Content-Type-Options':'nosniff','Cache-Control':cacheControl,'ETag':etag};
  if(req.headers['if-none-match']===etag){res.writeHead(304,headers);res.end();return;}
  const body=await readFile(file);res.writeHead(200,headers);res.end(req.method==='HEAD'?undefined:body);
 }catch{res.writeHead(500);res.end('Preview not found. Extract the ZIP fully and run again.');}
});
server.on('error', error => { if(error.code==='EADDRINUSE') console.error('Port '+port+' is already in use. In Windows CMD: set PORT=4201 && node scripts/local-preview.mjs'); else console.error(error.message); process.exitCode=1; });
server.listen(port,'127.0.0.1',()=>console.log('Skill2Work local preview: http://localhost:'+port+' — press Ctrl+C to stop.'));
