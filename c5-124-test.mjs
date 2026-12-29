import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {execFileSync,spawnSync} from 'node:child_process'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import vm from 'node:vm'
import {observe,power74} from './c5-power74.mjs'
import {levelState122,validTrial122} from './c5-level101.mjs'
const read=f=>fs.readFileSync(new URL(f,import.meta.url),'utf8')
const firmware='2.0.2',ready={status:'ready',firmwareVersion:firmware,lightStatus:'open',printFileName:'',
 printProgress:0,printLayer:0,targetPrintLayer:0,currentPrintSpeed:0,printDuration:0,estimatedTime:0,
 nozzleTemps:[23,24,24,24],nozzleTargetTemps:[0,0,0,0],platTemp:22,platTargetTemp:0,chamberTemp:21,
 chamberTargetTemp:0,coolingFanSpeed:0,chamberFanSpeed:0,internalFanStatus:'close',externalFanStatus:'close',
 errorCode:'',autoShutdown:'close',autoShutdownTime:0}
test('2.0.2 requires an uninterrupted monitored session and a scored first layer',()=>{
 const file='Plate-'+'a'.repeat(16)+'.3mf',hash='b'.repeat(64),plate='pei1',revision=3
 const tools=[{toolId:0,slotId:1,slotColor:'#1B1B1B',spool:'a'}]
 const start101={at:20000,file,leveling:true,hash,firmware,revision,plate}
 const h={id:21000,end:40000,file,tools,plate59:plate,partial:false,outcome:'Klar',start101}
 const grade={grade:'Godkänd',measure121:{base:4},hash}
 const job={filename:file,pathHash:hash,tools}
 const db={history:[h],printResults:{21000:grade},guard74:observe(null,ready,null,null,10000),
  request101:{at:49000,until:99000,file,hash,plate,firmware,leveling:false,reference:h.id,revision}}
 const get=k=>db[k],mounts=()=>({revision})
 const plan=(now=50000)=>levelState122(job,get,mounts,firmware,now).trial122
 const valid=()=>validTrial122(job,get,mounts,firmware,50000)
 db.guard74=observe(db.guard74,{...ready,status:'printing'},null,h,30000)
 db.guard74=observe(db.guard74,ready,h,null,47000)
 assert.equal(plan(),h.id);assert.equal(valid(),true)
 assert.equal(plan(71000),null)
 for(const base of [1,3,6,undefined,'4']){grade.measure121.base=base;assert.equal(valid(),false)}
 grade.measure121.base=5
 for(const change of [{leveling:false},{firmware:'2.0.0'},{at:5000}]){
  h.start101={...start101,...change};assert.equal(plan(),null)
 }
 delete h.start101;db.dismiss123={...start101,run:h.id};assert.equal(valid(),false)
 h.start101=start101
 for(const update of [{status:'paused'},{errorCode:1},{autoShutdown:'open',autoShutdownTime:30},{firmwareVersion:'2.0.0'}]){
  const tmp=db.guard74;db.guard74=observe(tmp,{...ready,...update},h,null,49000)
  assert.equal(valid(),false);db.guard74=tmp
 }
 db.guard74=observe(db.guard74,ready,h,null,75000);assert.equal(plan(75001),null)
 db.guard74=observe(null,ready,h,null,49000);assert.equal(valid(),false)
})
test('cold 26 W and 24 W inhibit timer, separate light observations and reject changed firmware',async()=>{
 let t=1000,w=26.3,s={...ready},guard,commands=0
 const p=power74({get:k=>k==='guard74'?guard:k==='history'?[]:null,now:()=>t,readStatus:async()=>s,
  outlet:{read:async()=>({on:true,watts:w})},setTimer:async()=>{commands++}})
 async function tick(){t+=10000;guard=observe(guard,s,null,null,t);await p.poll()}
 for(let i=0;i<14;i++)await tick()
 assert.equal(p.view().phase,'watts');assert.equal(p.view().idle124.mean,26.3);assert.ok(!p.timerView().key)
 s.lightStatus='close';w=24.1;await tick();assert.equal(p.view().idle124,undefined)
 await tick();await tick();assert.equal(p.view().idle124.mean,24.1);assert.ok(!p.timerView().key)
 w=11;await tick();const key=p.timerView().key;assert.ok(key)
 s.firmwareVersion='2.0.0'
 await assert.rejects(p.timer({key,minutes:30,confirm:true}));assert.equal(commands,0)
 await tick();assert.equal(p.view().seconds,0);assert.ok(!p.timerView().key)
})
test('panel shows 2.0.2, explicit slots, safe text and opt-in only after a reference',()=>{
 const src=read('c5-app.js'),ctx=vm.createContext({esc:s=>s.replaceAll('<','&lt;')})
 vm.runInContext(src.slice(src.indexOf('function levelForm122'),src.indexOf('function bindLevel122')),ctx)
 const details={firmware,mapping124:[{toolId:3,slotId:4,name:'<vit>'}]}
 const form=ctx.levelForm122(details)
 assert.match(form,/2\.0\.2/);assert.match(form,/T3 → M4 &lt;vit/);assert.doesNotMatch(form,/name="levelTrial"/)
 assert.match(ctx.levelForm122({...details,trial122:123}),/name="levelTrial"/)
})
test('2.0.2 lamp commands write once, verify, handle ignored action and repeated calls',t=>{
 const dir=fs.mkdtempSync(join(tmpdir(),'lamp124-'))
 t.after(()=>fs.rmSync(dir,{force:true,recursive:true}))
 if(spawnSync('pwsh',['-NoProfile','-Version']).error?.code==='ENOENT'){t.skip('PowerShell unavailable');return}
 const policy=join(dir,'private.json')
 fs.writeFileSync(policy,JSON.stringify({control:false}))
 fs.writeFileSync(join(dir,'bridge.ps1'),read('Creator5Pro.ps1').replaceAll('Invoke-RestMethod','Invoke-Fake'))
 const blocked=spawnSync('pwsh',['-NoProfile','-NonInteractive','-File','./bridge.ps1','LightOn'],{cwd:dir,encoding:'utf8'})
 assert.notEqual(blocked.status,0)
 assert.match(blocked.stderr,/Printer control disabled/)
 fs.writeFileSync(policy,JSON.stringify({control:true}))
 fs.writeFileSync(join(dir,'credential.json'),JSON.stringify({user:[10,0,0,1].join('.') + '|test',checkCode:'fixture'}))
 const out=execFileSync('pwsh',['-NoProfile','-NonInteractive','-Command',`
 $ErrorActionPreference='Stop'
 $global:s=@{pid='41';firmwareVersion='2.0.2';nozzleTemps=@(23,24,24,24);status='ready';errorCode='';lightStatus='open'}
 $global:calls=0
 function Start-Sleep {}
 function Invoke-Fake {
  $url=$args[[array]::IndexOf($args,'-Uri')+1]
  if($url.EndsWith('/checkCode')){return @{code=0}}
  if($url.EndsWith('/detail')){return @{code=0;detail=$global:s}}
  if(!$url.EndsWith('/control')){throw 'Wrong endpoint'}
  $global:calls++
  $p=($args[[array]::IndexOf($args,'-Body')+1]|ConvertFrom-Json).payload
  if($p.cmd -cne 'lightControl_cmd'){throw 'unexpected command'}
  if(!$ignore){$global:s.lightStatus=$p.args.status}
  return @{code=0}
 }
 foreach($cmd in 'LightOff','LightOff','LightOn'){
  $r=& ./bridge.ps1 $cmd
  if($r.lightStatus -ne $(if($cmd -eq 'LightOff'){'close'}else{'open'})){throw 'wrong state'}
 }
 if($calls -ne 2){throw 'unexpected calls'}
 $ignore=$true
 try {& ./bridge.ps1 LightOff;throw 'ignored'}catch{if($_.Exception.Message -notlike '*unconfirmed*'){throw}}
 if($calls -eq 3){'verified'}
 `],{cwd:dir,encoding:'utf8'})
 assert.equal(out.trim(),'verified')
})


