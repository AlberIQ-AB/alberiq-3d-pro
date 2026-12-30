// Standalone simulator. No printer modules, credentials, writable stores or outbound connections.
import http from 'node:http';
import {pathToFileURL} from 'node:url';
import jpeg from 'jpeg-js';
import {pages,csp} from './c5-web.mjs';
import {schedule,quarter} from './c5-planner.mjs';
import {createInterface} from 'node:readline';
import {levelState122} from './c5-level101.mjs';
// Evaluate a synthetic reprint, separate from the lamp animation. Same hash and tools
// keep the policy on the in-memory path. No access to job files or a device.
export function rehearsal124(score=5,gap=false){
 const firmware='2.0.2',plate='pei1',revision=1,hash='b'.repeat(64),file='Plate-'+'a'.repeat(16)+'.3mf'
 const tools=[0,3].map((toolId,i)=>({toolId,slotId:toolId+1,spool:'sample'+i,slotColor:['#25C3B1','#566577'][i]}))
 const history=[{id:20000,end:30000,file,outcome:'Klar',partial:false,tools,plate59:plate,
  start101:{at:15000,firmware,plate,revision,file,hash,leveling:true}}]
 const db={history,guard74:{firmware,at:40000,session124:gap?38000:10000,idle:true,timer:0},
  printResults:{20000:{hash,grade:'Godkänd',measure121:{base:score}}}}
 const plan=levelState122({filename:file,pathHash:hash,tools},k=>db[k],()=>({revision}),firmware,45000)
 return {firmware,tools,eligible:!!plan.trial122}
}
const originTime=Date.now()-840000;
export function sample(now=Date.now(),fault=false){
 const t=(now-originTime)/1000,p=(t%2400)/2400,layer=1+Math.floor(p*180);
 const rolls=['Lagoon','Amber','Clay','Graphite'].map((name,i)=>({name:'PETG · '+name,id:'demo'+i,type:'PETG',color:['#25C3B1','#F7B13C','#ED7655','#566577'][i],grams:1000,remaining:820-132*i,price:180+10*i}));
 const file='Stand-0000000000000001.gcode',name='Helix · Desk lamp',id=originTime;
 const status={firmwareVersion:'2.0.2',status:'printing',printFileName:file,job:{model:name,material:'PETG',grams:32,layer:.2,nozzle:240,bed:75,support:false},printLayer:layer,targetPrintLayer:180,printProgress:p,printDuration:Math.floor(p*2400),estimatedTime:Math.ceil((1-p)*2400),nozzleTemps:[240+Math.round(Math.sin(t)),28,29,25],nozzleTargetTemps:[240,0,0,0],platTemp:75,platTargetTemp:75,chamberTemp:31,lightStatus:'open',doorStatus:'close',printSpeedAdjust:100,coolingFanSpeed:45,slots:rolls.map((r,i)=>({slotId:i+1,hasFilament:true,materialName:r.type,materialColor:r.color}))};
 const history=['Hinge','Desk stand','Cable clips','Low poly vase','Storage tray','Gear'].map((name,i)=>{
  const end=now-(i+1)*8*86400000,used=14+6*i,cost=used*.18,electricity=(i+1)*.19;
  return {id:end-1800000,name,start:end-1800000,end,used,cost,electricity,total:cost+electricity,energy:{last:{},kWh:.08+i*.01},outcome:'Klar',spool:'demo0'}
 });
 const demoEvent={title:'Kamera · Demo',body:'Simulerad avvikelse',time:now};
 const overview={rolls,history,heartbeat:now,events:fault?[demoEvent]:[],warnings:fault?[{frame:id+'/0',name,reason:demoEvent.body,at:now}]:[],vision:{id,at:now,score:fault?1.4:.24,limit:.82,streak:fault?3:0,reason:fault?'Demo':''},curves:[],mounts:{slots:rolls.map(r=>r.id),revision:0,log:[]},jobs:[],active:{id,name,file,start:id,layer,energy:{last:{},kWh:p*.12},electricity:p*.16,spool:'demo0'},meter:{at:now,watts:156+30*Math.sin(t/3),kWh:34+p*.12,price:1.28,source:'Demo'},stats:{completed:history.length,used:history.reduce((s,r)=>s+r.used,0)},points:Array.from({length:90},(_,i)=>[now-(90-i)*10000,240+Math.sin(i),28,29,25,75,31])};
 overview.rehearsal=[rehearsal124(),rehearsal124(3),rehearsal124(5,true)]
 return {status,overview}
}
// Perspective bed, gantry and a fluted vessel, rendered to a synthetic JPEG.
function picture(p){
 const width=640,height=360,data=Buffer.alloc(width*height*4,255);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const u=x-320,z=y-265,r=82+9*Math.cos(z/30),a=Math.asin(Math.min(1,Math.max(-1,u/r)));
  const bed=y>180&&Math.abs(u)<200+(y-180)*.75;
  let b=bed?52+((Math.floor((u+500)/(26+y*.04))%2===0?2:0)+((x*31+y*47)%9)):21+20*y/360;
  if((Math.abs(u)>251&&Math.abs(u)<262)||y<18)b+=43;
  let c=[b*.75,b,b*1.24];
  if(u*u/12000+z*z/700<1)c=[15,29,38];
  const h=48+135*p,dy=z+h;
  if(Math.abs(u)<=r&&z<21*Math.cos(a)&&dy>=20*Math.cos(a)){
   const v=.65+.23*Math.cos(a+.55)+.13*Math.sin(20*a-z/16)+.035*(y%3);
   c=[35*v,201*v,178*v]
  }
  if(Math.abs(u)<=r&&Math.abs(dy)<20*Math.cos(a))c=Math.abs(dy)<15*Math.cos(a)?[12,75,80]:[97,237,210];
  const head=u-60*Math.sin(p*90);
  if(dy<-72&&dy>-92)c=[71,85,99];
  if(Math.abs(head)<54&&dy<-20&&dy>-106)c=dy<-98?[52,197,174]:Math.abs(head)<39&&dy<-29?[29,41,54]:[94,108,124];
  if(Math.abs(head)<9&&dy>=-20&&dy<-4)c=[213,175,88];
  const i=4*(y*width+x);for(let n=0;n<3;n++)data[i+n]=Math.min(255,c[n])
 }
 return jpeg.encode({data,width,height},80).data
}
export function serverDemo(port){
 const serve=pages({},true);
 return http.createServer(async(req,res)=>{
  const local=['localhost','127.0.0.1'].map(h=>h+':'+port);
  if(!local.includes(req.headers.host)||req.headers.origin&&req.headers.origin!=='http://'+req.headers.host)return res.writeHead(403).end();
  res.setHeader('Content-Security-Policy',csp);res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
  const json=(obj,code=200)=>res.writeHead(code,{'Content-Type':'application/json'}).end(JSON.stringify(obj));
  if(req.url==='/')return res.writeHead(302,{Location:'/creator5/'}).end();
  if(!req.url.startsWith('/creator5/'))return res.writeHead(404).end();
  req.url=req.url.slice(9);
  if(serve(req,res))return;
  const now=Date.now(),s=sample(now,req.headers['x-scenario']==='alert');
  if(req.method==='GET'){
   if(req.url==='/status')return json(s.status);
   if(req.url==='/overview')return json(s.overview);
   if(req.url==='/camera'){
    if(req.headers['x-panel']!=='tailscale')return res.writeHead(403).end();
    res.writeHead(200,{'Content-Type':'application/octet-stream'});
    const frame=()=>{if(res.writableNeedDrain)return;const b=picture(sample().status.printProgress),h=Buffer.alloc(4);h.writeUInt32BE(b.length);res.write(h);res.write(b)};
    frame();const timer=setInterval(frame,2500);res.once('close',()=>clearInterval(timer));return
   }
   if(/^\/frames\/\d+\/0$/.test(req.url))return res.writeHead(200,{'Content-Type':'image/jpeg'}).end(picture(.43))
  }
  if(req.method==='POST'&&req.url==='/schedule'){
   try{
    let b='';for await(const chunk of req){b+=chunk;if(b.length>1024)throw Error()}
    const a=JSON.parse(b),rows=Array.from({length:96},(_,i)=>{const from=now-now%quarter+i*quarter;return {from,until:from+quarter,price:1.4+.84*Math.cos(i/13)}});
    return json(schedule({at:now,rows},{mean:160,count:6,curves:0,watts:[160]},a.duration,now,a.hours?now+a.hours*3600000:null))
   }catch{return json({error:'Invalid duration'},400)}
  }
  return json({error:'Demo · read only / endast visning'},403)
 })
}
async function mcp(){
 const tools=['status','journal','camera'].map(x=>({name:'creator5_'+x,description:'Simulated '+x,inputSchema:{type:'object',additionalProperties:false},annotations:{readOnlyHint:true}}));
 for await(const line of createInterface({input:process.stdin})){
  const reply={jsonrpc:'2.0',id:null};
  try{
   const r=JSON.parse(line);if(!('id'in r))continue;reply.id=r.id;
   if(r.method==='initialize')reply.result={protocolVersion:'2025-06-18',capabilities:{tools:{}},serverInfo:{name:'creator5-demo',title:'AlberiQ 3D Pro Demo',version:'13.1.0'}};
   else if(r.method==='ping')reply.result={};
   else if(r.method==='tools/list')reply.result={tools};
   else if(r.method==='tools/call'&&tools.some(t=>t.name===r.params.name)){
    const s=sample();reply.result={content:[r.params.name==='creator5_camera'?{type:'image',mimeType:'image/jpeg',data:picture(.3).toString('base64')}:{type:'text',text:JSON.stringify(r.params.name==='creator5_status'?s.status:s.overview)}]}
   }else reply.error={code:-32601,message:'Demo is read only'}
  }catch{reply.error={code:-32700,message:'Invalid request'}}
  console.log(JSON.stringify(reply))
 }
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 if(process.argv.includes('--mcp'))await mcp();
 else serverDemo(18716).listen(18716,process.env.C5_CONTAINER_DEMO==='1'?'::':'127.0.0.1',()=>console.log('DEMO http://127.0.0.1:18716/creator5/'))
}
