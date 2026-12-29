import {describe} from './c5-vision56.mjs'
import {record,results} from './c5-lessons.mjs'
import {regions72} from './c5-regions72.mjs'
import {createHash} from 'node:crypto'
const hash=b=>createHash('sha256').update(b).digest('hex')
const check=ok=>{if(!ok)throw Error('Kontrollera jobb, bild och valt område. Öppna på nytt.')}
export function parts86(code){
 const parts=[]
 for(const m of code.matchAll(/^EXCLUDE_OBJECT_DEFINE NAME=(\S+).*?POLYGON=(\[.*\])/gm)){
  const poly=JSON.parse(m[2])
  if(Array.isArray(poly)&&poly.length>=3&&poly.length<=2048&&poly.every(p=>Array.isArray(p)&&p.length===2&&p.every(n=>Number.isFinite(n)&&n>=0&&n<=256)))parts.push({name:m[1].slice(0,160),poly})
  if(parts.length>=100)break
 }
 return parts.length?parts:regions72(code)
}
// Approximate stock camera perspective at the print plane, measured from this installation.
// Normalized to the 320x240 detector. This cannot identify occlusion or the base of a tall object.
export function project86([x,y]){
 const d=1+.0046*x+.006*y
 return [.8*(235+2.55*x-.72*y)/d,.8*(185+.11*x+.23*y)/d]
}
function link(h,jobs){
 const found=jobs.filter(j=>j.filename===h?.file)
 if(found.length!==1)return null
 const j=found[0],digest=j.pathHash||j.sha256
 if(!/^[a-f0-9]{64}$/.test(digest)||!/^[a-f0-9]{16}$/.test(j.job))return null
 return {job:j.job,hash:digest,profile:j.recipe?.mode||j.quality||'Okänd profil',settings:j.recipe?hash(JSON.stringify(j.recipe)):null}
}
export function delta86(prev,current){
 // Advisory localization only. Exclude both head masks and avoid uniform lighting changes.
 if(!prev||Math.abs(prev.light-current.light)>12)return null
 const before=new Map(prev.tiles.map(t=>[t.id,t]))
 const changes=[]
 for(const t of current.tiles){
  const u=before.get(t.id);if(!u)continue
  // Reject the reflective front edge and changes in brightness without new line texture.
  const x=t.id%320,y=Math.floor(t.id/320)
  if(y+10>66+.37*x||y+10>216-.46*x)continue
  // Suppress white reflections on textured PEI. For neutral colours use manual inspection.
  if(current.raw&&prev.raw){
   const chroma=(img,i,j)=>{
    const k=4*(Math.floor(j*img.height/240)*img.width+Math.floor(i*img.width/320))
    const [r,g,b]=img.data.subarray(k,k+3)
    return Math.max(r,g,b)-Math.min(r,g,b)
   }
   let changed=0
   for(let j=y;j<y+10;j++)for(let i=x;i<x+14;i++)
    if(Math.abs(chroma(current.raw,i,j)-chroma(prev.raw,i,j))>48)changed++
   if(changed<12)continue
  }
  if(Math.abs(t.t-u.t)<.025&&Math.abs(t.e-u.e)<.08)continue
  const score=Math.abs(t.f-u.f)+Math.abs(t.t-u.t)*3+Math.abs(t.e-u.e)
  if(score>.28)changes.push({x:t.id%320,y:Math.floor(t.id/320),score})
 }
 if(!changes.length||changes.length>12)return null
 const best=changes.sort((a,b)=>b.score-a.score)[0]
 if(changes.some(t=>t.score>=best.score*.8&&Math.hypot(t.x-best.x,t.y-best.y)>36))return null
 return {x:best.x,y:best.y,w:14,h:10}
}
function locate86(item,read){
 if(!read)return {}
 try{
  const cur=describe(read(item.frame)),head=cur.head
  const before=item.before
  const valid=typeof before==='string'&&/^\d{13}\/\d{1,3}$/.test(before)&&before.split('/')[0]===item.frame.split('/')[0]
  const delta=!item.zone&&valid?delta86(describe(read(before)),cur):null
  return {head,delta}
 }catch{return {}}
}
export function archive87(rows,get,put){
 const db=get('reviewed87',{})
 for(const r of rows)if(r.label||r.object86)db[r.frame]={frame:r.frame,label:r.label,object86:r.object86}
 put('reviewed87',db)
}
export function scene86(a,{get,put,atomic,queue,load,read}){
 check(typeof a.frame==='string'&&/^\d{13}\/\d{1,3}$/.test(a.frame))
 const id=Number(a.frame.split('/')[0]),run=()=>[...get('history',[]),get('active')].find(x=>x?.id===id)
 const ref=link(run(),queue())
 check(ref&&get('alerts47',[]).some(x=>x.frame===a.frame))
 const bytes=load(ref.job);check(hash(bytes)===ref.hash)
 const parts=parts86(bytes.toString()).map(p=>({name:p.name,estimated:!!p.info,poly:p.poly.map(project86)}))
 if(a.status===undefined)return {parts,hash:ref.hash,...locate86(get('alerts47',[]).find(x=>x.frame===a.frame),read)}
 check(a.hash===ref.hash&&['Oklar','Skymd','Förskjuten','På plats','Trassel'].includes(a.status))
 check(a.part===null||Number.isInteger(a.part)&&!!parts[a.part])
 check(a.part!==null||['Oklar','Skymd'].includes(a.status))
 return atomic(()=>{
  const rows=get('alerts47',[]),item=rows.find(x=>x.frame===a.frame)
  check(item&&run())
  item.object86={status:a.status,part:a.part,name:parts[a.part]?.name??null,hash:ref.hash,at:Date.now()}
  put('alerts47',rows);archive87(rows,get,put);return item.object86
 })
}
// Physical readings are optional, scoped to this history entry and its verified toolpath.
function measure121(m,layers){
 if(!m||typeof m!=='object'||Array.isArray(m))throw Error('Kontrollera provprotokollet.')
 const out={}
 for(const [k,v] of Object.entries(m)){
  if(k==='fit'&&['Passar','För trång','För lös','Passar inte'].includes(v))out.fit=v
  else if(['top','edge','base'].includes(k)&&Number.isInteger(v)&&v>=1&&v<=5)out[k]=v
  else if(['width','depth','height'].includes(k)&&Number.isFinite(v)&&v>0&&v<=300&&Math.abs(v*100-Math.round(v*100))<1e-6)out[k]=v
  else if(k==='fault'&&Number.isInteger(v)&&v>0&&v<=layers)out.fault=v
  else throw Error('Kontrollera betyg, mått och första fellager.')
 }
 return out
}
export function save87(a,db){
 const {get,put,atomic,queue,jpeg}=db
 check(a.missed==null||typeof a.missed==='boolean')
 let photo
 if(a.photo!=null){
  check(typeof a.photo==='string'&&a.photo.length<480000&&a.photo.startsWith('data:image/jpeg;base64,'))
  const img=jpeg.decode(Buffer.from(a.photo.slice(23),'base64'),{maxResolutionInMP:1,maxMemoryUsageInMB:48})
  photo='data:image/jpeg;base64,'+jpeg.encode(img,82).data.toString('base64')
 }
 return atomic(()=>{
  const ref=link(get('history',[]).find(h=>h.id===a.id),queue())
  check(ref&&ref.job===a.job)
  const old=get('printResults',{})[a.id]
  const readings=a.measure121===undefined?(old?.hash===ref.hash?old.measure121:undefined):measure121(a.measure121,queue().find(j=>j.job===ref.job)?.layers)
  const grade=record(a,{...db,atomic:fn=>fn()})
  check(grade.hash===ref.hash)
  const same=old?.hash===ref.hash
  const saved={...grade,...ref,missed:a.missed===undefined?(same?old.missed:null):a.missed,photo:!!photo||!!(same&&old.photo)}
  if(readings)saved.measure121=readings
  if(photo)put('qualityPhoto87:'+a.id,photo)
  put('printResults',{...get('printResults',{}),[a.id]:saved});return saved
 })
}
export function overview87(history,jobs,get){
 const grades=results(get),alerts=Object.values({...get('reviewed87',{}),...Object.fromEntries(get('alerts47',[]).map(r=>[r.frame,r]))}),rows=[]
 for(const h of history){
  if(!h.outcome)continue
  const ref=link(h,jobs),g=grades[h.id],ok=!!ref&&g?.hash===ref.hash
  const a=alerts.filter(x=>x.frame?.split('/')[0]===String(h.id))
  rows.push({id:h.id,...ref,grade:ok?g.grade:null,missed:ok?g.missed??null:null,photo:ok&&!!g.photo,
   errors:a.filter(x=>x.label==='Fel').length,normal:a.filter(x=>x.label==='Normal').length,
   pending:a.filter(x=>!['Fel','Normal'].includes(x.label)).length,objects:a.filter(x=>ref&&x.object86?.hash===ref.hash).length})
 }
 return rows
}
