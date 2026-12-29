import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {randomUUID} from 'node:crypto';
import {contact58} from './c5-contact58.mjs';
import {results} from './c5-lessons.mjs';
const bounds={first:[235,245],temp:[235,245],flow:[.9,1.05],bed:[70,80],wallAccel:[300,5000],topAccel:[300,2000],pa:[0,.2],fan:[40,100],speed:[2,7],bridgeFan:[40,100],fanOff:[1,5]};
function key(plate,i,r){
 if(!Number.isInteger(i)||i<0||i>3||r?.type!=='PETG'||Number(String(r.diameter).replace(',','.'))!==1.75)throw Error('Välj monterad PETG 1,75 mm.');
 return JSON.stringify([plate,i,r.id,r.type,r.name,r.color,r.diameter])
}
export function reference76(get,jobs,root,r,plate,i){
 const grades=results(get);
 for(const h of get('history',[])){
 const g=grades[h.id];
 if(g?.grade!=='Godkänd'||h.plate59!==plate)continue;
 const t=h.tools?.find(t=>t.slotId===i+1&&t.spool===r.id&&t.color===r.color&&t.name===r.name);
 const j=jobs.find(j=>j.filename===h.file&&(j.pathHash||j.sha256)===g.hash);
 if(!t||!j||!/^[a-f0-9]{16}$/.test(j.job))continue;
 try{
 const b=readFileSync(join(root,'jobs',j.job+'.gcode'));
 if(createHash('sha256').update(b).digest('hex')!==g.hash)continue;
 const fields=new Map([...b.toString().matchAll(/^; (\w+) = (.+)$/gm)].map(m=>[m[1],m[2].trim().split(',')]));
 const val=k=>{const a=fields.get(k);return Number(a?.[a.length===1?0:t.toolId])};
 const v={first:val('nozzle_temperature_initial_layer'),temp:val('nozzle_temperature'),flow:val('filament_flow_ratio'),bed:val('textured_plate_temp'),wallAccel:val('outer_wall_acceleration'),topAccel:val('top_surface_acceleration'),pa:null};
 if(Object.entries(v).every(([f,n])=>f==='pa'||n>=bounds[f][0]&&n<=bounds[f][1]))return {v,note:h.name}
 }catch{}
 }
}
export function profiles76(a,{get,put,atomic,center,mounts,stock,jpeg,queue,root}){
 return atomic(()=>{
 const m=mounts(),i=a.slot,r=stock().find(x=>x.id===m.slots[i]),plate=center.state().plate,k=key(plate,i,r);
 if(a.plate!==plate||r.id!==a.roll||m.revision!==a.rev)throw Error('Platta eller rulle har ändrats. Öppna igen.');
 const db=get('profiles76',{}),list=db[k]||[];
 if(a.save===true){
 if(a.last!==(list[0]?.id||'')||a.key!==k)throw Error('Uppdatera provlistan först.');
 const v={};
 for(const [f,[lo,hi]] of Object.entries(bounds)){
 const x=a.values?.[f];
 if(['fan','speed','bridgeFan','fanOff'].includes(f)&&x==null)continue
 if(f==='pa'&&x===null){v.pa=null;continue}
 if(!Number.isFinite(x)||x<lo||x>hi||(!['flow','pa'].includes(f)&&!Number.isInteger(x)))throw Error('Kontrollera '+f+' ('+lo+'–'+hi+').');
 v[f]=x
 }
 const note=String(a.note||'').trim().slice(0,160);
 if(!note)throw Error('Beskriv provet och resultatet.');
 const id=randomUUID();
 if(a.photo){
 if(typeof a.photo!=='string'||a.photo.length>480000||!a.photo.startsWith('data:image/jpeg;base64,'))throw Error('Kontrollera bilden.');
 const img=jpeg.decode(Buffer.from(a.photo.slice(23),'base64'),{maxResolutionInMP:1,maxMemoryUsageInMB:48});
 put('photo76:'+id,'data:image/jpeg;base64,'+jpeg.encode({data:img.data,width:img.width,height:img.height},82).data.toString('base64'))
 }
 list.unshift({id,v,note,at:Date.now(),approved:a.approved===true,photo:!!a.photo});
 db[k]=list;put('profiles76',db)
 }
 if(a.disable===true){
 if(a.last!==list[0]?.id||a.key!==k)throw Error('Uppdatera först.');
 list.forEach(x=>x.approved=false);put('profiles76',db)
 }
 if(a.image&&list.some(x=>x.id===a.image&&x.photo))return {url:get('photo76:'+a.image)};
 return {list,key:k,reference:queue&&!a.save&&!a.disable&&!a.image?reference76(get,queue(),root,r,plate,i):null}
 })
}
export function apply76(s,db,stock){
 const {parts,recipe,finish59:f}=s;
 if(!f)throw Error('Välj byggplatta.');
 const matches=parts.map(p=>db[key(f.plate,p.toolId,stock.find(r=>r.id===p.id))]?.find(x=>x.approved));
 if(!matches.some(Boolean))return;
 const a=recipe.process,beds=new Set(matches.map(x=>x?.v.bed??a.bed));
 if(beds.size>1)throw Error('Olika bäddtemperaturer. Dela plattan eller avmarkera 7.6.');
 a.bed=[...beds][0];
 for(const prop of ['wallAccel','topAccel'])a[prop]=Math.min(a[prop],...matches.map(x=>x?.v[prop]??a[prop]));
 f.profile76=matches.flatMap((x,i)=>{
 if(!x)return [];
 const {first,temp,flow,pa}=x.v;
 Object.assign(recipe.rolls[i],{first,temp,flow});
 for(const k of ['fan','speed','bridgeFan','fanOff'])if(x.v[k]!=null)recipe.rolls[i][k]=x.v[k];
 return [{slot:parts[i].toolId,id:x.id,pa,first,temp,flow,bed:a.bed,wall:a.wallAccel,top:a.topAccel}]
 })
}
import {foot97,risk97} from './c5-foot97.mjs';
export function inspect77(g,j,get){
 const c=contact58(g.replace(/^;TYPE:Support.*$/gm,';TYPE:Custom'));
 let layer=0,type='',tool=0,last=null,x,y,travel=0,long=0,max=0,changes=0,partial=!c||c.partial,relative=true,extr=0;
 const marks={},hit=k=>{marks[k]??=layer};
 for(const match of g.matchAll(/^(?:;LAYER_CHANGE|;TYPE:|T[0-3]\b|M8[23]\b|G(?:[0123]|92)\s).*$/gm)){
 const line=match[0].split(';',1)[0];
 if(!line){if(match[0].startsWith(';LAYER')){layer++;type=''}else type=match[0].slice(6);continue}
 if(line[0]==='T'){tool=+line[1];continue}
 if(line[0]==='M'){relative=line.startsWith('M83');continue}
 const a={};for(const m of line.matchAll(/\b([XYE])(-?[\d.]+)/g))a[m[1]]=+m[2];
 if(line.startsWith('G92')){extr=a.E??extr;continue}
 const de=a.E==null?0:relative?a.E:a.E-extr;extr+=de;
 const ox=x,oy=y;x=a.X??x;y=a.Y??y;
 if(!layer)continue;
 if(/^G[23]/.test(line))partial=true;
 const d=Math.hypot(x-ox,y-oy);
 if(!d||d>365)continue;
 if(de<=0){travel+=d;if(d>=50)long++;max=Math.max(max,d);continue}
 if(/custom|flush/i.test(type))continue;
 if(last!==null&&last!==tool)changes++;
 last=tool;
 if(/support/i.test(type))hit('support');
 else if(/bridge|overhang/i.test(type))hit('span');
 else if(/thin|gap infill|gap fill/i.test(type))hit('thin')
 }
 const risks=[],stats=[],hash=j.pathHash||j.sha256;
 if(partial)risks.push('Ofullständig bananalys. Kontrollera lagervyn manuellt.');
 const foot=foot97(g),lines97=risk97(foot,j.height97||j.layers*j.layer_mm);
 if(foot)stats.push(lines97.shift());else partial=true;
 risks.push(...lines97);
 if(c?.risk)risks.push('Smala eller små kontaktytor på lager 1. Granska varje fot.');
 if(marks.span)risks.push('Bro eller överhäng från lager '+marks.span+'. Kontrollera lagret under och stödets räckvidd.');
 if(marks.support)stats.push('Stöd från lager '+marks.support+'. Granska även hur stödet kan tas bort.');
 if(marks.thin)risks.push('Tunna detaljer eller spaltfyllning från lager '+marks.thin+'. Kontrollera kontinuiteten.');
 if(/octopus|bläckfisk|flexi|articul|hinge|gångjärn|print.in.place/i.test(j.model+' '+j.filename)||c?.patches>=10)risks.push('Möjliga leder eller många delar. Kontrollera fria mellanrum och att fästkanten inte binder ihop dem.');
 stats.push(changes+' verktygsbyten mellan extruderingar · '+(travel/1000).toFixed(1)+' m linjära förflyttningar · '+long+' på minst 50 mm · längst '+Math.round(max)+' mm.');
 if(changes)stats.push('Kontrollera rullarnas matning och om förflyttningar passerar uppstickande detaljer.');
 const tokens=s=>String(s).toLowerCase().match(/[a-zåäö]{4,}/g)?.filter(x=>!['premium','texture','green','cyan','bone','white','blue','endast','med','utan','petg','plus','standard','platta','adapter'].includes(x))||[];
 let good=false,failed=false;
 const words=tokens(j.model+' '+(j.name||'')),grades=results(get);
 for(const h of get('history',[])){
 const r=grades[h.id];if(!r)continue;
 const same=r.hash===hash;
 if(!same&&!tokens(h.name).some(w=>words.includes(w)))continue;
 if(same&&r.grade==='Godkänd')good=true;
 if(r.grade==='Misslyckad'||r.grade==='Delvis lyckad')failed=true;
 const msg=(same?'Samma banor':'Liknande namn')+' · '+h.name+' · '+r.grade+' · '+r.note;
 (r.grade==='Godkänd'?stats:risks).push(msg)
 }
 for(const p of j.finish59?.profile76||[]){
 const r=get('profiles76',{}),active=Object.entries(r).some(([k,l])=>{const [plate,i,id]=JSON.parse(k);return plate===j.finish59.plate&&i===p.slot&&l.find(x=>x.approved)?.id===p.id});
 if(!active)risks.push('Profilen för M'+(p.slot+1)+' har ändrats. Kontrollera värdena och skiva om vid behov.')
 }
 const level=partial?'Ofullständig':failed?'Hög':good?'Tidigare godkänd · granska detaljer':risks.length>=3?'Hög':risks.length?'Förhöjd':'Inga särskilda risktecken';
 return {checks:['7.7 · '+level+' · Bedömning av skivade banor och historik. Bekräfta granskningen.',...risks],notes:stats,marks,changes,level,foot97:foot}
}
