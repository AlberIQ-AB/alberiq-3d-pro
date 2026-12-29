import {randomUUID} from 'node:crypto'
import {results} from './c5-lessons.mjs'
function check(ok){if(!ok)throw Error('Kontrollera produkt, version, plattor och obligatoriska uppgifter.')}
const all=get=>get('products110',[])
export function version(a,get){
 const p=all(get).find(v=>v.id===a.id&&v.rev===a.rev)
 check(p);return p
}
export function recipe110(a,get){
 const p=version(a,get),n=a.weights??0
 check(p.lines.length>0)
 check(n===0)
 return {...a,name:p.name+' · v'+p.rev,lines:p.lines}
}
export function products110(a,{get,put,atomic,queue}){
 return atomic(()=>{
  const list=all(get),jobs=queue()
  if(a.action==='save'){
   const prev=a.id?version(a,get):null
   check(!prev||!list.some(v=>v.id===prev.id&&v.rev>prev.rev))
   const p={id:prev?.id||randomUUID(),rev:(prev?.rev||0)+1}
   for(const k of ['name','note','assembly','supplies','checks']){
    check(typeof a[k]==='string'&&a[k].trim()&&a[k].length<=(k==='name'?50:1500))
    p[k]=a[k].trim()
   }
   check(get('products110',[]).length<500&&Array.isArray(a.lines)&&a.lines.length>0&&a.lines.length<=40&&new Set(a.lines.map(l=>l.job)).size===a.lines.length)
   p.lines=a.lines.map(({job,units})=>{
    check(jobs.some(j=>j.job===job&&j.folder100!=='removed')&&Number.isInteger(units)&&units>=1&&units<=1000)
    return {job,units}
   })
   put('products110',[...get('products110',[]),p]);return {id:p.id,rev:p.rev}
  }
  check(a.action==='view')
  if(!list.length)return {list:[],p:{id:null,rev:0,name:'',lines:[]}}
  const p=version(a.id?a:list.at(-1),get),grades=results(get)
  const lines=p.lines.map(l=>{
   const j=jobs.find(x=>x.job===l.job)
   if(!j||j.folder100==='removed')return {...l,missing:true}
   const hash=j.pathHash||j.sha256
   const h=get('history',[]).find(h=>h.file===j.filename||hash&&grades[h.id]?.hash===hash)
   const grade=h&&grades[h.id]?.hash===hash?grades[h.id]:null
   return {...l,grade:grade?.grade||'Ej bedömd',comment:grade?.note||'',approved:!!(h&&h.outcome==='Klar'&&grade?.grade==='Godkänd')}
  })
  return {list:list.map(({id,rev,name})=>({id,rev,name})),p:{...p,lines}}
 })
}
