// Advisory notification only. No power controls or firmware commands.
export const limits={nozzle:40,bed:35,chamber:35,seconds:120};
const valid=t=>Number.isFinite(t)&&t>0;
const four=(a,test)=>Array.isArray(a)&&a.length===4&&a.every(test);
export function assess(s){
 if(!s||!['ready','idle','done','completed','finished','complete','finish'].includes(s.status))return 'waiting';
 if(!['',0,'0'].includes(s.errorCode)||!four(s.nozzleTemps,valid)||!valid(s.platTemp)||!valid(s.chamberTemp))return 'unknown';
 if(!four(s.nozzleTargetTemps,t=>t===0)||s.platTargetTemp!==0||s.chamberTargetTemp!==0)return 'targets';
 if(Math.max(...s.nozzleTemps)>limits.nozzle||s.platTemp>limits.bed||s.chamberTemp>limits.chamber)return 'cooling';
 if(s.coolingFanSpeed!==0||s.chamberFanSpeed!==0||s.externalFanStatus!=='close'||s.internalFanStatus!=='close')return 'fans';
 return 'stable';
}
export function step(p,s,now,reset=false){
 if(!p||now<p.end||now-p.end>6*3600000||['printing','paused','pause','resuming','pausing'].includes(s?.status))return null;
 const phase=assess(s);
 const continuous=!reset&&p.phase==='stable'&&now>p.at&&now-p.at<=25000;
 const since=phase==='stable'?(continuous?p.since:now):null;
 const seconds=since==null?0:Math.floor((now-since)/1000);
 return {id:p.id,end:p.end,at:now,phase:seconds>=limits.seconds?'cooled':phase,since,seconds};
}
export function eventFor(s){
 return {title:'Skrivaren har svalnat',body:'Varmaste munstycke '+Math.max(...s.nozzleTemps)+' °C · Bädd '+s.platTemp+' °C · Kammare '+s.chamberTemp+' °C. Kontrollera skrivaren på plats. Strömmen är kvar.',time:Date.now(),kind:'cooldown'};
}
