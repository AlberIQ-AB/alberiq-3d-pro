// A start option is not a readback of the active bed mesh. Require a new
// baseline after every trial. Never infer first-layer quality from elapsed time.
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'

// Use the checked toolpaths, not the temperature label of a saved profile.
function bed123(file,hash){
 if(!/^Plate-[0-9a-f]{16}\.3mf$/.test(file))return
 try{
  const raw=readFileSync(new URL('./jobs/'+file.slice(6,22)+'.gcode',import.meta.url))
  if(createHash('sha256').update(raw).digest('hex')!==hash)return
  const targets=new Set()
  for(const line of raw.toString().split(/\r?\n/)){
   const cmd=line.split(';',1)[0].trim()
   if(!/^M1[49]0\b/i.test(cmd))continue
   const m=/^M1[49]0\s+S(\d+(?:\.\d+)?)$/i.exec(cmd)
   if(!m)return
   if(+m[1])targets.add(+m[1])
  }
  if(targets.size===1&&targets.has(75))return 75
 }catch{}
}
export function levelPlan122(j,h,grade,plate,revision,now,firmware,dismiss){
 const normal=why=>({level101:'Nivellering begärs före utskrift. '+why,trial122:null})
 const manual=!h?.start101&&dismiss?.run===h?.id&&dismiss?.file===h?.file&&!!dismiss
 const p=manual?dismiss:h?.start101
 if(!h||h.outcome!=='Klar'||h.partial!==false||grade?.grade!=='Godkänd')
  return normal('För snabbstart behövs en fullständig körning som du bedömt som godkänd i Historik.')
 if(grade.measure121?.fault===1||grade.measure121?.base<4)
  return normal('Kontrollera första lagret innan du använder jobbet som referens.')
 if(!p||(!manual&&p.leveling!==true)||!p.file||p.file!==h.file||!Number.isSafeInteger(h.id))
  return normal('Ett nytt referensjobb med registrerad nivellering behövs.')
 if(!['2.0.0','2.0.2'].includes(firmware)||p.firmware!==firmware)
  return normal('Du behöver en ny referens efter byte av firmware. Snabbstart stöds för 2.0.0 och 2.0.2.')
 if(firmware==='2.0.2'){
  if(manual)return normal('På 2.0.2 behövs en loggad start med ny nivellering.')
  if(![4,5].includes(grade.measure121?.base))return normal('Bedöm första lagret i Historik. Snabbstart kräver minst 4 av 5 på 2.0.2.')
 }
 if(!Number.isSafeInteger(h.end)||(!manual&&(!Number.isSafeInteger(p.at)||p.at<=0||p.at>h.id))||!(h.id>0&&h.id<=h.end&&h.end<=now&&now-h.end<=7200000))
  return normal('Referensjobbet måste ha avslutats inom de senaste två timmarna.')
 if(!plate||plate!==h.plate59||plate!==p.plate||!Number.isInteger(revision)||revision!==p.revision)
  return normal('Plattan eller rullplaceringen har ändrats.')
 if(!/^[a-f0-9]{64}$/.test(j.pathHash)||!/^[a-f0-9]{64}$/.test(grade.hash)||(!manual&&grade.hash!==p.hash))
  return normal('Referensens utskriftsbanor kan inte verifieras.')
 if(!Array.isArray(j.tools)||!j.tools.length||!Array.isArray(h.tools)||
    j.tools.some(t=>!t.spool||!Number.isInteger(t.toolId)||t.slotId!==t.toolId+1||
      !h.tools.some(prev=>['spool','slotId','toolId','slotColor'].every(k=>t[k]===prev[k]))))
  return normal('Munstycken och rullar måste vara oförändrade.')
 if(manual||j.pathHash!==p.hash||j.tools.length!==h.tools.length){
  if(bed123(h.file,grade.hash)!==75||bed123(j.filename,j.pathHash)!==75)
   return normal('Båda filerna måste ha verifierad bäddtemperatur 75 °C.')
  return {level101:'Samma platta och 75 °C. Alla valda munstycken användes i senaste godkända jobbet.'+
    (manual?' Startvalet saknas i loggen. Bekräfta själv att ny nivellering gjordes.':''),
    manual123:manual,trial122:h.id}
 }
 return {level101:'Godkänt omtryck inom två timmar.',trial122:h.id}
}