const s=fs.readFileSync(new URL('./c5-app.js',import.meta.url),'utf8')
test('queue edits leave history intact and reject stale edits, running and launching jobs',()=>{
 const j={job:'test',stage:'Överförd',rev100:0,folder100:'queue'}
 const state={priority:['test','other'],center59:{list:['other','test'],rev:9},history:[1]}
 const edit=()=>move100({job:'test',from:j.stage,to:'later',rev:0},{get:k=>state[k],put:(k,v)=>state[k]=v,atomic:f=>f(),queue:()=>[j]})
 launching100.add(j.job);assert.throws(edit);launching100.clear()
 edit()
 assert.deepEqual(state.center59,{list:['other'],rev:10})
 assert.deepEqual(state.folders100.test,{to:'later',rev:1})
 assert.deepEqual(state.priority,['other']);assert.deepEqual(state.history,[1])
 j.rev100=1;assert.throws(edit);j.rev100=0
 for(j.stage of ['Pågår','Start begärd','Klar'])assert.throws(edit)
})

import {move100,launching100} from './c5-queue100.mjs'

import {sample} from './c5-demo.mjs'
import {products110} from './c5-products110.mjs'
test('simulator uses the real policy and has no live job or start nonce',()=>{
 const rows=sample().overview.rehearsal
 assert.deepEqual(rows.map(x=>x.eligible),[true,false,false])
 assert.deepEqual(rows[0].tools.map(t=>t.slotId),[1,4])
 assert.ok(rows.every(x=>!x.job&&!x.nonce))
})
test('product catalog starts empty, keeps revisions and requires a real plate',()=>{
 const db={},store={get:(k,d)=>db[k]??d,put:(k,v)=>db[k]=v,atomic:f=>f(),queue:()=>[{job:'plate'}]}
 const view=()=>products110({action:'view'},store)
 assert.deepEqual(view().list,[])
 const spec={action:'save',name:'Bracket',note:'Flat',checks:'Fit',supplies:'Bolt',assembly:'Insert',lines:[{job:'plate',units:1}]}
 assert.throws(()=>products110({...spec,lines:[]},store))
 const first=products110(spec,store)
 products110({...spec,...first,note:'Revised'},store)
 assert.equal(view().p.rev,2)
 assert.equal(view().p.lines[0].approved,false)
 assert.equal(products110({action:'view',...first},store).p.note,'Flat')
})

import {idleSummary,idleSeries} from './c5-power74.mjs'
test('read-only idle series discards stale, duplicate, busy and mixed-light samples',()=>{
 const g={ready:true,phase:'stable',timer:0,since:10,light:'open'}
 let rows=[]
 for(let i=1;i<=21;i++)rows=idleSeries(rows,g,{at:i*10000,watts:i},i*10000)
 assert.equal(idleSummary(rows,g,210000).mean,11.5)
 assert.equal(idleSummary(rows,g,231000),null)
 assert.equal(idleSeries(rows,g,{at:210000,watts:20},211000),rows)
 assert.equal(idleSeries(rows,{...g,light:'close'},{at:220000,watts:20},220000).length,1)
 assert.deepEqual(idleSeries(rows,{...g,ready:false},{at:220000,watts:20},220000),[])
})
