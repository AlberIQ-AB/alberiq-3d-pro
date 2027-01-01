import {community151,destination151} from './c5-community.mjs';
import {get,put,atomic} from './c5-store.mjs';
import {pages,csp} from './c5-web.mjs';
import http from 'node:http';
import fs from 'node:fs';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {secondaryCamera} from './c5-secondary.mjs';
import {camera} from './c5-camera.mjs';
const dir=dirname(fileURLToPath(import.meta.url));
const file=name=>join(dir,name);
const settings=JSON.parse(fs.readFileSync(file('private.json'),'utf8'));
const {hostName,login}=settings;
const serve=pages(settings);
const usage=community151({get,put,atomic,endpoint:destination151(settings)});
const owner=login?.trim().toLowerCase();
if(!owner||!hostName||!/^[a-z0-9.-]+$/.test(hostName))throw Error('Set hostName and login in private.json');
const secure=true;
const hub=secure?await import('./c5-hub.mjs'):null;
if(hub)hub.observeLab();
const host='127.0.0.1',port=18715;
const authority=hostName;
const origin='https://'+authority;
const ps='pwsh';
let cached=0,latest,pending;
async function readStatus(){
  if(Date.now()-cached<3500)return latest;
  if(pending)return pending;
  pending=(async()=>{
    const {stdout}=await promisify(execFile)(ps,['-NoProfile','-NonInteractive','-Command',"& './Creator5Pro.ps1' Status | ConvertTo-Json -Compress -Depth 6"],{cwd:dir,windowsHide:true,timeout:14500});
    const info=JSON.parse(stdout);
    const id=/^(?:Stand|Plate)-([0-9a-f]{16})\.(?:gcode|3mf)$/.exec(info.printFileName)?.[1];
    if(id && fs.existsSync(file('jobs/'+id+'.json'))){
      const j=JSON.parse(fs.readFileSync(file('jobs/'+id+'.json'),'utf8'));
      if(j.filename===info.printFileName)info.job={model:j.model,material:j.material,grams:j.grams,layer:j.layer_mm,nozzle:j.nozzle_C,bed:j.bed_C,support:j.support};
    }
    cached=Date.now();latest=JSON.stringify(info);return latest;
  })();
  try{return await pending}finally{pending=null}
}
function videoStream(open){
const listeners=new Set();
let stop;
return function stream(res){
  if(listeners.size>=5){res.writeHead(429).end();return}
  res.writeHead(200,{'Content-Type':'application/octet-stream'});res.flushHeaders();
  listeners.add(res);
  res.on('close',()=>{
    if(listeners.delete(res)&&!listeners.size){
      const cancel=stop;
      stop=null;
      cancel?.();
    }
  });
  if(!stop)stop=open(jpg=>{
    const len=Buffer.alloc(4);len.writeUInt32BE(jpg.length);
    for(const client of listeners){
      if(client.writableNeedDrain)continue;
      client.write(len);client.write(jpg);
    }
  },()=>{stop=null;for(const client of listeners)client.end();listeners.clear()});
}
}
const stream=videoStream(camera);
const second=settings.secondaryCamera===true ? videoStream(secondaryCamera) : null;
const server=http.createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('Content-Security-Policy',csp);
  const allowed=req.socket.remoteAddress===host && req.headers['tailscale-user-login']?.toLowerCase()===owner;
  if(!allowed||req.headers.host!==authority||(req.headers.origin&&req.headers.origin!==origin))return res.writeHead(403).end();
  if(req.url.startsWith('/creator5/'))req.url=req.url.slice(9);
  if(req.url==='/community151')return usage.route(req,res,origin);
  if(req.url==='/'&&req.method==='GET')void usage.visit().catch(()=>{});
  if(serve(req,res))return;
  if(settings.control!==true&&['/control','/launch'].includes(req.url))return res.writeHead(403).end();
  if(secure&&!['/','/status','/camera','/camera-secondary'].includes(req.url))return hub.route(req,res,origin);
  if(req.method!=='GET')return res.writeHead(403).end();
  if(req.headers['x-panel']!=='tailscale')return res.writeHead(403).end();
  if(req.url==='/camera-secondary')return second?second(res):res.writeHead(404).end();
  if(req.url==='/camera')return stream(res);
  if(req.url==='/status'){
    try{const data=await readStatus();res.writeHead(200,{'Content-Type':'application/json'}).end(data)}
    catch{res.writeHead(503).end()}
    return;
  }
  res.writeHead(404).end();
});
server.listen(port,host);
