import {randomUUID} from 'node:crypto';
import {spawn} from 'node:child_process';
import {join} from 'node:path';
import {root,stock,atomic,get,put,makeRoll} from './c5-store.mjs';

const types=['PETG','PLA','ABS','ASA','TPU','PC'];
const material=s=>s.toUpperCase().match(/PETG|PLA|ABS|ASA|TPU/)?.[0]||(/(?:^|TRANSPARENT|[^A-Z])PC(?=$|FIL|[^A-Z])/i.test(s)?'PC':'');
const cash=s=>{
 const m=s.replace(/\s/g,'').match(/(?:SEK|KR)(\d+(?:[.,]\d{1,2})?)|(\d+(?:[.,]\d{1,2})?)(?:SEK|KR)/i);
 if(!m)return null;
 const n=m[1]||m[2];
 return /^\d{5,}$/.test(n)?Number(n)/100:Number(n.replace(',','.'));
};
export function parseOrder(rows){
 const lines=[];let total=null,title=null,final=false;
 for(const [text] of rows){
  const s=text.replace(/\s/g,'');
  if(/^(?:grandtotal|total|summa|attbetala|totalt)(?:$|:|sek|\d)/i.test(s))final=true;
  const price=cash(s);
  if(final&&price!=null){total=price;break}
  if(title&&price!=null){lines.push({...title,price});title=null;continue}
  if(!/soldby|säljsav|quantity|order|^sek|^total/i.test(s)&&(material(text)||material(s))&&(/fila|pre-dried|transparent/i.test(s)||/\b(PETG|PLA|ASA|ABS|TPU|PC)\b/i.test(text))){
   const type=material(text)||material(s);
   const name=text.replace(/filam.*$/i,'').replace(/(transparent|pre-dried|PETG|PLA|TPU|ASA|ABS|PC)/gi,' $1 ').replace(/\s+/g,' ').trim();
   title={name:name.slice(0,70),type};
  }
 }
 return {lines:lines.slice(0,20),total};
}
export function parseLabel(rows){
 const text=rows.map(([t])=>t).join(' '),s=text.replace(/\s/g,'').replaceAll(',','.');
 const type=rows.map(([t])=>material(t)).find(Boolean)||material(s);
 const weight=s.match(/(?:netweight|netwt|vikt|weight)[:.]?(\d+(?:\.\d+)?)(kg|g)/i)||s.match(/(\d+(?:\.\d+)?)(kg|g)(?![a-z])/i);
 const diameter=s.match(/(\d\.\d{1,2})mm/i)?.[1];
 const shade=rows.find(([t])=>/color|colour|färg/i.test(t))?.[0].match(/(?:color|colour|färg)\s*[:：]?\s*([a-zåäö]+(?: [a-zåäö]+)?)/i)?.[1]?.trim().replace(/ (net|bed|printing|weight)$/i,'')||'';
 const brand=text.match(/GIANTARM|CC3D|Inslogic|eSUN|Flashforge|Polymaker|SUNLU|Bambu Lab|Prusament|Creality/i)?.[0]||'';
 const colors={silver:'#b7b9ba',black:'#222222',white:'#ffffff',red:'#d63939',green:'#399853',blue:'#2871d1',orange:'#f17d21',yellow:'#f1d432',purple:'#844cb8',gray:'#858585',grey:'#858585',transparent:'#dae5e8'};
 const color=Object.entries(colors).find(([key])=>shade.toLowerCase().includes(key))?.[1];
 const temps=[...s.matchAll(/(\d{2,3})[°℃C]*[-~–](\d{2,3})/gi)].filter(m=>+m[1]<+m[2]&&+m[2]<=450);
 const range=m=>m?m[1]+'–'+m[2]+' °C':'';
 return {name:[brand,type,shade].filter(Boolean).join(' '),type,color,grams:weight?+weight[1]*(weight[2].toLowerCase()==='kg'?1000:1):null,
 diameter:diameter||'',nozzle:range(temps.find(m=>+m[1]>=150)),bed:range(temps.find(m=>+m[1]<150)),uncertain:rows.some(([_,c])=>c<0.92)};
}
let reading=false;
export async function scan(raw,order){
 if(reading)throw Error('En annan bild läses. Försök igen om en stund.');
 reading=true;
 try{
  const result=await new Promise((resolve,reject)=>{
   const p=spawn(join(root,'ocr42/bin/python'),['-I','-B',join(root,'c5-ocr.py')],{timeout:45000,killSignal:'SIGKILL',stdio:['pipe','pipe','ignore']});
   let out='';
   p.once('error',reject);p.stdin.on('error',()=>{});p.stdin.end(raw);
   p.stdout.on('data',d=>{out+=d;if(out.length>250000)p.kill()});
   p.on('close',code=>code===0?resolve(out):reject(Error()));
  });
  const rows=JSON.parse(result);
  return order?parseOrder(rows):parseLabel(rows);
 }catch{throw Error('Kunde inte läsa bilden. Prova en tydlig närbild eller fyll i manuellt.')}
 finally{reading=false}
}
const ore=x=>Math.round(x*100);
const valid=x=>Number.isFinite(x)&&x>=0&&x<=50000&&Math.abs(ore(x)-100*x)<1e-6;
export function allocate(amount,weights){
 const sum=weights.reduce((a,b)=>a+b,0);
 if(!sum)throw Error('Ange ett ordinarie pris.');
 let rest=amount;
 const shares=weights.map((w,i)=>{
  const cents=Math.floor(amount*w/sum);rest-=cents;
  return {i,cents,extra:amount*w%sum};
 });
 for(const x of [...shares].sort((a,b)=>b.extra-a.extra).slice(0,rest))x.cents++;
 return shares.map(x=>x.cents/100);
}
export function purchase(a){
 if(!Array.isArray(a.lines)||!a.lines.length||a.lines.length>20||!valid(a.total)||!/^[a-f0-9-]{36}$/.test(a.key))throw Error('Kontrollera beställningen.');
 const lines=a.lines.map(l=>{
  if(typeof l.name!=='string'||!l.name.trim()||l.name.length>70||!types.includes(l.type)||!valid(l.price))throw Error('Kontrollera produkt, material och radpris.');
  return {id:randomUUID(),name:l.name.trim(),type:l.type,original:l.price};
 });
 const prices=allocate(ore(a.total),lines.map(l=>ore(l.original)));
 return atomic(()=>{
  const keys=get('orderKeys',[]);
  if(keys.includes(a.key))return {saved:true};
  const pending=get('pending',[]);
  if(pending.length+lines.length>100)throw Error('För många väntande leveranser.');
  put('pending',[...pending,...lines.map((l,i)=>({...l,price:prices[i],at:Date.now()}))]);
  put('orderKeys',[a.key,...keys].slice(0,500));
  return {saved:true};
 });
}
export function receive(a){
 return atomic(()=>{
  const pending=get('pending',[]),line=pending.find(l=>l.id===a.id);
  if(!line)throw Error('Leveransen har redan hanterats. Uppdatera sidan.');
  if(a.discard!==true){
   if(!Array.isArray(a.rolls)||!a.rolls.length||a.rolls.length>30)throw Error('Ange 1–30 rullar.');
   const costs=allocate(ore(line.price),a.rolls.map(()=>1));
   const rolls=a.rolls.map((r,i)=>makeRoll({...r,type:line.type,remaining:r.grams,price:costs[i]},randomUUID()));
   put('stock',[...stock(),...rolls]);
  }
  put('pending',pending.filter(l=>l.id!==a.id));
  return {saved:true};
 });
}
