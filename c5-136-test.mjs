import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const js=readFileSync(new URL('./c5-app.js',import.meta.url),'utf8');
const lib=js.slice(js.indexOf('function metrics136('),js.indexOf('function layers135('));
const time=js.slice(js.indexOf('function seconds48('),js.indexOf('function timing48('));
const {metrics136,plate136,report136}=runInNewContext(time+lib+';({metrics136,plate136,report136})',
 {fmt:String,label134:(sv,en)=>en,esc:s=>s.replaceAll('<','&lt;')});
const trial=(...names)=>({
 time:names.length===1?'1h 2m':'2h',hash136:names.join(''),
 parts136:names.map((source,i)=>({source,angle:0,tool:0,w:10,h:20,left:i*16,front:0})),
 info:{contact:{area:1},issues:[],serviceChecks:[],level:'OK',rolls:[{id:0,grams:names.length*4,remaining:30}],
  sim85:{warnings:[],changes:2,loss:.5,access135:{issues:[]}},foot97:{area:names.length*32,patches:[{width:3,depth:5}]}}
});
test('same files, actual changes, loss and work exposed, including duplicates',()=>{
 const r=plate136([trial('a'),trial('a')],trial('a','a'));
 assert.equal(r.decision,'share');assert.equal(r.totals.seconds,7440);assert.equal(r.all.seconds,7200);
 assert.equal(r.all.gap,6);assert.equal(r.totals.loss,1);assert.equal(r.totals.area,64);assert.equal(r.totals.changes,4);
 assert.equal(r.exposure[1].grams,4);assert.equal(r.exposure[1].seconds,3720);
 assert.match(report136(r,['<one>','two']),/&lt;one>/);
});
test('reject mixed identities, malformed trials and a change of rotation or tool',()=>{
 const a=[trial('a'),trial('b')];
 assert.equal(plate136(a,trial('b','a')),null);
 for(const key of ['angle','tool']){
  const b=trial('a','b');b.parts136[0][key]=1;assert.equal(plate136(a,b),null);
 }
 const b=trial('a','b');b.time='unknown';
 assert.equal(plate136(a,b),null);assert.equal(plate136([a[0]],b),null);
 assert.equal(plate136(a,{}),null);
});
test('risk takes precedence over savings and records the closest pair',()=>{
 const b=trial('A','B','C');b.parts136[2].left=28;
 b.info.sim85.access135.best={mm:11};b.info.foot97.patches[0].width=1.5;
 const rows=['A','B','C'].map(n=>trial(n));rows[0].info.similar=[{grade:'Misslyckad'}];
 const r=plate136(rows,b);
 assert.equal(r.decision,'review');assert.equal(r.all.gap,2);assert.equal(r.all.pair.join(','),'2,3');
 for(const k of ['gap','past','span','thin'])assert.ok(r.risks.includes(k));
});
test('one spool shared between runs is not replenished between parts',()=>{
 const a=trial('a');a.info.rolls[0].remaining=5;
 const r=plate136([a,trial('b')],trial('a','b'));
 assert.ok(r.risks.includes('stock'));
});
test('history only for exact, unique, complete matches and never reuses a rating',()=>{
 const db={jobs:[{pathHash:'A',filename:'file'}],history:[{id:5,file:'file',outcome:'Klar',start:1000,end:62000}]};
 const run=()=>metrics136(trial('A'),1,db).actual;
 assert.equal(run(),61);
 db.history[0].partial=true;assert.equal(run(),null);
 db.history[0].partial=false;db.history[0].outcome='Avbruten';assert.equal(run(),null);
 db.history[0].outcome='Klar';db.jobs.push({filename:'file',pathHash:'B'});assert.equal(run(),null);
 db.jobs.shift();assert.equal(run(),null);
});
test('sparse data never recommend sharing, competing and dominated plans are distinct',()=>{
 const b=trial('a','b'),decide=()=>plate136([trial('a'),trial('b')],b).decision;
 b.time='3h';assert.equal(decide(),'trade');
 b.info.rolls[0].grams=10;assert.equal(decide(),'split');
 delete b.parts136[0].left;assert.equal(decide(),'review');
});
