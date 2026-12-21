import fs from 'node:fs';
import {join} from 'node:path';
export const quarter=900000;
export function seconds(t){
 return [...String(t).matchAll(/(\d+)\s*([dhms])/g)].reduce((s,x)=>s+Number(x[1])*({d:86400,h:3600,m:60,s:1}[x[2]]),0)
}
// Measured total energy sets the mean. Complete job curves supply the relative load profile.
export function loadProfile(get){
 const samples=[],rows=get('history',[]).filter(r=>r.outcome==='Klar'&&!r.partial&&r.energy?.last&&!r.energy.partial&&r.energy.kWh>0&&r.end>r.start);
 if(!rows.length)return null;
 const mean=rows.reduce((s,r)=>s+r.energy.kWh*3600000000,0)/rows.reduce((s,r)=>s+r.end-r.start,0);
 for(const r of rows.slice(0,20)){
  const points=get('curve46:'+r.id,[]);
  if(points.length<10||points[0][0]-r.start>65000||r.end-points.at(-1)[0]>65000||points.some(([t,w],i)=>!Number.isFinite(w)||w<0||i&&t-points[i-1][0]>65000))continue;
  const bins=Array.from({length:10},()=>[]);
  for(const [t,w] of points)bins[Math.max(0,Math.min(9,Math.floor((t-r.start)*10/(r.end-r.start))))].push(w);
  if(bins.some(b=>!b.length))continue;
  const watts=bins.map(b=>b.reduce((a,b)=>a+b)/b.length),avg=watts.reduce((a,b)=>a+b)/10;
  if(avg>0)samples.push(watts.map(w=>w/avg))
 }
 return {mean,count:rows.length,curves:samples.length,watts:samples.length?Array.from({length:10},(_,i)=>mean*samples.reduce((n,s)=>n+s[i],0)/samples.length):[mean]}
}
export function schedule(feed,profile,duration,now,deadline){
 if(!profile)return {error:'Behöver minst en slutförd utskrift med sammanhängande energimätning.'};
 if(!Number.isInteger(duration)||duration<1||duration>7*86400)throw Error('Kontrollera utskriftstiden.');
 if(!feed||!Number.isFinite(feed.at)||feed.at>now||now-feed.at>quarter||!Array.isArray(feed.rows))return {error:'Aktuella prisuppgifter saknas.'};
 const rows=feed.rows.filter(r=>Number.isSafeInteger(r.from)&&r.until===r.from+quarter&&Number.isFinite(r.price)&&r.until>now).sort((a,b)=>a.from-b.from);
 if(!rows.length||rows.length>220||rows.some((r,i)=>i&&rows[i-1].until>r.from))return {error:'Prisunderlaget är ofullständigt.'};
 const end=Math.min(rows.at(-1).until,deadline??Infinity),len=duration*1000;
 const options=[],step=len/profile.watts.length;
 for(const start of new Set([now,...rows.map(r=>r.from)])){
  if(start<now||start+len>end)continue;
  const segments=[];let cursor=start,cost=0;
  for(const r of rows){
   if(r.until<=cursor)continue;
   if(r.from>cursor||cursor>=start+len)break;
   const until=Math.min(r.until,start+len);
   let kWh=0;
   profile.watts.forEach((w,i)=>{
    const ms=Math.min(until,start+(i+1)*step)-Math.max(cursor,start+i*step);
    if(ms>0)kWh+=ms*w/3600000000
   });
   cost+=kWh*r.price;segments.push({from:cursor,until,price:r.price,kWh});cursor=until
  }
  if(cursor===start+len)options.push({start,finish:cursor,cost,segments})
 }
 if(!options.length)return {error:'Ingen komplett prisperiod täcker hela jobbet.'};
 const current=options.find(o=>o.start===now)?.cost??null;
 options.sort((a,b)=>a.cost-b.cost||a.start-b.start);
 const best=options[0];
 return {current,at:feed.at,until:end,count:options.length,profile,kWh:profile.mean*len/3600000000,best,alternatives:options.slice(1,4).map(({start,finish,cost})=>({start,finish,cost}))}
}
export function planner(a,root,get){
 let feed;
 try{feed=JSON.parse(fs.readFileSync(join(root,'run','tibber.json'),'utf8'))}catch{}
 const now=Date.now();
 if(a.hours!=null&&![6,12,24,48].includes(a.hours))throw Error('Ogiltig tidsgräns.');
 return schedule(feed,loadProfile(get),a.duration,now,a.hours?now+a.hours*3600000:null)
}
export function multiSettings(input,rolls,length){
 const {parts,mode}=input;
 if(!['aligned','apart'].includes(mode)||!Array.isArray(parts)||parts.length<2||parts.length>4)throw Error('Välj 2–4 delar.');
 const used=new Set();let offset=0;
 const clean=parts.map(({ext,id,size,color,type},i)=>{
  if(!['demo','stl','3mf','support'].includes(ext)||ext==='support'&&i!==parts.length-1||!Number.isSafeInteger(size)||size<0||(['demo','support'].includes(ext)?size!==0:size===0))throw Error('Kontrollera filerna.');
  const roll=rolls.find(r=>r.id===id);
  if(id){
   if(!roll||used.has(id))throw Error('Använd olika rullar för varje munstycke.');
   if(roll.diameter&&Number(roll.diameter.replace(',','.').replace(/\s*mm$/i,''))!==1.75)throw Error('Kontrollera diametern för M'+(i+1));
   used.add(id);color=roll.color;type=roll.type
  }
  if(!['PETG','PLA','PC','TPU','ABS','ASA'].includes(type)||typeof color!=='string'||!/^#[\da-f]{6}$/i.test(color))throw Error('Ogiltig färg eller material.');
  offset+=size;return {ext,size,type,color}
 });
 if(offset!==length)throw Error('Ofullständig filöverföring.');
 return {parts:clean,mode}
}
