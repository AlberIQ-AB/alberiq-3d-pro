import assert from 'node:assert/strict';
import {mkdtempSync,copyFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const dir=mkdtempSync(join(tmpdir(),'mount43-'));
for(const f of ['c5-store.mjs','c5-usage61.mjs','c5-level101.mjs','c5-cool.mjs'])copyFileSync(new URL(f,import.meta.url),join(dir,f));
const {get,put,db,stock,saveSpool,mounts,changeMount,placement}=await import(pathToFileURL(join(dir,'c5-store.mjs')));
try{
 const r=stock()[0],p=saveSpool({...r,name:'Other',id:undefined,price:200});
 const assign=(slot,id,revision=mounts().revision)=>changeMount({action:'assign',slot,id,revision});
 assert.equal(placement(r),true);
 assert.throws(()=>assign(1,'missing'));assert.throws(()=>assign(5,r.id));
 assign(1,r.id);assert.equal(placement(r),true);assert.equal(placement(p),false);
 assert.throws(()=>assign(2,r.id,0));
 assign(2,r.id);assert.deepEqual(mounts().slots,[null,r.id,null,null]);
 assert.equal(placement(r),false);assign(1,p.id);
 assert.equal(placement({...p,diameter:'2.85'}),false);assert.equal(placement({...p,diameter:'1,75 mm'}),true);
 assign(4,r.id);assign(3,p.id);assert.deepEqual(mounts().slots,[null,null,p.id,r.id]);
 assign(3,r.id);assert.deepEqual(mounts().slots,[null,null,r.id,null]);
 put('active',{id:'demo'});assert.throws(()=>assign(3,null));put('active',null);
 assign(3,null);assert.equal(placement(p),false);
 const waste={action:'waste',revision:mounts().revision,id:p.id,previous:p.remaining,grams:2.55};
 assert.throws(()=>changeMount({...waste,grams:25000}));
 changeMount(waste);assert.throws(()=>changeMount(waste));
 assert.equal(stock().find(x=>x.id===p.id).remaining,p.remaining-2.55);
 assert.equal(mounts().log[0].cost,0.51);
 console.log('OK: four assignments, move, revision, lock, spool preflight, waste');
}finally{db.close();rmSync(dir,{recursive:true,force:true})}
