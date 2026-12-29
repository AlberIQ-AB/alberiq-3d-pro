import {join} from 'node:path'
import {statSync} from 'node:fs'
import {results} from './c5-lessons.mjs'

// Explicit whitelist. No raw slicer strings, macros or printer commands.
const limits={
 initial_layer_speed:[10,30],initial_layer_infill_speed:[10,35],initial_layer_acceleration:[300,500],
 outer:[15,60],top:[10,60],small:[10,30],wallAccel:[300,5000],topAccel:[300,2000],
 travel_speed:[150,500],travel_acceleration:[1500,10000],inner_wall_speed:[30,85],inner_wall_acceleration:[1000,10000],
 bridge_speed:[15,35],retraction_length:[.4,1.2,100],retraction_speed:[20,40],z_hop:[.2,.6,100],
 support_object_xy_distance:[.3,1,100],support_top_z_distance:[.15,.35,100],support_interface_top_layers:[2,5],support_interface_spacing:[.15,.5,100],ironHighest:[1,1],
 prime_tower_width:[36,55]
}
export function tune120(s,t){
 if(t===undefined)return
 if(!s.recipe||s.probe||!t||typeof t!=='object'||Array.isArray(t))throw Error('Välj en skivningsprofil för teknikvalen.')
 const r=s.recipe,p=r.process
 for(const [k,v] of Object.entries(t)){
  if(!Object.hasOwn(limits,k))throw Error('Okänt teknikval.')
  const [lo,hi,scale=1]=limits[k]
  if(!Number.isFinite(v)||v<lo||v>hi||Math.abs(v*scale-Math.round(v*scale))>1e-6)throw Error(k+' måste vara '+lo+'–'+hi+'.')
  if(k.startsWith('support_')&&!s.plan81)throw Error('Välj jämförelse med stöd för stödinställningar.')
  if(k==='ironHighest'){
   if(!s.finish59?.values?.iron)throw Error('Välj först strykning under Ytfinish eller Premium Plus.')
   r.ironHighest=true
  }else if(k==='prime_tower_width'){
   if(![36,55].includes(v)||s.parts.length<2)throw Error('Tornbredd kräver minst två färger och 36 eller 55 mm.')
   s.compact=v===36;r.tower120=v
  }else if(['outer','small','top','wallAccel','topAccel'].includes(k)){
   p[k]=Math.min(v,p[k]) // only tighten calibrated caps
  }else if(['retraction_length','retraction_speed','z_hop'].includes(k)){
   ;(r.motion120??={})[k]=v
  }else{
   ;(r.extra??={})[k]=v
  }
 }
}
const cache=new Map()
let busy=false
export async function inspect120(a,{queue,get,root,python,exec}){
 if(typeof a.job!=='string'||!/^[a-f0-9]{16}$/.test(a.job))throw Error('Välj ett skivat jobb.')
 const j=queue().find(j=>j.job===a.job&&j.folder100!=='removed')
 if(!j)throw Error('Jobbet saknas i biblioteket.')
 const file=join(root,'jobs',j.job+'.gcode'),st=statSync(file),sha=j.pathHash||j.sha256
 if(!st.isFile()||st.size>128*1024*1024)throw Error('Filen är för stor för analys.')
 const key=[j.job,sha,st.size,st.ctimeMs,st.mtimeMs].join(':')
 if(!cache.has(key)){
  if(busy)throw Error('En annan bananalys pågår. Försök igen om en stund.')
  busy=true
  try{
   const {stdout}=await exec(python,['-I',join(root,'audit112.py'),file],{timeout:80000,maxBuffer:1500000})
   const d=JSON.parse(stdout)
   if(d.sha!==sha)throw Error('hash')
   if(cache.size>=32)cache.delete(cache.keys().next().value)
   cache.set(key,d)
  }catch{throw Error('Kunde inte verifiera banorna. Kontrollera fil och format.')}
  finally{busy=false}
 }
 const grades=results(get),history=get('history',[])
 const previous=history.filter(h=>h.file===j.filename||grades[h.id]?.hash===sha).slice(0,5).map(h=>{
  const g=grades[h.id]
  return {at:h.start,outcome:h.outcome,grade:g?.hash===sha?g.grade:null,note:g?.hash===sha?g.note:'',plate:h.plate59,first:h.start101?.firstMs}
 })
 return {...cache.get(key),previous}
}
