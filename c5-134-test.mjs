import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=readFileSync(new URL('./c5-app.js',import.meta.url),'utf8');
const lib=source.slice(source.indexOf('const label134='),source.indexOf('function lessons134('));
const {change134,pair134,previous134,changes134,parse134}=runInNewContext(lib+
 '\n;({change134,pair134,previous134,changes134,parse134})',{document:{documentElement:{lang:'en'}}});

test('first tool change skips repeated rows and honors remapped slots',()=>{
 const j={layers:9,timeline:[[1,0],[1,0],[4,2]],tools:[{toolId:0,slotId:4},{toolId:2,slotId:1}]};
 assert.equal(change134(j).layer,4);
 assert.equal(change134(j).slots.join(','),'M4,M1');
 assert.equal(change134({...j,layers:3}),undefined);
 assert.equal(change134({...j,timeline:[[1,0]]}),undefined);
});
test('pair by run and view, earlier tie break, delay and cutoff',()=>{
 const f=[{id:7,side:1,at:40000},{id:6,side:2,at:40000},{id:7,side:2,at:43001},{id:7,side:2,at:36999}];
 assert.equal(pair134(f,7,40000,2).offset,-3001);
 assert.equal(pair134(f,7,40000,2).late,true);
 assert.equal(pair134(f,7,46001,2).late,false);
 assert.equal(pair134(f,7,58002,2),null);
 assert.equal(pair134(f,8,40000,1),null);
 assert.equal(pair134(f,7,undefined,1),null);
});
const job={filename:'A',pathHash:'a'.repeat(64),model:'Pin',sources55:['c'.repeat(64)],layer_mm:0.2,support:false};
const next={...job,filename:'B',pathHash:'b'.repeat(64),layer_mm:0.16,support:true};
const db={jobs:[job,next],history:[{file:'A',id:1,start:1,outcome:'Avbruten'},{file:'B',id:2,start:3,outcome:'Klar'}],printResults:{1:{grade:'Misslyckad',hash:job.pathHash}}};
test('machine completion stays unrated and a previous failure survives a repeat',()=>{
 const rows=previous134(next,db);
 assert.equal(rows[0].rank,0);
 assert.equal(rows[0].r,undefined);
 assert.equal(rows[1].rank,1);
 assert.equal(rows[1].r.grade,'Misslyckad');
 assert.equal(changes134(job,next).delta.length,2);
 assert.equal(changes134({},next).known,0);
});
test('stale reviews, active and ambiguous jobs are excluded, name-only links stay tentative',()=>{
 const other={...next,pathHash:'d'.repeat(64),sources55:[]};
 assert.equal(previous134(other,db)[0].rank,2);
 assert.equal(previous134(next,{...db,jobs:[job,job]}).length,0);
 assert.equal(previous134(next,{...db,jobs:[{...job,pathHash:next.pathHash}]}).length,0);
 assert.equal(previous134(next,{...db,history:[{file:'B',id:3}]}).length,0);
});
test('structured observations survive the existing note format and free text stays free text',()=>{
 assert.equal(parse134('[O] x\n[H] y\n[A] z').join(','),'x,y,z');
 assert.equal(parse134('Previous note'),null);
});
test('a later approved repeat retains the interrupted run and distinct outcomes',()=>{
 const r=previous134(next,{...db,printResults:{...db.printResults,2:{grade:'Godkänd',hash:next.pathHash}}});
 assert.equal(r.map(x=>x.r.grade).join(','),'Godkänd,Misslyckad');
});
test('sparse archive intervals do not substitute a different scene for an incident',()=>{
 for(const [id,at] of [[1,9745000],[2,7478000]]){
  const sparse=[{id,side:1,at:at-32000},{id,side:2,at:at+95000}];
  assert.equal(pair134(sparse,id,at,1),null);
  assert.equal(pair134(sparse,id,at,2),null);
 }
});
