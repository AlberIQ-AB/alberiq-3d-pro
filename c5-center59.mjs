import {randomUUID} from 'node:crypto';
export const labels={first:'Första lagret',top:'Ovansida',iron:'Strykning'};
export const series={first:[90,95,98,100,105].map(v=>[v]),top:[90,95,100,105,110].map(v=>[v]),iron:[10,20,30].flatMap(v=>[5,10,15,20].map(f=>[v,f]))};
const assert=(ok,message='Uppdatera sidan och kontrollera valet.')=>{if(!ok)throw Error(message)};
export const initial=()=>({rev:0,plate:'pei1',plates:[{id:'pei1',name:'Original · texturerad PEI',since:0}],list:[],records:[],profiles:{},minutes:10});
const name=a=>{const n=String(a||'').trim();assert(n&&n.length<=45);return n};
const key=(plate,roll,tool)=>[plate,roll,tool].join('/');
export const ready=j=>['Förberedd','Överförd'].includes(j?.stage);
export function create59({get,put,atomic,queue,stock,mounts,notify}){
 const state=()=>get('center59',null)||initial();
 function change(a){
  const jobs=queue();
  return atomic(()=>{
   const c=state();assert(a.rev===c.rev);
   const p=c.plates.find(x=>x.id===a.id);
   if(a.op==='plan'){
    assert(Array.isArray(a.list)&&a.list.length<=40&&new Set(a.list).size===a.list.length&&a.list.every(id=>jobs.some(j=>j.job===id&&ready(j))));
    assert(Number.isInteger(a.minutes)&&a.minutes>=0&&a.minutes<=240);
    c.list=a.list;c.planned=Date.now();c.minutes=a.minutes;
   }else if(a.op==='plate'){
    assert(!get('active'),'Vänta tills utskriften är avslutad.');
    if(a.id){assert(p);c.plate=p.id}
    else{
     assert(c.plates.length<25&&a.textured===true);
     const id=randomUUID();c.plates.push({id,name:name(a.name),since:Date.now()});c.plate=id;
    }
   }else if(a.op==='care'){
    assert(p&&['clean','adhesion'].includes(a.event));
    if(a.event==='clean')p.clean=Date.now();
    else p.issues=[Date.now(),...(p.issues||[])].slice(0,100);
   }else if(a.op==='winner'){
    const j=jobs.find(j=>j.job===a.job),q=j?.coupon59;
    assert(q&&series[q.kind]?.[a.index]&&Number.isInteger(a.index)&&p&&p.id===q.plate);
    assert(j.stage==='Klar'||a.manual===true,'Bekräfta att provet är utskrivet och granskat.');
    const k=key(p.id,q.id,q.toolId),v=series[q.kind][a.index];
    const record={at:Date.now(),plate:p.id,roll:q.id,slot:q.toolId,job:j.job,kind:q.kind,index:a.index,value:v,manual:j.stage!=='Klar',suggestion:Number.isInteger(a.suggestion)?a.suggestion:null};
    c.records=[record,...c.records].slice(0,250);c.profiles[k]={...c.profiles[k],[q.kind]:v};
   }else throw Error('Okänt val');
   c.rev++;put('center59',c);return c
  })
 }
 function coupon(a){
  const c=state(),id=mounts().slots[a.toolId],r=stock().find(r=>r.id===id);
  assert(c.rev===a.rev&&a.roll===id&&Number.isInteger(a.toolId)&&a.toolId>=0&&a.toolId<4&&Object.hasOwn(series,a.kind));
  assert(r?.type==='PETG'&&Number(r.diameter?.replace(',','.'))===1.75&&/^#[a-f0-9]{6}$/i.test(r.color),'Välj monterad PETG 1,75 mm.');
  return {kind:a.kind,rows:series[a.kind],toolId:a.toolId,id,color:r.color,plate:c.plate}
 }
 function apply(a,settings){
  if(!a.finish59)return;
  const c=state();assert(a.finish59.rev===c.rev);
  const mode=a.finish59.mode;
  assert(['quick','standard','premium','plus'].includes(mode));
  const recipe=settings.recipe;
  const surface=a.finish59.surface||'';
  assert(['','texture','fine','iron'].includes(surface));
  assert(recipe,'Välj en utskriftsprofil för ytfinish.');
  assert(!surface||mode!=='plus','Premium Plus har redan individuell strykning. Välj Premium för manuell ytfinish.');
  if(surface==='texture'){
   assert(!settings.parts.some(p=>p.ext==='support'),'Vänd modellen innan stöd läggs till.');
   if(a.model==='alltid08'){
    assert(settings.order.every((v,i)=>v===i),'Behåll originalets färgordning för blå baksida.');
    settings.blueBack=true;
   }
   recipe.extra={...recipe.extra,initial_layer_speed:15,initial_layer_infill_speed:15};
   if(settings.blueBack)Object.assign(recipe.extra,{brim_type:'outer_only',brim_width:5,brim_object_gap:0.1,enable_arc_fitting:'disabled',reduce_crossing_wall:1});
  }
  const fine=['premium','plus'].includes(mode);
  recipe.mode=mode==='plus'?'premium':mode;
  if(fine)Object.assign(recipe.process,{top:20,outer:30,small:15,wallAccel:1500,topAccel:800});
  if(surface==='fine'||surface==='iron')Object.assign(recipe.process,{top:Math.min(recipe.process.top,20),topAccel:Math.min(recipe.process.topAccel,800)});
  const use=a.finish59.use||mode==='plus';
  assert(!use||settings.parts.length===1,'Välj en färg för individuellt ytflöde och strykning.');
  const t=settings.parts[0],profile=c.profiles[key(c.plate,t.id,t.toolId)]||{};
  if(mode==='plus')assert(profile.iron&&profile.top,'Spara ovansida och strykning för vald rulle, platta och munstycke först.');
  if(use)assert(profile.first||profile.top||profile.iron,'Inget sparat prov för kombinationen.');
  const values=use?{first:profile.first?.[0],top:profile.top?.[0],iron:mode==='plus'?profile.iron:null}:{};
  if(surface==='iron'){
   const [speed,flow]=a.finish59.iron||[];
   assert(series.iron.some(([s,f])=>s===speed&&f===flow),'Välj strykhastighet och flöde.');
   values.iron=[speed,flow];
  }
  settings.finish59={mode,plate:c.plate,values,surface};
 }
 function tick(){
  const c=state();if(!c.list.length)return;
  const h=get('history',[])[0];
  if(!h?.end||get('active')||get('cooldown')||Date.now()-h.end>86400000||h.outcome!=='Klar'||h.end<(c.planned||0)||get('notice59')===h.id)return;
  if(!get('events',[]).some(e=>e.kind==='cooldown'&&e.jobId===h.id))return;
  const jobs=queue(),next=c.list.map(id=>jobs.find(j=>j.job===id)).find(ready);
  if(!next)return;
  put('notice59',h.id);notify('Dags att byta byggplatta','Kontrollera att plattan är sval och tom. Nästa jobb är '+next.model+'. Starta manuellt i kön.');
 }
 return {state,change,apply,coupon,tick};
}
