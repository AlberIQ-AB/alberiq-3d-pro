import fs from 'node:fs';
import {join} from 'node:path';

export function care54(a,{stock,atomic,get,put}){
 return atomic(()=>{
  const rows=get('care54',{}),r=stock().find(r=>r.id===a.id);
  if(!r||!Number.isInteger(a.limit)||a.limit<0||a.limit>r.grams||typeof a.buy!=='boolean')throw Error('Kontrollera rulle och varningsgräns.');
  const old=rows[r.id]||{};
  if((old.rev||0)!==a.rev)throw Error('Rullen har ändrats. Öppna den igen.');
  const today=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Stockholm'});
  for(const d of [a.opened,a.dried]){
   if(d!==''&&(typeof d!=='string'||!/^20\d\d-\d\d-\d\d$/.test(d)||!Number.isFinite(Date.parse(d))||new Date(d).toISOString().slice(0,10)!==d||d>today))throw Error('Kontrollera datum.');
  }
  if(a.dried&&a.opened&&a.dried<a.opened)throw Error('Torkning före öppning.');
  rows[r.id]={limit:a.limit,buy:a.buy,opened:a.opened,dried:a.dried,rev:a.rev+1};
  put('care54',rows);
  return rows[r.id];
 });
}

export function prepare54(a,raw,dir,mount,rolls,approved){
 if(a.rev!==mount.revision)throw Error('Rullarna har flyttats. Öppna plattan igen.');
 if(!Array.isArray(a.files)||!a.files.length||a.files.length>16||!Array.isArray(a.items)||!a.items.length||a.items.length>24)throw Error('Välj högst 16 filer och 24 delar.');
 let off=0;
 a.files.forEach(({ext,size},i)=>{
  if(!['stl','3mf'].includes(ext)||!Number.isSafeInteger(size)||size<=0||off+size>raw.length)throw Error('Kontrollera filerna.');
  fs.writeFileSync(join(dir,'part'+i+'.'+ext),raw.subarray(off,off+size));
  off+=size;
 });
 if(off!==raw.length)throw Error('Filstorleken stämmer inte.');
 const ids=[...new Set(a.items.map(m=>m.tool))].sort((a,b)=>a-b);
 const parts=ids.map(toolId=>{
  const r=rolls.find(s=>s.id===mount.slots[toolId]);
  if(!Number.isInteger(toolId)||toolId<0||toolId>3||!r||r.type!=='PETG'||Number(r.diameter?.replace(',','.'))!==1.75||!/^#[\da-f]{6}$/i.test(r.color))throw Error('Välj monterad PETG 1,75 mm.');
  return {toolId,id:r.id,type:r.type,color:r.color,ext:'demo'};
 });
 if(new Set(parts.map(p=>p.id)).size!==parts.length)throw Error('Kontrollera rullplacering.');
 const layout=a.items.map(({file,angle,x,y,tool})=>{
  if(!Number.isInteger(file)||!a.files[file]||!Number.isInteger(angle)||angle<0||angle>=360||!(x===null&&y===null||[x,y].every(v=>Number.isFinite(v)&&v>=0&&v<256)))throw Error('Kontrollera placering och rotation.');
  return {file,ext:a.files[file].ext,angle,x,y,index:ids.indexOf(tool)};
 });
 const profiles=parts.map(p=>a.calibrated?approved(rolls.find(r=>r.id===p.id)):null);
 const beds=new Set(profiles.filter(Boolean).map(p=>p.bed));
 if(beds.size>1)throw Error('Profilerna kräver olika bäddtemperaturer. Välj standard eller dela upp jobbet.');
 const recipe={mode:'standard',process:{bed:[...beds][0]??75,outer:40,top:30,small:20,radius:5,wallAccel:2000,topAccel:1000,walls:4,shell:5,fill:30},
 rolls:profiles.map(p=>({first:p?.temp??240,temp:p?.temp??235,flow:p?.flow??.98,speed:p?.speed??7,fan:p?.fan??70}))};
 return {mode:'aligned',layout,parts,ids,compact:true,recipe,preview:a.preview===true};
}
