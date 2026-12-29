import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {extract53,library53} from './c5-library.mjs';

const settings={layer_height:0.1,initial_layer_print_height:0.2,nozzle_temperature:'236,238',nozzle_temperature_initial_layer:'240,240',
 filament_flow_ratio:'0.97,0.99',filament_max_volumetric_speed:6,fan_max_speed:70,textured_plate_temp:75,textured_plate_temp_initial_layer:75,
 enable_pressure_advance:0,enable_prime_tower:1,ironing_type:'no ironing',outer_wall_speed:30,top_surface_speed:25,small_perimeter_speed:15,
 small_perimeter_threshold:0,outer_wall_acceleration:1500,top_surface_acceleration:800,wall_loops:3,top_shell_layers:8,bottom_shell_layers:7,
 sparse_infill_density:'20%',sparse_infill_pattern:'gyroid',wall_generator:'arachne',enable_arc_fitting:'disabled',prime_tower_width:35,wipe_tower_x:15,wipe_tower_y:155};
const make=o=>Buffer.from(Object.entries(o).map(([k,v])=>'; '+k+' = '+v).join('\n'));
const digest=b=>createHash('sha256').update(b).digest('hex');
const raw=make(settings),job={pathHash:digest(raw),tools:[{},{}]};
const recipe=extract53(raw,job);
assert.equal(recipe.process.radius,0);assert.equal(recipe.extra.bottom_shell_layers,7);
assert.equal(recipe.rolls[1].temp,238);
assert.throws(()=>extract53(make({...settings,wall_loops:4}),job));
const unsafe=make({...settings,nozzle_temperature:270});
assert.throws(()=>extract53(unsafe,{...job,pathHash:digest(unsafe)}));
const ids=['a','b'],rolls=ids.map(id=>({id,type:'PETG',color:'#abcdef',diameter:'1.75'}));
let slots=['b','a'],rows=[{ids,settings:recipe,identities:ids.map(id=>JSON.stringify([id,'PETG','#abcdef',1.75])),id:'demo'}];
const library=library53({get:()=>rows,put:(k,v)=>rows=v,stock:()=>rolls,mounts:()=>({slots}),atomic:fn=>fn()});
assert.equal(library.resolve('demo',slots).rolls[0].temp,238);
assert.throws(()=>library.resolve('demo',ids));
assert.throws(()=>library.resolve('demo',['b','b']));
rolls[0].color='#ffffff';assert.throws(()=>library.resolve('demo',slots));
assert.equal(library.change({op:'favorite',id:'demo',favorite:true})[0].favorite,true);
console.log('OK: archived settings, integrity, bounds, favorite and spool order');
