import {foot97,pinWarning} from './c5-foot97.mjs';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {contact58} from './c5-contact58.mjs';

export const outcomes=['Godkänd','Delvis lyckad','Misslyckad'];
export function results(get){
 return {...get('printResults',{})}
}
export function record(a,{queue,get,put,atomic}){
 return atomic(()=>{
  const j=queue().find(j=>j.job===a.job);
  if(!j||!get('history',[]).some(h=>h.id===a.id&&h.file===j.filename&&h.outcome)||!outcomes.includes(a.grade)||typeof a.note!=='string'||a.note.length>240)throw Error('Kontrollera avslutat jobb, omdöme och anteckning.');
  const saved=get('printResults',{});
  saved[a.id]={grade:a.grade,note:a.note.trim(),hash:j.pathHash||j.sha256,at:Date.now()};
  put('printResults',saved);
  return saved[a.id]
 })
}
export function review(j,jobs,get,root,inspect){
 if(!j||!/^[a-f0-9]{16}$/.test(j.job))throw Error('Jobbet saknas.');
 const raw=readFileSync(join(root,'jobs',j.job+'.gcode'));
 const hash=createHash('sha256').update(raw).digest('hex');
 if(hash!==(j.pathHash||j.sha256))throw Error('Utskriftsbanorna matchar inte jobbfilen. Skiva om.');
 const g=raw.toString(),settings=new Map([...g.matchAll(/^; (\w+) = (.+)$/gm)].map(m=>[m[1],m[2].trim()]));
 const val=k=>[...new Set((settings.get(k)||'?').split(','))].join('/');
 const layers=g.split(';LAYER_CHANGE',2);
 const first=layers[1]||'',contact=contact58(g);
 const checks=[],notes=[];
 for(const r of Object.values(results(get)).filter(r=>r.hash===hash)){
  const line='Samma utskriftsbanor · '+r.grade+' · '+r.note;
  if(r.grade==='Godkänd')notes.push(line);else checks.push(line)
 }
 const model=x=>(x.model||'').trim().toLowerCase();
 const same=new Set(jobs.filter(x=>model(j)&&model(j)===model(x)).map(x=>x.pathHash||x.sha256));
 for(const r of Object.values(results(get)))if(r.hash!==hash&&same.has(r.hash)&&r.grade!=='Godkänd')checks.push('Samma modellnamn, andra banor · '+r.grade+' · '+r.note);
 if(get('history',[]).some(h=>/Avbruten|kontrollera resultatet/i.test(h.outcome)&&jobs.some(x=>x.filename===h.file&&(x.pathHash||x.sha256)===hash)))checks.push('Tidigare avbrott eller oklart resultat. Kontrollera orsaken före omkörning.');
 checks.push('Bekräfta rätt platta och profil, rena och stabila skrivhuvuden samt tillräckligt med filament även efter tidigare avbrott.');
 checks.push('Prova varje vald rulle före start. Den ska rotera fritt utan korsade varv eller klämd slang. Vid Clog detected, kontrollera först matningsvägen.');
 const multi=j.tools?.length>1;
 notes.push('Första lager '+val('initial_layer_print_height')+' mm · förflyttningar '+val('travel_speed')+' mm/s vid '+val('travel_acceleration')+' mm/s² · normal maxfläkt '+val('fan_max_speed')+' % · överhäng '+val('overhang_fan_speed')+' %.')
 if(/^;TYPE:Ironing/m.test(g))checks.push('Strykning finns i banorna. Kontrollera att önskad yta hamnar uppåt och granska kant och tecken.')
 if(/^;TYPE:Support/m.test(g)&&Number(val('support_object_xy_distance'))>1)checks.push('Stort XY-avstånd till stöd. Följ första överhänget över stödtaket. Granska Z-spalt och passytor separat.')
 if(multi&&j.changes>10)notes.push('Många byten. Följ återvärmning, torn och första strängen på modellen. Kontrollera om färgerna kan koncentreras till färre lager.')
 const support=j.support||val('enable_support')==='1'||/^;TYPE:Support/m.test(g);
 if(!inspect&&foot97(g)?.thinEnds)checks.push(pinWarning);
 if(!contact||contact.partial)checks.push('Ofullständig kontaktanalys. Kontrollera första lagret i lagervyn.');
 if(contact?.risk||contact?.patches>1)checks.push('Granska separata eller smala ytor. Kontrollera att varje del och liten detalj har fäste.');
 if(support)checks.push('Skilj modellens fot från stöd och fästkant. Kontrollera orientering, överhäng och stödets avstånd i lagervyn.');
 if(multi){
  checks.push('Kontrollera färgordning, rensningstornets placering och första bytet. Inspektera alla valda huvuden efter glapp eller plastrester.');
  if(/^T[0-3]\s*$/m.test(first)||/texture/i.test(j.model))checks.push('Kontrollera små färgfält på lager 1. Vid motiv mot plattan ska texten vara spegelvänd där och läsbar efter vändning.');
 }
 if(j.pauseLayer||/^M(?:0|25|600)\b/m.test(g))checks.push('Planerad paus. Kontrollera avsett lager och ingrepp innan du fortsätter.');
 if(j.objects57>1||Array.isArray(j.objects57)&&j.objects57.length>1)checks.push('Kontrollera avstånd mellan objekten och hur ett lossnat objekt hanteras. Förutsätt inte att objekt kan hoppas över.');
 if(/texture/i.test(j.model))notes.push('Kontrollera vald sida och platta.');
 notes.push('Lager '+val('layer_height')+' mm · bädd '+val('textured_plate_temp')+' °C · munstycke '+val('nozzle_temperature_initial_layer')+' → '+val('nozzle_temperature')+' °C · flöde '+val('filament_flow_ratio'));
 notes.push('Första lager / yttervägg / topp · '+['initial_layer_speed','outer_wall_speed','top_surface_speed'].map(val).join(' / ')+' mm/s · '+['initial_layer_acceleration','outer_wall_acceleration','top_surface_acceleration'].map(val).join(' / ')+' mm/s²');
 notes.push('Följ första lagret. Pausa vid lossnad del eller växande trassel. Vid osäker start, läs status innan något nytt kommando.');
 if(inspect){
 const a=inspect(g,j,get);
 return {...a,checks:[...a.checks,...checks],notes:[...a.notes,...notes]}
 }
 return {checks,notes}
}
