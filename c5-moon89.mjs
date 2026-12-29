// Standalone read-only decoder. No network, hardware, queues or persistence.
// The switch names and polarity below belong only to the fixture, never assume them on a device.
export const tools89=['extruder','extruder1','extruder2','extruder3']
const doors=['gcode_button demo_front','gcode_button demo_top']
export const fields89=['webhooks','print_stats','toolhead','exclude_object',...tools89,...doors]
const unique=a=>new Set(a).size===a.length
const validNames=a=>Array.isArray(a)&&a.length<=1000&&a.every(x=>typeof x==='string'&&x.trim()&&x.length<=256)&&unique(a)
const empty=reason=>({source:'simulation',canControl:false,canSkip:false,status:'unknown',reason,tools:[],doors:[],objects:[],issues:[reason]})
export function reader89(){
 let last=null,cache=null,stamp=null
 function drop(reason){cache=null;stamp=null;return empty(reason)}
 function read(msg,now){
  if(!Number.isFinite(now)||!msg)return drop('Frånkopplad')
  if(stamp!==null&&(now<stamp||now-stamp>5000))drop('För gammal')
  const event=msg.result?.eventtime,s=msg.result?.status
  if(!Number.isFinite(event)||event<0||!s||typeof s!=='object'||Array.isArray(s))return drop('Ogiltigt svar')
  if(last!==null&&event<=last)return drop('Upprepad eller äldre avläsning')
  if(s.webhooks?.state!=='ready')return drop('Klipper ej redo')
  const state=s.print_stats?.state
  if(!['standby','printing','paused','complete','cancelled','error'].includes(state))return drop('Okänd jobbstatus')
  const issues=[],active=tools89.indexOf(s.toolhead?.extruder)
  if(active<0)issues.push('Okänt aktivt verktyg')
  const tools=tools89.map((name,i)=>{
   const temp=s[name]?.temperature
   if(!Number.isFinite(temp))issues.push('M'+(i+1)+' saknar temperatur')
   return {id:i,slot:i+1,temp:Number.isFinite(temp)?temp:null,active:active===i}
  })
  const values=doors.map((k,i)=>{
   const v=s[k]?.state,closed=v==='PRESSED'
   if(!closed)issues.push((i?'Topplucka':'Frontlucka')+(v==='RELEASED'?' öppen':' okänd'))
   return closed?'Stängd':v==='RELEASED'?'Öppen':'Okänd'
  })
  const o=s.exclude_object,names=Array.isArray(o?.objects)?o.objects.map(p=>p?.name):null
  const valid=validNames(names)&&validNames(o.excluded_objects)&&o.excluded_objects.every(n=>names.includes(n))&&
    (o.current_object===null||names.includes(o.current_object)&&!o.excluded_objects.includes(o.current_object))
  if(!valid)issues.push('Okänd eller tvetydig objektlista')
  if(state==='error')issues.push('Jobbet rapporterar fel')
  stamp=now;last=event
  cache={source:'simulation',canControl:false,canSkip:false,status:state,tools,doors:values,issues,
   objects:valid?names.map(name=>({name,current:o.current_object===name,excluded:o.excluded_objects.includes(name)})):[]}
  return cache
 }
 return {read,disconnect:()=>{last=null;return drop('Frånkopplad')},at:now=>cache&&Number.isFinite(now)&&now>=stamp&&now-stamp<=5000?cache:drop('Ingen färsk avläsning')}
}
export function fixture89(active=0,eventtime=12){
 const status={webhooks:{state:'ready'},print_stats:{state:'printing',filename:'Demo.3mf'},toolhead:{extruder:tools89[active]},
  exclude_object:{objects:[{name:'Del_A'},{name:'Del_B'}],current_object:'Del_A',excluded_objects:['Del_B']}}
 doors.forEach(k=>status[k]={state:'PRESSED'})
 tools89.forEach((k,i)=>status[k]={temperature:active===i?235:30+i})
 return {result:{eventtime,status}}
}
export function scenarios89(){
 const cases=[]
 const run=(name,edit,active=0)=>{
  const r=reader89(),m=fixture89(active)
  edit?.(m.result.status)
  cases.push({name,...r.read(m,0)})
 }
 tools89.forEach((_,i)=>run('Aktivt verktyg T'+i+' → M'+(i+1),null,i))
 run('Frontlucka öppen',s=>s[doors[0]].state='RELEASED')
 run('Topplucka öppen',s=>s[doors[1]].state='RELEASED')
 run('Luckgivare saknas',s=>delete s[doors[0]])
 run('Saknad temperatur',s=>delete s.extruder3)
 run('Okänt verktyg',s=>s.toolhead.extruder='extruder4')
 run('Dubbla objektnamn',s=>s.exclude_object.objects.push({name:'Del_A'}))
 run('Pausat jobb',s=>s.print_stats.state='paused')
 run('Klipper avstängd',s=>s.webhooks.state='shutdown')
 const r=reader89()
 r.read(fixture89(),0)
 cases.push({name:'Inget nytt svar på sex sekunder',...r.at(6000)})
 r.read(fixture89(0,13),7000)
 cases.push({name:'Äldre svar kommer sent',...r.read(fixture89(2,11),7100)})
 r.read(fixture89(0,14),7200)
 cases.push({name:'Tappad anslutning',...r.disconnect()})
 cases.push({name:'Ny anslutning efter omstart',...r.read(fixture89(3,1),7300)})
 return cases
}
