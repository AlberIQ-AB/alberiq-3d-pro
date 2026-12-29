import {debit61,enough,reserve} from './c5-usage61.mjs';
import {DatabaseSync} from 'node:sqlite';
import {fileURLToPath} from 'node:url';
import {join,dirname} from 'node:path';
import fs from 'node:fs';
import {randomUUID} from 'node:crypto';
export const root=dirname(fileURLToPath(import.meta.url));
export const work=join(root,'journal');
fs.mkdirSync(work,{recursive:true});
export const db=new DatabaseSync(join(work,'panel.db'));
db.exec('PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS items(k TEXT PRIMARY KEY, v TEXT NOT NULL)');
export function get(k,fallback=null){const row=db.prepare('SELECT v FROM items WHERE k=?').get(k);return row?JSON.parse(row.v):fallback}
export function put(k,v){db.prepare('INSERT OR REPLACE INTO items VALUES (?,?)').run(k,JSON.stringify(v));return v}
export function atomic(fn){db.exec('BEGIN IMMEDIATE');try{const result=fn();db.exec('COMMIT');return result}catch(e){db.exec('ROLLBACK');throw e}}
export function meta(file){
 const id=/^(?:Stand|Plate)-([0-9a-f]{16})\.(?:gcode|3mf)$/.exec(file)?.[1];
 if(!id)return null;
 try{const j=JSON.parse(fs.readFileSync(join(root,'jobs',id+'.json')));return j.filename===file&&j.job===id?j:null}catch{return null}
}
export const initial={id:'petg',name:'PETG',type:'PETG',color:'#8C8C89',grams:1000,remaining:1000,price:null};
export function stock(){return get('stock',[initial])}
export function spool(id){return stock().find(s=>s.id===id)}
export function makeRoll(a,id){
 if(typeof a.name!=='string'||!a.name.trim()||a.name.length>70||!/^#[0-9a-f]{6}$/i.test(a.color)||!['PLA','PETG','TPU','ABS','ASA','PC'].includes(a.type)||![a.grams,a.remaining].every(Number.isFinite)||a.grams<=0||a.grams>10000||a.remaining<0||a.remaining>a.grams||!(a.price===null||Number.isFinite(a.price)&&a.price>=0&&a.price<=50000))throw Error('Kontrollera rullens uppgifter.');

 if(typeof a.color!=='string')throw Error('Kontrollera färgen.');
 const details={};
 for(const k of ['diameter','nozzle','bed']){
  if(a[k]!=null){
   if(typeof a[k]!=='string'||a[k].length>24)throw Error('Kontrollera etikettens uppgifter.');
   details[k]=a[k].trim();
  }
 }
 return {id,name:a.name.trim(),type:a.type,color:a.color,grams:a.grams,remaining:a.remaining,price:a.price,...details};
}
export function saveSpool(a){
 return atomic(()=>{
 const list=stock(),id=a.id||randomUUID(),i=list.findIndex(s=>s.id===id);
 if(a.id&&i<0)throw Error('Okänd rulle.');
 if(i>=0&&list[i].type!==a.type)throw Error('Registrera en ny rulle för ett annat material.');
 const item=makeRoll({...list[i],...a},id);
 const prices=get('prices54',{});
 const rows=prices[id]??[];
 if(!rows.length&&i>=0&&list[i].price!=null)rows.push({at:null,price:list[i].price,grams:list[i].grams});
 if(item.price!=null&&(rows.at(-1)?.price!==item.price||rows.at(-1)?.grams!==item.grams))rows.push({at:Date.now(),price:item.price,grams:item.grams});
 prices[id]=rows.slice(-100);
 put('prices54',prices);
 if(i>=0){
  if(a.previous!==undefined&&a.previous!==list[i].remaining)throw Error('Vikten har ändrats. Öppna lagret igen.');
  list[i]=item;
  if(item.price!=null){
   const history=get('history',[]);
   for(const h of history)if(h.spool===id&&h.used&&h.cost==null)h.cost=Math.round(100*h.used*item.price/item.grams)/100;
   put('history',history);
  }
 }else list.push(item);
 put('stock',list);return item});
}
import {step,eventFor} from './c5-cool.mjs';
export function monitorCooling(s,now,reset){
 if(!get('cooldown'))return;
 return atomic(()=>{
   const p=get('cooldown');
   if(!p)return;
   const next=step(p,s,now,reset);
   if(next?.phase!=='cooled'){put('cooldown',next);return}
   const event={...eventFor(s),jobId:p.id};
   put('cooldown',null);
   put('events',[event,...get('events',[])].slice(0,100));
   return event;
 });
}
export function finish(record,outcome){
 return atomic(()=>{
 const history=get('history',[]);
 if(history.some(h=>h.id===record.id))return false;
 const s=stock(),r=s.find(x=>x.id===record.spool);
 if(outcome==='Klar'&&Array.isArray(record.tools)&&[1,2,3,4].includes(record.tools.length)){
   const parts=record.tools.map(t=>s.find(x=>x.id===t.spool));
   if(parts.every(Boolean)&&new Set(parts).size===record.tools.length){
     let cost=0,priced=true;
     parts.forEach((roll,i)=>{
       const g=record.tools[i].grams;
       roll.remaining=Math.max(0,Math.round((roll.remaining-g)*100)/100);
       record.tools[i].cost=roll.price==null?null:g*roll.price/roll.grams;
       if(roll.price==null)priced=false;else cost+=g*roll.price/roll.grams;
     });
     record.used=record.grams;record.cost=priced?Math.round(cost*100)/100:null;
     put('stock',s);
   }
 }else if(outcome==='Klar'&&r&&record.grams>0){
   r.remaining=Math.max(0,Math.round((r.remaining-record.grams)*100)/100);
   record.used=record.grams;
   record.cost=r.price===null?null:Math.round(100*r.price*record.grams/r.grams)/100;
   put('stock',s);
 }
 if(outcome!=='Klar'){
   let charged=false;
   try{charged=debit61(root,record,s,meta)}catch{record.review61=true}
   if(charged)put('stock',s)
 }
 const end=Date.now();
 put('cooldown',['Klar','Avbruten'].includes(outcome)?{id:record.id,end}:null);
 put('history',[{...record,outcome,end},...history].slice(0,300));put('active',null);
 return true});
}
export function mounts(){
 return get('mounts',{slots:[null,null,null,null],revision:0,log:[]});
}
export function changeMount(a){
 return atomic(()=>{
  const m=mounts(),items=stock();
  if(a.revision!==m.revision)throw Error('En annan ändring har sparats. Uppdatera panelen.');
  if(get('active'))throw Error('Vänta tills utskriften är avslutad.');
  const r=items.find(x=>x.id===a.id);
  if(a.id!==null&&!r)throw Error('Rullen finns inte i lagret.');
  const now=Date.now();
  if(a.action==='weigh'){
   const {gross,tare}=a,net=Math.round((gross-tare)*100)/100;
   if(!r||a.previous!==r.remaining||![gross,tare].every(Number.isFinite)||tare<=0||gross<tare||gross>50000||net>r.grams)throw Error('Kontrollera bruttovikt, tomspole och aktuellt saldo.');
   m.log.unshift({at:now,id:r.id,name:r.name,weighed:true,gross,tare,previous:r.remaining,net});
   r.remaining=net;
   put('stock',items);
  }else if(a.action==='waste'){
   const n=Math.round(a.grams*100)/100;
   if(!r||!Number.isFinite(a.grams)||n<=0||n>r.remaining||a.previous!==r.remaining)throw Error('Kontrollera vikten och uppdatera lagret.');
   r.remaining=Math.round((r.remaining-n)*100)/100;
   put('stock',items);
   m.log.unshift({at:now,name:r.name,id:r.id,waste:n,cost:r.price==null?null:Math.round(n*r.price*100/r.grams)/100});
  }else if(a.action==='assign'){
   if(!Number.isInteger(a.slot)||a.slot<1||a.slot>4)throw Error('Välj munstycke 1–4.');
   if(r&&r.remaining<=0)throw Error('Rullen är tom.');
   const index=a.slot-1,previous=m.slots[index],from=r?m.slots.indexOf(r.id):-1;
   if(previous===a.id)return m;
   if(from>=0)m.slots[from]=null;
   m.slots[index]=a.id;put('mountsEnabled',true);
   m.log.unshift({at:now,slot:a.slot,from:from+1,id:a.id,name:r?.name,removed:items.find(x=>x.id===previous)?.name});
  }else throw Error('Okänd åtgärd.');
  m.log=m.log.slice(0,200);m.revision++;
  return put('mounts',m);
 });
}
export function placement(roll){
 const m=mounts();
 if(!roll||roll.type!=='PETG')return false;
 if(roll.diameter&&Number(roll.diameter.replace(',','.').replace(/\s*mm$/i,''))!==1.75)return false;
 return !get('mountsEnabled')||m.slots[0]===roll.id;
}

export function queue(){
 const folder=join(root,'jobs'),folders=get('folders100',{});
 const active=get('active'),history=get('history',[]),priority=get('priority',[]);
 return fs.readdirSync(folder).filter(n=>/^[a-f0-9]{16}\.json$/.test(n)).map(n=>{
 const id=n.slice(0,16),j=meta('Stand-'+id+'.gcode')||meta('Plate-'+id+'.3mf');
 if(!j)return null;
 const roll=spool(j.spool||'petg');
 j.reserve61=(j.tools||[j]).map(t=>reserve(t.grams));
 let stage=active?.file===j.filename?'Pågår':history.find(h=>h.file===j.filename)?.outcome||(fs.existsSync(join(folder,id+'.start-requested'))?'Start begärd':fs.existsSync(join(folder,id+'.uploaded'))?'Överförd':'Förberedd');
 const entry=folders[id];
 j.rev100=entry?.rev||0;
 j.folder100=['Förberedd','Överförd'].includes(stage)?entry?.to||'queue':['Pågår','Start begärd'].includes(stage)?'queue':'history';
 if(j.folder100==='later')stage='Sparad';
 if(j.folder100==='removed')stage='Borttagen';
 if(j.filename.endsWith('.3mf')){
    if(!Array.isArray(j.tools)||![1,2,3,4].includes(j.tools.length))return null;
    const slots=mounts().slots,rs=j.tools.map(t=>spool(t.spool));
    const valid=new Set(rs).size===j.tools.length&&j.tools.every((t,i)=>Number.isInteger(t.toolId)&&t.toolId>=0&&t.toolId<4&&(!i||t.toolId>j.tools[i-1].toolId)&&t.slotId===t.toolId+1&&Number.isFinite(t.grams)&&t.grams>0&&slots[t.toolId]===t.spool&&rs[i]?.type==='PETG'&&rs[i].color===t.color&&Number(rs[i].diameter?.replace(',','.'))===1.75);
    return {...j,spool:null,placement:valid,enough:valid&&rs.every((r,i)=>enough(r.remaining,j.tools[i].grams)),
     cost:rs.every(r=>r?.price!=null)?rs.reduce((sum,r,i)=>sum+r.price*j.tools[i].grams/r.grams,0):null,
     stage,created:fs.statSync(join(folder,n)).mtimeMs};
 }
 return {...j,spool:roll?.id??j.spool,placement:placement(roll),created:fs.statSync(join(folder,n)).mtimeMs,stage,cost:roll&&roll.price!==null?j.grams*roll.price/roll.grams:null,enough:!!roll&&enough(roll.remaining,j.grams)};
 }).filter(Boolean).sort((a,b)=>priority.indexOf(b.job)-priority.indexOf(a.job)||b.created-a.created)
}
