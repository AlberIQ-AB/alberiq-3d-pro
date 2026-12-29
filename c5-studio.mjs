import fs from 'node:fs';
import {join} from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {levelState122} from './c5-level101.mjs';
import {root,get,put,queue,mounts,stock} from './c5-store.mjs';
const exec=promisify(execFile);
const getJob=id=>{
 if(typeof id!=='string'||!/^[a-f0-9]{16}$/.test(id))throw Error('Ogiltigt jobb.');
 const j=queue().find(j=>j.job===id);
 if(!j)throw Error('Jobbet saknas.');
 return j;
};
const pathFor=(id,ext)=>join(root,'jobs',id+'.'+ext);
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
function verified(j){
 const raw=fs.readFileSync(pathFor(j.job,'gcode'));
 if((j.pathHash||j.sha256)!==hash(raw)||j.sha256.slice(0,16)!==j.job)throw Error('Jobbfilen har ändrats.');
 return raw;
}
export function repeat(id){
 const j=getJob(id);
 if(!['Klar','Avbruten','Avslutad – kontrollera resultatet'].includes(j.stage))throw Error('Välj en avslutad utskrift.');
 if(j.tools){
   const original=JSON.parse(fs.readFileSync(pathFor(id,'json'),'utf8'));
   const slots=mounts().slots;
   original.tools=original.tools.map((t,i)=>{
    const roll=stock().find(r=>r.id===slots[t.toolId]);
    if((original.recipe||original.coupon59)&&roll?.id!==t.spool)throw Error('Ny rulle kräver ny skivning.');
    return {...t,spool:roll?.id,color:roll?.color};
   });
   return savePlate({revision:mounts().revision,meta:{...original,copyOf:id},archive:fs.readFileSync(pathFor(id,'3mf')),raw:verified(j),png:fs.readFileSync(pathFor(id,'png'))});
 }
 const original=JSON.parse(fs.readFileSync(pathFor(id,'json'),'utf8'));
 const raw=Buffer.concat([verified(j),Buffer.from('\n; Copy '+randomUUID()+'\n')]);
 const sha256=hash(raw),job=sha256.slice(0,16);
 const meta={...original,job,sha256,filename:'Stand-'+job+'.gcode',copyOf:id};
 fs.writeFileSync(pathFor(job,'gcode'),raw,{flag:'wx',mode:0o600});
 fs.copyFileSync(pathFor(id,'png'),pathFor(job,'png'),fs.constants.COPYFILE_EXCL);
 fs.writeFileSync(pathFor(job,'json'),JSON.stringify(meta),{flag:'wx',mode:0o600});
 return {job};
}
let cached;
export function layer(id,number){
 const j=getJob(id);
 if(!Number.isInteger(number)||number<1||number>j.layers)throw Error('Okänt lager.');
 if(cached?.id!==id){
  const raw=verified(j),indices=[];
  let i=0;
  while((i=raw.indexOf(';LAYER_CHANGE',i))>=0){indices.push(i);i+=13}
  if(j.layers!==indices.length)throw Error('Lagerdata saknas.');
  indices.push(raw.length);
  let tool=0;
  const initial=indices.map((offset,i)=>{
   for(const hit of raw.toString('utf8',indices[i-1]??0,offset).matchAll(/^T([0-3])\b/gm))tool=Number(hit[1]);
   return tool;
  });
  cached={id,raw,indices,initial};
 }
 const {raw,indices}=cached;
 return trace(raw.toString('utf8',indices[number-1],indices[number]),j.tools?cached.initial[number-1]:null);
}
export function trace(text,tool=null){
 const paths=[];let x,y,support=0;
 for(const line of text.split('\n')){
  if(tool!==null&&/^T[0-3]\b/.test(line))tool=Number(line[1]);
  if(line.startsWith(';TYPE:'))support=Number(/support/i.test(line));
  if(!/^G[123] /.test(line))continue;
  const args=Object.fromEntries([...line.split(';')[0].matchAll(/([XYEIJ])([-+.\d]+)/g)].map(m=>[m[1],+m[2]]));
  const nx=args.X??x,ny=args.Y??y;
  if(x!=null&&y!=null&&args.E>0&&(args.X!=null||args.Y!=null)){
   const seg=[tool??support,x,y,nx,ny];
   if(line[1]!=='1'&&(args.I!=null||args.J!=null))seg.push(x+(args.I??0),y+(args.J??0),line[1]==='2');
   paths.push(seg);
  }
  x=nx;y=ny;
 }
 return paths;
}
async function call(action,id,trial=false){
 const cmd="& './Creator5Pro.ps1' -Action "+action+" -Job '"+id+"'"+(action==='Start'?" -Confirmation 'START "+id+"'"+(trial?' -LevelTrial':''):'')+" | ConvertTo-Json -Compress -Depth 6";
 try{
  const {stdout}=await exec('pwsh',['-NoProfile','-NonInteractive','-Command',cmd],{cwd:root,timeout:65000});
  return JSON.parse(stdout);
 }catch{throw Error('Kunde inte bekräfta åtgärden. Kontrollera skrivaren innan du försöker igen.')}
}
export function launcher(invoke=call){
 let token=null,busy=false;
 const confirmPlate=j=>{
  const plate=j.coupon59?.plate||j.finish59?.plate;
  if(plate&&plate!==(get('center59')?.plate||'pei1'))throw Error('Kontrollera vald byggplatta.');
 };
 const check=async id=>{
  confirmPlate(getJob(id));
  const j=getJob(id);
  if(!['Förberedd','Överförd'].includes(j.stage)||get('active')||fs.existsSync(pathFor(id,'start-requested')))throw Error('Jobbet kan inte startas nu.');
  if(!j.enough||!j.placement||(!j.tools&&mounts().slots[0]!==j.spool))throw Error('Kontrollera rullplacering och mängd.');
  if(j.tools&&hash(fs.readFileSync(pathFor(id,'3mf')))!==j.sha256)throw Error('Ändrad 3MF-fil.');
  if(j.objects57){
   const code=verified(j).toString('utf8');
   const names=op=>new Set([...code.matchAll(new RegExp('^EXCLUDE_OBJECT_'+op+' NAME=(Part[0-9]+[.]stl_id_[0-9]+_copy_0)(?: |$)','gm'))].map(m=>m[1]));
   const defs=names('DEFINE'),starts=names('START'),ends=names('END');
   if(defs.size!==j.objects57||starts.size!==defs.size||ends.size!==defs.size||[...defs].some(n=>!starts.has(n)||!ends.has(n)))throw Error('Objektmärkningen saknas eller är ändrad. Skiva om plattan.');
  }
  const result=await invoke('Check',id);
  if(j.tools&&(result.blocks?.length||JSON.stringify(result.job?.tools)!==JSON.stringify(j.tools)))throw Error('Kontrollera valda munstycken, färger, PETG, lucka och skrivarstatus.');
  if(result.job?.sha256!==j.sha256||!Array.isArray(result.blocks)||result.blocks.length||result.door!=='close'||!['ready','idle'].includes(result.status)||result.stock?.placement!==true||result.stock?.enough!==true)throw Error('Kontrollera lucka, PETG i M1, viloläge och eventuella skrivarfel.');
  return {j,firmware:result.firmwareVersion};
 };
 return async a=>{
  if(busy)throw Error('En kontroll eller start pågår redan.');
  busy=true;
  try{
   if(a.action==='check'){
    token=null;
    const {j,firmware}=await check(a.job);
    const plan=levelState122(j,get,mounts,firmware);
    token={id:j.job,firmware,nonce:randomUUID(),until:Date.now()+90000,mapping:JSON.stringify(j.tools),revision:mounts().revision,reference:plan.trial122,manual:plan.manual123===true};
    const mapping124=j.tools?.map(({toolId,slotId,name})=>({toolId,slotId,name:name||'PETG'}));
    return {nonce:token.nonce,seconds:90,firmware,mapping124,...plan};
   }
   const t=token;token=null;
   if(a.action!=='start'||!t||t.nonce!==a.nonce||t.id!==a.job||a.attended!==true||a.clear!==true||a.material!==true||a.confirm!=='START'||Date.now()>t.until||t.revision!==mounts().revision)throw Error('Bekräfta jobbet på nytt.');
   const trial=a.levelTrial===true;
   const verifyTrial=({j,firmware})=>{
    if(t.firmware!==firmware)throw Error('Firmware har ändrats. Gör om startkontrollen.');
    if(trial&&(!t.reference||a.unchanged!==true||a.reference!==t.reference||(t.manual&&a.manual123!==true)||
      levelState122(j,get,mounts,firmware).trial122!==t.reference))
      throw Error('Villkoren för att avstå ny nivellering är inte uppfyllda. Kontrollera jobbet igen.');
   };
   const before=await check(t.id);
   verifyTrial(before);
   const {j}=before;
   if(t.mapping!==JSON.stringify(j.tools))throw Error('Ändrad färgfördelning.');
   if(j.stage==='Förberedd'){
    const upload=await invoke('Upload',t.id);
    if(upload.uploaded!==j.filename||upload.started!==false)throw Error('Överföring ej bekräftad.');
   }
   const final=await check(t.id);
   if(Date.now()>t.until||t.revision!==mounts().revision||t.mapping!==JSON.stringify(final.j.tools)||j.pathHash!==final.j.pathHash)throw Error('Kontrollen har gått ut. Kontrollera på nytt.');
   confirmPlate(final.j);
   verifyTrial(final);
   put('request101',{file:j.filename,at:Date.now(),hash:j.pathHash,revision:t.revision,
    plate:get('center59')?.plate||'pei1',firmware:final.firmware,leveling:!trial,
    ...(trial?{reference:t.reference,until:t.until,manual123:t.manual}:{})});
   const result=await invoke('Start',t.id,trial);
   if(result.startAccepted!==j.filename)throw Error('Kontrollera status vid skrivaren.');
   return {accepted:true,leveling:!trial};
  }finally{busy=false}
 };
}
export const launch=launcher();
// Only locally sliced jobs reach this point. Never send client machine code.
let pendingPlate;
function checkRolls(tools){
 const slots=mounts().slots,rolls=stock();
 if(![1,2,3,4].includes(tools.length)||new Set(tools.map(t=>slots[t.toolId])).size!==tools.length)throw Error('Välj olika PETG-rullar i Filament.');
 return tools.map((t,i)=>{
  const r=rolls.find(r=>r.id===slots[t.toolId]);
  if(!Number.isInteger(t.toolId)||t.toolId<0||t.toolId>3||t.slotId!==t.toolId+1||!r||r.id!==t.spool||r.type!=='PETG'||Number(r.diameter?.replace(',','.'))!==1.75||r.color!==t.color)
   throw Error('Kontrollera PETG, färg och diameter 1,75 mm i M'+t.slotId+'.');
  if(!(t.grams>0&&r.remaining>=t.grams))throw Error('För lite filament i M'+t.slotId+'.');
  return {...t,name:r.name};
 });
}
export async function holdPlate(tmp,parts,name,revision,slowTop,plan={},pauseHeight=null,trial80=false){
 if(mounts().revision!==revision)throw Error('Rullarna har flyttats. Förhandsgranska igen.');
 const tools=parts.map((p,i)=>({spool:p.id,color:p.color,toolId:p.toolId??i}));
 const config=join(tmp,'bindings.json');
 fs.writeFileSync(config,JSON.stringify(tools));
 const archive=fs.readFileSync(join(tmp,'check.3mf'));
 const title=String(name||'Flerfärg PETG').replace(/[^\p{L}\d ._()-]/gu,'').trim().slice(0,64)||'Flerfärg PETG';
 const args=['-I','-B',join(root,'c5-verify-plate.py'),join(tmp,'check.3mf'),hash(archive),config,title];
 if(pauseHeight!==null){
  if(!(Number.isFinite(pauseHeight)&&pauseHeight>0&&pauseHeight<256))throw Error('Ogiltig paushöjd.');
  args.push(String(pauseHeight));
 }
 const {stdout}=await exec('/usr/bin/python3',args,{timeout:30000});
 const meta=JSON.parse(stdout);
 Object.assign(meta,plan);
 meta.slowTop=!!slowTop;
 meta.tools=checkRolls(meta.tools);
 if(mounts().revision!==revision)throw Error('Rullarna har flyttats. Förhandsgranska igen.');
 if(trial80)return {verified:true};
 const key=randomUUID();
 pendingPlate={key,revision,meta,archive,raw:fs.readFileSync(join(tmp,'plate.gcode')),png:fs.readFileSync(join(tmp,'plate.png'))};
 setTimeout(()=>{if(pendingPlate?.key===key)pendingPlate=null},600000).unref();
 return key;
}
export async function enqueuePlate(key){
 const item=pendingPlate;
 if(!item||item.key!==key)throw Error('Förhandsgranska på nytt. Endast senaste provet sparas i tio minuter.');
 pendingPlate=null;
 return savePlate(item);
}
async function savePlate({revision,meta,archive,raw,png}){
 if(hash(archive)!==meta.sha256||hash(raw)!==meta.pathHash)throw Error('Ändrad jobbfil.');
 const status=await call('Status','');
 if(mounts().revision!==revision)throw Error('Rullarna har flyttats. Kontrollera på nytt.');
 const tools=checkRolls(meta.tools).map((t,i)=>{
  const slot=status.slots?.find(s=>s.slotId===t.slotId);
  if(!slot?.hasFilament||slot.materialName!=='PETG'||!/^#[\da-f]{6}$/i.test(slot.materialColor))throw Error('Kontrollera laddad PETG i M'+t.slotId+'.');
  return {...t,slotColor:slot.materialColor};
 });
 // Unique ZIP comment permits separate queue entries without changing the toolpaths.
 let e=archive.length-22;
 while(e>=0&&e>=archive.length-65557&&(archive.readUInt32LE(e)!==0x06054b50||e+22+archive.readUInt16LE(e+20)!==archive.length))e--;
 if(e<0||e<archive.length-65557)throw Error('Ogiltigt 3MF-arkiv.');
 const note=Buffer.from(randomUUID());
 const out=Buffer.concat([archive.subarray(0,e+22),note]);out.writeUInt16LE(note.length,e+20);
 const sha256=hash(out),job=sha256.slice(0,16);
 const config={...meta,tools,sha256,job,filename:'Plate-'+job+'.3mf'};
 const written=[];
 try{
  for(const [ext,buf] of [['3mf',out],['gcode',raw],['png',png],['json',JSON.stringify(config)]]){
   const f=pathFor(job,ext);fs.writeFileSync(f,buf,{flag:'wx',mode:0o600});written.push(f);
  }
 }catch(err){for(const f of written)fs.unlinkSync(f);throw err}
 return {job};
}



// Older jobs have verified paths but no timeline. Cache only the derived summary.
const oldStats=new Map();
export function plateStats(j){
 if(j.tower!=null)return j;
 if(oldStats.has(j.pathHash))return oldStats.get(j.pathHash);
 const timeline=[];
 let layer=0,tower=false,mm=0;
 for(const line of verified(j).toString().split('\n')){
  if(line.startsWith(';LAYER_CHANGE'))layer++;
  if(line.startsWith(';TYPE:'))tower=line.startsWith(';TYPE:Prime tower');
  if(/^T[0-3]\b/.test(line)&&timeline.at(-1)?.[1]!==+line[1])timeline.push([Math.max(1,layer),+line[1]]);
  if(tower&&/^G[123] .*[XY]/.test(line))mm+=Number(/ E([\d.]+)/.exec(line)?.[1]||0);
 }
 const value={timeline:timeline.length<=10000?timeline:[],changes:Math.max(0,timeline.length-1),tower:Math.round(mm*Math.PI*0.875**2*1.27/10)/100};
 if(oldStats.size>=32)oldStats.delete(oldStats.keys().next().value);
 oldStats.set(j.pathHash,value);
 return value;
}
