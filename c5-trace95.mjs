import fs from 'node:fs'
import {join} from 'node:path'

export function observe95(s,r,now,{get,put}){
 const old=get('link95',{}),m=get('mounts',{slots:[]})
 const back=!!old.at&&(old.failed||now-old.at>35000)
 const slot=Number(s.currentSlot),tool=[1,2,3,4].includes(slot)?slot:null
 const live=r&&r.file===s.printFileName&&['printing','pause','paused','pausing','resuming'].includes(s.status)
 const matched=live?(r.tools||[r]).every(t=>!!t.spool&&m.slots[(t.slotId||1)-1]===t.spool&&s.slots?.some(x=>x.slotId===(t.slotId||1)&&x.hasFilament&&x.materialName==='PETG')):null
 const phase=live?(s.status!=='printing'?'pause':s.printLayer>0?'print':'prep'):null
 const link={at:now,phase,id:live?r.id:null,matched,revision:m.revision,last:back?now:old.last,count:(old.count||0)+(back?1:0)}
 if(live){
  const k='trace95:'+r.id,t=get(k,{phases:{},frames:[]})
  if(old.id!==r.id||phase!==old.phase||back)(t.transitions??=[]).push({at:now,phase,back:!!back})
  if(old.id===r.id&&old.phase&&now>=old.at){
   const key=back?'gap':old.phase
   t.phases[key]=(t.phases[key]||0)+now-old.at
  }
  if(r.frames&&r.cameraAt56>=now&&r.cameraAt56-now<30000&&!t.frames[r.frames-1])
   t.frames[r.frames-1]={at:r.cameraAt56,layer:r.cameraLayer56,tool}
  put(k,t)
 }
 put('link95',link)
}
export function health95(get,now){
 const s=get('link95',{}),age=s.at&&now>=s.at?Math.floor((now-s.at)/1000):null
 const ok=age!=null&&age<35&&!s.failed&&s.revision===get('mounts',{}).revision&&s.id===(get('active')?.id??null)
 return {age,ok,count:s.count||0,last:s.last,phase:ok?s.phase:null,matched:ok?s.matched:null}
}
const cohort=(h,get)=>h.start<get('since95',Infinity)?'dev':'eval'
const alerts=(id,get)=>[...new Map([...get('alerts94:'+id,[]),...get('alerts47',[])].map(a=>[a.frame,a])).values()].filter(a=>a.frame.startsWith(id+'/')&&a.action!=='log')
export function stats94(history,get,group){
 let jobs=0,reviewed=0,hours=0,fp=0,miss=0,hit=0,delay=0,pairs=0,hidden=0,observed=0,pending=0,hiddenSec=0,viewSec=0
 for(const h of history){
  if(cohort(h,get)!==group||!h.frames)continue
  jobs++
  const tags=get('tags94:'+h.id,{}),a=alerts(h.id,get)
  const view=get('view94:'+h.id,[])
  const times=get('trace95:'+h.id,{}).frames||[]
  view.forEach((x,i)=>{
   if(typeof x!=='boolean')return
   observed++;if(x)hidden++
   const ms=times[i+1]?.at-times[i]?.at
   if(ms>0&&ms<=85000){viewSec+=ms/1000;if(x)hiddenSec+=ms/1000}
  })
  const grade=x=>tags[x.frame]?.label||x.label
  pending+=a.filter(x=>!['Fel','Normal'].includes(grade(x))).length
  if(!tags.complete||!h.seconds||h.partial||a.some(x=>!['Fel','Normal'].includes(grade(x))))continue
  reviewed++;hours+=h.seconds/3600
  for(const x of a){
   if(grade(x)==='Normal'){fp++;continue}
   hit++
   const d=x.at-tags[x.frame]?.onset
   if(Number.isFinite(d)&&d>=0){pairs++;delay+=d}
  }
  miss+=Object.values(tags).filter(t=>t?.label==='Missat').length
 }
 return {jobs,reviewed,pending,hiddenSec,viewSec,hours,fp,miss,hit,pairs,delay:pairs?Math.round(delay/1000/pairs):null,rate:hours?fp/hours:null,hidden,observed}
}
export function redacted95(v){
 const n=x=>Number.isSafeInteger(x)&&x>=0?x:null
 return {version:'9.5',source:'Flashforge',fresh:v.link.ok===true,ageSeconds:n(v.link.age),reconnections:n(v.link.count),due:n(v.due),metrics:v.stats.map(x=>({jobs:n(x.jobs),reviewed:n(x.reviewed),falseAlarms:n(x.fp),misses:n(x.miss),hits:n(x.hit),meanDelaySeconds:n(x.delay),hiddenFrames:n(x.hidden),observedFrames:n(x.observed)}))}
}
export function trace95(a,{get,put,atomic,work,due,now=Date.now()}){
 const history=get('history',[])
 if(a.op==='health'){
  const service=get('service79',{log:[]})
  const v={link:health95(get,now),stats:['dev','eval'].map(g=>stats94(history,get,g)),mounts:get('mounts',{}).log?.slice(0,20)||[],service:service.log.slice(0,20),dry:service.log.filter(x=>x.action==='Torkad').slice(0,20)}
  v.due=due;v.export95=redacted95(v)
  return v
 }
 const h=history.find(x=>x.id===a.id)
 if(!h||!Number.isSafeInteger(h.id)||!(h.frames>0&&h.frames<=900))throw Error('Bildserien saknas.')
 const id=h.id,k='tags94:'+id,trace=get('trace95:'+id,{frames:[]}),list=alerts(id,get)
 const frames=Array.from({length:h.frames},(_,i)=>{
  const stat=fs.statSync(join(work,String(id),i+'.jpg'),{throwIfNoEntry:false})
  const t=trace.frames[i],at=t?.at||Math.round(stat?.mtimeMs)
  return {at:at>=h.start&&at<=h.end?at:null,layer:t?.layer,tool:t?.tool,raw:!!stat}
 })
 return atomic(()=>{
  const tags=get(k,{rev:0})
  if(a.op==='save'&&list.length)put('alerts94:'+id,list)
  if(a.op==='save'){
   if(tags.rev!==a.rev)throw Error('Tidslinjen har ändrats. Öppna igen.')
   const f=id+'/'+a.index,event=list.find(x=>x.frame===f)
   if(a.label==='complete'){
    if(list.some(x=>!['Fel','Normal'].includes(tags[x.frame]?.label||x.label)))throw Error('Bedöm alla varningar först.')
    tags.complete=!tags.complete
   }else{
    if(!Number.isInteger(a.index)||!frames[a.index]||!(event?['Fel','Normal','Ångra']:['Missat','Ångra']).includes(a.label))throw Error('Kontrollera vald bild.')
    if(a.label==='Ångra')delete tags[f]
    else{
     if(a.label==='Missat'&&list.some(x=>x.frame===f))throw Error('Bilden har redan en varning.')
     const onset=a.label==='Fel'&&Number.isInteger(a.onset)?frames[a.onset]?.at:null
     if(a.label==='Fel'&&a.onset!=null&&(!onset||a.onset>a.index||onset>event.at))throw Error('Välj en tidigare startbild.')
     tags[f]={label:a.label,onset,index:a.index}
    }
    if(event){
     const rows=get('alerts47',[]),item=rows.find(x=>x.frame===f)
     if(item){
      if(a.label==='Ångra')delete item.label
      else item.label=a.label
      event.label=item.label
      put('alerts47',rows);put('alerts94:'+id,list)
     }
    }
    tags.complete=false
   }
   tags.rev++;put(k,tags)
  }
  return {id,analysis:get('analysis96:'+id,[]),replay:get('replay94:'+id,[]),start:h.start,group:cohort(h,get),frames,tags,transitions:trace.transitions||[],phases:trace.phases,events:list.map(x=>({index:Number(x.frame.split('/')[1]),reason:x.reason,layer:x.layer,label:tags[x.frame]?.label||x.label,at:x.at,part:x.object86?.name})),closed:get('view94:'+id,[])}
 })
}