export function levelState122(job,get,mounts,firmware,now=Date.now()){
 const h=get('history',[])[0]
 if(firmware==='2.0.2'){
  const g=get('guard74')
  if(g?.firmware!==firmware||!Number.isSafeInteger(g.at)||g.at>now||now-g.at>22000||
     !Number.isSafeInteger(g.session124)||g.session124>g.at||!Number.isSafeInteger(h?.start101?.at)||
     h.start101.at<g.session124||h.start101.firmware!==firmware||!g.idle||g.timer!==0||get('active'))
   return {level101:'Nivellering begärs före utskrift. På 2.0.2 krävs en ny loggad referens efter uppdatering eller kontaktavbrott.',trial122:null}
 }
 const m=mounts(),dismiss=m.log?.some(e=>e.at>=h?.id)?null:get('dismiss123')
 return levelPlan122(job,h,get('printResults',{})[h?.id],get('center59')?.plate||'pei1',m.revision,now,firmware,dismiss)
}

// Recheck on the bridge, after file validation and just before /printGcode.
export function validTrial122(job,get,mounts,firmware,now=Date.now()){
 const a=get('request101')
 return !!(job&&a?.leveling===false&&a.file===job.filename&&a.hash===job.pathHash&&
  a.firmware===firmware&&a.revision===mounts().revision&&a.plate===(get('center59')?.plate||'pei1')&&
  Number.isSafeInteger(a.reference)&&a.at<=now&&now<=a.until&&a.until-a.at<=90000&&!get('active')&&
  levelState122(job,get,mounts,firmware,now).trial122===a.reference&&
  (get('history',[])[0]?.start101||a.manual123===true))
}

// Direct bridge launches (including chat) bypass launcher(). Record the
// actual default request before the watcher sees the new print.
export function direct123(j,firmware,get,put,mounts,at=Date.now()){
 if(!j||get('active'))throw Error('Printer busy or job missing')
 put('request101',{file:j.filename,at,hash:j.pathHash||j.sha256,revision:mounts().revision,
  plate:get('center59')?.plate||'pei1',firmware,leveling:true})
}
export function attach101(req,file,now){
 if(req?.file===file&&file&&req.at<=now&&now-req.at<1800000)return {...req}
}
// Derive a separate observation from the existing trace. Do not invent a
// first-layer timestamp when firmware jumps straight to a higher layer.
export function phaseTime122(r,get){
 const a=r.start101
 if(!a||a.file!==r.file||!Number.isSafeInteger(a.at)||a.at>r.id)return
 const [prep,print]=get('trace95:'+r.id,{})?.transitions||[]
 if(prep?.phase!=='prep'||prep.back||print?.phase!=='print'||print.back||
    prep.at!==r.id||!Number.isSafeInteger(print.at)||print.at<=prep.at||
    print.at-a.at>3600000||(r.end&&print.at>r.end))return
 return print.at-a.at
}
export function observe101(r,s,now){
 const a=r.start101
 if(!a||a.firstMs||a.missed)return
 const ms=now-a.at
 if(ms>=0&&ms<1800000){
  a.activeMs??=ms
  if(s.platTargetTemp>=50&&Number.isFinite(s.platTemp)&&Math.abs(s.platTemp-s.platTargetTemp)<=2)a.bedMs??=ms
  if(Array.isArray(s.nozzleTemps)&&s.nozzleTemps.some((v,i)=>Number.isFinite(v)&&s.nozzleTargetTemps?.[i]>=200&&Math.abs(v-s.nozzleTargetTemps[i])<=3))a.hotMs??=ms
 }
 if(s.status!=='printing'||!(s.printLayer>=1))return
 if(s.printLayer!==1||now<a.at||now-a.at>=1800000)a.missed=true
 else a.firstMs=now-a.at
}
