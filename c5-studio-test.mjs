import assert from 'node:assert/strict';
import fs from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const dir=fs.mkdtempSync(join(tmpdir(),'studio44-'));
for(const f of ['c5-store.mjs','c5-usage61.mjs','c5-level101.mjs','c5-cool.mjs','c5-studio.mjs'])fs.copyFileSync(new URL(f,import.meta.url),join(dir,f));
const {db,put,stock,changeMount,queue}=await import(pathToFileURL(join(dir,'c5-store.mjs')));
const {layer,repeat,launcher}=await import(pathToFileURL(join(dir,'c5-studio.mjs')));
try{
 const r=stock()[0];
 changeMount({slot:1,id:r.id,revision:0,action:'assign'});
 fs.mkdirSync(join(dir,'jobs'));
 const raw=';LAYER_CHANGE\nG1 X1 Y2\nG1 X10 E.3\n;LAYER_CHANGE\n;TYPE:Support\nG1 X3 Y2\nG2 X2 Y3 I-1 J0 E1\n';
 const sha256=createHash('sha256').update(raw).digest('hex'),job=sha256.slice(0,16),filename='Stand-'+job+'.gcode';
 const meta={sha256,job,filename,grams:1,layers:2,spool:r.id};
 const base=join(dir,'jobs',job);
 for(const [ext,buf] of [['gcode',raw],['json',JSON.stringify(meta)],['png','test']])fs.writeFileSync(base+'.'+ext,buf);
 assert.deepEqual(layer(job,1),[[0,1,2,10,2]]);
 assert.deepEqual(layer(job,2),[[1,3,2,2,3,2,2,true]]);
 assert.throws(()=>layer(job,3));assert.throws(()=>repeat(job));
 const calls=[];
 let door='close';
 const launch=launcher(async kind=>{
  calls.push(kind);
  if(kind==='Check')return {job:meta,door,status:'ready',blocks:[],stock:{placement:true,enough:true}};
  if(kind==='Upload')return {uploaded:filename,started:false};
  return {startAccepted:filename};
 });
 const check=()=>launch({action:'check',job});
 const request={job,action:'start',confirm:'START',clear:true,material:true,attended:true};
 await assert.rejects(launch(request));
 await assert.rejects(launch({...request,nonce:(await check()).nonce,clear:false}));
 let nonce=(await check()).nonce;
 door='open';await assert.rejects(launch({...request,nonce}));door='close';
 nonce=(await check()).nonce;
 changeMount({action:'assign',slot:2,id:r.id,revision:1});
 await assert.rejects(launch({...request,nonce}));await assert.rejects(check());
 assert(!calls.includes('Upload'));assert(!calls.includes('Start'));
 changeMount({action:'assign',slot:1,id:r.id,revision:2});
 nonce=(await check()).nonce;
 assert((await launch({...request,nonce})).accepted);
 await assert.rejects(launch({...request,nonce}));
 assert.deepEqual(calls.slice(-4),['Check','Upload','Check','Start']);
 put('history',[{file:filename,outcome:'Klar'}]);
 const copy=repeat(job);assert.notEqual(copy.job,job);assert.equal(queue().find(j=>j.job===copy.job).stage,'Förberedd');
 fs.appendFileSync(base+'.gcode','changed');assert.throws(()=>repeat(job));
 const {finish,get}=await import(pathToFileURL(join(dir,'c5-store.mjs')));
 for(const n of [2,3,4]){
  const rolls=Array.from({length:n},(_,i)=>({...r,id:'roll'+i,remaining:100,grams:100,price:100+i,diameter:'1.75'}));
  const tools=rolls.map((v,i)=>({spool:v.id,slotId:i+1,toolId:i,color:v.color,grams:1}));
  put('stock',rolls);put('mounts',{slots:rolls.map(v=>v.id),revision:10});
  const archive=Buffer.from('test '+n),sha=createHash('sha256').update(archive).digest('hex');
  const id=sha.slice(0,16),file='Plate-'+id+'.3mf';
  const record={filename:file,job:id,tools,grams:n,sha256:sha,pathHash:sha};
  const root=join(dir,'jobs',id);
  for(const [ext,buf] of [['gcode',archive],['3mf',archive],['json',JSON.stringify(record)]])fs.writeFileSync(root+'.'+ext,buf);
  const local=launcher(async kind=>{
   if(kind==='Check')return {job:record,door:'close',status:'idle',blocks:[],stock:{placement:true,enough:true}};
   if(kind==='Upload')return {uploaded:file,started:false};
   return {startAccepted:file}
  });
  const inspect=()=>local({action:'check',job:id});
  const token=await inspect();
  put('mounts',{slots:rolls.map(v=>v.id).reverse(),revision:11});
  await assert.rejects(local({...request,job:id,nonce:token.nonce}));
  await assert.rejects(inspect());
  put('mounts',{slots:rolls.map(v=>v.id),revision:12});
  assert((await local({...request,job:id,nonce:(await inspect()).nonce})).accepted);
  fs.appendFileSync(root+'.3mf','changed');await assert.rejects(inspect());
  assert(finish({...record,id,file,tower:0.2},'Klar'));
  assert(!finish({...record,id,file},'Klar'));
  assert(stock().every(v=>v.remaining===99));
  const row=get('history')[0];assert.equal(row.tower,0.2);
  assert.deepEqual(row.tools.map(t=>t.cost),rolls.map(v=>v.price/100));
 }
 console.log('OK: paths, invalid layer, confirmation, door, spool change, single use, staged reprint and integrity');
}finally{db.close();fs.rmSync(dir,{recursive:true,force:true})}
