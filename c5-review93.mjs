import {results} from './c5-lessons.mjs'
import {reserve} from './c5-usage61.mjs'
import {regions72} from './c5-regions72.mjs'
import {randomUUID} from 'node:crypto'

export function map92(g,slots){
 const defs=new Map(),errors=new Set()
 let active=null,tool=null
 for(const m of g.matchAll(/^[ \t]*(T\d+\b|EXCLUDE_OBJECT_\w+)([^;\r\n]*)/gm)){
  const [,op,line]=m
  if(op.startsWith('T')){
   tool=Number(op.slice(1))+1
   if(!slots.includes(tool))errors.add('Okänt verktyg '+op)
   continue
  }
  const id=line.match(/\bNAME=(\S+)/)?.[1]
  if(!id||id.length>160){errors.add('Objekt utan giltigt ID');continue}
  if(op==='EXCLUDE_OBJECT_DEFINE'){
   if(defs.has(id)||defs.size>=100){errors.add('Dubbelt ID eller fler än 100 objekt');continue}
   let poly
   try{poly=JSON.parse(line.match(/\bPOLYGON=(\[.*\])/)?.[1])}catch{}
   if(!Array.isArray(poly)||poly.length<3||poly.length>2048||!poly.every(p=>Array.isArray(p)&&p.length===2&&p.every(v=>Number.isFinite(v)&&v>=0&&v<=256))){
    errors.add('Ogiltig objektkontur');poly=[]
   }
   defs.set(id,{id,poly,count:0,tools:[]})
  }else if(op==='EXCLUDE_OBJECT_START'){
   if(active||!defs.has(id))errors.add('Överlappande start eller okänt ID')
   active=defs.get(id)
  }else if(op==='EXCLUDE_OBJECT_END'){
   if(!active||active.id!==id)errors.add('Felaktigt objektslut')
   else active.count++
   active=null
  }else errors.add('Okänd objektmarkering')
 }
 if(active)errors.add('Objektslut saknas')
 if(defs.size){
  let obj,slot
  for(const m of g.matchAll(/^[ \t]*(T\d+|EXCLUDE_OBJECT_START|EXCLUDE_OBJECT_END|G[123])\b([^;\r\n]*)/gm)){
   const [,op,s]=m
   if(op[0]==='T')slot=Number(op.slice(1))+1
   else if(op.endsWith('START'))obj=defs.get(s.match(/\bNAME=(\S+)/)?.[1])
   else if(op.endsWith('END'))obj=null
   else if(obj&&/\b[XY]/.test(s)&&Number(s.match(/\bE([\d.]+)/)?.[1])>0){
    if(!slots.includes(slot))errors.add('Verktyg saknas vid extrudering')
    else if(!obj.tools.includes(slot))obj.tools.push(slot)
   }
  }
  for(const o of defs.values())if(!o.count||!o.tools.length)errors.add('Objekt utan komplett utskriftssekvens')
 }
 return {estimated:!defs.size,errors:[...errors],areas:defs.size?[...defs.values()]:regions72(g).map(r=>({id:r.name,poly:r.poly}))}
}
const keys=['Flödesfaktor','Tryckkompensering','Första lager','Mekanisk infästning','XY','Z','Vibrationer']
function nozzle(get,n){
 return get('service79',{}).log?.find(e=>e.key==='M'+n&&e.action==='Bytt')?.at||0
}
export function journal93(a,{get,put,atomic,center,mounts,stock,jpeg}){
 const n=a.slot
 if(![1,2,3,4].includes(n))throw Error('Välj M1–M4.')
 let photo=null
 if(a.save&&a.photo!=null){
  if(typeof a.photo!=='string'||a.photo.length>=480000||!a.photo.startsWith('data:image/jpeg;base64,'))throw Error('Kontrollera bilden.')
  const img=jpeg.decode(Buffer.from(a.photo.slice(23),'base64'),{maxResolutionInMP:1,maxMemoryUsageInMB:48})
  photo='data:image/jpeg;base64,'+jpeg.encode(img,82).data.toString('base64')
 }
 return atomic(()=>{
  const m=mounts(),r=stock().find(s=>s.id===m.slots[n-1]),c=center.state(),tip=nozzle(get,n)
  if(!r)throw Error('Registrera en rulle på M'+n+'.')
  const k='journal93:'+JSON.stringify([n,r.id,c.plate]),rows=get(k,[])
  const revision=JSON.stringify([k,m.revision,tip,rows[0]?.id])
  if(a.save){
   if(a.revision!==revision)throw Error('Underlaget ändrat. Öppna journalen igen.')
   if(!keys.includes(a.kind)||!['Uppmätt','Föreslaget','Okänt'].includes(a.status)||typeof a.value!=='string'||!a.value.trim()||a.value.length>200)throw Error('Ange ett prov och ett värde eller en kommentar.')
   const id=randomUUID()
   if(photo)put('photo93:'+id,photo)
   rows.unshift({id,tip,at:Date.now(),kind:a.kind,status:a.status,value:a.value.trim(),photo:!!photo})
   put(k,rows)
  }
  if(a.image){
   if(!rows.some(x=>x.id===a.image&&x.photo))throw Error('Bilden saknas.')
   return {src:get('photo93:'+a.image)}
  }
  return {keys,tip,roll:r.name,plate:c.plates.find(p=>p.id===c.plate)?.name||c.plate,revision:JSON.stringify([k,m.revision,tip,rows[0]?.id]),rows:rows.map(x=>({...x,stale:x.tip!==tip}))}
 })
}
const hash=j=>j.pathHash||j.sha256
const sources=(j,get)=>j.sources55?.length?j.sources55:[get('source55:'+(j.copyOf||j.job))].filter(Boolean)
const setup=(j,get)=>j.setup92||get('setup92:'+(j.copyOf||j.job),{})
function summary(j,get){
 return {'Banor':hash(j),'Källfiler':sources(j,get),'Orientering':setup(j,get).layout,'Lager':j.layer_mm,'Stöd':j.support,'Tornbredd':j.width,'Bädd':j.bed_C,'Munstycke':j.nozzle_C,'Recept':j.recipe,'Platta':j.finish59?.plate||setup(j,get).plate,'Rullar':(j.tools||[j]).map(t=>[t.slotId||1,t.spool,t.fileColor])}
}
export function report93(g,j,jobs,{get,mounts,stock,center}){
 const m=mounts(),c=center.state(),rs=stock(),config=setup(j,get),files=sources(j,get)
 const params=new Map([...g.matchAll(/^; (\w+) = (.+)$/gm)].map(x=>[x[1],x[2].trim()]))
 const cards=(j.tools||[j]).map(t=>{
  const slot=t.slotId||1,r=rs.find(s=>s.id===m.slots[slot-1]),tip=nozzle(get,slot)
  const param=k=>params.get(k)?.split(/[,;]/)[slot-1]?.trim()
  const profile=j.finish59?.profile76?.find(p=>p.slot===slot-1)
  const log=get('journal93:'+JSON.stringify([slot,r?.id,c.plate]),[])
  const pending=keys.filter(k=>{const x=log.find(x=>x.kind===k);return x&&x.tip!==tip})
  return {slot,file:t.fileColor||param('filament_colour'),planned:t.spool,roll:r?.id,name:r?.name,type:r?.type,color:r?.color,left:r?.remaining,grams:t.grams,reserve:reserve(t.grams),first:param('nozzle_temperature_initial_layer'),temp:param('nozzle_temperature'),profile:profile?'Godkänd profil '+profile.id:j.recipe?.mode||params.get('print_settings_id'),tip,pending,entry:log[0]?.id}
 })
 const reference=Object.entries(results(get)).filter(([,v])=>v.grade==='Godkänd').sort(([a],[b])=>Number(b)-Number(a)).map(([id,v])=>{
  const x=jobs.find(x=>hash(x)===v.hash)
  if(!x)return
  const reason=hash(x)===hash(j)?'Identiska banor':files.length&&JSON.stringify(files)===JSON.stringify(sources(x,get))?'Samma källfiler':j.model&&x.model===j.model?'Samma namn':''
  if(!reason)return
  const a=summary(x,get),b=summary(j,get)
  return {id,reason,name:x.model,changes:Object.keys(a).filter(k=>JSON.stringify(a[k])!==JSON.stringify(b[k]))}
 }).find(Boolean)
 const map=map92(g,cards.map(x=>x.slot))
 if(Number.isInteger(j.objects57)&&j.objects57!==(map.estimated?0:map.areas.length))map.errors.push('Objektantal avviker från jobbfilen')
 const slicer=g.match(/^; generated by (.+?)(?: on |\r?$)/m)?.[1]
 const plate=j.finish59?.plate||j.coupon59?.plate||config.plate
 const manifest={slicer,files,config,plate,hash:hash(j),archive:j.tools?j.sha256:null,recipe:j.recipe,layer:j.layer_mm,bed:j.bed_C,support:j.support,tower:j.tower,width:j.width,finish:j.finish59}
 const missing=Object.entries({'Skivarversion':slicer,'Källfil':files.length||undefined,'Orientering':config.layout,'Vald 3MF-platta eller importmetod':config.input,'Recept':j.recipe,'Byggplatta':plate,'Stöd':j.support,'Torn':j.tower,'Rulle':cards.every(x=>x.planned)||undefined}).filter(([,v])=>v==null).map(([k])=>k)
 return {cards,revision:m.revision,current:c.plate,reference,manifest,missing,map}
}
