// Owner preference in the installation journal. Only this fixed payload may leave.
export const shared151='https://alberiq-3d-counts.vercel.app/v1/active';
export const destination151=settings=>Object.hasOwn(settings,'usageEndpoint')?settings.usageEndpoint:shared151;
export const release151='15.1.0';
export function community151({get,put,atomic,endpoint,request=fetch,now=()=>new Date()}){
 let destination=null;
 try{
  const u=new URL(endpoint);
  if(u.protocol==='https:'&&!u.username&&!u.password&&!u.search&&!u.hash&&u.pathname==='/v1/active'&&u.port==='')destination=u.href;
 }catch{/* No collector configured. */}
 const read=()=>get('community151',{})||{};
 const on=r=>!!destination&&r.consent===destination&&r.schema===1;
 function status(){
  const r=read();
  return {destination,enabled:on(r),version:release151,last:on(r)?r.last||null:null};
 }
 function set(enabled,target){
  if(typeof enabled!=='boolean'||(enabled&&(!destination||target!==destination)))throw Error('Consent mismatch');
  atomic(()=>{
   const r=read();
   put('community151',{schema:1,consent:enabled?destination:null,day:r.day,last:enabled&&on(r)?r.last:null});
  });
  return status();
 }
 async function visit(){
  // Claim before sending so multiple browsers and timeouts cannot multiply counts.
  const day=now().toISOString().slice(0,10);
  if(!on(read()))return;
  const send=atomic(()=>{
   const r=read();
   if(!on(r)||r.day>=day)return false;
   put('community151',{...r,day,last:'pending'});
   return true;
  });
  if(!send)return;
  let last='failed';
  try{
   const response=await request(destination,{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({version:release151}),redirect:'error',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(4000)});
   if(response.status===204)last='ok';
   await response.body?.cancel();
  }catch{/* Never retry an ambiguous submission. */}
  atomic(()=>{
   const r=read();
   if(r.day===day&&on(r)&&r.last==='pending')put('community151',{...r,last});
  });
 }
 async function route(req,res,origin){
  const reject=code=>res.writeHead(code).end();
  if(req.headers['x-panel']!=='tailscale')return reject(403);
  const reply=state=>res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(state));
  try{
   if(req.method==='GET')return reply(status());
   if(req.method!=='POST'||req.headers.origin!==origin||req.headers['content-type']!=='application/json')return reject(403);
   let body='';
   for await(const part of req){
    if(body.length+part.length>512)return reject(413);
    body+=part;
   }
   const a=JSON.parse(body);
   if(Object.keys(a).sort().join()!=='enabled,target')return reject(400);
   const v=set(a.enabled,a.target);
   reply(v);
   if(v.enabled)void visit().catch(()=>{});
  }catch{return reject(400)}
 }
 return {status,set,visit,route};
}
