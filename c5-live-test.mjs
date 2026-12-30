// Only for disposable Linux containers with networking disabled.
import fs from 'node:fs';
import {spawn} from 'node:child_process';
import http from 'node:http';
import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import {networkInterfaces} from 'node:os';
import {install} from './c5-setup.mjs';
assert.equal(process.cwd(),'/app');
assert.ok(Object.values(networkInterfaces()).flat().every(i=>i.internal));
for(const file of ['credential.json','private.json','journal','jobs']) assert.ok(!fs.existsSync(file));
const cwd=fs.mkdtempSync('/tmp/isolated-');
fs.cpSync('/app',cwd,{recursive:true});
const host=['demo','ts','net'].join('.'),login='owner@example.invalid';
install({ip:[10,0,0,1].join('.'),serial:'DEMO-ONLY',code:'LOCAL_PAIRING_CODE',host,login,zone:'UTC',currency:'EUR'},cwd);
const child=spawn(process.execPath,['c5-panel.mjs'],{cwd,stdio:'inherit'});
const request=(path,headers={},method='GET')=>new Promise((resolve,reject)=>{
 http.request({host:'127.0.0.1',port:18715,path:'/creator5/'+path,method,headers:{host,'tailscale-user-login':login,'x-panel':'tailscale',origin:'https://'+host,...headers}},res=>{res.resume();resolve(res.statusCode)}).on('error',reject).end()
});
try{
 for(let i=0;i<50;i++){
  try{assert.equal(await request(''),200);break}catch(e){if(i===49||child.exitCode!==null||e.code!=='ECONNREFUSED')throw e;await delay(100)}
 }
 assert.equal(await request('overview'),200);
 assert.equal(await request('camera-secondary'),404);
 assert.equal(await request('camera-secondary',{'tailscale-user-login':''}),403);
 for(const headers of [{host:'other.invalid'},{origin:'https://other.invalid'},{'tailscale-user-login':''}])assert.equal(await request('overview',headers),403);
 for(const path of ['control','launch'])assert.equal(await request(path,{},'POST'),403);
 console.log('Isolated panel, owner, host, origin and control checks passed');
}finally{child.kill()}
