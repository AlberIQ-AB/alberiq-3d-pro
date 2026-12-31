import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {foot97,pinWarning,risk97} from './c5-foot97.mjs';
function pinFixture(turn,link,pads=true){
 const g=[';LAYER_CHANGE',';TYPE:Outer wall'];
 const xy=(x,y)=>turn?'X'+(30+y)+' Y'+(30+x):'X'+(30+x)+' Y'+(30+y);
 function stroke(a,b,y,w){
  g.push(';WIDTH:'+w,'G0 '+xy(a,y),'G1 '+xy(b,y)+' E0.03');
 }
 for(const y of [-.4,0,.4])stroke(-4,4,y,.45);
 if(pads)for(const d of [-1,1]){
  for(let n=-4;n<=4;n++)stroke(6*d,9*d,n*.4,.45);
  if(link)stroke(4*d,6*d,0,link);
 }
 return g.join('\n')+'\n;LAYER_CHANGE\n';
}
test('narrow links between small parts and wide ends trigger first-layer review',()=>{
 for(const turn of [true,false]){
  const f=foot97(pinFixture(turn,.64));
  assert.equal(f.count,1);
  assert.equal(f.thinEnds,1);
  assert.equal(risk97(f,4).filter(x=>x===pinWarning).length,1);
  assert.equal(foot97(pinFixture(turn,1.6)).thinEnds,undefined);
  assert.equal(foot97(pinFixture(turn,0)).thinEnds,undefined);
  assert.equal(foot97(pinFixture(turn,0,false)).thinEnds,undefined);
 }
});
const js=readFileSync(new URL('./c5-app.js',import.meta.url),'utf8');
const lib=js.slice(js.indexOf('function detector137('),js.indexOf('function pilot137('));
const {session137,detector137}=runInNewContext(lib+';({session137,detector137})');
function image(i,kind='',offset=0){
 const data=new Uint8ClampedArray(128*96*4);
 for(let y=0;y<96;y++)for(let x=0;x<128;x++){
  const p=y*128+x;
  let v=90+(x%16===7?48:0)+i%3;
  const left=kind==='shift'?72:24;
  if(x>=left&&x<left+16&&y>=32&&y<48)v=218;
  if(kind==='strings'&&x>=56&&x<80&&y>=48&&y<64)v=(x+y)%2?210:30;
  data.fill(v+offset,p*4,p*4+3);data[p*4+3]=255;
 }
 return data;
}
function replay(a,b){
 const s=session137();
 for(let i=0;i<20;i++)s.tick(i*1500,[a(i),b(i)]);
 return s;
}
for(const kind of ['strings','shift']){
 const fault=i=>image(i,i>=8?kind:'');
 test(kind+' paired detection uses persistent independent changes',()=>{
  const s=replay(fault,fault);
  assert.equal(s.report().rows[0].missed,undefined);
  const r=s.report([{at:12000,kind}]);
  assert.deepEqual(Array.from(r.rows,v=>v.delays[0]),[4500,4500,1500]);
  assert.ok(r.rows.every(v=>v.events.length===1&&v.falseCount===0&&v.missed===0));
  assert.equal(r.rows[2].events[0].source,2);
  assert.equal(s.report([]).rows[2].falsePerHour,3600000/28500);
  assert.equal(s.report([{at:12000,kind},{at:12000,kind}]).rows[2].missed,1);
 });
 test(kind+' fallback, blocked, lost and frozen feeds',()=>{
  for(const unavailable of [()=>null,()=>new Uint8Array(128*96*4),()=>image(0)]){
   for(const side of [0,1]){
    const r=(side?replay(unavailable,fault):replay(fault,unavailable)).report([{at:12000,kind}]);
    assert.equal(r.rows[2].events[0].source,side);
    assert.equal(r.rows[2].delays[0],4500);
    assert.equal(r.rows[1-side].missed,1);
    assert.equal(r.rows[1-side].usableMs,0);
   }
  }
 });
}
test('short obstructions, exposure jumps, duplicate pixels and clock gaps',()=>{
 const transient=i=>image(i,i===8?'shift':'',i===15?44:0);
 assert.ok(replay(transient,transient).report([]).rows.every(v=>!v.events.length));
 const sample=detector137();
 for(let i=0;i<6;i++)sample(0,image(i),i*1500);
 assert.equal(sample(0,image(5),9000).quality,'repeat');
 assert.equal(sample(0,image(5),10500).quality,'repeat');
 assert.equal(sample(0,image(5),13500).quality,'frozen');
 assert.equal(sample(0,image(5),13800).quality,'frozen');
 assert.equal(sample(0,image(6),14000).quality,'learning');
 assert.equal(sample(0,image(6),21000).quality,'learning');
 const s=session137();s.tick(200,[null,null]);
 assert.throws(()=>s.tick(200,[]));
 assert.throws(()=>s.report([{at:300,kind:'shift'}]));
});
test('unrelated views, repeated observations and lost intervals cannot vote together',()=>{
 const a=i=>image(i,i>=8&&i<10?'shift':'');
 const b=i=>image(i,i>=8&&i<10?'strings':'');
 assert.equal(replay(a,b).report().rows[2].events.length,0);
 const frozen=i=>image(Math.min(i,8),i>=8?'strings':'');
 assert.equal(replay(frozen,frozen).report().rows[2].events.length,0);
 const gapped=i=>i===9?null:image(i,i>=8?'shift':'');
 assert.equal(replay(gapped,gapped).report().rows[2].events.length,0);
});
test('pilot neither opens a new connection nor controls the printer',()=>{
 const pilot=js.slice(js.indexOf('function detector137('),js.indexOf('function cameras130('));
 assert.doesNotMatch(pilot,/\b(fetch|api|XMLHttpRequest|localStorage|sessionStorage|WebSocket|postMessage|sendBeacon)\b/);
 assert.match(pilot,/clearInterval\(timer\)/);
});
