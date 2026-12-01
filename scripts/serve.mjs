import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {watch} from 'node:fs';
import path from 'node:path';
import {build,output,root} from './build.mjs';

const config=await build();
const host=process.env.HOST||'127.0.0.1';
const port=Number(process.env.PORT||4173);
const base=config.base?'/'+config.base:'';
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2','.json':'application/json; charset=utf-8','.xml':'application/xml; charset=utf-8','.txt':'text/plain; charset=utf-8'};
const server=createServer(async(req,res)=>{
  try{
    if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{'Allow':'GET, HEAD'});return res.end();}
    const url=new URL(req.url,'http://localhost');
    let pathname=decodeURIComponent(url.pathname);
    if(base&&!(pathname===base||pathname.startsWith(base+'/'))){res.writeHead(404);return res.end('Not found');}
    if(base)pathname=pathname.slice(base.length)||'/';
    const requested=path.resolve(output,'.'+pathname);
    if(requested!==output&&!requested.startsWith(output+path.sep)){res.writeHead(403);return res.end('Forbidden');}
    let target=requested;
    try{
      const info=await stat(target);
      if(info.isDirectory()){
        if(!url.pathname.endsWith('/')){res.writeHead(301,{'Location':url.pathname+'/'+url.search});return res.end();}
        target=path.join(target,'index.html');
      }
      const body=await readFile(target);
      res.writeHead(200,{'Content-Type':mime[path.extname(target)]||'application/octet-stream','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});
      res.end(req.method==='HEAD'?undefined:body);
    }catch(error){
      if(!['ENOENT','ENOTDIR'].includes(error.code))throw error;
      res.writeHead(404,{'Content-Type':'text/html; charset=utf-8'});
      res.end(req.method==='HEAD'?undefined:await readFile(path.join(output,'404.html')));
    }
  }catch(error){res.writeHead(error instanceof URIError?400:500);res.end('Request could not be completed');}
});
server.listen(port,host,()=>console.log(`Local: http://${host}:${port}${base}/`));
server.on('error',error=>{console.error(error.message);process.exit(1);});
if(process.argv.includes('--dev')){
  let timer;
  let rebuilding=false;
  watch(path.join(root,'src'),{recursive:true},()=>{
    clearTimeout(timer);
    timer=setTimeout(async()=>{
      if(rebuilding)return;
      rebuilding=true;
      try{await build();console.log('Updated. Reload the page to see changes.');}catch(e){console.error(e.message);}finally{rebuilding=false;}
    },180);
  });
}
process.on('SIGINT',()=>server.close(()=>process.exit(0)));
