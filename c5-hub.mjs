import {idleSummary} from './c5-power74.mjs';
import {phaseTime122} from './c5-level101.mjs';
import {archive87,parts86,scene86,save87,overview87} from './c5-quality87.mjs';
import {metrics73} from './c5-history73.mjs';
import {review,record,results} from './c5-lessons.mjs';
import {enough} from './c5-usage61.mjs';
import {trace95} from './c5-trace95.mjs';
import {report93,journal93} from './c5-review93.mjs';
import {bind82,review82} from './c5-fit82.mjs';
import {scenarios89} from './c5-moon89.mjs';
import {simulate85} from './c5-sim85.mjs';
import {assist80} from './c5-assist80.mjs';
import {maintenance79} from './c5-care79.mjs';
import {create59,labels} from './c5-center59.mjs';
import {contact58} from './c5-contact58.mjs';
function report58(path){
 try{
  const c=contact58(fs.readFileSync(path,'utf8'));
  if(c){const {zones,...report}=c;return report}
 }catch{}
 return null
}
import {catalog55} from './c5-catalog.mjs';
import {createHash as hash55} from 'node:crypto';
const source55=b=>hash55('sha256').update(b).digest('hex');
import {care54,prepare54} from './c5-workbench.mjs';
import {launch,repeat,layer,holdPlate,enqueuePlate,plateStats} from './c5-studio.mjs';
import {scan,purchase,receive} from './c5-import.mjs';
import {live,costs} from './c5-energy.mjs';
import fs from 'node:fs';
import {join} from 'node:path';
import {homedir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {get,put,work,root,stock,saveSpool,queue,atomic,mounts,changeMount} from './c5-store.mjs';
import {subscribe,unsubscribe,send,publicKey} from './c5-alert.mjs';
import {planner,multiSettings} from './c5-planner.mjs';
import {laboratory,projection} from './c5-lab.mjs';
import {notify} from './c5-alert.mjs';
import {profiles76,apply76,inspect77} from './c5-77.mjs';
import jpeg from 'jpeg-js';
import {library53} from './c5-library.mjs';
import {inspect120,tune120} from './c5-tech120.mjs';
import {products110} from './c5-products110.mjs';
import {production109} from './c5-production109.mjs';
import {options103} from './c5-options103.mjs';
import {launching100,move100} from './c5-queue100.mjs';
const catalog=catalog55({root,get,put,atomic,queue});
const library=library53({get,put,atomic,queue,root,stock,mounts});
const center=create59({get,put:(k,v)=>care79.linkedPut(k,v),atomic,queue,stock,mounts,notify});
const care79=maintenance79({get,put,atomic,center,stock,mounts,notify});
const lab=laboratory({get,put:(k,v)=>{if(k==="alerts47")archive87(v,get,put);return put(k,v)},atomic,stock,work,live,notify,jpeg});
export function observeLab(){
 setInterval(()=>{try{care79.tick()}catch{console.warn('Servicehistorik kunde inte uppdateras')}} ,60000).unref();
 setInterval(()=>{try{lab.tick();center.tick()}catch{console.warn('Missade mätning eller kamerabild')}} ,12000).unref()
}
const exec=promisify(execFile);
const ps='pwsh';
const python='/usr/bin/python3';
const file=path=>fs.readFileSync(join(root,path));
const ffmpeg='ffmpeg';
let controlling=false,slicing=false,rendering=false;
export async function control(a){
 if(controlling)throw Error('En ändring pågår.');
 if(!['Pause','Resume','Cancel','Speed','Cooling','Nozzle','Bed','LightOn','LightOff','ClearFinished'].includes(a.action))throw Error('Okänd åtgärd.');
 const clear=a.action==='ClearFinished',last=clear&&get('history',[])[0];
 if(clear&&(!last||last.id!==a.run||last.file!==a.file||last.outcome!=='Klar'||get('active')||
    launching100.size||a.clear!==true||a.confirmation!=='CLEAR '+a.file))
   throw Error('Kontrollera att rätt jobb har avslutats och att plattan är tom. Uppdatera status.');
 const light=a.action.startsWith('Light');
 if(!light&&(!/^(?:Stand-[a-f0-9]{16}\.gcode|Plate-[a-f0-9]{16}\.3mf)$/.test(a.file)||typeof a.file!=='string'))throw Error('Välj aktuellt förberett jobb.');
 if(!light&&!clear&&a.file.startsWith('Plate-')&&!['Pause','Resume','Cancel'].includes(a.action))throw Error('Enskilda temperatur- och hastighetsändringar är låsta för flerfärg.');
 if(['Cancel','Resume'].includes(a.action)&&a.confirmation!==a.action.toUpperCase()+' '+a.file)throw Error('Bekräfta jobbet.');
 const ranges={Speed:[30,100],Cooling:[0,100],Nozzle:[230,250],Bed:[65,85]};
 const r=ranges[a.action];
 if(r&&(!Number.isInteger(a.value)||a.value<r[0]||a.value>r[1]))throw Error('Utanför tillåtet intervall.');
 controlling=true;
 try{
  const args=['-NoProfile','-NonInteractive','-Command',"& './Creator5Pro.ps1' "+a.action+(light?'':" -Job '"+a.file+"'")+(r?' -Value '+a.value:'')+(clear||['Resume','Cancel'].includes(a.action)?" -Confirmation '"+a.confirmation+"'":'')+" | ConvertTo-Json -Compress -Depth 6"];
  const {stdout}=await exec(ps,args,{cwd:root,windowsHide:true,timeout:29000});
  const result=JSON.parse(stdout);
  if(clear&&result.confirmed===true&&!last.start101&&last.id===get('history',[])[0]?.id)
   put('dismiss123',{run:last.id,file:last.file,firmware:result.firmware,revision:mounts().revision,plate:get('center59')?.plate||'pei1'});
  return light?{action:a.action,confirmed:result.lightStatus===(a.action==='LightOn'?'open':'close')}:result;
 }catch{throw Error('Ändringen är inte bekräftad. Kontrollera skrivaren före nytt försök.')}
 finally{controlling=false}
}
import {limits} from './c5-cool.mjs';

// The original estimates stay intact. Corrections only affect the cost report.
function saveMaterial(a){
 return atomic(()=>{
  const rows=get('history',[]),r=rows.find(x=>x.id===a.id);
  if(!r)throw Error('Utskriften saknas.');
  if((r.revision??0)!==a.revision)throw Error('Jobbet har ändrats. Öppna historiken igen.');
  if(a.reset===true)delete r.manual;
  else{
   if(typeof a.name!=='string'||!a.name.trim()||a.name.length>70||
      !Number.isFinite(a.grams)||a.grams<0||a.grams>10000||
      !Number.isFinite(a.cost)||a.cost<0||a.cost>50000)throw Error('Kontrollera filament, vikt och pris.');
   r.manual={name:a.name.trim(),used:Math.round(a.grams*100)/100,cost:Math.round(a.cost*100)/100};
  }
  r.revision=(r.revision??0)+1;
  put('history',rows);
  return {saved:true};
 });
}

function backupStatus(){
 try{return JSON.parse(fs.readFileSync(join(homedir(),'.local/state/creator5-backups/last.json'),'utf8'))}catch{return null}
}
async function qrLabel(id,origin){
 if(!stock().some(r=>r.id===id))throw Error('Okänd rulle.');
 const script="import qrcode,sys; qrcode.make(sys.argv[1]).save(sys.stdout.buffer,format='PNG')";
 const {stdout}=await exec(join(root,'ocr42/bin/python'),['-I','-B','-c',script,origin+'/creator5/#rolls/'+id],{encoding:'buffer',timeout:6000,maxBuffer:256000});
 return stdout;
}

function validate51(recipe,n){
 const {mode,process,rolls}=recipe;
 const check=(obj,limits)=>Object.fromEntries(Object.entries(limits).map(([k,[lo,hi]])=>{
  const v=obj?.[k];
  if(!Number.isFinite(v)||v<lo||v>hi||(k!=='flow'&&!Number.isInteger(v)))throw Error('Kontrollera profilvärdet '+k);
  return [k,v];
 }));
 if(!['quick','standard','premium'].includes(mode)||!Array.isArray(rolls)||rolls.length!==n)throw Error('Ogiltig profil.');
 return {mode,process:check(process,{bed:[70,80],outer:[15,80],top:[10,80],small:[10,40],radius:[1,12],wallAccel:[300,5000],topAccel:[300,2000],walls:[2,5],shell:[4,12],fill:[10,40]}),
 rolls:rolls.map(r=>check(r,{first:[235,245],temp:[235,245],flow:[0.9,1.05],speed:[2,9],fan:[40,100]}))};
}
let reference73={};
try{reference73=JSON.parse(file('c5-vectors73.json'))}catch{}
function evaluate73(){
 const rows=get('alerts47',[]).map(x=>({...x,vector73:x.vector73??reference73[x.frame]}));
 const {alerts,tested,correct}=metrics73(rows);
 return {warnings:alerts.map(({vector73,...x})=>x),score73:{tested,correct}};
}
function overview(){
 const history=get('history',[]).map(r=>r.manual?{...r,cost:r.manual.cost,used:r.manual.used}:r);
 const active=get('active'),points=get('points',[]);
 for(const r of [active,...history.slice(0,12)])if(r?.start101)
  r.start101.phaseMs=phaseTime122(r,get);
 const rolls=stock(),jobs=queue();
 for(const j of jobs){
  if(!j.tools)j.sources55=[get('source55:'+(j.copyOf||j.job))].filter(Boolean);
  if(!j.contact58&&/^[a-f0-9]{16}$/.test(j.job))j.contact58=get('contact58:'+j.job,null);
  if(j.tools&&j.tower==null&&j.pathHash){
   try{Object.assign(j,plateStats(j))}catch{/* Unavailable archive */}
  }
  if(j.filename!==active?.file)delete j.timeline;
 }
 for(const r of history)if(r.tools&&!r.manual&&r.outcome==='Klar'){
  const j=jobs.find(j=>j.filename===r.file);
  if(r.tower==null&&j?.tower!=null){r.tower=j.tower;r.changes=j.changes}
  if(r.cost!=null&&r.tools.every(t=>t.cost==null)&&r.grams>0&&j?.cost!=null&&Math.abs(j.cost-r.cost)<0.005){
   const prices=r.tools.map(t=>rolls.find(s=>s.id===t.spool)).map(s=>s?.price==null?null:s.price/s.grams);
   if(prices[0]!=null&&new Set(prices).size===1)for(const t of r.tools)t.approxCost=t.grams*prices[0];
  }
 }
 const filmAvailable=r=>r?.frames>0&&fs.existsSync(join(work,String(r.id),'0.jpg'));
 for(const r of [...history,active])if(r){
  r.archived55=!!catalog.media(r.id,false);
  r.film55=!!catalog.media(r.id,true)||filmAvailable(r);
  r.hasImages=r.archived55||filmAvailable(r);
  const match=/^(?:Stand|Plate)-([0-9a-f]{16})\.(?:3mf|gcode)$/.exec(r.file);
  if(match){
   const forecasts=get('predict46:'+match[1],[]);
   r.prediction=forecasts.find(f=>f.at<=r.start)?.forecast??null
  }
 }
 for(const r of rolls)r.profile=lab.approved(r);
 return {idle124:idleSummary(get('idle124',[]),get('guard74')),quality87:overview87(history,jobs,get),service79:care79.view(),printResults:results(get),center59:center.state(),version58:true,firstPush56:get('firstPush56',false),catalog55:catalog.list(),care54:get('care54',{}),prices54:get('prices54',{}),library53:library.list(),profiles51:get('profiles51',{}),vision:get('vision47'),...evaluate73(),curves:get('curves46',[]),mounts:mounts(),backup:backupStatus(),pending:get('pending',[]),cooldown:get('cooldown'),limits,meter:live(),active:active?costs(active):null,history:history.map(costs),rolls,jobs,points,heartbeat:get('heartbeat'),events:get('events',[]).slice(0,20),publicKey,subscriptions:get('subs',[]).length,stats:{completed:history.filter(r=>r.outcome==='Klar').length,used:history.reduce((n,r)=>n+(r.used||0),0),cost:history.reduce((n,r)=>n+(r.cost||0),0),priced:history.filter(r=>r.cost!=null).length}}
}
export async function dispatch(action,a={}){
 if(action==='control')return await control(a);
 if(action==='overview')return overview();
 if(action==='journal'){const {active,history,rolls,jobs,events,stats,heartbeat,subscriptions}=overview();return {mounts:mounts(),backup:backupStatus(),meter:live(),active,history:history.slice(0,10),rolls,jobs:jobs.filter(j=>j.folder100==="queue").slice(0,15),events:events.slice(0,6),stats,heartbeat,subscriptions}}
 if(action==='material')return saveMaterial(a);
 if(action==='mount')return changeMount(a);
 if(action==='spool')return saveSpool(a);
 if(action==='priority'){
  if(!queue().some(j=>j.job===a.job&&j.folder100==="queue"))throw Error('Okänt jobb');
  put('priority',[...get('priority',[]).filter(id=>id!==a.job),a.job]);return {ok:true}
 }
 if(action==='subscribe'){
   const sub=subscribe(a);
   if(!await send(sub,{kind:'test',title:'AlberiQ 3D Pro',body:'Notiser är aktiverade.',time:Date.now()})){unsubscribe(sub.endpoint);throw Error('Push-tjänsten tog inte emot testnotisen.')}
   return {ok:true};
 }
 if(action==='unsubscribe'){unsubscribe(a.endpoint);return {ok:true}}
 throw Error('Okänd funktion.')
}
async function movie(id){
 const folder=join(work,id),filename=join(folder,'film.mp4');
 if(!fs.existsSync(join(folder,'0.jpg')))throw Error('Ingen bild');
 if(fs.existsSync(filename)&&String(get('active')?.id)!==id&&fs.statSync(filename).mtimeMs>fs.statSync(join(folder,'0.jpg')).mtimeMs&&fs.existsSync(join(folder,'done')))return filename;
 if(rendering)throw Error('Film skapas.');
 rendering=true;
 try{
  const completed=String(get('active')?.id)!==id;
  await exec(ffmpeg,['-hide_banner','-loglevel','error','-y','-framerate','6','-i','%d.jpg','-an','-vcodec','libx264','-pix_fmt','yuv420p','-preset','veryfast','-threads','2','-movflags','+faststart','new.mp4'],{cwd:folder,timeout:60000,windowsHide:true});
  fs.renameSync(join(folder,'new.mp4'),filename);
  if(completed)fs.writeFileSync(join(folder,'done'),'');
  return filename
 }finally{rendering=false}
}
export async function slice(data,a,view=false,tower=false){
 a.tower52=tower;
 a.geometryOnly=view;
 if(a.quality===undefined)a.quality='standard';
 if(!['fast','standard','fine','premium'].includes(a.quality)||!['normal','light','strong'].includes(a.strength??'normal'))throw Error('Kontrollera kvalitet och styrka.');
 if(slicing||data.length>32*1024*1024||!['stl','3mf'].includes(a.ext)||!['auto','flat','keep'].includes(a.orientation)||!['auto','on','off'].includes(a.support))throw Error('Kontrollera filtyp och inställningar.');
 const roll=stock().find(s=>s.id===a.spool&&s.type==='PETG');
 if(!roll)throw Error('Välj en PETG-rulle.');
 const preset=lab.approved(roll);
 delete a.tuning;
 if(a.saved53){
  const profile=library.resolve(a.saved53,[a.spool]),r=profile.rolls[0];
  if(a.temp!==r.temp||a.bed!==profile.bed)throw Error('Kontrollera vald profil.');
  a.tuning={...r,bed:profile.bed,version:'★'};
 }else if(a.profile!==undefined&&(preset||a.profile)){
  if(!preset||preset.id!==a.profile||a.temp!==preset.temp||a.bed!==preset.bed)throw Error('Profilen ändrades. Öppna verkstaden på nytt.');
  a.tuning=preset;
 }
 if(!Number.isInteger(a.temp)||a.temp<235||a.temp>245||!Number.isInteger(a.bed)||a.bed<70||a.bed>80)throw Error('Temperatur utanför profilen.');
 const name=String(a.name).replace(/[^\p{L}\d_ .()-]/gu,'').trim().slice(0,64)||'Modell';
 const tmp=fs.mkdtempSync(join(work,'input-'));slicing=true;
 try{
  const path=join(tmp,'input.'+a.ext);
  fs.writeFileSync(path,data);
  fs.writeFileSync(join(tmp,'settings.json'),JSON.stringify({...a,name,roll}));
  const {stdout}=await exec(python,['-I',join(root,'c5-model.py'),path],{cwd:root,windowsHide:true,timeout:140000,maxBuffer:500000});
  const meta=JSON.parse(stdout);
  if(a.estimate)meta.contact58=report58(join(tmp,'contact58.gcode'));
   if(view)return {meta,bytes:fs.readFileSync(join(tmp,'geometry.stl'))};
  if(!a.estimate&&/^[a-f0-9]{16}$/.test(meta.job)){
   const price=roll.price===null?null:meta.grams*roll.price/roll.grams;
   meta.contact58=report58(join(root,'jobs',meta.job+'.gcode'));
    put('contact58:'+meta.job,meta.contact58);
    put('source55:'+meta.job,source55(data));
    put('setup92:'+meta.job,{plate:center.state().plate,input:a.ext==='3mf'?'3MF · hela modellen':'STL',name,layout:[a.rx||0,a.ry||0,a.rz||0],scale:a.scale??100,profile:a.profile});
   const key='predict46:'+meta.job;
   put(key,[{at:Date.now(),forecast:projection(get('history',[]),live(),meta.time,price)},...get(key,[])].slice(0,300))
  }
  return {...meta,enough:enough(roll.remaining,meta.grams),cost:roll.price===null?null:meta.grams*roll.price/roll.grams};
 }catch{throw Error('Kunde inte förbereda modellen. Kontrollera mått, geometri och filformat.')}finally{fs.rmSync(tmp,{recursive:true,force:true});slicing=false}
}
async function body(req,limit){
 const chunks=[];let n=0;
 for await(const c of req){n+=c.length;if(n>limit)throw Error('Filen är för stor.');chunks.push(c)}
 return Buffer.concat(chunks)
}
const files={'/app.js':['c5-app.js','text/javascript'],'/app.css':['c5-app.css','text/css'],'/sw.js':['c5-sw.js','text/javascript'],'/manifest.webmanifest':['c5.webmanifest','application/manifest+json'],'/icon.svg':['creator5.svg','image/svg+xml']};
export async function route(req,res,origin){
 const respond=(data,type='application/json',code=200)=>res.writeHead(code,{'Content-Type':type}).end(Buffer.isBuffer(data)?data:JSON.stringify(data));
 try{
  const path=req.url;
  if(req.method==='GET'){
   if(path.startsWith('/plate-qr/')){
    const plate=center.state().plates.find(p=>path==='/plate-qr/'+p.id);
    if(!plate)throw Error('Okänd platta.');
    const {stdout}=await exec(join(root,'ocr42/bin/python'),['-I','-B','-c',"import qrcode,sys; qrcode.make(sys.argv[1]).save(sys.stdout.buffer,format='PNG')",origin+'/creator5/#plate/'+plate.id],{encoding:'buffer',timeout:6000});
    return respond(stdout,'image/png')
   }
   const qr=/^\/roll-qr\/([a-z0-9-]{1,48})$/.exec(path);
   if(qr)return respond(await qrLabel(qr[1],origin),'image/png');
   if(Object.hasOwn(files,path)){const [name,type]=files[path];return respond(file(name),type)}
   if(path==='/lab89'&&req.headers['x-panel']==='tailscale')return respond(scenarios89());
   if(path==='/overview'&&req.headers['x-panel']==='tailscale')return respond(overview());
   const src55=/^\/catalog55\/([a-f0-9]{64})\.(png|bin)$/.exec(path);
   if(src55){
    const thumb=src55[2]==='png';
    if(!thumb&&req.headers['x-panel']!=='tailscale')return res.writeHead(403).end();
    return respond(catalog.file(src55[1],thumb),thumb?'image/png':'application/octet-stream');
   }
   const final55=/^\/final55\/(\d{13})$/.exec(path);
   if(final55){
    const f=catalog.media(final55[1],false);
    if(!f)return res.writeHead(404).end();
    return respond(fs.readFileSync(f),'image/jpeg');
   }
   let m=/^\/frames\/(\d{13})\/(\d{1,3})$/.exec(path);
   if(m)return respond(fs.readFileSync(join(work,m[1],m[2]+'.jpg')),'image/jpeg');
   m=/^\/movie\/(\d{13})$/.exec(path);
   if(m){const name=catalog.media(m[1],true)||await movie(m[1]);res.setHeader('Content-Disposition','attachment; filename="Creator5-'+m[1]+'.mp4"');return respond(fs.readFileSync(name),'video/mp4')}
   m=/^\/preview\/([0-9a-f]{16})$/.exec(path);
   if(m)return respond(file('jobs/'+m[1]+'.png'),'image/png');
  }
  if(req.method==='POST'&&req.headers.origin===origin&&req.headers['x-panel']==='tailscale'){
   if(path==='/products110'&&req.headers['content-type']==='application/json')return respond(products110(JSON.parse((await body(req,32768)).toString()),{get,put,atomic,queue}));
   if(path==='/production109'&&req.headers['content-type']==='application/json')return respond(production109(JSON.parse((await body(req,8192)).toString()),{get,put,atomic,queue,stock,costs}));
   if(path==='/queue100'&&req.headers['content-type']==='application/json')return respond(move100(JSON.parse((await body(req,512)).toString()),{get,put,atomic,queue}));
   if(path==='/trace95'&&req.headers['content-type']==='application/json')return respond(trace95(JSON.parse((await body(req,1024)).toString()),{get,put,atomic,work,due:care79.view().due.length}));
   if(path==='/journal93'&&req.headers['content-type']==='application/json')return respond(journal93(JSON.parse((await body(req,500000)).toString()),{get,put,atomic,center,mounts,stock,jpeg}));
   if(path==='/profiles76'&&req.headers['content-type']==='application/json')return respond(profiles76(JSON.parse((await body(req,500000)).toString()),{get,put,atomic,center,mounts,stock,jpeg,queue,root}));
   if(path==='/tech120'&&req.headers['content-type']==='application/json')return respond(await inspect120(JSON.parse((await body(req,512)).toString()),{queue,get,root,python,exec}));
   if(path==='/review77'&&req.headers['content-type']==='application/json'){
    const a=JSON.parse((await body(req,512)).toString()),jobs=queue();
    const j=jobs.find(x=>x.job===a.job);
    return respond(review82(care79.report(review(j,jobs,get,root,(g,...args)=>({...inspect77(g,...args),sim85:simulate85(g,true,true),audit93:report93(g,j,jobs,{get,mounts,stock,center})})),j),j))
   }
   if(path==='/objects72'&&req.headers['content-type']==='application/json'){
    const {job}=JSON.parse((await body(req,512)).toString());
    if(!/^[a-f0-9]{16}$/.test(job)||typeof job!=='string')throw Error('Ogiltigt jobb');
    layer(job,1);
    return respond(parts86(file('jobs/'+job+'.gcode').toString()));
   }
   if(path==='/print-result'&&req.headers['content-type']==='application/json')return respond(save87(JSON.parse((await body(req,500000)).toString()),{queue,get,put,atomic,jpeg}));
   if(path==='/scene86'&&req.headers['content-type']==='application/json')return respond(scene86(JSON.parse((await body(req,1024)).toString()),{queue,get,put,atomic,load:id=>file('jobs/'+id+'.gcode'),read:f=>jpeg.decode(fs.readFileSync(join(work,f+'.jpg')),{maxResolutionInMP:3,maxMemoryUsageInMB:48})}));
   if(path==='/photo87'&&req.headers['content-type']==='application/json'){
    const {id}=JSON.parse((await body(req,128)).toString());
    if(!Number.isSafeInteger(id)||!overview87(get('history',[]),queue(),get).some(x=>x.id===id&&x.photo))throw Error('Bilden saknas.');
    return respond({url:get('qualityPhoto87:'+id)})
   }
   if(path==='/center59'&&req.headers['content-type']==='application/json'){
    const a=JSON.parse((await body(req,8192)).toString());
    if(a.op!=='coupon')return respond(center.change(a));
    if(slicing)throw Error('Skivaren är upptagen.');
    const q=center.coupon(a),rev=mounts().revision;
    const tmp=fs.mkdtempSync(join(work,'coupon-'));
    slicing=true;
    try{
     fs.writeFileSync(join(tmp,'request.json'),JSON.stringify(q));
     const {stdout}=await exec('nice',['-n','15',python,'-I',join(root,'c5-coupon59.py'),tmp],{cwd:tmp,timeout:195000,env:{...process.env,OPENBLAS_NUM_THREADS:'1'}});
     const rates=JSON.parse(stdout).rates;
     if(rates.length!==q.rows.length||center.state().rev!==a.rev)throw Error('Kontrollera valen igen.');
     const key=await holdPlate(tmp,[q],labels[q.kind]+' M'+(q.toolId+1)+' 5.9',rev,false,{coupon59:q});
     return respond(await enqueuePlate(key))
    }finally{fs.rmSync(tmp,{recursive:true,force:true});slicing=false}
   }
   if(path==='/mark55'&&req.headers['content-type']==='application/json')return respond(catalog.mark(JSON.parse((await body(req,1024)).toString())));
   if(path==='/schedule'&&req.headers['content-type']==='application/json')return respond(planner(JSON.parse((await body(req,1024)).toString()),root,get));
   if(path==='/queue-plate'&&req.headers['content-type']==='application/json'){
    const {key}=JSON.parse((await body(req,512)).toString());
    return respond(await enqueuePlate(key));
   }
   if(path==='/library53'&&req.headers['content-type']==='application/json')return respond(library.change(JSON.parse((await body(req,1024)).toString())));
   if(path==='/tower52'&&req.headers['content-type']==='application/json'){
    const {id,estimate}=JSON.parse((await body(req,512)).toString());
    const r=stock().find(s=>s.id===id);
    if(!r||r.type!=='PETG'||Number(r.diameter?.replace(',','.'))!==1.75||mounts().slots[0]!==id||typeof estimate!=='boolean')throw Error('Kontrollera PETG i M1.');
    return respond(await slice(Buffer.alloc(0),{name:'PETG 240 238 235 C M1',spool:id,estimate,ext:'stl',quality:'standard',orientation:'keep',support:'off',temp:240,bed:75},false,true));
   }
   if(path==='/profiles51'&&req.headers['content-type']==='application/json'){
    const {recipe,ids}=JSON.parse((await body(req,4096)).toString());
    if(!Array.isArray(ids)||ids.length<2||ids.length>4||new Set(ids).size!==ids.length||ids.some(id=>!stock().some(r=>r.id===id&&r.type==='PETG')))throw Error('Välj olika PETG-rullar.');
    const {process,rolls}=validate51(recipe,ids.length);
    const saved=get('profiles51',{});
    const rows=saved[recipe.mode]?.rows||{};
    ids.forEach((id,i)=>rows[id]=rolls[i]);
    saved[recipe.mode]={process,rows};
    put('profiles51',saved);
    return respond(saved);
   }
   if(path==='/service79'&&req.headers['content-type']==='application/json'){
    const a=JSON.parse((await body(req,2048)).toString());
    return respond(a.op==='read'?care79.view(true):care79.change(a))
   }
   if(path==='/care54')return respond(care54(JSON.parse((await body(req,1536)).toString()),{stock,atomic,get,put:care79.linkedPut}));
   if(path==='/bench54'){
    const raw=await body(req,32*1024*1024);
    const input=JSON.parse(decodeURIComponent(req.headers['x-settings']));
    if(slicing)throw Error('Skivaren är upptagen.');
    const trial80=input.assist80===true;
    if(trial80&&(get('active')||input.preview))throw Error('Assistenten väntar tills skrivaren är ledig.');
    const tmp=fs.mkdtempSync(join(work,'bench-'));
    slicing=true;
    try{
     const mount=mounts(),settings=prepare54(input,raw,tmp,mount,stock(),lab.approved);
     center.apply(input,settings);
     if(input.plan81){
      if(!['original','auto','pack','support','face0','face1','face2','face3','face4','face5'].includes(input.plan81)||input.finish59?.surface==='texture')throw Error('Behåll vald framsida. Avmarkera texturerad framsida för orienteringsanalys.');
      settings.plan81=input.plan81;settings.simOnly100=trial80;
      bind82(settings,input,input.files.map((_,i)=>source55(fs.readFileSync(join(tmp,'part'+i+'.'+input.files[i].ext)))));
     }
     if(input.auto76===true)apply76(settings,get('profiles76',{}),stock());
     options103(settings,input.options103);
     tune120(settings,input.tech120);
     fs.writeFileSync(join(tmp,'request.json'),JSON.stringify(settings));
     let out;
     try{
      const {stdout}=await exec(python,['-I',join(root,'c5-multi.py'),tmp],{cwd:tmp,timeout:140000,maxBuffer:500000});
      out=JSON.parse(stdout);
     }catch(e){
      if(/ValueError: assembly100/.test(e.stderr))throw Error('Modell med flera kroppar. Undersidan behålls.');
      if(/ValueError: locked/.test(e.stderr))throw Error('Riktningen är låst eller saknar en plan fot.');
      if(/ValueError: (fit|collision)/.test(e.stderr))throw Error('Delarna ryms inte med 6 mm mellanrum. Rotera, flytta eller dela upp plattan.');
      throw Error('Kontrollera att modellerna är slutna, ryms och har högst 240 000 trianglar sammanlagt.');
     }
     if(!trial80)out.meshes=settings.parts.map((p,i)=>fs.readFileSync(join(tmp,i+'.stl')).toString('base64'));
     out.ids=settings.ids;
     out.recipe=settings.recipe;
     if(!settings.preview){
      out.finish59=settings.finish59;
      if(!out.grams&&settings.recipe?.options103)out.block='Valen kunde inte verifieras i utskriftsfilen. Variabel höjd kräver en solid minst 3 mm hög. Kontrollera även utrymmet för tornet.';
      else if(!out.grams)out.block='Skivningen kunde inte verifieras. Prova mer utrymme för tornet.';
      else{
       if(!trial80)out.png=fs.readFileSync(join(tmp,'plate.png')).toString('base64');
       try{
        out.contact58=report58(join(tmp,'plate.gcode'));
        if(out.plan81?.generated){
         const contact=contact58(fs.readFileSync(join(tmp,'plate.gcode'),'utf8').replace(/^;TYPE:Support.*$/gm,';TYPE:Custom'));
         out.contact58=contact?{...contact,zones:undefined}:null;
        }
        const sources=input.files.map((_,i)=>source55(fs.readFileSync(join(tmp,'part'+i+'.'+input.files[i].ext))));
        const key=await holdPlate(tmp,settings.parts,input.name,mount.revision,false,{setup92:{plate:center.state().plate,input:input.files.map(f=>f.ext==='3mf'?'3MF · hela modellen':'STL'),layout:settings.layout.map((p,i)=>({...p,position:out.positions?.[i],face:out.plan81?.parts[i]?.face,slot:settings.ids[p.index]+1})),names:input.files.map(f=>String(f.name||'').slice(0,120))},plan81:out.plan81,finish59:settings.finish59,contact58:out.contact58,sources55:sources,recipe:settings.recipe,width:out.width,changes:out.changes,tower:out.tower,timeline:out.timeline},null,trial80);
        if(trial80){
         const rawCode=fs.readFileSync(join(tmp,'plate.gcode'));
         const info=assist80(rawCode.toString(),{input,out:{...out,bindings:settings.parts.map(p=>p.id)},sources,get,jobs:queue(),stock:stock(),service:care79,hash:source55(rawCode)});
         info.sim85=simulate85(rawCode.toString(),false,true);
         const parts136=input.items.map(m=>({source:sources[m.file],angle:m.angle,tool:m.tool}));
         parts136.forEach((m,i)=>{
          const p=out.positions?.[i];
          if(p)Object.assign(m,{left:p.left,front:p.front,w:p.w,h:p.h});
         });
         return respond({info,parts136,hash136:source55(rawCode),plan81:out.plan81,size:out.size,time:out.time,tower:out.tower,recipe:out.recipe,ids:out.ids});
        }
        out.key=key;
       }catch(e){out.block=e.code?'Skivningen klarade inte slutkontrollen.':e.message}
      }
     }
     return respond(out);
    }finally{fs.rmSync(tmp,{recursive:true,force:true});slicing=false}
   }
   if(path==='/multi'){
    let raw=await body(req,32*1024*1024);const input=JSON.parse(decodeURIComponent(req.headers['x-settings']));
    const project=input.project===true,revision=mounts().revision;
    if(input.model!==undefined)throw Error('Use an uploaded file.');
    const settings=multiSettings(input,stock(),project?0:raw.length);
    const n=settings.parts.length,order=input.order??Array.from({length:n},(_,i)=>i);
    if(!Array.isArray(order)||order.length!==n||new Set(order).size!==n||order.some((v,i)=>!Number.isInteger(v)||v<0||v>=n||settings.parts[i].ext==='support'&&v!==i))throw Error('Kontrollera färgordningen.');
    settings.linear08=(project&&catalog.list().files.some(f=>f.sha===source55(raw)));
    settings.order=order;
    settings.recipe=input.saved53?library.resolve(input.saved53,input.parts.map(p=>p.id)):input.recipe==null?null:validate51(input.recipe,n);
    if(input.saved53&&(input.probe||input.compact))throw Error('Kontrollera vald profil.');
    if(input.probe){
     if(!['flow','speed','temp'].includes(input.probe)||project||raw.length||settings.parts.some(p=>p.ext!=='demo')||!settings.recipe||settings.mode!=='apart')throw Error('Ogiltigt prov.');
     settings.probe=input.probe;
    }
    settings.compact=input.compact===true;
    settings.slowTop=!settings.recipe&&input.slowTop===true;
    if(project){
     if(!raw.length||settings.mode!=='aligned'||settings.parts.some(p=>p.ext!=='demo'))throw Error('Välj en 3MF med 2–4 verktyg.');
     settings.project=true;
    }
    if(input.finish59){
     if(input.probe||!settings.recipe||input.finish59.use)throw Error('Välj en skivningsprofil för ytfinish.');
     input.finish59.mode=settings.recipe.mode;center.apply(input,settings);
     settings.slowTop=false;
    }
    if(slicing)throw Error('Skivaren är upptagen.');
    const tmp=fs.mkdtempSync(join(work,'colors-'));slicing=true;
    try{
     if(project)fs.writeFileSync(join(tmp,'source.3mf'),raw);
     let offset=0;
     settings.parts.forEach(({ext,size},i)=>{
      if(size)fs.writeFileSync(join(tmp,i+'.'+ext),raw.subarray(offset,offset+size));
      offset+=size
     });
     fs.writeFileSync(join(tmp,'request.json'),JSON.stringify(settings));
     const {stdout}=await exec(python,['-I',join(root,'c5-multi.py'),tmp],{cwd:tmp,timeout:140000,maxBuffer:500000,windowsHide:true});
     const result=JSON.parse(stdout);
     result.png=fs.readFileSync(join(tmp,'view.png')).toString('base64');
     result.project=fs.readFileSync(join(tmp,'colors.3mf')).toString('base64');
     if(result.grams){
      try{
       result.contact58=report58(join(tmp,'plate.gcode'));
        result.key=await holdPlate(tmp,input.parts.map((a,i)=>({...settings.parts[i],id:a.id})),input.name,revision,settings.slowTop,{finish59:settings.finish59,contact58:result.contact58,setup92:{plate:center.state().plate,input:project?'3MF · hela projektet':'Separata delar',layout:{mode:settings.mode,order,parts:settings.parts.map(({ext,angle,x,y})=>({ext,angle,x,y}))}},sources55:project?[source55(raw)]:settings.parts.flatMap(({ext,size},i)=>size?[source55(fs.readFileSync(join(tmp,i+'.'+ext)))]:[]),recipe:settings.recipe,order,probe:settings.probe,width:result.width,peak:result.peak,changes:result.changes,tower:result.tower,timeline:result.timeline});
      }catch(err){result.block=err.code?'Skivningen klarade inte kontrollerna för flerfärg.':err.message}
     }
     return respond(result);
    }catch{if(project)throw Error('3MF behöver separata solida delar för de valda verktygen. Prova separata STL-filer.');throw Error('Kontrollera att delarna är slutna, ryms på plattan och har högst 240 000 trianglar totalt.')}
    finally{fs.rmSync(tmp,{recursive:true,force:true});slicing=false}
   }
   if(path==='/lab'&&req.headers['content-type']==='application/json')return respond(lab.details(JSON.parse((await body(req,500000)).toString())));
   if(path==='/scan-order'||path==='/scan-label')return respond(await scan(await body(req,8*1024*1024),path==='/scan-order'));
   if((path==='/purchase'||path==='/receive')&&req.headers['content-type']==='application/json'){
    const a=JSON.parse((await body(req,32768)).toString());
    return respond(path==='/purchase'?purchase(a):receive(a));
   }
   if(path==='/geometry'){
    const result=await slice(await body(req,32*1024*1024),JSON.parse(decodeURIComponent(req.headers['x-settings'])),true);
    res.setHeader('X-Geometry',JSON.stringify(result.meta));
    return respond(result.bytes,'application/octet-stream');
   }
   if((path==='/launch'||path==='/repeat'||path==='/layer')&&req.headers['content-type']==='application/json'){
    const a=JSON.parse((await body(req,3000)).toString());
    if(path==='/layer')return respond(layer(a.job,a.number));
    if(path==='/repeat')return respond(await repeat(a.job));
    const requested=queue().find(j=>j.job===a.job),plate=requested?.coupon59?.plate||requested?.finish59?.plate;
    if(plate&&plate!==center.state().plate)throw Error('Byt till plattan som användes för profilen.');
    const report=review82(care79.report(review(requested,queue(),get,root,(g,...args)=>({...inspect77(g,...args),audit93:report93(g,requested,queue(),{get,mounts,stock,center})})),requested),requested),digest=source55(JSON.stringify([report,get('link95',{}).count||0]));
    if(report.audit93.map.errors.length)throw Error('Objekt eller verktyg stämmer inte med banorna. Granska kartan och skiva om.');
    if(report.audit93.cards.some(t=>!t.roll||t.roll!==t.planned))throw Error('Kontrollera rullplaceringen och skiva om vid rullbyte.');
    if(a.action==='check')return respond({...await launch(a),report,digest});
    if(a.reviewed!==digest)throw Error('Ladda om och granska lärdomarna på nytt.');
    if(launching100.has(a.job)||requested.folder100!=='queue')throw Error('Jobbet är inte tillgängligt för start.');
    launching100.add(a.job);
    try{return respond(await launch(a))}finally{launching100.delete(a.job)}
   }
   if(path==='/estimate'){
    const settings=JSON.parse(decodeURIComponent(req.headers['x-settings']));
    return respond(await slice(await body(req,32*1024*1024),{...settings,estimate:true}));
   }
   if(path==='/slice')return respond(await slice(await body(req,32*1024*1024),JSON.parse(decodeURIComponent(req.headers['x-settings']))));
   if(['/control','/spool','/mount','/material','/priority','/subscribe','/unsubscribe'].includes(path)&&req.headers['content-type']==='application/json'){
    const a=JSON.parse((await body(req,8000)).toString());
    return respond(await dispatch(path.slice(1),a))
   }
  }
  res.writeHead(403).end()
 }catch(e){if(!res.headersSent)respond({error:e.code||e instanceof SyntaxError?'Kunde inte utföra åtgärden.':e.message},'application/json',400);else res.end()}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 try{
 const {action,a}=JSON.parse((await body(process.stdin,12000)).toString());
 if(!['control','journal','spool','prepare'].includes(action))throw Error('Invalid operation');
 if(action==='prepare'){
  if(!/^[a-zA-Z0-9][\w .()-]{0,100}\.(stl|3mf)$/i.test(a.file))throw Error('Invalid filename');
  const path=join(root,'inbox',a.file),stat=fs.lstatSync(path);
  if(!stat.isFile()||stat.size>33554432)throw Error('File rejected');
  console.log(JSON.stringify(await slice(fs.readFileSync(path),{name:a.file.slice(0,-4),ext:a.file.slice(-3).toLowerCase(),quality:a.quality,orientation:a.orientation||'auto',support:a.support||'auto',temp:a.temp??240,bed:a.bed??75,spool:a.spool||'petg'})))
 }else console.log(JSON.stringify(await dispatch(action,a)));
 }catch(e){console.log(JSON.stringify({error:e.code?'Kontrollera filen i inbox.':e.message}));process.exitCode=1}
}
