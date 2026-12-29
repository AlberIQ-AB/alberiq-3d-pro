import {camera78,tiles78,decision78} from './c5-camera78.mjs';
import {createHash} from 'node:crypto';
import {features73} from './c5-history73.mjs';
import {check58} from './c5-sight58.mjs';
import {contact58} from './c5-contact58.mjs';
function zones58(work,file){
 const id=/^(?:Plate|Stand)-([a-f0-9]{16})[.](?:3mf|gcode)$/.exec(file)?.[1];
 if(!id)return [];
 try{return contact58(fs.readFileSync(join(work,'..','jobs',id+'.gcode'),'utf8'))?.zones||[]}catch{return []}
}
import {describe,inspect56} from './c5-vision56.mjs';
// Local profile ledger, historical measurements and camera anomaly detection.
import {randomUUID} from 'node:crypto';
import {join} from 'node:path';
import fs from 'node:fs';
const check=(v,m='Kontrollera värdena.')=>{if(!v)throw Error(m)};
const range=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b;
const identity=r=>JSON.stringify([r.name,r.type,r.color,r.diameter??1.75]);
export function compatible(p){
 return p.type==='PETG'&&p.temp>=235&&p.temp<=245&&p.bed>=70&&p.bed<=80&&range(p.flow,.9,1.05)&&range(p.speed,1,7)&&range(p.fan,40,90)
}
export function projection(history,m,time,cost){
 const rows=history.filter(h=>h.outcome==='Klar'&&h.energy?.last&&!h.energy.partial&&h.energy.kWh>0&&h.end>h.start);
 const duration=[...String(time).matchAll(/(\d+)\s*([dhms])/g)].reduce((s,x)=>s+Number(x[1])*({d:86400,h:3600,m:60,s:1}[x[2]]),0);
 if(!duration||!rows.length||m?.price==null||Date.now()-m.at>60000)return null;
 const kWh=duration*1000*rows.reduce((s,r)=>s+r.energy.kWh,0)/rows.reduce((s,r)=>s+r.end-r.start,0);
 return {kWh,price:m.price,total:cost==null?null:cost+kWh*m.price,at:m.at};
}
// 6 x 4 cells in the central build area. Track brightness and edge density.
export function features({width:w,height:h,data}){
 const vector=[];
 for(let y=0;y<4;y++)for(let x=0;x<6;x++){
  let light=0,edges=0,n=0;
  for(let j=Math.floor(h*(.29+y*.12));j<h*(.41+y*.12);j+=2)
   for(let i=Math.floor(w*(.17+x*.11));i<w*(.28+x*.11);i+=2){
    const k=4*(w*j+i)+1,v=data[k];light+=v;n++;
    if(Math.abs(v-data[k+8])>38||Math.abs(v-data[k+8*w])>38)edges++;
   }
  vector.push(Math.round(light/n),Math.round(100*edges/n));
 }
 return vector
}
// One-class nearest-neighbour model trained on recent ordinary frames per print.
export function analyse(model,v){
 const light=v.filter((_,i)=>!(i%2)).reduce((a,b)=>a+b)/24;
 const distances=model.samples.map(ref=>{
  let d=0;
  for(let i=0;i<48;i+=2)d+=Math.min(3,Math.abs(v[i]-ref[i])/42+Math.abs(v[i+1]-ref[i+1])/9);
  return d/24
 }).sort((a,b)=>a-b);
 const score=distances.length>=6?(distances[0]+distances[1]+distances[2])/3:0;
 const limit=Math.max(.82,3*([...model.normal].sort((a,b)=>a-b)[Math.floor(model.normal.length/2)]||0));
 const reason=light<16?'För mörkt':light>242?'Överexponerat':score>limit?'Avvikande struktur eller rörelse':'';
 model.streak=reason?(reason===model.reason?model.streak+1:1):0;model.reason=reason;
 if(!reason){
  model.samples=[...model.samples,v].slice(-24);
  if(distances.length>=6)model.normal=[...model.normal,score].slice(-24)
 }
 return {reason,streak:model.streak,score,limit,learning:model.samples.length<6};
}
export function laboratory({get,put,atomic,stock,work,live,notify,jpeg}){
 const ledger=()=>get('lab45',{rev:0,entries:[],selected:{}});
 const approved=r=>{
  const l=ledger(),p=l.entries.find(p=>p.id===l.selected[r.id]);
  return p&&p.identity===identity(r)&&compatible(p)?{id:p.id,version:p.version,temp:p.temp,bed:p.bed,flow:p.flow,speed:p.speed,fan:p.fan}:null
 };
 function save(a){
  return atomic(()=>{
   const l=ledger(),r=stock().find(r=>r.id===a.roll);
   check(r&&a.rev===l.rev,'Rullen eller journalen har ändrats. Öppna igen.');
   if(a.op==='apply52'){
    const p=l.entries.find(p=>p.id===a.id&&p.roll===r.id);
    check(p&&p.identity===identity(r)&&r.type==='PETG'&&range(p.temp,235,245)&&range(p.flow,.90,1.05)&&Number.isInteger(p.speed)&&range(p.speed,2,9)&&range(p.fan,40,100)&&a.confirm===true&&['quick','standard','premium'].includes(a.mode));
    const profiles=get('profiles51',{}),group=profiles[a.mode]??={rows:{}};
    group.rows[r.id]={first:group.rows[r.id]?.first??240,temp:p.temp,flow:p.flow,speed:p.speed,fan:p.fan};
    put('profiles51',profiles);
   }else if(a.op==='select'){
    const p=l.entries.find(p=>p.id===a.id&&p.roll===r.id);
    check(a.id===null||p&&p.identity===identity(r)&&compatible(p)&&a.confirm===true,'Profilen ligger utanför M1-gränserna eller rullen har ändrats.');
    l.selected[r.id]=a.id
   }else{
    check(a.op==='add'&&Number.isInteger(a.temp)&&range(a.temp,100,350)&&Number.isInteger(a.bed)&&range(a.bed,0,130)&&range(a.flow,.5,1.5)&&range(a.speed,.1,80)&&Number.isInteger(a.fan)&&range(a.fan,0,100)&&(a.pa===null||range(a.pa,0,1))&&Number.isInteger(a.rating)&&range(a.rating,1,5)&&typeof a.note==='string'&&a.note.length<=600);
    const h=get('history',[]).find(h=>h.id===a.job);
    check(!a.job||h&&(h.tools?h.tools.some(t=>t.spool===r.id):!h.spool||h.spool===r.id),'Välj ett prov för rätt rulle.');
    const {temp,bed,flow,speed,fan,pa,rating,note}=a;
    const p={id:randomUUID(),roll:r.id,type:r.type,identity:identity(r),version:l.entries.filter(p=>p.roll===r.id).length+1,at:Date.now(),temp,bed,flow,speed,fan,pa,rating,note,job:h?.id,title:h?.name};
    if(h){
     const t=h.tools?.find(t=>t.spool===r.id);
     p.metrics={seconds:h.seconds??Math.round((h.end-h.start)/1000),grams:t?.grams??h.used,cost:t?.cost??(t?null:h.cost),slot:t?.slotId??1,outcome:h.outcome};
    }
    if(a.photo){
     check(typeof a.photo==='string'&&a.photo.length<480000&&/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(a.photo));
     const bytes=Buffer.from(a.photo.split(',')[1],'base64');
     const image=jpeg.decode(bytes,{maxResolutionInMP:1,maxMemoryUsageInMB:24});
     put('photo45:'+p.id,jpeg.encode(image,78).data.toString('base64'));p.photo=true
    }
    l.entries.unshift(p)
   }
   l.rev++;put('lab45',l);return l
  })
 }
 function details(a){
  if(a.op==='list')return ledger();
  if(a.op==='photo'){const photo=get('photo45:'+a.id);check(photo);return {photo}}
  if(a.op==='series')return get('curve46:'+Number(a.id),[]);
  if(a.op==='first56'){check(typeof a.enabled==='boolean');put('firstPush56',a.enabled);return {enabled:a.enabled}}
  if(a.op==='feedback')return atomic(()=>{
   const list=get('alerts47',[]),item=list.find(e=>e.frame===a.frame);
   check(item&&['Normal','Fel'].includes(a.label));item.label=a.label;put('alerts47',list);
   const id=item.frame.split('/')[0],tags=get('tags94:'+id,{rev:0})
   if(tags[item.frame]?.label!==a.label)delete tags[item.frame]
   tags.rev++;tags.complete=false;put('tags94:'+id,tags)
   put('alerts94:'+id,[item,...get('alerts94:'+id,[]).filter(x=>x.frame!==item.frame)])
   return {ok:true}
  });
  return save(a)
 }
 let model;
 function tick(){
  const r=get('active'),now=Date.now();
  if(!r||now-get('heartbeat',0)>75000){model=null;return}
  const m=live(),key='curve46:'+r.id;
  if(m?.at>=r.start&&m.watts!=null){
   const series=get(key,[]);
   if(!series.length){
    const ids=get('curves46',[]);
    if(!ids.includes(r.id)){
     for(const id of ids.slice(99))put('curve46:'+id,[]);
     put('curves46',[r.id,...ids.slice(0,99)])
    }
   }
   if(!series.length||m.at-series.at(-1)[0]>=25000){
    series.push([m.at,m.watts,m.price,r.energy?.missingPrice||r.energy?.partial?null:r.energy?.sek??null]);
    if(series.length>3000)series.splice(0,2000,...series.slice(0,2000).filter((_,i)=>i%2===0));
    put(key,series)
   }
  }
  if(!r.frames||get('vision47')?.frame===r.id+'/'+(r.frames-1))return;
  if(r.cameraState56&&r.cameraState56!=='printing'){model=null;return}
  if(model?.id!==r.id)model={id:r.id,zones:zones58(work,r.file)};
  const num=r.frames-1,frame=r.id+'/'+num,layer=r.cameraLayer56??r.layer??0;
  if(r.cameraAt56&&now-r.cameraAt56>85000)return;
  const bytes=fs.readFileSync(join(work,frame+'.jpg'));
  const raw=jpeg.decode(bytes,{maxResolutionInMP:3,maxMemoryUsageInMB:48});
  const f=describe(raw);
  const base=check58(model,raw,model.zones,f.head,num,r.cameraAt56??now,layer,inspect56(model,f,num,r.cameraAt56??now,layer));
  const status=camera78(model,tiles78(f),num,r.cameraAt56??now,base,createHash('sha256').update(bytes).digest('hex'));
  const event=atomic(()=>{
   const current=get('active');
   if(current?.id!==r.id||current.cameraState56&&current.cameraState56!=='printing'||current.frames!==r.frames||get('vision47')?.frame===frame)return;
   const previous=get('vision47');
   const old=previous?.id===r.id?previous:{};
   const first=status.first&&!status.kind&&!status.hidden?frame:old.firstFrame;
   const firstDone=layer>1&&first&&!old.firstDone;
   const message={...status,frame,id:r.id,at:now,firstFrame:first,firstDone:!!(old.firstDone||firstDone)};
   put('vision47',message);
   const views=get('view94:'+r.id,[]);views[num]=!!status.hidden;put('view94:'+r.id,views);
   if(status.confirmed){
    const warnings=get('alerts47',[]);
    const action=decision78(status,warnings,r.id,now);
    if(action==='none')return;
    const before=r.id+'/'+status.before;
    const evidence={zone:status.zone,action,vector73:features73(f),frame,at:now,before,layer,kind:status.kind,reason:status.reason,name:r.name};
    put('alerts47',[evidence,...warnings].slice(0,40));
    put('alerts94:'+r.id,[evidence,...get('alerts94:'+r.id,[])]);
    if(action==='log')return;
    return [status.kind==='frozen'?'Kontrollera kameran':'Kontrollera utskriften',status.reason+(status.streak===2?'. ':'. Minst tre bilder. ')+(layer?'Lager '+layer+'. ':'')+'Granska före och efter i panelen.',frame];
   }
   if(firstDone&&get('firstPush56',false)&&!status.kind)
    return ['Första lagret · bild klar','Granska fästet på byggplattan. '+r.name,first];
  });
  if(event)notify(...event);
 }
 return {approved,details,tick}
}
