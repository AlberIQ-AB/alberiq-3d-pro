import assert from 'node:assert/strict';
import {step,assess,eventFor} from './c5-cool.mjs';
const ok={status:'ready',errorCode:'',nozzleTemps:[28,39,40,30],nozzleTargetTemps:[0,0,0,0],platTemp:35,platTargetTemp:0,chamberTemp:35,chamberTargetTemp:0,coolingFanSpeed:0,chamberFanSpeed:0,externalFanStatus:'close',internalFanStatus:'close'};
const start={id:1,end:100};
assert.equal(step(null,ok,200),null);
let p=start;
for(let t=100;t<120100;t+=10000){p=step(p,ok,t);assert.equal(p.phase,'stable')}
assert.equal(step(p,ok,120100).phase,'cooled');
assert.equal(step(p,ok,120100,true).seconds,0);
assert.equal(step(p,ok,150100).seconds,0);
assert.equal(step(p,ok,22000000),null);
for(const status of ['printing','pause','resuming'])assert.equal(step(p,{...ok,status},120100),null);
for(const patch of [{status:'calibrate_doing'},{status:'upgrading'},{errorCode:4},{platTemp:36},{chamberTemp:36},{nozzleTemps:[25,25,25,41]},{nozzleTemps:[20,20,20]},{nozzleTemps:[0,0,0,0]},{nozzleTargetTemps:[0,0,0,20]},{chamberTargetTemp:30},{platTargetTemp:55},{coolingFanSpeed:10},{externalFanStatus:'open'},{internalFanStatus:undefined},{chamberFanSpeed:1},{chamberTemp:null}]){
 const x=step(p,{...ok,...patch},120100);
 assert.equal(x.seconds,0);assert.equal(step(x,ok,130100).seconds,0);
}
assert.equal(assess(null),'waiting');assert.match(eventFor(ok).body,/40 °C/);
console.log('OK: cooldown limits, status, sensor errors, fans, restart, timeout and job changes');
