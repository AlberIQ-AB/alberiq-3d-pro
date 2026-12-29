import {createHash,randomUUID} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

const check=(ok,message='Profilen kan inte återskapas från den här filen.')=>{if(!ok)throw Error(message)};
const identity=r=>JSON.stringify([r.id,r.type,r.color.toLowerCase(),Number(String(r.diameter??1.75).replace(',','.'))]);
export function extract53(raw,j){
 check(createHash('sha256').update(raw).digest('hex')===(j.pathHash||j.sha256),'Jobbfilen har ändrats.');
 const f=new Map();
 for(const [,key,value] of raw.toString().matchAll(/^; ([a-z_]+) = (.+)$/gm))f.set(key,value.trim());
 const choice=(k,options)=>{const v=f.get(k);check(options.includes(v));return v};
 function number(k,min,max,i=null){
  const vs=String(f.get(k)).split(',').map(s=>Number(s.replace(/%$/,'')));
  const v=vs.length===1||i===null?vs[0]:vs[i];
  check(v>=min&&v<=max&&(i!==null||vs.every(a=>a===v)));return v
 }
 const rolls=(j.tools||[j]).map((_,i)=>({temp:number('nozzle_temperature',235,245,i),first:number('nozzle_temperature_initial_layer',235,245,i),flow:number('filament_flow_ratio',.9,1.05,i),speed:number('filament_max_volumetric_speed',1,9,i),fan:number('fan_max_speed',40,100,i)}));
 const bed=number('textured_plate_temp',70,80);
 check(number('textured_plate_temp_initial_layer',70,80)===bed);
 number('enable_pressure_advance',0,0);
 if(!j.tools){
  check(['fast','standard','fine','premium'].includes(j.quality)&&['light','normal','strong'].includes(j.strength));
  const r=rolls[0];check(r.first===r.temp&&r.speed<=7&&r.fan<=90);
  return {quality:j.quality,strength:j.strength,bed,rolls};
 }
 const mode=({0.1:'premium',0.2:'standard',0.24:'quick'})[number('layer_height',.1,.24)];
 check(mode);number('enable_prime_tower',1,1);choice('ironing_type',['no ironing']);
 const process={bed};
 for(const [key,field,min,max] of [
  ['outer','outer_wall_speed',15,80],['top','top_surface_speed',10,200],['small','small_perimeter_speed',10,40],['radius','small_perimeter_threshold',0,12],
  ['wallAccel','outer_wall_acceleration',300,5000],['topAccel','top_surface_acceleration',300,2000],['walls','wall_loops',2,5],['shell','top_shell_layers',4,12],['fill','sparse_infill_density',10,40]
 ])process[key]=number(field,min,max);
 const extra={bottom_shell_layers:number('bottom_shell_layers',2,15),initial_layer_print_height:number('initial_layer_print_height',.2,.25),
  prime_tower_width:number('prime_tower_width',28,55),wall_generator:choice('wall_generator',['classic','arachne']),
  sparse_infill_pattern:choice('sparse_infill_pattern',['gyroid','grid']),enable_arc_fitting:choice('enable_arc_fitting',['enabled','disabled']),
  wipe_tower_x:number('wipe_tower_x',1,250),wipe_tower_y:number('wipe_tower_y',1,250)};
 return {mode,process,rolls,extra};
}
export function library53({get,put,atomic,queue,root,stock,mounts}){
 const list=()=>get('library53',[]);
 function resolve(id,ids){
  const p=list().find(x=>x.id===id),slots=mounts().slots,rs=stock();
  check(p&&p.ids.length===ids.length&&new Set(ids).size===ids.length&&ids.every((key,i)=>{
   const r=rs.find(s=>s.id===key);
   return r&&slots[i]===key&&p.identities[p.ids.indexOf(key)]===identity(r)
  }),'Fel rullar. Kontrollera monteringen och välj profil igen.');
  return {...p.settings,rolls:ids.map(key=>p.settings.rolls[p.ids.indexOf(key)])};
 }
 function change(a){
  return atomic(()=>{
   const items=list();
   if(a.op==='save'){
    const name=typeof a.name==='string'?a.name.trim():'';
    check(name.length>0&&name.length<=50&&!items.some(x=>x.name.toLowerCase()===name.toLowerCase()),'Välj ett unikt namn på högst 50 tecken.');
    const j=queue().find(j=>j.job===a.job);
    check(j&&/^[a-f0-9]{16}$/.test(j.job)&&!j.tower52&&!j.probe&&get('history',[]).some(h=>h.file===j.filename&&h.outcome==='Klar'),'Välj en slutförd utskrift.');
    const ids=(j.tools||[j]).map(t=>t.spool),rs=stock();
    const identities=ids.map((key,i)=>{
     const r=rs.find(r=>r.id===key),color=(j.tools?.[i]||j).color;
     check(r&&r.type==='PETG'&&(!color||color.toLowerCase()===r.color.toLowerCase()),'Rullens uppgifter har ändrats.');
     return identity(r)
    });
    const settings=extract53(readFileSync(join(root,'jobs',j.job+'.gcode')),j);
    items.unshift({id:randomUUID(),job:j.job,name,ids,identities,settings,favorite:a.favorite===true});
   }else{
    const ix=items.findIndex(p=>p.id===a.id);check(ix>=0&&a.op==='favorite'&&typeof a.favorite==='boolean');
    const [item]=items.splice(ix,1);items.unshift({...item,favorite:a.favorite});
   }
   return put('library53',items);
  })
 }
 return {list,resolve,change}
}
