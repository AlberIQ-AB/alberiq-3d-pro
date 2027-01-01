import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {Readable} from 'node:stream';
import {community151,release151,shared151,destination151} from './c5-community.mjs';
import {collector151} from './collector151.mjs';
test('suggested destination is passive and explicit operator choices take precedence',async()=>{
 const settings={};
 assert.equal(destination151(settings),shared151);
 assert.equal(destination151({usageEndpoint:null}),null);
 assert.equal(destination151({usageEndpoint:''}),'');
 assert.equal(destination151({usageEndpoint:endpoint}),endpoint);
 let n=0;
 const c=fixture(async()=>{n++}).client(destination151(settings));
 assert.deepEqual(c.status(),{destination:shared151,version:release151,enabled:false,last:null});
 await c.visit();assert.equal(n,0);
});
const endpoint='https://example.org/v1/active';
function fixture(request=async()=>({status:204})){
 let record={},date=new Date('2027-01-02T10:00:00Z');
 const client=(url=endpoint)=>community151({endpoint:url,get:()=>record,put:(_,v)=>{record=v},atomic:f=>f(),request,now:()=>date});
 return {client,next:()=>{date=new Date(+date+86400000)}};
}
test('consent is off by default and scoped to the exact HTTPS destination',async()=>{
 let calls=0;
 const {client}=fixture(async()=>{calls++});
 for(const url of ['',endpoint+'?q=x',endpoint+'#secret','http://example.org/v1/active',endpoint+'/']){
  const c=client(url);
  assert.equal(c.status().destination,null);assert.throws(()=>c.set(true,url));
 }
 const c=client();
 await c.visit();assert.equal(c.status().enabled,false);
 assert.throws(()=>c.set(true,''));
 c.set(true,endpoint);
 const other=client('https://example.net/v1/active');
 await other.visit();assert.equal(other.status().enabled,false);
 c.set(false,null);await c.visit();assert.equal(calls,0);
});
test('one attempted version-only post per UTC day even on failure or repeated opt-in',async()=>{
 const calls=[];
 const {client,next}=fixture(async(...args)=>{calls.push(args);if(calls.length===1)throw Error();return {status:204}});
 const c=client();
 c.set(true,endpoint);
 await Promise.all([c.visit(),client().visit()]);
 assert.equal(c.status().last,'failed');
 c.set(false,null);c.set(true,endpoint);await c.visit();
 assert.equal(calls.length,1);next();await c.visit();assert.equal(calls.length,2);
 assert.equal(c.status().last,'ok');
 const [url,o]=calls[0];
 assert.equal(url,endpoint);assert.equal(o.body,JSON.stringify({version:release151}));
 assert.deepEqual(o.headers,{'Content-Type':'application/json'});
 assert.equal(o.redirect,'error');assert.equal(o.credentials,'omit');
});
test('owner preference requires explicit origin, header and strict JSON',async()=>{
 const c=fixture().client();
 const origin='https://example.com';
 const submit=async(headers={},data={enabled:true,target:endpoint})=>{
  const req=Readable.from([JSON.stringify(data)]);
  req.headers={'x-panel':'tailscale','content-type':'application/json',origin,...headers};req.method='POST';
  let code;
  await c.route(req,{writeHead(n){code=n;return this},end(){}},origin);
  return code;
 };
 assert.equal(await submit({origin:''}),403);assert.equal(await submit({'x-panel':''}),403);
 assert.equal(await submit({},{}),400);assert.equal(await submit({},'x'.repeat(540)),413);
 assert.equal(c.status().enabled,false);
 assert.equal(await submit(),200);assert.equal(c.status().enabled,true);
});
test('isolated receiver stores daily totals only and expires old days',async t=>{
 let date=new Date('2027-01-01T10:00:00Z');
 const db=new DatabaseSync(':memory:');
 const {server,report}=collector151(db,()=>date);
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 t.after(()=>{server.close();db.close()});
 const url='http://127.0.0.1:'+server.address().port+'/v1/active';
 const body=JSON.stringify({version:release151});
 const send=async(data=body,h={})=>(await fetch(url,{method:'POST',headers:{'content-type':'application/json',...h},body:data})).status;
 assert.equal((await fetch(url)).status,404);
 for(const invalid of ['null','{}','{"version":"unknown"}',JSON.stringify({version:release151,id:'device'})])assert.equal(await send(invalid),400);
 assert.equal(await send(body,{cookie:'a=b'}),400);assert.equal(await send('a'.repeat(50)),413);
 assert.deepEqual(report().days,[]);
 assert.equal(await send(),204);assert.equal(await send(),204);
 assert.deepEqual({...report().days[0]},{day:'2027-01-01',version:release151,n:2});
 date=new Date(+date+89*86400000);assert.equal(await send(),204);assert.equal(report().days.length,2);
 date=new Date(+date+86400000);assert.equal(report().days.length,1);
});
