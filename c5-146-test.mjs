import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const js=readFileSync(new URL('./c5-app.js',import.meta.url),'utf8');
const code=js.slice(js.indexOf('function advisor146('),js.indexOf('function scores146('));
const time=js.slice(js.indexOf('function seconds48('),js.indexOf('function timing48('));
const e=runInNewContext(time+code+';advisor146()');
const j={job:'new',model:'plate',filename:'a',pathHash:'a'.repeat(64),sources55:['c'.repeat(64)],layers:50,layer_mm:.2,
  material:'PETG',tools:[{slotId:2,spool:'a'}],finish59:{plate:'one',surface:'fine'},grams:10,time:'1h 2m',cost:5};
const p={...j,job:'old',filename:'b',pathHash:'b'.repeat(64),finish59:{plate:'one',surface:'iron'},grams:11,time:'1h 5m',cost:6};
function fixture(){
 return structuredClone({jobs:[j,p],history:[{id:1,file:'b',plate59:'one',outcome:'Klar',tools:p.tools}],printResults:{1:{grade:'Godkänd',hash:p.pathHash,note:e.pack('notes',[5,2,0]),measure121:{edge:5}}}});
}
test('14.4 trial choices, whole-job deltas and missing values',()=>{
 assert.equal(e.trial(j,{},'touch'),'iron');
 assert.equal(e.trial(j,{marks:{thin:1}},'touch'),'fine');
 assert.equal(e.trial({...j,material:'TPU 95A'},null,'look'),'material');
 assert.equal(e.trial({...j,tools:[{},{}]},null,'look'),'texture');
 assert.equal(JSON.stringify(e.delta(j,p)),JSON.stringify({seconds:180,grams:1,cost:1}));
 assert.equal(e.delta(j,{time:'1x 2m'}).seconds,null);
 assert.equal(e.delta(j,{}).cost,null);
});
test('14.5 prioritize detached pins, avoid treating height or a nearby brim as proof',()=>{
 const small={area:6,width:1.6,depth:5,x:11,y:7,brim:false},large={...small,area:600,width:20,depth:30,x:35};
 const r={foot97:{count:2,patches:[large,small],thinEnds:1},sim85:{access135:{best:{mm:60},blocked:{layer:4}}}};
 const part={name:'Pin',poly:[[10,5],[13,5],[12,14]]};
 const a=e.risk(j,r,[part]);
 assert.equal(a.partial,false);
 assert.equal(a.rows[0].owner,'Pin');
 assert.equal(a.rows[0].level,2);
 assert.equal(a.rows[0].slim,true);
 assert.equal(a.mixed,true);
 assert.equal(a.span.best.mm,60);
 assert.equal(a.pins,1);
 small.brim=true;
 assert.equal(e.risk(j,r,[part,part]).rows[0].owner,null);
 assert.equal(e.risk(j,r).flagged.length,1);
 r.foot97.partial=true;
 assert.equal(e.risk(j,r).partial,true);
 assert.equal(e.risk({},null).partial,true);
});
test('14.6 ratings retain existing notes and distinguish tactile and visual results',()=>{
 const note='[O] one\n[H] two\n[A] three';
 assert.equal(e.unpack(e.pack(note,[5,0,4])).text,note);
 assert.equal(e.pack(note,[0,0,0]),note);
 assert.throws(()=>e.pack(note,[5,0,6]));
 const db=fixture();
 assert.equal(e.learn(j,db,'touch').candidates[0].p.job,'old');
 assert.equal(e.learn(j,db,'edge').candidates[0].n,1);
 for(const goal of ['look','letters'])assert.equal(e.learn(j,db,goal).candidates.length,0);
 db.history.push({...db.history[0],id:2,outcome:'Avbruten'});
 assert.equal(e.learn(j,db,'touch').candidates.length,0);
 assert.equal(e.learn(j,db,'touch').failures.length,1);
});
test('14.6 no recommendations from names alone, stale records, partial runs, changed equipment or ungraded jobs',()=>{
 for(const change of [
  d=>delete d.printResults[1],d=>d.printResults[1].hash=j.pathHash,
  d=>d.history[0].manual=true,d=>d.history[0].partial=true,d=>d.history[0].plate59='other',
  d=>d.history[0].tools=[{slotId:3,spool:'a'}],d=>d.history[0].tools=[{slotId:2,spool:'other'}],
  d=>d.jobs[1].sources55=['e'.repeat(64)],d=>d.jobs.push(p),d=>d.jobs[1].material='ABS',
  d=>d.printResults[1].grade='Delvis lyckad',d=>d.printResults[1].grade='Ej bedömd'
 ]){
  const db=fixture();change(db);
  assert.equal(e.learn(j,db,'touch').candidates.length,0,String(change));
 }
});
