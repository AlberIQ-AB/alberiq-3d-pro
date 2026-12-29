const day=86400000;
export const date79=t=>new Date(t).toLocaleDateString('sv-SE',{timeZone:'Europe/Stockholm'});
const valid=d=>typeof d==='string'&&/^20\d\d-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
export function month79(d,n){
 const t=new Date(d),y=t.getUTCFullYear(),m=t.getUTCMonth()+n;
 return new Date(Date.UTC(y,m,Math.min(t.getUTCDate(),new Date(Date.UTC(y,m+1,0)).getUTCDate()))).toISOString().slice(0,10)
}
export function usage79(h){
 const sec=Number.isFinite(h.seconds)&&h.seconds>0?h.seconds:0,slots=[0,0,0,0];
 const parts=h.tools?.length?h.tools:/^Stand-[a-f0-9]{16}\.gcode$/.test(h.file)&&h.spool?[{slotId:1,grams:1}]:[];
 const weights=parts.map(t=>parts.length===1?1:h.outcome==='Klar'?t.grams:t.used);
 const sum=weights.reduce((a,b)=>a+b,0);
 if(sum>0&&weights.every(x=>Number.isFinite(x)&&x>=0)&&parts.every(t=>Number.isInteger(t.slotId)&&t.slotId>=1&&t.slotId<=4)){
 parts.forEach((t,i)=>slots[t.slotId-1]+=sec*weights[i]/sum)
 }
 return {sec,slots,end:h.end,plate:h.plate59,partial:!!h.partial}
}
export function maintenance79({get,put,atomic,center,stock,mounts,notify,now=Date.now}){
 const load=()=>get('service79',{rev:0,log:[],settings:{hours:50,jobs:10,days:0,push:false}});
 function ledger(){
 const db=get('usage79',{}),history=get('history',[]);
 for(const h of history)if(Number.isSafeInteger(h.id)&&Number.isFinite(h.end))db[h.id]=usage79(h);
 return db
 }
 function view(full=false){
 const db=ledger(),rows=Object.values(db),c=center.state(),s=load(),today=date79(now()),care=get('care54',{}),slots=mounts().slots;
 const total=rows.reduce((n,r)=>n+r.sec,0),unknown=rows.filter(r=>!r.slots.some(Boolean)).reduce((n,r)=>n+r.sec,0);
 const items=[],add=x=>items.push(x),last=k=>s.log.find(e=>e.key===k);
 for(let i=0;i<4;i++){
 const key='M'+(i+1),prev=last(key),seconds=since=>rows.reduce((n,r)=>n+(r.end>since?r.slots[i]:0),0);
 const used=seconds(prev?.at||0)/3600,life=seconds(s.log.find(e=>e.key===key&&e.action==='Bytt')?.at||0)/3600;
 add({key,name:key+' · Munstycke',used,life,total:seconds(0)/3600,at:prev?.at,action:prev?.action,due:used>=s.settings.hours,active:true})
 }
 for(const p of c.plates){
 const key='plate:'+p.id,used=rows.filter(r=>r.plate===p.id&&r.end>(p.clean||0)).length;
 add({key,name:p.name,used,at:p.clean,due:used>=s.settings.jobs,active:p.id===c.plate})
 }
 const first=Math.min(now(),...rows.map(r=>r.end-r.sec*1000));
 const avg=rows.filter(r=>r.end>=now()-30*day).reduce((n,r)=>n+r.sec,0)/3600/Math.min(30,Math.max(1,Math.ceil((now()-first)/day)));
 const months=avg>=5?1:avg>=1?2:3,rail=last('rail'),next=month79(rail?.date||date79(first),months);
 add({key:'rail',name:'Y-axel · rengöring och smörjning',date:rail?.date,next,months,avg,due:next<=today,active:true});
 for(const r of stock()){
 const key='dry:'+r.id,info=care[r.id]||{},d=info.dried||info.opened;
 const next=s.settings.days&&valid(d)?new Date(Date.parse(d)+s.settings.days*day).toISOString().slice(0,10):null;
 add({key,name:r.name,slot:slots.indexOf(r.id)+1,date:info.dried,opened:info.opened,next,due:!!next&&next<=today&&r.remaining>0,active:slots.includes(r.id),revision:info.rev||0})
 }
 const due=items.filter(x=>x.due&&x.active);
 const base={due:due.map(x=>x.key),jobs:s.settings.jobs};
 return full?{...base,rev:s.rev,settings:s.settings,log:s.log,items,total:total/3600,unknown:unknown/3600,count:rows.length,partial:rows.filter(r=>r.partial||!r.sec).length,today,plate:c.plate}:base
 }
 function change(a){
 return atomic(()=>{
 const s=load(),v=view(true),at=now();
 if(a.rev!==s.rev)throw Error('Servicehistoriken har ändrats. Öppna igen.');
 if(a.op==='settings'){
 for(const [k,min,max] of [['hours',1,2000],['jobs',1,300],['days',0,365]])if(!Number.isInteger(a[k])||a[k]<min||a[k]>max)throw Error('Kontrollera intervallen.');
 if(typeof a.push!=='boolean')throw Error('Kontrollera notisvalet.');
 s.settings={hours:a.hours,jobs:a.jobs,days:a.days,push:a.push}
 }else{
 const item=v.items.find(x=>x.key===a.key);
 if(!item||a.op!=='record'||typeof a.note!=='string'||a.note.length>200)throw Error('Kontrollera serviceposten.');
 const dry=item.key.startsWith('dry:'),plate=item.key.startsWith('plate:');
 const actions=dry?['Torkad']:plate?['Rengjord']:item.key==='rail'?['Servad']:['Rengjort','Bytt'];
 if(!actions.includes(a.action))throw Error('Ogiltig åtgärd.');
 if(!dry&&get('active'))throw Error('Vänta tills utskriften avslutats.');
 if(dry){
 const id=item.key.slice(4),care=get('care54',{}),old=care[id]||{};
 if(item.revision!==a.revision||!valid(a.date)||a.date>v.today||a.date<(old.opened||'')||a.date<(old.dried||''))throw Error('Kontrollera datum och rullkort.');
 care[id]={...old,dried:a.date,rev:item.revision+1};put('care54',care)
 }
 if(plate){
 const c=center.state(),p=c.plates.find(p=>'plate:'+p.id===item.key);
 if((p.clean||0)!==a.previous)throw Error('Plattan har redan registrerats. Öppna igen.');
 p.clean=at;c.rev++;put('center59',c)
 }
 s.log.unshift({at,key:item.key,name:item.name,action:a.action,date:dry?a.date:v.today,note:a.note.trim(),used:item.used})
 }
 s.rev++;put('service79',s);return view(true)
 })
 }
 function tick(){
 const msg=atomic(()=>{
 const db=ledger();
 if(JSON.stringify(db)!==JSON.stringify(get('usage79',{})))put('usage79',db);
 if(!load().settings.push||get('active')||!get('subs',[]).length)return;
 const v=view(true),prev=get('sent79',{}),due=v.items.filter(x=>x.active&&x.due);
 const keys=due.map(x=>x.key+'@'+(x.at||x.date||x.opened||0));
 if(!keys.length){if(prev.keys?.length)put('sent79',{...prev,keys:[]});return}
 if(prev.day===v.today||keys.every(k=>prev.keys?.includes(k)))return;
 put('sent79',{keys,day:v.today});return due.map(x=>x.name).join(', ')
 });
 if(msg)notify('Dags för underhåll','Kontrollera '+msg+'. Se Utskrifter → Underhåll.')
 }
 function report(r,j){
 const v=view(true),slots=j.tools?.map(t=>t.slotId)||[1];
 for(const x of v.items.filter(x=>x.due&&x.active)){
 if(x.slot&&!slots.includes(x.slot)||/^M\d$/.test(x.key)&&!slots.includes(+x.key[1]))continue;
 r.checks.push('Underhåll · '+x.name+' · '+(x.slot?'kontrollera fukt och torkhistorik':'kontrollera servicebehovet före start'))
 }
 return r
 }
 function linkedPut(k,v){
 if(k==='center59'||k==='care54'){
 const s=load(),at=now(),before=s.log.length;
 if(k==='center59'){
 const old=center.state();
 for(const p of v.plates)if(p.clean&&p.clean!==old.plates.find(x=>x.id===p.id)?.clean)
 s.log.unshift({at,key:'plate:'+p.id,name:p.name,action:'Rengjord',date:date79(at),note:''})
 }else{
 const old=get(k,{});
 for(const r of stock())if(v[r.id]?.dried!==old[r.id]?.dried&&(v[r.id]?.dried||old[r.id]?.dried))
 s.log.unshift({at,key:'dry:'+r.id,name:r.name,action:v[r.id]?.dried?'Torkad':'Datum rensat',date:v[r.id]?.dried||date79(at),note:'Rullkort'})
 }
 if(s.log.length!==before){s.rev++;put('service79',s)}
 }
 return put(k,v)
 }
 return {view,change,tick,report,linkedPut}
}
