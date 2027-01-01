import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const js=readFileSync(new URL('./c5-app.js',import.meta.url),'utf8');
const lib=(a,b)=>js.slice(js.indexOf('function '+a+'('),js.indexOf('function '+b+'('));
const tools=lib('detector137','pilot137')+lib('lab148','study148')+lib('seconds48','timing48')+lib('plans149','result150')+lib('metrics136','plate136');
const {replay147,lab148,plans149,compare149,rank150}=runInNewContext(tools+';({replay147,lab148,plans149,compare149,rank150})');
function trace(change,second=true){
 return Array.from({length:16},(_,i)=>({
  at:i*1500,layer:4,marks:i===6?[[0,30],[1,30]]:[],
  frames:[0,1].map(v=>!second&&v?null:{hash:i,tiles:Array.from({length:126},(_,k)=>[100+(i>=9&&change&&[30,31].includes(k)?27:0),3,0])})
 }));
}
test('local disappearance, paired confirmation, one camera fallback and clean control',()=>{
 const labels=[{kind:'shift',at:13500}];
 const a=replay147(trace(true),labels);
 assert.equal(a.rows[0].delays[0],4500);
 assert.equal(a.rows[2].delays[0],1500);
 assert.equal(replay147(trace(true,false),labels).rows[2].delays[0],4500);
 assert.equal(replay147(trace(false),[]).rows[2].falsePerHour,0);
 assert.equal(replay147(trace(false),labels).rows[2].missed,1);
});
test('blocked, stale, global lighting, missing layers and reset interrupt local evidence',()=>{
 for(const mode of ['blocked','freeze','light','layer','reset']){
  const t=trace(true);
  if(mode==='reset')t[8].clear=true;
  for(const s of t.slice(9)){
   if(mode==='layer')s.layer=2;
   for(const f of s.frames){
    if(mode==='freeze')f.hash=8;
    if(mode==='light')f.tiles.forEach(p=>p[0]=127);
    if(mode==='blocked')f.tiles.forEach(p=>p[0]=0);
   }
  }
  assert.equal(replay147(t,[]).rows[2].falseCount,0,mode);
 }
});
test('mesh envelope includes arcs and edge clipping, purge requires matching changes',()=>{
 const sim={changes:2,tower88:{comparable:true,grams:.15,toolMoves:2,seconds:10,purgeSeconds:4}};
 const x=lab148([[0,40,20,20,40,20,20,true]],sim,{switches:[{layer:2,at:2,role:'wall',heat:240}]});
 assert.equal(x.grids[0].w,45);assert.equal(x.grids[0].h,45);
 assert.equal(x.purge[1].budget,1);assert.equal(x.purge.at(-1).net,0);
 assert.equal(x.restarts,1);assert.equal(x.hot,1);
 assert.equal(lab148([[0,-1,1,2,2]],sim).grids.length,0);
 assert.equal(lab148(null,{...sim,changes:1}).purge.length,0);
});
const items=[0,1].map(tool=>({tool,angle:0,x:null,y:null}));
function fixture(){
 const ts=plans149(items,'standard',false,false,false);
 for(const t of ts)t.x={time:t.mode==='quick'?'5m':'10m',hash136:'fixture',
  parts136:t.parts.map((p,i)=>({...p,source:'part'+p.tool,left:i*20,front:0,w:8,h:10})),
  info:{cost:1,level:'OK',contact:{area:1},rolls:t.parts.map(p=>({id:p.tool,grams:5,remaining:20})),
   sim85:{loss:1,changes:t.parts.length-1,access135:{}},foot97:{area:50,patches:[{width:3,depth:3}]}}};
 return ts;
}
test('tool and source binding, pinned placements, splits and historical reconciliation',()=>{
 const ts=fixture();
 assert.equal(plans149(items,'plus',true,false,false).some(t=>t.kind==='pack'||t.kind==='turn'||t.mode!=='plus'),false);
 assert.equal(plans149([{...items[0],x:2,y:3}],'standard',false,false,false).length,3);
 ts[1].x.parts136[0].source='other';
 const a=compare149(ts,2,{jobs:[{pathHash:'fixture',filename:'a'}],history:[{start:1,end:3001,used:6,file:'a',outcome:'Klar',energy:{last:1,kWh:.01}}]});
 assert.equal(a.skipped.length,1);assert.equal(a.rows.at(-1).kind,'split');
 assert.equal(a.rows.at(-1).seconds,1200);assert.equal(a.rows[0].actual,3);assert.equal(a.rows[0].wh,10);
 assert.equal(a.rows.find(t=>t.kind==='order').list[0].parts[0].tool,1);
});
test('economy abstains on missing data, preserves negative prices and excludes risky results',()=>{
 const ts=fixture(),rows=compare149(ts,2,{}).rows;
 assert.equal(rank150(rows)[3],null);
 assert.equal(rank150(rows)[0].mode,'premium');assert.equal(rank150(rows)[2].mode,'quick');
 rows.forEach((v,i)=>v.schedule={current:i?1:-1});
 assert.equal(rank150(rows)[3].kind,'base');
 rows[0].risk=['stock'];
 assert.notEqual(rank150(rows)[3].kind,'base');
 rows.forEach(v=>v.risk=['partial']);
 assert.ok(rank150(rows).every(x=>!x));
});
test('assistant calls trial-only slicing and never queues or actuates',()=>{
 const block=js.slice(js.indexOf("el('suite150').onclick"),js.indexOf("el('compare136').onclick"));
 assert.match(block,/run\(false,true,label/);
 assert.doesNotMatch(block,/queue-plate|launch|\/start|control\(/);
});
test('closing a comparison stops after the in-flight trial without queue changes',async()=>{
 const controls={suite150:{},quality59:{value:'standard'},surface54:{},lock81:{},support136:{}};
 const output={},msg={},box={isConnected:true,after(){}},choose43={open:true},calls=[];
 const data={mounts:{revision:1},center59:{rev:2},jobs:[1,2]};
 const roll={id:'a',remaining:50};
 const block=js.slice(js.indexOf("el('suite150').onclick"),js.indexOf("el('compare136').onclick"));
 runInNewContext(block,{
  items:[items[0]],label134:s=>s,plans149,box,choose43,data,msg,out:output,rev:1,revision59:2,
  slots:[roll],sensed:()=>'PETG',mounted:()=>roll,read103:()=>null,read120:()=>({}),reset(){},
  el:k=>controls[k],document:{createElement:()=>({remove(){}})},
  run:async(...a)=>{calls.push(a);choose43.open=false}
 });
 await controls.suite150.onclick();
 assert.equal(calls.length,1);assert.equal(calls[0][1],true);assert.ok(calls[0][2]);
 assert.match(msg.textContent,/stoppad/);assert.equal(box.inert,false);assert.deepEqual(data.jobs,[1,2]);
});
