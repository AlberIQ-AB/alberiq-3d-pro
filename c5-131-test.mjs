import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,rm,utimes} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pages} from './c5-web.mjs';
import {freshFrame} from './c5-secondary.mjs';
import {Script} from 'node:vm';
import {readFileSync} from 'node:fs';
import {EventEmitter} from 'node:events';

test('switching away and back reopens a stopped secondary feed',()=>{
 const code=readFileSync(new URL('./c5-panel.mjs',import.meta.url),'utf8');
 const factory=new Script('('+code.slice(code.indexOf('function videoStream('),code.indexOf('const stream=videoStream('))+')').runInNewContext({Buffer});
 let opened=0,stopped=0;
 const stream=factory(()=>{opened++;return ()=>{stopped++}});
 const client=()=>Object.assign(new EventEmitter(),{writeHead(){},flushHeaders(){}});
 const a=client(),b=client();
 stream(a);stream(b);a.emit('close');
 assert.equal(stopped,0);
 b.emit('close');
 assert.equal(stopped,1);
 const c=client();stream(c);
 assert.equal(opened,2);
 c.emit('close');
 assert.equal(stopped,2);
});

function page(config,demo,url){
 let body;
 pages(config,demo)({method:'GET',url},{writeHead(){return this},end(b){body=b}});
 return body;
}
test('second camera is explicitly enabled on the live panel only',()=>{
 for(const [settings,demo,enabled] of [[{},false,false],[{secondaryCamera:'yes'},false,false],[{secondaryCamera:true},true,false],[{secondaryCamera:true},false,true]]){
  const source=page(settings,demo,'/preferences.js');
  const flag=JSON.parse(source.split('\n')[0].slice('window.C5='.length,-1));
  assert.equal(flag.secondaryCamera,enabled);
  assert.equal(flag.control,false);
 }
});
test('ignore malformed, oversized and old secondary snapshots',async t=>{
 const dir=await mkdtemp(join(tmpdir(),'snapshot-'));
 t.after(()=>rm(dir,{recursive:true,force:true}));
 const file=join(dir,'a.jpg');
 const good=Buffer.from([255,216,1,2,255,217]);
 await writeFile(file,good);
 assert.deepEqual(await freshFrame(file),good);
 await utimes(file,1,1);
 assert.equal(await freshFrame(file),undefined);
 await writeFile(file,Buffer.from('invalid'));
 assert.equal(await freshFrame(file),undefined);
 await writeFile(file,Buffer.alloc(3000001));
 assert.equal(await freshFrame(file),undefined);
});
test('live scripts parse and search does not dispatch machine actions',()=>{
 const app=page({},false,'/app.js');
 new Script(app);new Script(page({},false,'/telemetry.js'));
 const search=app.slice(app.indexOf('function results131()'),app.indexOf('function queueItem131('));
 assert.match(search,/review44\(j\.job\)/);
 assert.doesNotMatch(search,/\b(?:api|fetch|launch|control)\(/);
 assert.match(app,/Ej bedömd/);
 assert.match(app,/workspace131/);
});
