import test from 'node:test';
import assert from 'node:assert/strict';
import {simulate85} from './c5-sim85.mjs';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const layer=(z,paths,h=.2)=>';LAYER_CHANGE\n;Z:'+z+'\n;HEIGHT:'+h+'\n'+paths;
const path=(y,type='Outer wall',x=20,u=80)=>';TYPE:'+type+'\nG0 X'+x+' Y'+y+'\nG1 X'+u+' E1\n';
const g='G90\nM83\n'+layer(.2,path(22));
const scan=text=>simulate85(text,false,true).access135;
test('long external span, supported segment and interleaved heights',()=>{
 const top=layer(.4,path(20,'Overhang wall'));
 const bare=scan(g+top);
 assert.equal(bare.best.mm,60);assert.equal(bare.best.layer,2);
 const supported=scan(g+path(20,'Support interface')+top);
 assert.equal(supported.best,null);assert.equal(supported.above.mm,60);
 assert.equal(scan(g+path(77)+layer(.28,path(77),.08)+layer(.4,path(22))).best,null);
 assert.equal(scan(g+layer(.8,path(22))).best.mm,60);
 assert.equal(scan(g+layer(.4,path(20,'Internal Bridge'))).best,null);
});
test('isolated support, three sides and four sides',()=>{
 const dot=path(35,'Support',34,36);
 const walls=path(30)+path(40)+path(35,'Inner wall',24,28);
 const check=p=>scan(g+layer(.4,dot+p));
 assert.equal(check('').blocked,null);
 assert.ok(check(walls).pinched);assert.equal(check(walls).blocked,null);
 assert.ok(check(walls+path(35,'Inner wall',40,45)).blocked);
});
test('unclassified, curved and incomplete paths do not silently pass',()=>{
 assert.ok(scan(g).issues.includes('layers'));
 assert.ok(scan(g+layer(.4,path(21,'Unknown'))).issues.includes('type'));
 assert.ok(scan(g+layer(.4,path(21).replace('G1','G2'))).issues.includes('arc'));
 assert.ok(scan(g+layer(.4,path(21),0)).issues.includes('height'));
 assert.ok(scan(g+layer(.4,path(21,'Outer wall',-1))).issues.includes('position'));
});
test('opt-in review leaves mass, tool, timeline and marks intact',()=>{
 const job=g+layer(.4,path(33,'Bridge'));
 const {access135,...base}=simulate85(job,true,true);
 assert.deepEqual(base,simulate85(job));assert.ok(access135);
 assert.deepEqual(access135,scan(job));
});
test('compare actual options in order, keep absent analysis distinct, flag thin tabs',()=>{
 const js=readFileSync(new URL('./c5-app.js',import.meta.url),'utf8');
 const lib=js.slice(js.indexOf('function layers135('),js.indexOf('function measure135('));
 const {show135,compare135,layers135}=runInNewContext(lib+';({show135,compare135,layers135})',{label134:(s,e)=>e,fmt:String,esc:String});
 const info={sim85:simulate85(g+layer(.4,path(33,'Bridge')),false,true),foot97:{patches:[{width:8,depth:1.25,brim:true}]}};
 assert.match(show135(info),/near brim 1/);assert.match(show135({}),/unavailable/);
 assert.equal(layers135(info)[0],2);
 const html=compare135([{assignment:'A',info},{assignment:'B',info:{}}]);
 assert.match(html,/1 · A.*60 mm.*2 · B.*No analysis/);
});
