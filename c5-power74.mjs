import {assess,limits} from './c5-cool.mjs';
import {randomUUID} from 'node:crypto';
const idle75=s=>['ready','idle','completed'].includes(s?.status)&&['',0,'0'].includes(s.errorCode);
const minutes75=s=>s?.autoShutdown==='close'?0:s?.autoShutdown==='open'&&Number.isInteger(s.autoShutdownTime)&&s.autoShutdownTime>0?s.autoShutdownTime:null;
const done=s=>s?.status==='completed' && Number.isInteger(s.targetPrintLayer)&&s.targetPrintLayer>0&&s.printLayer===s.targetPrintLayer;
const ready75=s=>s?.status==='ready'&&s.printFileName===''&&
 ['printProgress','printLayer','targetPrintLayer','currentPrintSpeed','printDuration','estimatedTime'].every(k=>s[k]===0);
const idleWatts=o=>o?.on&&Number.isFinite(o.watts)&&o.watts>=1&&o.watts<=17;
export function observe(previous,s,last,active,now){
 const ready=ready75(s),id=last?.id,timer=minutes75(s);
 const firmware=s?.firmwareVersion,light=s?.lightStatus;
 const linked=previous?.firmware===firmware&&Number.isSafeInteger(previous?.session124)&&
  now>=previous.at&&now-previous.at<=25000;
 const session124=linked?previous.session124:now;
 const completed=done(s)&&id&&last.outcome==='Klar'&&s.printFileName&&last.file===s.printFileName;
 const phase=active?'busy':ready||completed?assess(s):'unfinished';
 const continuous=linked&&phase==='stable'&&previous.phase==='stable'&&previous.id===id&&previous.ready===ready&&previous.timer===timer;
 return {phase,ready,timer,firmware,light,session124,idle:idle75(s),id,at:now,since:continuous?previous.since:now};
}
export function power74({outlet,get,readStatus,setTimer,now=Date.now,delay=ms=>new Promise(r=>setTimeout(r,ms))}){
 let sample=null,switching=false,actions=0,epoch=0,token=randomUUID(),until=0,polling=false;
 let readings=[];
 const reset=()=>{epoch++;token=randomUUID();sample=null;readings=[]};
 function accept(o){
  if(sample?.on!==o.on)reset();
  sample={...o,at:now()};
  const g=get('guard74'),last=readings.at(-1);
  if(!o.on||!Number.isFinite(o.watts)||g?.phase!=='stable'||!g.ready||get('active')||
   !(sample.at>=g.at&&sample.at-g.at<=22000)){readings=[];return}
  if(last&&(last.since!==g.since||last.light!==g.light||sample.at<last.at||sample.at-last.at>20000))readings=[];
  readings.push({at:sample.at,watts:o.watts,since:g.since,light:g.light});
  if(readings.length>20)readings.shift();
 }
 async function poll(){
  if(switching||polling)return;
  polling=true;const e=epoch;
  try{const o=await outlet.read();if(e===epoch)accept(o)}
  catch{if(e===epoch)reset()}finally{polling=false}
 }
 function view(){
  const s=sample,g=get('guard74'),t=now();
  if(!s||t<s.at||t-s.at>20000)return {phase:'missing'};
  const v={on:s.on,watts:s.watts};
  if(switching||actions||get('active')||t<until)return {...v,phase:'busy'};
  if(!s.on)return s.watts===0?{...v,phase:'off',token}:{...v,phase:'missing'};
  if(!g||t<g.at||t-g.at>22000)return {...v,phase:'unknown'};
  v.firmware=g.firmware;
  const lastReading=readings.at(-1);
  if(readings.length>=3&&lastReading.since===g.since&&lastReading.light===g.light&&g.ready&&g.phase==='stable'){
   const values=readings.map(r=>r.watts);
   v.idle124={count:values.length,min:Math.min(...values),max:Math.max(...values),
    mean:Math.round(10*values.reduce((sum,n)=>sum+n,0)/values.length)/10,light:g.light};
  }
  if(g.phase!=='stable')return {...v,phase:g.phase};
  const seconds=Math.floor((g.at-g.since)/1000);
  if(!(seconds>=limits.seconds))return {...v,phase:'stable',seconds};
  if(!idleWatts(s))return {...v,phase:'watts'};
  const last=get('history',[])[0];
  if(last?.id!==g.id||(!g.ready&&last?.outcome!=='Klar'))return {...v,phase:'unfinished'};
  return {...v,phase:'shutdownUnavailable'};
 }
 async function action(fn){
  if(switching)throw Error('Strömmen ändras. Vänta.');
  actions++;token=randomUUID();until=now()+125000;
  try{return await fn()}finally{actions--;until=now()+125000}
 }
 async function change(a){
  if(a?.on!==true)throw Error('Strömmen får inte brytas utan bekräftad nedstängning från skrivaren.');
  const v=view();
  if(v.phase!=='off'||!v.token||a.token!==v.token||a.confirm!=='PÅ')throw Error('Kontrollen har ändrats. Ladda om.');
  switching=true;reset();
  try{
   await outlet.config();
   const o=await outlet.read();
   if(o.on!==false||o.watts!==0||get('active')||actions)throw Error('Status har ändrats.');
   until=now()+30000;
   await outlet.turnOn();
   await delay(1500);
   const verified=await outlet.read();
   if(verified.on!==true)throw Error('Uttaget bekräftade inte ändringen.');
   accept(verified);
   return {on:true};
  }catch{throw Error('Ändringen kunde inte bekräftas. Kontrollera status före nytt försök.')}
  finally{switching=false}
 }
 function timerView(){
  const v=view(),g=get('guard74'),t=now();
  if(!v.on||!g||t<g.at||t-g.at>22000||g.timer==null)return null;
  const state={minutes:g.timer,ready:g.ready===true};
  if(switching||actions||get('active')||!g.idle)return state;
  if(g.timer===0&&v.phase!=='shutdownUnavailable')return state;
  return {...state,key:[token,g.id,g.timer,g.timer?0:g.since,state.ready,g.firmware].join('/')};
 }
 async function timer(a){
  const v=timerView();
  if(!v?.key||v.key!==a?.key||![0,30,60,120].includes(a.minutes)||a.confirm!==true||
    (a.minutes===0)!==(v.minutes>0))throw Error('Kontrollera timern och skrivarens status på nytt.');
  const initial=get('guard74');
  let unchanged=false;
  switching=true;token=randomUUID();
  try{
   const s=await readStatus(),g=get('guard74'),last=get('history',[])[0];
   if(!g||get('active')||!idle75(s)||minutes75(s)!==v.minutes||g.timer!==v.minutes||now()<g.at||now()-g.at>22000)throw Error('Status har ändrats.');
   if(a.minutes){
    const current=observe(g,s,last,false,now());
    if(current.phase!=='stable'||current.firmware!==initial.firmware||current.ready!==v.ready||current.id!==initial.id||current.since!==initial.since||
     g.since!==current.since||!(g.at-g.since>=limits.seconds*1000)||
     !(await outlet.read().then(idleWatts))||get('active'))throw Error('Avstängningen är spärrad.');
    const latest=get('guard74');
    if(latest?.phase!=='stable'||latest.since!==g.since||latest.ready!==v.ready||latest.id!==g.id||
     latest.timer!==0||now()<latest.at||now()-latest.at>22000)throw Error('Status har ändrats.');
   }
   const result=await setTimer(a.minutes,v.ready?'__READY__':s.printFileName||'');
   unchanged=a.minutes>0&&result?.unchanged===true&&minutes75(result)===0;
   if(minutes75(result)!==a.minutes)throw Error('Fel svar.');
   return {minutes:a.minutes};
  }catch{
   if(unchanged)throw Error('Skrivaren tog emot kommandot men rapporterar fortfarande att timern är av. Skrivaren är på.');
   throw Error('Timerinställningen kunde inte bekräftas. Läs av den igen innan nytt försök.');
  }
  finally{switching=false}
 }
 return {poll,view,action,change,timerView,timer};
}

