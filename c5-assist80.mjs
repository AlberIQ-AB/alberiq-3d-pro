import {inspect77} from './c5-77.mjs';
import {results} from './c5-lessons.mjs';

// Compare source contents separately from similar names and exact toolpaths.
export function assist80(g,{input,out,sources,get,jobs,stock,service,hash}){
 const names=input.files.map(x=>typeof x.name==='string'?x.name.slice(0,120):'');
 const model=[input.name,...names].join(' ');
 const j={model,height97:out.size?.[2],pathHash:hash,finish59:out.finish59,tools:out.ids.map(toolId=>({slotId:toolId+1}))};
 const a=inspect77(g,j,get),grades=results(get),similar=[],seen=new Set();
 const serviceChecks=service.report({checks:[]},j).checks;
 const normalize=s=>String(s).toLowerCase().replace(/\.(stl|3mf)$/,'').split(/[^a-zåäö0-9]+/).filter(w=>w.length>=4&&!['premium','green','white','bone','texture','petg','platta','byggplatta','blue','cyan','standard','fäste','adapter','utan','med','endast','plate'].includes(w));
 const words=normalize(model);
 for(const h of get('history',[])){
  const r=grades[h.id];if(!r||seen.has(h.id))continue;
  const job=jobs.find(x=>x.filename===h.file&&(x.pathHash||x.sha256)===r.hash);
  const match=hash===r.hash?'Identiska banor':job?.sources55?.some(s=>sources.includes(s))?'Gemensam källfil':normalize(h.name).some(w=>words.includes(w))?'Liknande namn':null;
  if(match){seen.add(h.id);similar.push({match,name:h.name,grade:r.grade,note:r.note})}
 }
 const issues=a.checks.slice(1).filter(x=>!x.startsWith('Liknande namn')&&!x.startsWith('Samma banor'));
 const contact=out.contact58;
 if(out.size?.[2]>0&&contact?.area>0&&out.size[2]>2*Math.sqrt(contact.area))issues.push('Hög modell i förhållande till kontaktytan. Kontrollera stabiliteten.');
 const failure=similar.some(r=>r.grade==='Misslyckad'||r.grade==='Delvis lyckad');
 const rolls=out.ids.map((id,i)=>{
  const r=stock.find(r=>r.id===out.bindings[i]),grams=out.grams[i];
  if(!r||!(grams>0)||!Number.isFinite(grams)||!Number.isFinite(r.remaining)||r.remaining<grams+Math.max(2,Math.ceil(grams*5)/100))throw Error('Otillräcklig marginal på M'+(id+1)+'.');
  return {id,name:r.name,grams,remaining:r.remaining-grams,cost:r.price==null||!r.grams?null:r.price*grams/r.grams}
 });
 const cost=rolls.some(x=>x.cost==null)?null:rolls.reduce((n,x)=>n+x.cost,0);
 const level=!contact||contact.partial||a.level==='Ofullständig'?'Ofullständig':failure||issues.length>=3?'Hög':issues.length||serviceChecks.length?'Förhöjd':'Inga särskilda risktecken';
 return {foot97:a.foot97,level,issues,serviceChecks,similar:similar.slice(0,8),rolls,cost,marks:a.marks,changes:a.changes,travel:a.notes.find(x=>x.includes('linjära förflyttningar')),contact,profileCount:out.finish59?.profile76?.length||0};
}
