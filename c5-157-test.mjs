import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import './c5-display.js';
import {pages,csp} from './c5-web.mjs';
import {release151} from './c5-community.mjs';

const {minutes157,queue154,quality155,budget156,age157}=globalThis.C5Display;
test('display sorting keeps priority, stable ties and unknown times last',()=>{
 const jobs=[{time:'?',grams:6},{time:'2m',grams:5},{time:'120s',grams:2},{time:'1m',grams:3}];
 const before=structuredClone(jobs);
 assert.deepEqual(queue154(jobs,'time').map(j=>j.grams),[3,5,2,6]);
 assert.deepEqual(queue154(jobs,'mass').map(j=>j.grams),[2,3,5,6]);
 assert.deepEqual(jobs,before);
 assert.equal(minutes157('1d 2h 5m 30s'),1565.5);
 for(const bad of ['','0m','3 min','-2m',null])assert.equal(minutes157(bad),null);
});
test('review view keeps pause, adhesion, missing stock and placement issues',()=>{
 const good={placement:true,enough:true};
 const bad=[{...good,contact58:{risk:true}},{...good,pauseLayer:3},{...good,enough:false},{...good,placement:false}];
 assert.deepEqual(queue154([good,...bad],'review'),bad);
});
test('quality review distinguishes missing paths, prior failures and contact thresholds',()=>{
 const job={enough:true,placement:true};
 const report={foot97:{patches:[{width:2,depth:3}]},sim85:{access135:{issues:[],best:{mm:9.99}}}};
 assert.deepEqual(quality155(job,null,true),['previous','unknown']);
 assert.deepEqual(quality155(job,report,false),[]);
 report.foot97.patches[0].width=1.99;
 report.sim85.access135.best.mm=10;
 assert.deepEqual(quality155(job,report,false),['pin','span']);
 assert.ok(quality155(job,{},false).includes('partial'));
});
test('spool reserve is required at every start but is never purchased twice',()=>{
 const jobs=[{tools:[{spool:'a',grams:100},{spool:'b',grams:8}]},{spool:'a',grams:1}];
 const rolls=[{id:'a',grams:1000,remaining:104,price:200},{id:'b',remaining:10,price:0,grams:250}];
 const a=budget156(jobs,rolls);
 assert.equal(a.cost,20.2);
 assert.equal(a.items[0].needed,105);
 assert.equal(a.items[0].left,3);
 assert.equal(a.items[0].margin,-1);
 assert.equal(a.items[1].margin,0);
 assert.equal(budget156([...jobs].reverse(),rolls).items[0].needed,106);
});
test('missing stock, partial tools and unknown price do not imply zero cost',()=>{
 const job={spool:'a',grams:20};
 assert.equal(budget156([job],[]).items[0].left,null);
 assert.equal(budget156([job],[{id:'a',grams:1000,price:null}]).cost,null);
 const partial=budget156([{tools:[job,{}]}],[]);
 assert.equal(partial.cost,null);assert.equal(partial.incomplete,1);
});
test('future, missing and stale samples never look current',()=>{
 assert.equal(age157(1000,76000,75000),75);
 for(const n of [999,0,null,NaN,76001])assert.equal(age157(n,76000,75000),null);
});
test('live and demo browser bundles retain privacy headers and version agreement',()=>{
 const pkg=JSON.parse(readFileSync(new URL('./package.json',import.meta.url)));
 assert.equal(pkg.version,release151);
 for(const demo of [false,true]){
  const serve=pages({},demo);
  for(const url of ['/','/telemetry.js','/app.js','/preferences.js']){
   let result;
   assert.ok(serve({method:'GET',url},{writeHead(status,headers){return {end(body){result={status,headers,body}}}}}));
   assert.equal(result.status,200);
   assert.equal(result.headers['Referrer-Policy'],'no-referrer');
   assert.equal(result.headers['Cache-Control'],'no-store');
   assert.equal(result.headers['X-Content-Type-Options'],'nosniff');
   assert.match(result.headers['Permissions-Policy'],/microphone=\(\)/);
   if(url==='/')assert.ok(result.body.includes(pkg.version.slice(0,-2)));
  }
 }
 assert.ok(csp.includes("frame-ancestors 'none'")&&csp.includes("connect-src 'self'"));
});
