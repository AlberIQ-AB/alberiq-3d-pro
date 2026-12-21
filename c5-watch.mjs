import {live,update} from './c5-energy.mjs';
import {monitorCooling,get,put,root,work,meta,finish,spool} from './c5-store.mjs';
import {notify,send} from './c5-alert.mjs';
import {camera} from './c5-camera.mjs';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {join} from 'node:path';
import {homedir} from 'node:os';
import fs from 'node:fs';
import jpeg from 'jpeg-js';
const ps='pwsh';
const capture=()=>new Promise(resolve=>{const stop=camera(jpg=>{resolve(jpg);stop()},()=>resolve(null))});
let prev,fail=0,camFail=0,anomalies=0,lastPic=0,lastAlert=0,baseline,unchanged=0,lastLayer,previousState='',lastError='',idle=0;
function inspect(jpg){
 const {data,width:w,height:h}=jpeg.decode(jpg,{maxResolutionInMP:3,maxMemoryUsageInMB:48});
 const vals=[];let edges=0,total=0;
 for(let y=Math.floor(h*.38);y<h*.60;y+=2)for(let x=Math.floor(w*.32);x<w*.69;x+=2){
  const i=4*(y*w+x),v=data[i+1];vals.push(v);total+=v;
  if(Math.abs(v-data[i+9])>42||Math.abs(v-data[i+8*w+1])>42)edges++;
 }
 return {light:total/vals.length,edges:edges/vals.length,vals}
}
function saveFrame(r,jpg){
 const folder=join(work,String(r.id));fs.mkdirSync(folder,{recursive:true});
 const num=r.frames||0;
 if(num>=900)return;
 fs.writeFileSync(join(folder,num+'.jpg'),jpg);r.frames=num+1;
 const f=inspect(jpg);
 if(!baseline){baseline=f;return}
 const change=f.vals.reduce((n,v,i)=>n+(Math.abs(v-baseline.vals[i])>50),0)/f.vals.length;
 const unusual=f.light<12||f.light>244||change>.49||f.edges>Math.max(.115,baseline.edges*2.7);
 anomalies=unusual?anomalies+1:0;
 if(!unusual)baseline=f;
 if(anomalies>=3&&Date.now()-lastAlert>600000){
  lastAlert=Date.now();notify('Kontrollera kameran','Stora eller ihållande bildförändringar. Kontrollera att modellen sitter fast.',r.id+'/'+num);
  baseline=f;anomalies=0;
 }
}
function cleanup(){
 const dirs=fs.readdirSync(work).filter(n=>/^\d{13}$/.test(n)).sort().reverse();
 for(const d of dirs.slice(10)){
  const dir=join(work,d);
  if(!fs.lstatSync(dir).isDirectory())continue;
  for(const name of fs.readdirSync(dir))if(/^\d+\.jpg$|^film\.mp4$/.test(name))fs.unlinkSync(join(dir,name));
 }
}
let freshStart=true;
async function tick(){
 const {stdout}=await promisify(execFile)(ps,['-NoProfile','-NonInteractive','-Command',"& './Creator5Pro.ps1' Status | ConvertTo-Json -Compress -Depth 6"],{cwd:root,windowsHide:true,timeout:14500});
 const s=JSON.parse(stdout),now=Date.now(),state=s.status;
 const active=['printing','pause','paused','pausing','resuming'].includes(state);
 const cooled=monitorCooling(s,now,freshStart||fail>0);
 freshStart=false;
 if(cooled)void Promise.allSettled(get('subs',[]).map(sub=>send(sub,cooled)));
 if(fail>=4)notify('Kontakt återställd','Skrivaren svarar igen.');
 fail=0;put('heartbeat',now);
 const points=get('points',[]);points.push([now,...s.nozzleTemps,s.platTemp,s.chamberTemp]);put('points',points.slice(-360));
 let r=get('active');
 if(s.errorCode&&s.errorCode!='0'&&s.errorCode!==lastError)notify('Skrivarfel','Kontrollera skrivaren. Felkod '+s.errorCode,r?.frames?r.id+'/'+(r.frames-1):null);
 lastError=s.errorCode;
 if(r&&active&&s.printFileName&&r.file!==s.printFileName){if(r.energy)r.energy.partial=true;finish(r,'Bytt jobb');r=null}
 if(active&&s.printFileName&&!r){
  const j=meta(s.printFileName);
  r={id:now,file:s.printFileName,name:j?.model||s.printFileName,tools:j?.tools,tower:j?.tower,changes:j?.changes,spool:j&&!j.tools?(j.spool||'petg'):null,grams:j?.grams||0,start:now,frames:0,partial:s.printLayer>1};
  baseline=null;prev=null;lastPic=0;lastLayer=-1;anomalies=0;unchanged=0;
  notify('Utskrift pågår',r.name);
  cleanup()
 }
 if(r&&active){
  idle=0;update(r,live());
  if(['paused','pause'].includes(state)&&previousState!==state)notify('Utskriften pausad',r.name);
  if(r.layer>0&&s.printLayer===r.layer&&s.printProgress===r.progress&&state==='printing')unchanged++;else unchanged=0;
  if(unchanged===60)notify('Kontrollera utskriften','Inga framsteg har registrerats på minst tio minuter.');
  r.layer=s.printLayer;r.layers=s.targetPrintLayer;r.progress=s.printProgress;r.seconds=s.printDuration;
  if(s.printLayer>0&&state==='printing'&&now-lastPic>=29000){
    lastPic=now;
    let jpg;
    try{jpg=await capture();if(jpg){saveFrame(r,jpg);camFail=0;lastLayer=s.printLayer}}catch{jpg=null}
    if(!jpg&&++camFail===3)notify('Kameran svarar inte','Kontrollera kameran och nätverket.');
  }
  put('active',r)
 }else if(r&&['ready','idle','done','completed','finished','cancelled','canceled','cancel','complete','finish'].includes(state)){
  if(++idle===1){const m=live();update(r,m);if(m.kWh==null)r.energy.partial=true;put('active',r)}
  if(idle>=2){
   const done=!state.startsWith('cancel')&&(!s.errorCode||s.errorCode==='0')&&(['completed','done','finished','complete','finish'].includes(state)||r.progress>=.995||r.layers>0&&r.layer>=r.layers);
   const result=done?'Klar':state.startsWith('cancel')?'Avbruten':'Avslutad – kontrollera resultatet';
   if(finish(r,result)){
    notify(result,r.name,r.frames?r.id+'/'+(r.frames-1):null);
    const roll=spool(r.spool);if(roll&&roll.remaining<100)notify('Lite filament kvar',roll.name+' · cirka '+Math.round(roll.remaining)+' g');
   }
  }
 }else idle=0;
 previousState=state
}
async function loop(){
 try{await tick()}catch{if(++fail===4)notify('Ingen kontakt','Kontrollera att skrivaren är på och ansluten.')}
 setTimeout(loop,10000)
}
import net from 'node:net';
const lock=net.createServer(c=>c.destroy());
lock.on('error',e=>{if(e.code==='EADDRINUSE')process.exit(0);else throw e});
lock.listen(18717,'127.0.0.1',loop);