// Read-only meter path used in the community panel. Do not double-count a
// cached sample when the watcher polls more often than the meter.
export function idleSeries(previous,g,m,now){
 if(!g?.ready||g.phase!=='stable'||g.timer!==0||!['open','close'].includes(g.light)||
    !Number.isFinite(m?.watts)||m.watts<0||!Number.isSafeInteger(m.at)||
    !(now>=m.at&&now-m.at<=20000&&m.at>=g.since))return []
 const last=previous?.at(-1)
 if(!last||last.light!==g.light||last.since!==g.since||m.at-last.at>20000||m.at<last.at)previous=[]
 else if(last.at===m.at)return previous
 return [...previous,{at:m.at,since:g.since,light:g.light,watts:m.watts}].slice(-20)
}
export function idleSummary(rows,g,now=Date.now()){
 const last=rows?.at(-1)
 if(!g?.ready||g.phase!=='stable'||g.timer!==0||!last||rows.length<3||
    last.since!==g.since||last.light!==g.light||!(now>=last.at&&now-last.at<=20000))return null
 const v=rows.map(r=>r.watts)
 return {count:v.length,light:last.light,min:Math.min(...v),max:Math.max(...v),
  mean:Math.round(10*v.reduce((s,n)=>s+n,0)/v.length)/10}
}
