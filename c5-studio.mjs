import fs from 'node:fs';
import {join} from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {root,get,queue,mounts} from './c5-store.mjs';
const exec=promisify(execFile);
const getJob=id=>{
 if(typeof id!=='string'||!/^[a-f0-9]{16}$/.test(id))throw Error('Ogiltigt jobb.');
 const j=queue().find(j=>j.job===id);
 if(!j)throw Error('Jobbet saknas.');
 return j;
};
const pathFor=(id,ext)=>join(root,'jobs',id+'.'+ext);
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
function verified(j){
 const raw=fs.readFileSync(pathFor(j.job,'gcode'));
 if(j.sha256!==hash(raw)||j.sha256.slice(0,16)!==j.job)throw Error('Jobbfilen har ändrats.');
 return raw;
}
export function repeat(id){
 const j=getJob(id);
 if(!['Klar','Avbruten','Avslutad – kontrollera resultatet'].includes(j.stage))throw Error('Välj en avslutad utskrift.');
 const original=JSON.parse(fs.readFileSync(pathFor(id,'json'),'utf8'));
 const raw=Buffer.concat([verified(j),Buffer.from('\n; Copy '+randomUUID()+'\n')]);
 const sha256=hash(raw),job=sha256.slice(0,16);
 const meta={...original,job,sha256,filename:'Stand-'+job+'.gcode',copyOf:id};
 fs.writeFileSync(pathFor(job,'gcode'),raw,{flag:'wx',mode:0o600});
 fs.copyFileSync(pathFor(id,'png'),pathFor(job,'png'),fs.constants.COPYFILE_EXCL);
 fs.writeFileSync(pathFor(job,'json'),JSON.stringify(meta),{flag:'wx',mode:0o600});
 return {job};
}
let cached;
export function layer(id,number){
 const j=getJob(id);
 if(!Number.isInteger(number)||number<1||number>j.layers)throw Error('Okänt lager.');
 if(cached?.id!==id){
  const raw=verified(j),indices=[];
  let i=0;
  while((i=raw.indexOf(';LAYER_CHANGE',i))>=0){indices.push(i);i+=13}
  if(j.layers!==indices.length)throw Error('Lagerdata saknas.');
  indices.push(raw.length);
  cached={id,raw,indices};
 }
 const {raw,indices}=cached;
 return trace(raw.toString('utf8',indices[number-1],indices[number]));
}
export function trace(text){
 const paths=[];let x,y,support=0;
 for(const line of text.split('\n')){
  if(line.startsWith(';TYPE:'))support=Number(/support/i.test(line));
  if(!/^G[123] /.test(line))continue;
  const args=Object.fromEntries([...line.split(';')[0].matchAll(/([XYEIJ])([-+.\d]+)/g)].map(m=>[m[1],+m[2]]));
  const nx=args.X??x,ny=args.Y??y;
  if(x!=null&&y!=null&&args.E>0&&(args.X!=null||args.Y!=null)){
   const seg=[support,x,y,nx,ny];
   if(line[1]!=='1'&&(args.I!=null||args.J!=null))seg.push(x+(args.I??0),y+(args.J??0),line[1]==='2');
   paths.push(seg);
  }
  x=nx;y=ny;
 }
 return paths;
}
async function call(action,id){
 const cmd="& './Creator5Pro.ps1' -Action "+action+" -Job '"+id+"'"+(action==='Start'?" -Confirmation 'START "+id+"'":'')+" | ConvertTo-Json -Compress -Depth 6";
 try{
  const {stdout}=await exec('pwsh',['-NoProfile','-NonInteractive','-Command',cmd],{cwd:root,timeout:65000});
  return JSON.parse(stdout);
 }catch{throw Error('Kunde inte bekräfta åtgärden. Kontrollera skrivaren innan du försöker igen.')}
}
export function launcher(invoke=call){
 let token=null,busy=false;
 const check=async id=>{
  const j=getJob(id);
  if(!['Förberedd','Överförd'].includes(j.stage)||get('active')||fs.existsSync(pathFor(id,'start-requested')))throw Error('Jobbet kan inte startas nu.');
  if(!j.enough||!j.placement||mounts().slots[0]!==j.spool)throw Error('Kontrollera rullval och mängd för M1.');
  const result=await invoke('Check',id);
  if(result.job?.sha256!==j.sha256||!Array.isArray(result.blocks)||result.blocks.length||result.door!=='close'||!['ready','idle'].includes(result.status)||result.stock?.placement!==true||result.stock?.enough!==true)throw Error('Kontrollera lucka, PETG i M1, viloläge och eventuella skrivarfel.');
  return j;
 };
 return async a=>{
  if(busy)throw Error('En kontroll eller start pågår redan.');
  busy=true;
  try{
   if(a.action==='check'){
    token=null;
    const j=await check(a.job);
    token={id:j.job,nonce:randomUUID(),until:Date.now()+90000,revision:mounts().revision};
    return {nonce:token.nonce,seconds:90};
   }
   const t=token;token=null;
   if(a.action!=='start'||!t||t.nonce!==a.nonce||t.id!==a.job||a.attended!==true||a.clear!==true||a.material!==true||a.confirm!=='START'||Date.now()>t.until||t.revision!==mounts().revision)throw Error('Bekräfta jobbet på nytt.');
   const j=await check(t.id);
   if(j.stage==='Förberedd'){
    const upload=await invoke('Upload',t.id);
    if(upload.uploaded!==j.filename||upload.started!==false)throw Error('Överföring ej bekräftad.');
   }
   await check(t.id);
   if(Date.now()>t.until||t.revision!==mounts().revision)throw Error('Kontrollen har gått ut. Kontrollera på nytt.');
   const result=await invoke('Start',t.id);
   if(result.startAccepted!==j.filename)throw Error('Kontrollera status vid skrivaren.');
   return {accepted:true};
  }finally{busy=false}
 };
}
export const launch=launcher();
