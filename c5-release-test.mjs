import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {once} from 'node:events';
import {serverDemo,sample} from './c5-demo.mjs';
import {install} from './c5-setup.mjs';
import {pages} from './c5-web.mjs';
import {Script} from 'node:vm';
import {createServer} from 'node:net';
const dir=fs.mkdtempSync(join(tmpdir(),'c5-fresh-'));
const unused=createServer().listen(0,'127.0.0.1');await once(unused,'listening');
const port=unused.address().port;unused.close();await once(unused,'close');
const server=serverDemo(port).listen(port,'127.0.0.1');
try{
 const address='http://127.0.0.1:'+port+'/creator5/';
 const get=(p,opt)=>fetch(address+p,opt);
 const html=await (await get('')).text();
 const brand='AlberiQ 3D Pro';
 assert.ok(html.includes('<title>'+brand+' · 15.0</title>'));
 const manifest=await get('manifest.webmanifest').then(r=>r.json());
 assert.equal(manifest.name,brand);
 assert.equal(manifest.short_name,brand);
 assert.equal(manifest.id,'/creator5/');
 assert.ok((await get('preferences.js').then(r=>r.text())).includes(brand));
 for(const [,file] of html.matchAll(/<script[^>]*src="\/creator5\/([^"]+)"/g)){
  const r=await get(file);assert.equal(r.status,200);new Script(await r.text())
 }
 assert.equal((await get('status').then(r=>r.json())).status,'printing');
 assert.equal((await get('overview',{headers:{'X-Scenario':'alert'}}).then(r=>r.json())).warnings.length,1);
 assert.ok(sample().overview.history.length);
 assert.equal((await get('overview',{headers:{Origin:'https://outside.invalid'}})).status,403);
 for(const url of ['control','launch','spool','subscribe','repeat','slice','multi','profiles51','tower52','library53','queue-plate','private.json','credential.json'])assert.equal((await get(url,{method:'POST'})).status,403);
 const stream=await get('camera',{headers:{'X-Panel':'tailscale'}});
 const reader=stream.body.getReader(),frame=await reader.read();assert.ok(frame.value.length);await reader.cancel();
 const cfg={ip:[10,0,0,1].join('.'),serial:'DEMO-ONLY',code:'LOCAL_PAIRING_CODE',host:['demo','ts','net'].join('.'),login:'owner@example.invalid',zone:'Europe/Stockholm',currency:'EUR',control:true};
 assert.throws(()=>install({...cfg,ip:'127.0.0.1'},dir));install(cfg,dir);assert.throws(()=>install(cfg,dir));
 const priv=JSON.parse(fs.readFileSync(join(dir,'private.json')));assert.equal(priv.control,false);
 const serve=pages(priv);serve({method:'GET',url:'/preferences.js'},{writeHead(){return this},end(src){assert.ok(!src.includes(cfg.login)&&!src.includes(cfg.host));assert.ok(src.includes('"control":false'))}});
 const rpc=[{id:1,method:'initialize',params:{}},{id:2,method:'tools/list'},{id:3,method:'tools/call',params:{name:'creator5_start',arguments:{}}}].map(s=>JSON.stringify({...s,jsonrpc:'2.0'})).join('\n')+'\n';
 function verify(result){
  assert.equal(result.status,0,result.stderr);const [init,list,rejected]=result.stdout.trim().split(/\r?\n/).map(x=>JSON.parse(x));
  assert.equal(init.result.serverInfo.version,'15.0.0');assert.ok(list.result.tools.length>=3&&list.result.tools.every(x=>x.annotations.readOnlyHint));assert.ok(rejected.error);
 }
 verify(spawnSync(process.execPath,['c5-demo.mjs','--mcp'],{input:rpc,encoding:'utf8'}));
 const ps=spawnSync('pwsh',['-NoProfile','-Version']);
 if(!ps.error){
  for(const f of ['creator5-mcp.ps1','Creator5Pro.ps1'])fs.copyFileSync(f,join(dir,f));
  const run=(file,args=[],input=rpc)=>spawnSync('pwsh',['-NoProfile','-NonInteractive','-File',join(dir,file),...args],{input,encoding:'utf8',timeout:12000});
  verify(run('creator5-mcp.ps1'));
  fs.unlinkSync(join(dir,'credential.json'));
  assert.match(run('Creator5Pro.ps1',['LightOn'],'').stderr,/Printer control disabled/);
 }else console.log('SKIP optional PowerShell check');
 console.log('OK: isolated demo, alert, camera, setup, permissions and MCP');
}finally{server.close();server.closeAllConnections();fs.rmSync(dir,{recursive:true,force:true})}
