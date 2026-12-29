import {recipe110} from './c5-products110.mjs'
import {randomUUID} from 'node:crypto'
const valid=(ok,msg='Kontrollera antal, jobb och kostnadsfält.')=>{if(!ok)throw Error(msg)}
const finite=Number.isFinite
const sum=(a,f)=>a.every(x=>finite(f(x)))?a.reduce((s,x)=>s+f(x),0):null
const qty=(x,max=10000)=>Number.isInteger(x)&&x>0&&x<=max
function seconds(s){
 const parts=String(s).trim()
 if(!/^(?:\d+[dhms]\s*)+$/.test(parts))return 0
 return [...parts.matchAll(/(\d+)([dhms])/g)].reduce((n,x)=>n+Number(x[1])*({d:86400,h:3600,m:60,s:1}[x[2]]),0)
}
export function plan109(a,jobs){
 valid(typeof a.name==='string'&&a.name.trim()&&a.name.length<=70&&qty(a.count))
 valid([a.rate,a.other,a.power,a.change].every(x=>finite(x)&&x>=0&&x<=100000)&&a.change<=1440)
 valid(Number.isSafeInteger(a.start)&&a.start>0&&a.start<4102444800000)
 valid(Array.isArray(a.lines)&&a.lines.length&&a.lines.length<=40&&new Set(a.lines.map(l=>l.job)).size===a.lines.length)
 const lines=a.lines.map(l=>{
  const j=jobs.find(x=>x.job===l.job&&x.folder100!=='removed')
  valid(j&&qty(l.units,1000)&&seconds(j.time),'Kontrollera plattor, skivartid och antal kompletta satser per platta.')
  const tools=(j.tools||[j]).map(t=>{
   valid(t.spool&&finite(t.grams)&&t.grams>0,'Kontrollera rullkoppling och gram.')
   return {id:t.spool,g:t.grams}
  })
  return {job:j.job,name:j.model,file:j.filename,hash:j.pathHash||null,tools,seconds:seconds(j.time),cost:j.cost??null,units:l.units}
 })
 return {name:a.name.trim(),count:a.count,rate:a.rate,other:a.other,power:a.power,change:a.change,start:a.start,lines,runs:[]}
}
function linked(line,h,jobs){
 if(line.file===h.file)return true
 let j=jobs.find(x=>x.filename===h.file)
 if(line.hash&&line.hash===j?.pathHash)return true
 const seen=new Set()
 while(j?.copyOf&&!seen.has(j.job)){
  if(j.copyOf===line.job)return true
  seen.add(j.job);j=jobs.find(x=>x.job===j.copyOf)
 }
 return false
}
function snapshot(h){
 return {id:h.id,start:h.start,name:h.name,outcome:h.outcome,seconds:h.seconds>0?h.seconds:null,used:h.used??null,cost:h.cost??null,electricity:h.electricity??null,partial:!!(h.partial||h.debit61||h.review61||h.energy?.method62)}
}
export function report109(p,stock,history,now=Date.now()){
 const runs=p.runs.map(r=>{const h=history.find(x=>x.id===r.id);return h?{...r,...snapshot(h)}:r})
 const needs=new Map()
 const lines=p.lines.map(l=>{
  const counted=runs.filter(r=>r.job===l.job)
  const good=sum(counted,r=>r.good),plates=Math.ceil(p.count/l.units),left=Math.ceil(Math.max(0,p.count-good)/l.units)
  for(const t of l.tools){
   const v=needs.get(t.id)||{id:t.id,grams:0,left:0,max:0}
   v.grams+=plates*t.g;v.left+=left*t.g;if(left)v.max=Math.max(v.max,t.g)
   needs.set(t.id,v)
  }
  return {...l,good,plates,left,rejected:counted.length*l.units-good}
 })
 const materials=[...needs.values()].map(v=>{
  const s=stock.find(r=>r.id===v.id)
  const reserve=v.max?Math.max(2,Math.ceil(v.max*5)/100):0
  const gap=s?Math.max(0,v.left+reserve-s.remaining):null
  const fit=s&&s.grams>=v.max+reserve
  const portions=lines.filter(l=>l.left).flatMap(l=>l.tools.filter(t=>t.id===v.id).map(t=>({g:t.g,n:l.left}))).sort((a,b)=>b.g-a.g)
  let buy=fit?0:null,free=(s?.remaining||0)-reserve
  if(fit)for(const {g,n} of portions){
   const used=Math.min(n,Math.max(0,Math.floor((free+1e-8)/g)))
   free-=used*g
   if(used===n)continue
   const capacity=Math.floor((s.grams-reserve+1e-8)/g)
   const rolls=Math.ceil((n-used)/capacity)
   buy+=rolls;free=s.grams-reserve-(n-used-(rolls-1)*capacity)*g
  }
  return {...v,name:s?.name||'Rulle saknas',stock:s?.remaining??null,reserve,gap,fit:!!fit,buy,minPacks:gap!=null&&s?.grams?Math.ceil(gap/s.grams):null,price:buy===0?0:buy!=null&&finite(s?.price)?buy*s.price:null}
 })
 const plates=sum(lines,l=>l.plates),left=sum(lines,l=>l.left)
 const planned=sum(lines,l=>l.seconds*l.plates),remaining=sum(lines,l=>l.seconds*l.left)
 const filament=sum(lines,l=>finite(l.cost)?l.cost*l.plates:null)
 const expected=filament==null?null:filament+planned/3600*(p.rate+p.power)+p.other*p.count
 const secondsUsed=sum(runs,r=>r.seconds),cost=sum(runs,r=>r.cost),power=sum(runs,r=>r.electricity)
 const done=Math.min(p.count,...lines.map(l=>l.good))
 const actual=[secondsUsed,cost,power].every(finite)?cost+power+secondsUsed/3600*p.rate+done*p.other:null
 const spentPlan=sum(runs,r=>{const l=lines.find(x=>x.job===r.job);return finite(l.cost)?l.cost+l.seconds*(p.rate+p.power)/3600:null})
 const variance=actual==null||spentPlan==null?null:actual-done*p.other-spentPlan
 const finish=left?Math.max(p.start,now)+(remaining+left*p.change*60)*1000:null
 return {variance,lines,materials,plates,left,planned,remaining,finish,filament,expected,runs,done,secondsUsed,cost,power,actual,used:sum(runs,r=>r.used)}
}
export function production109(a,{get,put,atomic,queue,stock,costs}){
 return atomic(()=>{
  const plans=get('series109',[]),jobs=queue(),history=get('history',[]).map(h=>costs(h.manual?{...h,cost:h.manual.cost,used:h.manual.used}:h))
  let p=plans.find(x=>x.id===a.id)
  if(a.action==='preview'||a.action==='create'){
   p=plan109(a.product110?recipe110({...a,id:a.product110,rev:a.version110},get):a,jobs)
   if(a.product110)p.product110={id:a.product110,rev:a.version110,weights:a.weights||0}
   if(a.action==='create'){
    valid(plans.length<100,'Högst 100 serier.')
    p.id=randomUUID();p.rev=1;plans.unshift(p);put('series109',plans)
   }
  }else if(['assign','undo'].includes(a.action)){
   valid(p&&p.rev===a.rev,'Serien har ändrats. Öppna på nytt.')
   if(a.action==='assign'){
    const line=p.lines.find(l=>l.job===a.job),h=history.find(x=>x.id===a.run)
    valid(line&&h&&linked(line,h,jobs)&&!plans.some(s=>s.runs.some(r=>r.id===a.run)),'Utskriften saknas eller är redan bokförd.')
    valid(a.good===0||qty(a.good,line.units))
    p.runs.push({...snapshot(h),job:line.job,good:a.good})
   }else p.runs=p.runs.filter(r=>r.id!==a.run)
   p.rev++;put('series109',plans)
  }else valid(a.action==='view'&&(!a.id||p))
  const list=plans.map(x=>({id:x.id,name:x.name,count:x.count}))
  if(!p)return {list}
  const available=history.filter(h=>!plans.some(s=>s.runs.some(r=>r.id===h.id))).flatMap(h=>p.lines.filter(l=>linked(l,h,jobs)).map(l=>({...snapshot(h),job:l.job,label:l.name,units:l.units})))
  return {list,p:{...p,runs:undefined},available,report:report109(p,stock(),history),active:!!get('active')}
 })
}
