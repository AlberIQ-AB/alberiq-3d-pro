(()=>{
const el=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[<>&"']/g,t=>'&#'+t.charCodeAt(0)+';');
const fmt=n=>Number(n).toLocaleString(C5.locale,{maximumFractionDigits:2}),kr=n=>n==null?'Pris saknas':fmt(n)+' kr',dt=t=>new Date(t).toLocaleString(C5.locale,{timeZone:C5.zone,month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});
const grid=document.querySelector('main>.grid');
grid.insertAdjacentHTML('beforebegin','<nav id="tabs"></nav><div id="notices" hidden></div><div id="extra" hidden></div><div id="toast" role="status" hidden></div>');
const tabs={home:'Översikt',queue:'Utskrifter',rolls:'Filament',history:'Historik',events:'Notiser'};
const R={Speed:['Hastighet %',30,100,100],Cooling:['Modellfläkt %',0,100,60],Nozzle:['Munstycke 1 °C',230,250,240],Bed:['Byggplatta °C',65,85,75]};
const icons={
 home:'M3 3h7v8H3z M14 3h7v5h-7z M3 15h7v6H3z M14 12h7v9h-7z',
 queue:'m12 2 9 5-9 5-9-5z M3 7v10l9 5 9-5V7 M12 12v10 M7.5 4.5l9 5',
 rolls:'M6 4h12v16H6z M3 3h3v18H3z M18 3h3v18h-3z M9 7v10m3-10v10m3-10v10',
 history:'M3 4v6h6 M3 10a9 9 0 1 1 1 7 M12 7v5l4 2',
 events:'M5 10a7 7 0 0 1 14 0v4l2 3H3l2-3z M10 21h4',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0 M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
 moon:'M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z',
 head:'M6 3h12v4H6zM7 10h10v5l-4 4h-2l-4-4zM12 19v3',
 bolt:'M14 2 4 14h7l-1 8 10-12h-7z',
 chart:'M3 3v18h18M6 15l5-6 4 3 6-8',
 sliders:'M3 7h5m4 0h9M3 17h10m4 0h4M8 5h4v4H8zM13 15h4v4h-4z'
};
const svg=n=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[n]+'"/></svg>';
document.body.classList.add('v4');
// Keep the tab bar outside the scrolling surface on mobile, including standalone iOS.
const phoneLayout=window.matchMedia('(max-width:900px)');
const mainPane=grid.parentElement;
const scroller=()=>phoneLayout.matches?mainPane:window;
function layoutTabs(){
 const nav=el('tabs');
 if(phoneLayout.matches)mainPane.after(nav);
 else el('notices').before(nav);
}
layoutTabs();
phoneLayout.addEventListener('change',layoutTabs);

el('tabs').setAttribute('aria-label','Huvudmeny');
el('tabs').innerHTML=Object.entries(tabs).map(([v,n])=>'<button data-tab="'+v+'">'+svg(v)+'<span>'+n+'</span></button>').join('');
const themeBtn=document.createElement('button');
themeBtn.id='theme';
el('sync').after(themeBtn);
function theme(dark){
 document.body.dataset.theme=dark?'dark':'light';
 document.querySelector('meta[name=theme-color]').content=dark?'#0c141b':'#f1f5f7';
 themeBtn.innerHTML=svg(dark?'sun':'moon');
 themeBtn.title=dark?'Välj ljust läge':'Välj mörkt läge';
 themeBtn.setAttribute('aria-label',themeBtn.title);
}
const scheme=matchMedia('(prefers-color-scheme: dark)');
let mode;
try{mode=localStorage.getItem('c5-theme')}catch{}
theme(mode?mode==='dark':scheme.matches);
scheme.addEventListener('change',()=>{if(!mode)theme(scheme.matches)});
themeBtn.onclick=()=>{
 theme(document.body.dataset.theme!=='dark');
 mode=document.body.dataset.theme;
 try{localStorage.setItem('c5-theme',mode)}catch{}
};
const leftStack=el('video').parentElement,rightStack=el('telemetry').parentElement;
el('jobcard').querySelector('.stats').classList.add('timing');
el('jobcard').insertAdjacentHTML('afterbegin','<div class="eyebrow">Aktuellt jobb</div>');
el('jobcard').querySelector('.timing small').textContent='Tid kvar';
el('telemetry').querySelector('h2').innerHTML=svg('head')+'Munstycken';
el('telemetry').querySelector('.row small').textContent='Nu / mål · °C';
el('telemetry').querySelector('.stats').before(el('slots'));
el('frame').alt='Kamera i skrivaren';
el('pause').setAttribute('aria-label','Pausa eller återuppta kamerabilden');
const slots=el('slots');
const mounted=n=>data?.rolls.find(r=>r.id===data.mounts?.slots[n-1]);
const position=id=>(data?.mounts?.slots.indexOf(id)??-1)+1;
const dot43=r=>'<i class="swatch" style="background:'+r.color+'"></i>';
function sensed(n,s=state){
 const f=s?.slots?.find(t=>t.slotId===n);
 if(!f||document.body.classList.contains('stale'))return null;
 return f.hasFilament?f.materialName||'Laddad':'Tom';
}
function mismatch(n,r,s=state){
 const actual=sensed(n,s);
 return actual&&r&&actual!=='Laddad'&&actual.toUpperCase()!==r.type;
}
function toolheads(s){
 const temp=(n,t)=>Number.isFinite(n)?Math.round(n)+'°'+(t>0?'<small>mål '+Math.round(t)+'°</small>':''):'–';
 slots.innerHTML=[1,2,3,4].map(n=>{
  const r=mounted(n),actual=sensed(n,s);
  const label=r?dot43(r)+esc(r.type):esc(actual||'–');
  const msg=mismatch(n,r,s)?'Kontrollera':r?fmt(r.remaining)+' g':'Välj rulle';
  return '<button type="button" class="toolhead '+(r?'loaded':'')+'" data-head="'+n+'" aria-label="Munstycke '+n+' · '+esc(r?.name||label)+' · välj rulle"><div>'+svg('head')+'<b>'+n+'</b></div><strong>'+temp(s?.nozzleTemps?.[n-1],s?.nozzleTargetTemps?.[n-1])+'</strong><span>'+label+'</span><small class="pick43">'+msg+'</small></button>';
 }).join('');
}
const choose43=document.createElement('dialog');
choose43.id='chooser43';choose43.setAttribute('aria-labelledby','title43');
document.body.append(choose43);
function stockInfo(r){
 return fmt(r.remaining)+' g kvar · '+(r.price==null?'Pris saknas':money(r.remaining*r.price/r.grams)+' kvar');
}
function panel43(){
 return '<section id="heads43"><h2>'+svg('head')+'Munstycken</h2><p>Tryck för att välja eller flytta en rulle.</p>'+[1,2,3,4].map(n=>{
  const r=mounted(n);
  return '<button class="pickRow43" data-head="'+n+'"><b>M'+n+'</b><span>'+(r?dot43(r)+esc(r.name):'Välj rulle')+'<small>'+(r?stockInfo(r):'Ingen rulle vald')+'</small><small class="sense43" data-sense="'+n+'"></small></span><b>›</b></button>';
 }).join('')+'</section>';
}
function sensors43(){
 document.querySelectorAll('[data-sense]').forEach(x=>{
  const n=+x.dataset.sense;
  x.textContent='Skrivaren · '+(sensed(n)||'uppgift saknas')+(mismatch(n,mounted(n))?' · Kontrollera!':'');
  x.classList.toggle('warn43',!!mismatch(n,mounted(n)));
 });
}
function trail43(){
 const b=data.backup;
 return '<section><h2>Rullbyten och spill</h2>'+(data.mounts?.log.slice(0,20).map(e=>item(e.waste?'Spill · '+fmt(e.waste)+' g · '+kr(e.cost):'M'+e.slot+' · '+(e.name||'Rulle borttagen'),dt(e.at)+(e.waste?' · '+e.name:(e.from?' · från M'+e.from:'')+(e.removed?' · tog bort '+e.removed:'')))).join('')||'<small>Inga byten registrerade.</small>')+'</section>'+
 '<section><h2>Säkerhetskopia</h2><p>'+(b?'Provåterställd '+dt(b.at)+' · '+b.copies+' av 28 kopior på servern':'Ingen verifierad kopia ännu.')+'</p>'+(b&&Date.now()-b.at>7*3600000?'<strong class="warn43">Kontrollera säkerhetskopieringen.</strong>':'')+'</section>';
}
function chooser(title,content){
 choose43.innerHTML='<div class="row"><h2 id="title43">'+esc(title)+'</h2><button autofocus type="button" data-exit>Stäng</button></div>'+content+'<p role="status"></p>';
 choose43.querySelector('[data-exit]').onclick=()=>choose43.close();
 if(!choose43.open)choose43.showModal();
 choose43.scrollTop=0;
}
async function commit43(a,revision){
 if(choose43.dataset.busy)return;
 choose43.dataset.busy='1';
 try{
  const result=await api('mount',{...a,revision});
  data.mounts=result;
  choose43.close();await refresh();
  if(tab==='rolls')inventory(el('extra'));
  if(tab==='home')toolheads(state);
  toast(a.action==='waste'?'Spill registrerat.':'Rullvalet är sparat i appen.');
 }catch(err){choose43.querySelector('[role=status]').textContent=err.message;await refresh()}
 finally{delete choose43.dataset.busy}
}
function selectHead(n){
 if(!data)return;
 const revision=data.mounts.revision,current=mounted(n);
 const options=data.rolls.filter(r=>r.remaining>0||r===current);
 chooser('Munstycke '+n,'<p>Skrivaren visar '+esc(sensed(n)||'ingen aktuell uppgift')+'. Valet ändrar bara appens lager. Byt filament fysiskt vid skrivaren.</p>'+
 (data.active?'<p>Rullvalet är låst under utskrift.</p>':'')+
 options.map(r=>'<button class="pickRow43" data-pick="'+r.id+'" '+(data.active||!r.remaining?'disabled':'')+'>'+dot43(r)+'<span>'+esc(r.name)+'<small>'+esc(r.type)+' · '+stockInfo(r)+'</small><small>'+(r===current?'✓ Vald':position(r.id)?'Flytta från M'+position(r.id):'Välj')+(mismatch(n,r)?' · Avviker från skrivaren':'')+'</small></span></button>').join('')+
 (!options.length?'<p>Lägg till en rulle under Filament.</p>':'')+
 (current&&!data.active?'<button data-pick="">Ta bort koppling</button>':''));
 choose43.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>{
  const id=b.dataset.pick||null,r=options.find(t=>t.id===id);
  if(current&&id===current.id){choose43.close();return}
  if((current||position(id)&&id||mismatch(n,r))&&!confirm((id?'Koppla '+r.name+(position(id)?' från M'+position(id):'')+' till M'+n+'?':'Ta bort kopplingen på M'+n+'?')+(current&&id?' '+current.name+' blir ledig.':'')+(mismatch(n,r)?' Kontrollera materialet vid skrivaren.':'')))return;
  commit43({action:'assign',slot:n,id},revision);
 });
}
function rollActions(r){
 const n=position(r.id);
 return '<small>'+(n?'Munstycke '+n:'Ej kopplad')+' · '+stockInfo(r)+'</small><div class="actions"><button data-card43="'+r.id+'">QR och plats</button><button data-waste="'+r.id+'">Spill</button></div>';
}
function card43(r){
 if(!r)return toast('Rullen hittades inte.');
 chooser(r.name,'<div class="qr43"><img alt="QR-kod för rullen" src="/creator5/roll-qr/'+r.id+'"><p>'+esc(r.type)+' · '+stockInfo(r)+'</p><small>Skanna med mobilkameran för att öppna rullen via Tailscale.</small></div><p>Välj munstycke</p><div class="actions">'+[1,2,3,4].map(n=>'<button class="'+(position(r.id)===n?'prime':'')+'" data-to="'+n+'">M'+n+'</button>').join('')+'</div>');
 choose43.querySelector('img').onerror=()=>{choose43.querySelector('[role=status]').textContent='QR-koden kunde inte skapas.'};
 choose43.querySelectorAll('[data-to]').forEach(b=>b.onclick=()=>{selectHead(+b.dataset.to);choose43.querySelector('[data-pick="'+r.id+'"]')?.focus()});
}
function waste43(r){
 const revision=data.mounts.revision;
 chooser('Registrera spill','<p>'+esc(r.name)+' · '+stockInfo(r)+'</p><form>'+numeric('loss','Spill, g','',r.remaining,.01)+'<button class="prime">Dra av från rullen</button></form>');
 choose43.querySelector('form').onsubmit=e=>{
  e.preventDefault();const grams=+e.target.elements.loss.value;
  if(confirm('Registrera '+fmt(grams)+' g spill för '+r.name+'?'))commit43({action:'waste',id:r.id,previous:r.remaining,grams},revision);
 };
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||!data)return;
 const {head,card43:id,waste}=b.dataset;
 if(head&&!C5.demo)selectHead(+head);
 if(id)card43(data.rolls.find(r=>r.id===id));
 if(waste)waste43(data.rolls.find(r=>r.id===waste));
});
function deep43(){
 const match=location.hash.match(/^#rolls\/([a-z0-9-]{1,48})$/);
 if(!match||!data)return;
 setTab('rolls');history.replaceState(null,'','#rolls');
 card43(data.rolls.find(r=>r.id===match[1]));
}
function prefer43(){
 const picker=el('spool'),r=mounted(1);
 if(r?.type==='PETG')picker.value=r.id;
 picker.insertAdjacentHTML('afterend','<small id="check43"></small>');
 const check=()=>{
  el('check43').textContent=!r?'Välj rulle för M1 före start.':picker.value!==r.id?'Annan rulle vald på M1. Kontrollera före start.':'Kopplad till M1 · '+fmt(r.remaining)+' g kvar';
 };
 picker.addEventListener('change',check);check();
}
function syncLayout(s){
 const on=!!s.printFileName||['printing','paused','pause','pausing','resuming'].includes(s.status);
 el('jobcard').classList.toggle('empty',!on);
 el('controls').querySelector('details').hidden=!on;
 el('controls').querySelector('h2').innerHTML=svg('sliders')+'Styrning';
 queueMicrotask(()=>toolheads(s));
}
window.addEventListener('printer',e=>syncLayout(e.detail));
el('video').insertAdjacentHTML('afterend','<section id="controls"><div class="row"><h2>Styrning</h2><small id="speed"></small></div><div id="commands" class="actions"></div><details><summary>Justera pågående PETG-utskrift</summary><p>Värdena gäller det aktiva jobbet. Utskriftsfilen kan ändra dem igen.</p><div class="fields">'+Object.entries(R).map(([k,[name,min,max,v]])=>'<label>'+name+'<input id="set'+k+'" type="number" step="1" min="'+min+'" max="'+max+'" value="'+v+'"><button data-act="'+k+'" disabled>Ställ in</button></label>').join('')+'</div></details></section>');
let data,tab='home',state,hideTimer,busy=false,reg;
function toast(msg){el('toast').textContent=msg;el('toast').hidden=false;clearTimeout(hideTimer);hideTimer=setTimeout(()=>el('toast').hidden=true,6500)}
async function api(path,a,raw){
 const opt={headers:{'X-Panel':'tailscale'}};if(C5.demo&&C5.alert)opt.headers['X-Scenario']='alert';
 if(a){opt.method='POST';opt.body=raw||JSON.stringify(a);if(raw)opt.headers['X-Settings']=encodeURIComponent(JSON.stringify(a));else opt.headers['Content-Type']='application/json'}
 const res=await fetch('/creator5/'+path,opt);const j=await res.json().catch(()=>({}));if(!res.ok)throw Error(j.error||'Ingen kontakt. Kontrollera Tailscale.');return j
}
const readings=[];
let chartMode='temp';
const graphs=document.createElement('section');
graphs.id='trends';
graphs.innerHTML='<div class="row"><h2>'+svg('chart')+'Mätvärden</h2><small id="range"></small></div><div class="segments"><button data-curve="temp">Temperatur</button><button data-curve="power">Effekt</button><button data-curve="cost">Elkostnad</button></div><div id="plot"></div><small id="caption"></small>';
rightStack.append(graphs);
graphs.onclick=e=>{if(e.target.dataset.curve){chartMode=e.target.dataset.curve;draw()}};
leftStack.append(el('controls'));
if(window.currentPrinter)syncLayout(window.currentPrinter);
function sample(){
 const m=data.meter,r=data.active;
 if(!m?.at||readings.at(-1)?.[0]===m.at)return;
 readings.push([m.at,m.watts,r?.electricity??null,r?.id]);
 if(readings.length>360)readings.shift();
}
function draw(){
 if(!data)return;
 const t=chartMode==='temp',c=chartMode==='cost';
 for(const b of graphs.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.curve===chartMode));
 const pts=t?data.points.slice(-170):readings.filter(x=>!c||data.active&&x[3]===data.active.id);
 const lines=t?[[1,'var(--accent)','M1'],[2,'var(--rose)','M2'],[3,'var(--sky)','M3'],[4,'var(--purple)','M4'],[5,'var(--amber)','Bädd'],[6,'var(--sub)','Kammare']]:[[c?2:1,'var(--accent)',c?'El för jobbet · kr':'Effekt · W']];
 const vals=pts.flatMap(row=>lines.map(([i])=>row[i])).filter(Number.isFinite);
 el('caption').innerHTML=lines.map(([,color,label])=>'<span><i style="background:'+color+'"></i>'+label+'</span>').join('');
 el('range').textContent=pts.length>1?Math.round((pts.at(-1)[0]-pts[0][0])/60000)+' min':'';
 if(pts.length<2||vals.length<2){
  el('plot').innerHTML='<p>'+(c&&!data.active?'Elkostnaden visas under utskrift.':c&&!vals.length?'Ingen uppmätt elkostnad för det här jobbet.':'Väntar på fler mätvärden…')+'</p>';return;
 }
 const hi=Math.max(...vals),lo=Math.min(...vals),step=t?5:c?.001:1;
 const top=Math.ceil((hi+step*.5)/step)*step,base=Math.floor((lo-step*.5)/step)*step;
 const end=pts.at(-1)[0],start=pts[0][0];
 const x=a=>56+(a-start)/Math.max(1,end-start)*475,y=v=>16+(top-v)/(top-base)*133;
 let html='<svg role="img" aria-label="'+(t?'Temperatur i grader Celsius':lines[0][2])+'" viewBox="0 0 540 190">';
 for(let k=0;k<4;k++){
  const v=base+k*(top-base)/3;
  html+='<text x="0" y="'+(y(v)+5)+'">'+fixed(v,c?3:0)+(t?'°':'')+'</text><path d="M56 '+y(v)+'h475" stroke="var(--line)"/>';
 }
 for(const [i,color] of [...lines].reverse()){
  let prev=null,d='';
  for(const row of pts){
   if(!Number.isFinite(row[i])){prev=null;continue}
   d+=(prev&&row[0]-prev<45000?'L':'M')+x(row[0]).toFixed(1)+' '+y(row[i]).toFixed(1);prev=row[0];
  }
  if(d)html+='<path d="'+d+'" stroke="'+color+'" stroke-width="2.6"/>';
 }
 const stamp=v=>new Date(v).toLocaleTimeString(C5.locale,{timeZone:C5.zone,hour:'2-digit',minute:'2-digit',second:end-start<100000?'2-digit':undefined});
 el('plot').innerHTML=html+'<text x="56" y="181">'+stamp(start)+'</text><text x="531" text-anchor="end" y="181">'+stamp(end)+'</text></svg>';
 if(!t)el('caption').insertAdjacentHTML('beforeend','<span>Sedan panelen öppnades</span>');
}
function controls(s){
 state=s;sensors43();const job=/^(?:Stand-[a-f0-9]{16}\.gcode|Plate-[a-f0-9]{16}\.3mf)$/.test(s.printFileName);
 const run=job&&s.status==='printing',paused=job&&['pause','paused'].includes(s.status);
 let live51=el('live51');
 if(!live51){live51=document.createElement('p');live51.id='live51';el('layers').parentElement.after(live51)}
 live51.hidden=true;
 if((run||paused)&&s.printLayer>0){
  const j=data?.jobs?.find(j=>j.filename===s.printFileName);
  const slot=Number(s.currentSlot);
  const tool=j?.tools?.find(t=>t.slotId===slot);
  const path=j?.timeline||[];
  const candidates=path.flatMap(([l,i],k)=>l===s.printLayer&&(!tool||i===tool.toolId)?[path.length-1-k]:[]);
  const previous=path.findLastIndex(([l])=>l<s.printLayer);
  if(previous>=0&&(!tool||path[previous][1]===tool.toolId))candidates.unshift(path.length-1-previous);
  const remaining=candidates.length?(' · ca '+[...new Set([candidates.at(-1),candidates[0]])].join('–')+' byten kvar'):'';
  if(j?.tools){
   live51.hidden=false;
   live51.innerHTML=(tool?dot43(tool)+' M'+slot+' · '+esc(tool.name):'Aktivt munstycke okänt')+remaining;
  }
 }
 const light=s.lightStatus==='open';
 const btn=(act,txt,cls='')=>'<button class="'+cls+'" data-act="'+act+'">'+txt+'</button>';
 el('commands').innerHTML=btn(light?'LightOff':'LightOn',light?'Släck lampan':'Tänd lampan')+(run?btn('Pause','Pausa utskrift','prime'):paused?btn('Resume','Återuppta','prime'):'')+(run||paused?btn('Cancel','Avbryt jobb','warn'):'');
 el('speed').textContent=s.printSpeedAdjust==null?'':'Fart '+s.printSpeedAdjust+' % · Fläkt '+s.coolingFanSpeed+' %';
 for(const k in R)el('controls').querySelector('[data-act="'+k+'"]').disabled=!(run&&s.printLayer>0&&!s.printFileName.startsWith('Plate-'));
}
window.addEventListener('printer',e=>controls(e.detail));if(window.currentPrinter)controls(window.currentPrinter);
const fixed=(v,d=3)=>v==null?'–':v.toLocaleString(globalThis.C5?.locale||'sv-SE',{minimumFractionDigits:d,maximumFractionDigits:d});
function summary(r){
 const e=r.energy;
 if(!e?.last)return 'El saknas · total ej beräknad';
 const amount=fixed(e.kWh)+' kWh';
 if(e.partial)return amount+' (delmätning) · total saknas';
 if(e.missingPrice)return amount+' · pris saknas för del av jobbet';
 const job=data.jobs.find(j=>j.filename===r.file);
 const material=r.outcome?r.cost:job?.cost;
 const combined=r.total??(material!=null&&r.electricity!=null?material+r.electricity:null);
 return amount+' · El '+fixed(r.electricity)+' kr · '+(combined==null?'Total saknas':(r.outcome?'Totalt ':'El hittills + planerat filament ')+fixed(combined,2)+' kr');
}
function cooling(){
 if(!el('cooldown'))el('controls').insertAdjacentHTML('beforebegin','<section hidden id="cooldown"></section>');
 const box=el('cooldown'),p=data.cooldown,l=data.limits;
 box.hidden=!p;
 if(!p)return;
 const stale=!p.at||Date.now()-p.at>35000;
 const label={cooling:'Temperaturerna sjunker',waiting:'Väntar på viloläge',targets:'Väntar på nollställda värmare',unknown:'Kontrollera status och givare',fans:'Väntar på fläktstatus',stable:'Stabila värden i '+p.seconds+' av '+l.seconds+' s'};
 box.innerHTML='<h2>Avsvalning</h2><p>'+esc(stale?'Väntar på nya mätvärden':label[p.phase])+'</p><small>Notis efter '+l.seconds+' s med munstycken ≤ '+l.nozzle+' °C, bädd ≤ '+l.bed+' °C och kammare ≤ '+l.chamber+' °C. Strömmen förblir på.</small>';
}
function power(){
 cooling();
 if(!el('electric'))el('telemetry').insertAdjacentHTML('afterend','<section id="electric"></section>');
 const m=data.meter||{},r=data.active;
 const cell=(label,v)=>'<div class="cell"><small>'+label+'</small><span>'+v+'</span></div>';
 const incomplete=m.watts==null||m.kWh==null||m.price==null;
 el('electric').innerHTML='<div class="row"><h2>'+svg('bolt')+'El och kostnad</h2><small>'+(m.setup?'Shelly ej ansluten':incomplete?'Mätdata saknas':new Date(m.at).toLocaleTimeString(C5.locale,{timeZone:C5.zone}))+'</small></div><div class="stats">'+cell('Effekt nu',fixed(m.watts,1)+' W')+cell('Elpris · '+(m.source||'aktuell kvart'),fixed(m.price,4)+' kr/kWh')+cell('Shelly · mätarställning',fixed(m.kWh)+' kWh')+cell('Pågående utskrift',r?.energy?.last?fixed(r.energy.kWh)+' kWh':'–')+'</div>'+(r?'<p>'+esc(summary(r))+'</p>':'')+'<small>El från registrerad start till avslut. Angivet elpris används utan extra påslag. Totalen omfattar el och filament.</small>';
}
function costLine(){
 const j=data?.jobs.find(x=>x.filename===state?.printFileName);
 if(!j||!state?.job)return;
 if(!el('materialcost'))el('details').insertAdjacentHTML('beforeend','<div class="stat"><span>Materialkostnad</span><strong id="materialcost"></strong></div>');
 el('materialcost').textContent=kr(j.cost)
}
window.addEventListener('printer',()=>queueMicrotask(costLine));
el('controls').onclick=async e=>{
 const act=e.target.dataset.act;if(!act||busy||!state||document.body.classList.contains('stale'))return;
 const file=state.printFileName,a={action:act,file};
 if(R[act]){
  const field=el('set'+act);
  if(!field.reportValidity()||field.value==='')return;
  a.value=Number(field.value);
  if(!confirm('Ändra '+R[act][0]+' till '+a.value+' för '+file+'?'))return;
 }
 if(act==='Cancel'){if(prompt('Avbryt '+file+'? Jobbet kan inte återupptas. Skriv AVBRYT för att bekräfta.')!==(C5.locale==='sv-SE'?'AVBRYT':'CANCEL'))return;a.confirmation='CANCEL '+file}
 if(act==='Resume'){if(!confirm('Återuppta '+file+'? Kontrollera först att byggytan är fri från hinder och att det är säkert att fortsätta.'))return;a.confirmation='RESUME '+file}
 if(act==='Pause'&&!confirm('Pausa utskriften av '+file+'?'))return;
 busy=true;toast('Kontrollerar skrivaren…');
 try{const r=await api('control',a);toast(r.confirmed?'Ändringen är bekräftad.':'Skrivaren har ännu inte bekräftat ändringen. Kontrollera skärmen.');el('sync').click()}
 catch(err){toast(err.message)}finally{busy=false}
};
const item=(title,desc,media='',more='')=>'<div class="item">'+media+'<div><b>'+esc(title)+'</b><small>'+esc(desc)+'</small>'+more+'</div></div>';
const pic=src=>'<button type="button" class="thumb" aria-label="Visa bild" aria-haspopup="dialog"><img src="'+esc(src)+'" loading="lazy" alt=""></button>';
const viewer=document.createElement('dialog');
viewer.id='photoViewer';
viewer.setAttribute('aria-labelledby','photoTitle');
viewer.innerHTML='<div class="photoBar"><strong id="photoTitle"></strong><button type="button" autofocus><span aria-hidden="true">×</span> Stäng</button></div><div class="photoArea"><img alt="Förstorad bild"><p role="status" hidden>Bilden kunde inte hämtas.</p></div>';
document.body.append(viewer);
const photo=viewer.querySelector('img'),photoError=viewer.querySelector('p');
let photoTrigger,photoScroll;

const film=document.createElement('video');
film.controls=true;
film.playsInline=true;
film.muted=true;
film.loop=true;
film.hidden=true;
viewer.querySelector('.photoArea').append(film);
let movieRequest,objectURL;
function stopFilm(){
 movieRequest?.abort();movieRequest=null;
 film.pause();film.removeAttribute('src');film.load();film.hidden=true;
 if(objectURL)URL.revokeObjectURL(objectURL);
 objectURL=null;
}
function filmError(){
 if(!movieRequest||!viewer.open)return;
 film.hidden=true;photoError.hidden=false;
 photoError.textContent='Filmen kunde inte spelas upp. Stäng och försök igen.';
}
film.onerror=filmError;
async function playMovie(button){
 if(viewer.open)return;
 photoTrigger=button;photoScroll=(phoneLayout.matches?mainPane.scrollTop:window.scrollY);
 el('photoTitle').textContent='Timelapse';
 photo.hidden=true;photoError.hidden=false;
 photoError.textContent='Förbereder filmen…';
 viewer.showModal();document.documentElement.classList.add('photoOpen');
 const request=movieRequest=new AbortController();
 try{
  const res=await fetch('/creator5/movie/'+button.dataset.movie,{signal:request.signal});
  if(!res.ok||!res.headers.get('Content-Type')?.startsWith('video/mp4'))throw Error();
  const blob=await res.blob();
  if(request!==movieRequest||!viewer.open)return;
  objectURL=URL.createObjectURL(blob);
  photoError.hidden=true;film.hidden=false;film.src=objectURL;
  await film.play().catch(()=>{}); // Native controls if automatic playback is blocked.
 }catch{if(request===movieRequest)filmError()}
}


let monthly=false,reportKey='';
const money=n=>n==null?'Saknas':fixed(Number(n.toFixed(8)),2)+' kr';
const monthKey=new Intl.DateTimeFormat('sv-SE',{year:'numeric',month:'2-digit',timeZone:globalThis.C5?.zone||'Europe/Stockholm'});
function monthGroups(history){
 const groups=new Map();
 for(const r of history){
  const key=monthKey.format(r.end??r.start);
  if(!groups.has(key))groups.set(key,{count:0,material:0,power:0,grams:0,noMaterial:0,noPower:0});
  const g=groups.get(key);
  g.count++;g.grams+=r.used??0;
  if(r.cost==null)g.noMaterial++;else g.material+=r.cost;
  if(r.electricity==null)g.noPower++;else g.power+=r.electricity;
 }
 return [...groups].sort(([a],[b])=>b.localeCompare(a));
}
function breakdown(material,power){
 return '<div class="splitCost"><div><small>Material</small>'+money(material)+'</div><div><small>El</small>'+money(power)+'</div></div>';
}
function monthlyReport(){
 return '<p>Avslutade jobb per slutmånad i vald tidszon, inklusive avbrutna jobb. Visar de upp till 300 senaste sparade jobben.</p>'+
 monthGroups(data.history).map(([key,g])=>{
  const label=new Date(key+'-15T12:00Z').toLocaleDateString(C5.locale,{month:'long',year:'numeric'});
  const partial=g.noMaterial||g.noPower;
  const material=g.noMaterial===g.count?null:g.material,power=g.noPower===g.count?null:g.power;
  const missing=[g.noMaterial?'material för '+g.noMaterial:'',g.noPower?'el för '+g.noPower:''].filter(Boolean).join(' och ');
  return '<article class="bill"><div class="row"><b>'+label[0].toUpperCase()+label.slice(1)+'</b><strong>'+(partial?'Delsumma ':'Totalt ')+money(material==null&&power==null?null:g.material+g.power)+'</strong></div><small>'+g.count+' jobb · '+fmt(g.grams)+' g registrerat</small>'+breakdown(material,power)+(partial?'<small class="gapCost">Saknar '+missing+' jobb. Endast kända belopp ingår.</small>':'')+'</article>';
 }).join('');
}
function matching53(ids){
 return (data.library53||[]).filter(p=>ids.length===p.ids.length&&new Set(ids).size===ids.length&&ids.every((id,i)=>{
  const r=mounted(i+1);
  return r&&id===r.id&&p.identities[p.ids.indexOf(id)]===JSON.stringify([id,r.type,r.color.toLowerCase(),Number(String(r.diameter??1.75).replace(',','.'))])
 })).sort((a,b)=>Number(b.favorite)-Number(a.favorite))
}
function summary53(p){
 const s=p.settings,a=s.process;
 const basic=a?[s.mode,fmt(({quick:.24,standard:.2,premium:.1})[s.mode])+' mm',a.walls+' väggar',a.shell+' topp / '+s.extra.bottom_shell_layers+' botten',a.fill+' % '+s.extra.sparse_infill_pattern,s.extra.wall_generator,'Bädd '+a.bed+' °C','Rensningstorn '+s.extra.prime_tower_width+' mm','Yttervägg '+a.outer+' mm/s','Ovansida '+a.top+' mm/s']:[s.quality,s.strength,'Bädd '+s.bed+' °C'];
 return '<p>'+esc(basic.join(' · '))+'</p>'+p.ids.map((id,i)=>{
  const r=data.rolls.find(x=>x.id===id),v=s.rolls[i];
  return '<small>'+(r?dot43(r)+esc(r.name):'—')+' · '+v.first+' → '+v.temp+' °C · '+fmt(v.flow)+' × · '+v.speed+' mm³/s · '+v.fan+' %</small>'
 }).join('')
}
function options53(rows){
 return '<option value="">Välj själv</option>'+rows.map(p=>'<option value="'+p.id+'">'+(p.favorite?'★ ':'')+esc(p.name)+'</option>').join('')
}
function manage53(){
 const rows=[...(data.library53||[])].sort((a,b)=>Number(b.favorite)-Number(a.favorite));
 chooser('Sparade profiler','<div class="lab47"><p>Den senast favoritmarkerade profilen för samma rullar väljs automatiskt. Du kan alltid välja själv före skivning.</p>'+
 (rows.map(p=>'<article><b>'+esc(p.name)+'</b>'+summary53(p)+'<button data-star53="'+p.id+'">'+(p.favorite?'★ Ta bort favoritmarkering':'☆ Gör till favorit')+'</button></article>').join('')||'<p>Spara en profil från en klar utskrift i Historik.</p>')+'</div>');
 choose43.querySelectorAll('[data-star53]').forEach(b=>b.onclick=async()=>{
  b.disabled=true;
  const p=rows.find(p=>p.id===b.dataset.star53);
  try{
   data.library53=await api('library53',{op:'favorite',id:p.id,favorite:!p.favorite});
   if(b.isConnected)manage53()
  }catch(err){b.disabled=false;labError(err)}
 })
}
function save53(job){
 const j=data.jobs.find(j=>j.job===job);if(!j)return;
 chooser('Spara från historiken','<form class="lab47" id="save53"><label>Profilnamn<input name="title53" required maxlength="50" value="'+esc(j.model.slice(0,50))+'"></label><label><input type="checkbox" name="star" checked> Favorit · välj automatiskt vid rullträff</label><p>Inställningarna kopieras från den skivade filen. Modellens placering och stöd väljs på nytt.</p><button class="prime">Spara profil</button></form>');
 const form=el('save53');
 form.onsubmit=async e=>{
  e.preventDefault();const button=form.querySelector('button');button.disabled=true;
  try{
   data.library53=await api('library53',{op:'save',job,name:form.elements.title53.value,favorite:form.elements.star.checked});
   if(form.isConnected)manage53()
  }catch(err){button.disabled=false;labError(err)}
 }
}
el('extra').addEventListener('click',e=>{
 if(e.target.dataset.save53)save53(e.target.dataset.save53);
 if(e.target.id==='manage53')manage53()
});
function single53(){
 const sel=el('single53'),rows=matching53([el('spool').value]);
 function choose(){
  preset45();
  const p=rows.find(p=>p.id===sel.value);
  if(!p)return;
  const s=p.settings;
  el('quality').value=s.quality;el('strength').value=s.strength;
  el('noz').value=s.rolls[0].temp;el('plate').value=s.bed;
  el('noz').readOnly=el('plate').readOnly=true;
  el('use45').textContent=p.name+' · '+s.rolls[0].flow+' × · '+s.rolls[0].speed+' mm³/s';
 }
 sel.innerHTML=options53(rows);sel.value=rows.find(p=>p.favorite)?.id||'';
 sel.parentElement.hidden=!rows.length;sel.oninput=choose;choose()
}


function jobCard(r){
 const active=!r.outcome;
 const image=r.hasImages?pic('/creator5/frames/'+r.id+'/'+(r.frames-1)):'';
 const title=item(r.name,dt(r.start)+' · '+(r.outcome||'Pågår'),image);
 const material=r.manual?.name??r.tools?.map(t=>'M'+t.slotId+' '+t.name+' '+fmt(t.grams)+' g'+(t.cost!=null?' · '+money(t.cost):t.approxCost!=null?' · ≈ '+money(t.approxCost):'')).join(' · ')??data.rolls.find(s=>s.id===r.spool)?.name;
 const used=r.used==null?'Vikt saknas':fmt(r.used)+' g';
 const power=r.energy?.last?fixed(r.energy.kWh)+' kWh'+(r.energy.partial?' (delmätning)':r.energy.missingPrice?' (pris saknas)':''):'Elmätning saknas';
 const info=active?'<p>'+esc(summary(r))+'</p>':
 '<div class="row"><small>'+esc(used+' · '+power)+'</small><strong>'+(r.total==null?'Total saknas':'Totalt '+money(r.total))+'</strong></div>'+breakdown(r.cost,r.electricity)+
 '<small>'+esc(material??'Filament ej angivet')+(r.manual?' · Manuellt':'')+'</small>';
 const archived=data.jobs.find(j=>j.filename===r.file);
 const reuse=archived&&!active?'<button data-review="'+archived.job+'">Granska och skriv ut igen</button>':'';
 const video=r.hasImages?'<button class="prime" data-movie="'+r.id+'">▶ Timelapse</button>':'';
 return '<article class="bill">'+title+info+(r.tower!=null?'<p>Rensningstorn ≈ '+fmt(r.tower)+' g · '+r.changes+' planerade byten</p>':'')+'<div class="actions">'+video+reuse+(archived&&r.outcome==='Klar'&&!archived.probe&&!archived.tower52?'<button data-save53="'+archived.job+'">Spara profil</button>':'')+(active?'':'<button data-material="'+r.id+'">'+(r.cost==null?'Ange filament':'Ändra material')+'</button>')+'</div>'+
 (video?'<small>'+r.frames+' bilder'+(r.partial?' · del av jobbet':'')+'</small>':'')+'</article>';
}
function historyView(x){
 const key=JSON.stringify([monthly,data.history,data.active,data.rolls]);
 if(el('costEdit')||el('report')&&key===reportKey)return;
 reportKey=key;
 const rows=data.active?[data.active,...data.history]:data.history;
 x.innerHTML='<section id="report"><h2>Utskriftskostnader</h2><button id="manage53">★ Sparade profiler</button><button id="stats46">Statistik och mätkurvor</button><div class="segments"><button data-report="jobs" aria-pressed="'+!monthly+'">Per utskrift</button><button data-report="month" aria-pressed="'+monthly+'">Per månad</button></div>'+
 (monthly?monthlyReport():'<p>'+data.stats.completed+' klara jobb · '+fmt(data.stats.used)+' g registrerat</p>'+rows.map(jobCard).join(''))+
 (!(monthly?data.history:rows).length?'<p>Inga jobb att visa ännu.</p>':'')+
 '<p>Material beräknas från vikt och rullpris om du inte anger det själv. Totalen avrundas efter summering.</p></section>';
}
function editCost(button){
 if(el('costEdit'))return;
 const r=data.history.find(j=>j.id===Number(button.dataset.material));
 if(!r)return;
 const name=r.manual?.name??data.rolls.find(s=>s.id===r.spool)?.name;
 const form=document.createElement('form');form.id='costEdit';
 form.innerHTML='<h2>Filament för utskriften</h2><div class="fields"><label class="wide">Filament<input name="filament" required maxlength="70" value="'+esc(name)+'"></label><label>Vikt i gram<input type="number" step=".01" min="0" max="10000" required name="grams" value="'+(r.used??'')+'"></label><label>Kostnad i kr<input type="number" step=".01" min="0" max="50000" required name="cost" value="'+(r.cost??'')+'"></label></div><small>Ange materialkostnaden för just detta jobb. Lagervikten påverkas inte.</small><div class="actions"><button class="prime">Spara</button><button type="button" data-dismiss>Stäng</button>'+(r.manual?'<button formnovalidate name="restore">Återställ beräkning</button>':'')+'</div><p role="status"></p>';
 button.closest('article').append(form);
 form.querySelector('[data-dismiss]').onclick=()=>{form.remove();show()};
 form.onsubmit=async e=>{
  e.preventDefault();
  const a=Object.fromEntries(new FormData(form));
  form.querySelectorAll('button').forEach(b=>b.disabled=true);
  try{
   await api('material',{id:r.id,revision:r.revision??0,reset:e.submitter?.name==='restore',name:a.filament,grams:+a.grams,cost:+a.cost});
   form.remove();await refresh();toast('Materialkostnaden sparades.');
  }catch(err){
   form.querySelector('p').textContent=err.message;
   form.querySelectorAll('button').forEach(b=>b.disabled=false);
  }
 };
 form.scrollIntoView({block:'center'});
}
el('extra').addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.movie)playMovie(b);
 if(b.dataset.material)editCost(b);
 if(b.dataset.report){
  if(el('costEdit')&&!confirm('Stäng utan att spara?'))return;
  el('costEdit')?.remove();monthly=b.dataset.report==='month';show();
 }
});

el('extra').addEventListener('click',e=>{
 const button=e.target.closest('button.thumb');
 if(!button||viewer.open)return;
 photoTrigger=button;photoScroll=(phoneLayout.matches?mainPane.scrollTop:window.scrollY);
 el('photoTitle').textContent=tabs[tab]+' · Bild';
 photoError.textContent='Bilden kunde inte hämtas.';photoError.hidden=true;photo.hidden=false;
 photo.src=button.querySelector('img').src;
 viewer.showModal();
 document.documentElement.classList.add('photoOpen');
});
photo.onerror=()=>{if(viewer.open){photo.hidden=true;photoError.hidden=false}};
viewer.querySelector('button').onclick=()=>viewer.close();
viewer.onclick=e=>{if(e.target===viewer||e.target.classList.contains('photoArea'))viewer.close()};
viewer.onclose=()=>{
 document.documentElement.classList.remove('photoOpen');
 if(movieRequest)stopFilm();photo.removeAttribute('src');
 if(photoTrigger?.isConnected&&photoTrigger.getClientRects().length){
  photoTrigger.focus({preventScroll:true});
  scroller().scrollTo(0,photoScroll);
 }
 photoTrigger=null;
};
function setTab(t){
 if(viewer.open)viewer.close();
 tab=Object.hasOwn(tabs,t)?t:'home';
 grid.hidden=tab!=='home';el('extra').hidden=!grid.hidden;
 for(const b of el('tabs').children)b.setAttribute('aria-selected',b.dataset.tab===tab);
 if(grid.hidden)stop();else if(!paused&&!ctrl)play();
 el('extra').innerHTML='';show()
}
const qualities={fast:'Snabb · 0,24 mm',standard:'Standard · 0,20 mm',fine:'Fin · 0,16 mm',premium:'Premium · 0,10 mm'};
const qualityOptions=Object.entries(qualities).map(([id,label])=>'<option value="'+id+'" '+(id==='standard'?'selected':'')+'>'+label+'</option>').join('');
const qualityLabel=j=>qualities[j.quality]|| (j.layer_mm===0.2?qualities.standard:fmt(j.layer_mm)+' mm');
function jobList(){return data.jobs.map(j=>{
 const ready=['Förberedd','Överförd'].includes(j.stage);
 const dimensions=j.size?'<small>'+j.size.map(fmt).join(' × ')+' mm</small>':'';
 const tools=ready?'<div class="actions"><button data-first="'+j.job+'">Flytta först</button><button data-copy="'+j.job+'">Kopiera ID</button></div>':'';
 return item(j.model,j.stage+' · '+qualityLabel(j)+' · '+j.time+' · '+fmt(j.grams)+' g · '+kr(j.cost),pic('/creator5/preview/'+j.job),'<small>'+esc(j.material)+(j.tuning?' · V'+j.tuning.version:'')+' · '+j.nozzle_C+' / '+j.bed_C+' °C · '+(j.support?'Med stöd':'Utan stöd')+'</small>'+dimensions+'<small>'+esc(j.job)+'</small>'+(ready&&j.placement===false?'<strong>Kontrollera rullplacering och diameter</strong>':'')+(ready&&!j.enough?'<strong>För lite filament på vald rulle</strong>':'')+tools+'<button data-review="'+j.job+'">Granska jobb</button>')
 }).join('')||'<p>Inga förberedda jobb.</p>'}
el('extra').addEventListener('click',async e=>{
 const {first,copy}=e.target.dataset;
 try{
 if(first){await api('priority',{job:first});await refresh();if(el('jobs'))el('jobs').innerHTML=jobList()}
 if(copy){await navigator.clipboard.writeText(copy);toast('Jobb-ID kopierat.')}
 }catch(err){toast(err.message)}
});
function rehearse124(){
 if(el('trialDemo'))return
 const en=C5.locale==='en-GB'
 const title=en?'13.1 · Reprint check':'13.1 · Kontroll av omtryck'
 const labels=en?['First layer 5/5','First layer 3/5','Monitoring gap']:['Första lagret 5/5','Första lagret 3/5','Avbrott i övervakningen']
 const info=en?'Separate example · Same plate, file and two PETG spools. Change one condition.':'Separat exempel · Samma platta, fil och två PETG-rullar. Ändra ett villkor.'
 const box=document.createElement('section')
 box.id='trialDemo'
 box.innerHTML='<h2>'+title+'</h2><p>'+info+'</p><b></b><div class="actions"></div><p role="status"></p>'
 const examples=data.rehearsal
 const {firmware,tools}=examples[0]
 box.querySelector('b').textContent=firmware+'   ·   '+tools.map(t=>'T'+t.toolId+' → M'+t.slotId).join('   /   ')
 const buttons=labels.map((label,i)=>{
  const button=document.createElement('button')
  button.textContent=label
  button.onclick=()=>{
   buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)))
   box.querySelector('[role=status]').textContent=examples[i].eligible?
    (en?'Full leveling is the default. One supervised trial can be requested.':'Full nivellering är förvald. Ett övervakat försök kan väljas.'):
    (en?'Full leveling required. Record a new approved reference.':'Full nivellering krävs. Spara ett nytt godkänt referensjobb.')
  }
  box.querySelector('.actions').append(button)
  return button
 })
 grid.before(box)
 buttons[0].click()
}
function show(){
 if(!data||viewer.open)return;
 const x=el('extra'),h=data.stats;
 const warning=!data.heartbeat||Date.now()-data.heartbeat>75000;
 const active=data.active;
 const low=data.rolls.find(r=>r.remaining<100);
 el('notices').hidden=!(warning||low);
 el('notices').textContent=warning?'Övervakningen svarar inte. Kontrollera servern.':low?'Lite kvar av '+low.name+' · '+fmt(low.remaining)+' g':'';
 rehearse124();el('trialDemo').hidden=tab!=='home';
 if(tab==='home'){if(state)toolheads(state);power();draw();costLine();return}
 if(tab==='events'){
 x.innerHTML=vision47()+'<section><h2>Notiser till telefonen</h2><p>Efter en klar eller avbruten utskrift får du en separat notis när skrivaren har svalnat. Ingen automatisk avstängning sker.</p><p>På iPhone behöver du lägga till den här HTTPS-sidan på hemskärmen i Safari. Öppna sedan appen därifrån och tillåt notiser. Tailscale behövs för att visa bilder.</p><div class="actions"><button id="join" class="prime">Aktivera och testa</button><button id="leave">Stäng av här</button></div><p id="pushstatus"></p></section><section><h2>Händelser</h2><p>Den grundläggande bildkontrollen varnar också vid stora förändringar. Den är experimentell och stoppar aldrig skrivaren.</p>'+data.events.map(e=>item(e.title,dt(e.time)+' · '+e.body,e.frame?pic('/creator5/frames/'+e.frame):'')).join('')+'</section>';
 el('join').onclick=()=>toggle(true);el('leave').onclick=()=>toggle(false);if(!C5.demo)pushStatus()
 }
 if(tab==='history')historyView(x);
 if(tab==='rolls')inventory(x);
 if(tab==='queue')studio44(x);
 if(C5.demo)C5.preview(x);
}
// Orthographic view of the exact positioned binary STL returned by the importer.
function scene44(canvas){
 let az=-.53,alt=.71,zoom=1,center=[128,128,0],focus=center,fit=1,vertices=new Float32Array(0),color=[.23,.8,.69];
 const grid=[];
 for(let i=0;i<=256;i+=16)grid.push(i,0,-.08,i,256,-.08,0,i,-.08,256,i,-.08);
 const gl=canvas.getContext('webgl',{antialias:true,alpha:false,preserveDrawingBuffer:true});
 let paint;
 if(gl){
  const program=gl.createProgram();
  function shader(type,source){
   const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error('3D-vyn saknar grafikstöd.');
   gl.attachShader(program,s);
  }
  shader(gl.VERTEX_SHADER,'attribute vec3 p; attribute vec3 n; uniform vec3 target,side,up,eye,tint; varying vec3 rgb; void main(){vec3 v=p-target; gl_Position=vec4(dot(v,side),dot(v,up),-dot(v,eye)/700.,1.); float light=.48+.55*max(0.,dot(n,normalize(vec3(-.5,-.4,.85))))+.17*max(0.,dot(n,eye));rgb=length(n)<.1?tint:tint*light+vec3(.07); }');
  shader(gl.FRAGMENT_SHADER,'precision mediump float; varying vec3 rgb; void main(){gl_FragColor=vec4(rgb,1.);}');
  gl.linkProgram(program);gl.useProgram(program);gl.enable(gl.DEPTH_TEST);
  const buffer=gl.createBuffer(),lines=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,lines);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(grid),gl.STATIC_DRAW);
  const p=gl.getAttribLocation(program,'p'),n=gl.getAttribLocation(program,'n');
  const uniform=(key,v)=>gl.uniform3fv(gl.getUniformLocation(program,key),v);
  let uploaded;
  paint=(side,up,eye)=>{
   gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(.048,.098,.143,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   uniform('target',center);uniform('side',side);uniform('up',up);uniform('eye',eye);uniform('tint',[.16,.27,.32]);
   gl.bindBuffer(gl.ARRAY_BUFFER,lines);gl.enableVertexAttribArray(p);gl.vertexAttribPointer(p,3,gl.FLOAT,false,0,0);gl.disableVertexAttribArray(n);gl.vertexAttrib3f(n,0,0,0);gl.drawArrays(gl.LINES,0,grid.length/3);
   if(!vertices.length)return;
   gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
   if(uploaded!==vertices){gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);uploaded=vertices}
   uniform('tint',color);gl.enableVertexAttribArray(n);gl.vertexAttribPointer(p,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(n,3,gl.FLOAT,false,24,12);
   gl.drawArrays(gl.TRIANGLES,0,vertices.length/6);
  };
 }else{
  const c=canvas.getContext('2d');
  paint=(side,up,eye)=>{
   c.fillStyle='#0c1924';c.fillRect(0,0,canvas.width,canvas.height);
   const dot=(a,v,i)=>a.reduce((s,n,k)=>s+n*(v[i+k]-center[k]),0);
   const pt=(v,i)=>[(1+dot(side,v,i))*canvas.width/2,(1-dot(up,v,i))*canvas.height/2];
   c.beginPath();for(let i=0;i<grid.length;i+=6){c.moveTo(...pt(grid,i));c.lineTo(...pt(grid,i+3))}c.strokeStyle='#294653';c.stroke();
   const faces=[],step=Math.max(1,Math.ceil(vertices.length/18/60000))*18;
   for(let i=0;i<vertices.length;i+=step)faces.push([dot(eye,vertices,i)+dot(eye,vertices,i+6)+dot(eye,vertices,i+12),i]);
   for(const [,i] of faces.sort((a,b)=>a[0]-b[0])){
    c.beginPath();c.moveTo(...pt(vertices,i));c.lineTo(...pt(vertices,i+6));c.lineTo(...pt(vertices,i+12));c.closePath();
    const l=.62+.35*vertices[i+5]-.22*vertices[i+3];c.fillStyle='rgb('+color.map(x=>Math.round(x*l*240+18)).join(',')+')';c.fill();
   }
  };
 }
 function draw(){
  const ca=Math.cos(az),sa=Math.sin(az),ct=Math.cos(alt),st=Math.sin(alt),ratio=canvas.width/canvas.height;
  const k=zoom/190;
  paint([ca*k/ratio,sa*k/ratio,0],[-sa*st*k,ca*st*k,ct*k],[sa*ct,-ca*ct,st]);
 }
 function view(mode){
  if(mode==='top'){az=0;alt=Math.PI/2;zoom=1.36;center=[128,128,0]}
  if(mode==='bed'){az=-.53;alt=.71;zoom=1;center=[128,128,0]}
  if(mode==='fit'){zoom=fit;center=focus}
  draw();
 }
 const pointers=new Map();
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY])};
 canvas.onpointermove=e=>{
  const old=pointers.get(e.pointerId);if(!old)return;
  const second=[...pointers].find(([id])=>id!==e.pointerId)?.[1];
  if(second){
   const dist=(x,y)=>Math.hypot(x-second[0],y-second[1]);
   zoom=Math.min(150,Math.max(.5,zoom*dist(e.clientX,e.clientY)/Math.max(1,dist(...old))));
  }else{az-=(e.clientX-old[0])*.012;alt=Math.max(.03,Math.min(Math.PI/2,alt+(e.clientY-old[1])*.012))}
  pointers.set(e.pointerId,[e.clientX,e.clientY]);draw();
 };
 canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>pointers.delete(e.pointerId);
 canvas.onwheel=e=>{e.preventDefault();zoom=Math.min(150,Math.max(.5,zoom*Math.exp(-.001*e.deltaY)));draw()};
 draw();
 return {view,shade(hex){color=hex.slice(1).match(/../g).map(x=>parseInt(x,16)/255);draw()},load(bytes,meta,o){
  const src=new DataView(bytes),count=src.getUint32(80,true);
  if(count>500000||bytes.byteLength!==84+count*50)throw Error('Ogiltig 3D-vy.');
  vertices=new Float32Array(count*18);
  for(let i=0,b=84;i<count;i++,b+=50)for(let v=0;v<3;v++)for(let d=0;d<3;d++){
   const j=i*18+v*6+d;
   vertices[j]=src.getFloat32(b+12+v*12+d*4,true);vertices[j+3]=src.getFloat32(b+d*4,true);
  }
  focus=[128+o.x,128+o.y,meta.size[2]/2];fit=Math.min(150,305/Math.hypot(...meta.size));
  view('fit');
  return !gl&&count>60000;
 }};
}

function forecast44(j){
 const rows=data.history.filter(h=>h.outcome==='Klar'&&h.energy?.last&&!h.energy.partial&&h.energy.kWh>0&&h.end>h.start);
 const duration=[...String(j.time).matchAll(/(\d+)\s*([dhms])/g)].reduce((s,m)=>s+Number(m[1])*({d:86400,h:3600,m:60,s:1}[m[2]]),0);
 const price=data.meter?.price;
 if(!rows.length||!duration||price==null||Date.now()-data.meter.at>60000)return 'Material '+kr(j.cost)+' · Elprognos saknas';
 const kwh=duration*1000*rows.reduce((s,r)=>s+r.energy.kWh,0)/rows.reduce((s,r)=>s+r.end-r.start,0);
 const elCost=price*kwh;
 return 'Material '+kr(j.cost)+' · el ca '+money(elCost)+(j.cost==null?'':' · totalt ca '+money(j.cost+elCost))+' (snitteffekt från '+rows.length+' jobb, aktuellt kvartpris)';
}
function studio44(x){
 const rolls=data.rolls.filter(r=>r.type==='PETG');
 const num=(id,label,value,min,max,step=1)=>'<label>'+label+'<input type="number" id="'+id+'" value="'+value+'" min="'+min+'" max="'+max+'" step="'+step+'" required></label>';
 const angle=axis=>'<label>'+axis+'-rotation<select id="r'+axis.toLowerCase()+'">'+[0,90,180,270].map(n=>'<option value="'+n+'">'+n+'°</option>').join('')+'</select></label>';
 x.innerHTML='<section id="studio44"><div class="row"><h2>Modellverkstad</h2><small>M1 · PETG · 0,4 mm</small></div>'+
 '<div class="actions plan49"><button id="plan48">Planera med elpris</button><button id="plan49">Flerfärg · 2–4</button></div><form id="prepare"><label class="file44">Välj STL eller 3MF · upp till 32 MB<input type="file" id="model" accept=".stl,.3mf"></label>'+
 '<div class="row"><small id="file44">Endast modellens geometri används.</small><button type="button" id="demo44">Prova testkloss</button></div>'+
 '<div class="stage44"><canvas width="960" height="720" id="scene44" aria-label="Vrid 3D-vyn med ett finger och zooma med två"></canvas><span id="dims44">256 × 256 mm</span><small id="tip44">Välj en modell</small></div>'+
 '<div class="actions"><button type="button" data-view="fit">Modell</button><button type="button" data-view="bed">Byggplatta</button><button type="button" data-view="top">Ovanifrån</button></div>'+
 '<p id="geo44" role="status">Dra för att vrida vyn. Nyp för att zooma.</p>'+
 '<details><summary>Rotation, skala och placering</summary><p>Vrid modellen efter grundorienteringen. X och Y anger avstånd från plattans mitt.</p><div class="fields">'+
 '<label>Grundläge<select id="orient"><option value="auto">Automatiskt</option><option value="keep">Som i filen</option><option value="flat">Största plana sida</option></select></label>'+num('scale','Skala, %',100,1,1000,.1)+angle('X')+angle('Y')+num('rz','Z-rotation, °',0,-360,360)+num('x','X, mm',0,-125,125,.1)+num('y','Y, mm',0,-125,125,.1)+'</div><button id="reset44" type="button">Återställ placering</button></details>'+
 '<div class="fields"><label class="wide">Material och färg<select id="spool">'+rolls.map(r=>'<option value="'+r.id+'">'+esc(r.name)+' · '+fmt(r.remaining)+' g</option>').join('')+'</select></label>'+
 '<label class="wide">Sparad profil<select id="single53"></select></label><label class="wide">Kvalitet<select id="quality">'+qualityOptions+'</select></label><label>Styrka<select id="strength"><option value="light">Lätt · 10 %</option><option selected value="normal">Normal · 15 %</option><option value="strong">Stark · 30 %</option></select></label><label>Stöd<select id="supports"><option value="auto">Automatiskt</option><option value="on">På</option><option value="off">Av</option></select></label></div>'+
 '<p id="use45"></p><details><summary>Temperaturer och profil</summary><p>Första lagret är 0,25 mm. Lätt och normal har två väggar, stark har fyra. Övriga material saknar verifierad profil.</p><div class="fields">'+num('noz','Munstycke °C',240,235,245)+num('plate','Byggplatta °C',75,70,80)+'</div></details>'+
 '<div class="actions"><button id="compareBtn" disabled>Jämför fyra lägen</button><button class="prime" id="prepareBtn" disabled>Skiva till kön</button></div><p id="sliceStatus" role="status"></p><div id="estimates"></div></form></section>'+
 '<section><h2>Utskriftskö</h2><p>Granska lager och pris före start. Inget jobb startas automatiskt.</p><div id="jobs">'+jobList()+'</div></section>';
 prefer43();single53();
 const form=el('prepare'),scene=scene44(el('scene44')),msg=el('geo44'),result=el('sliceStatus'),table=el('estimates');
 let file,rev=0,waiting=false,timer,valid=false,working=false;
 const val=id=>el(id).value,n=id=>Number(val(id));
 const options=()=>({name:file.name.replace(/\.[^.]+$/,''),ext:file.name.split('.').pop().toLowerCase(),orientation:val('orient'),support:val('supports'),quality:val('quality'),strength:val('strength'),spool:val('spool'),saved53:val('single53'),profile:el('use45').dataset.profile,temp:n('noz'),bed:n('plate'),scale:n('scale'),rx:n('rx'),ry:n('ry'),rz:n('rz'),x:n('x'),y:n('y')});
 const update=()=>{el('prepareBtn').disabled=el('compareBtn').disabled=!valid||working};
 function shade(){scene.shade(rolls.find(r=>r.id===val('spool'))?.color||'#69dbc2')}
 shade();
 async function preview(){
  if(!form.isConnected||!file||waiting)return;
  if(!form.checkValidity()){msg.textContent='Kontrollera inställningarna.';return}
  if(!val('spool')){msg.textContent='Lägg till en PETG-rulle först.';return}
  const tick=rev,o=options();waiting=true;
  msg.textContent='Kontrollerar geometri och placering…';
  try{
   const res=await fetch('/creator5/geometry',{method:'POST',headers:{'X-Panel':'tailscale','X-Settings':encodeURIComponent(JSON.stringify(o))},body:file});
   if(!res.ok)throw Error((await res.json()).error);
   const meta=JSON.parse(res.headers.get('X-Geometry')),bytes=await res.arrayBuffer();
   if(!form.isConnected||rev!==tick)return;
   const reduced=scene.load(bytes,meta,o);
   valid=meta.fits;el('scene44').style.opacity=1;
   el('dims44').textContent=meta.size.map(fmt).join(' × ')+' mm';
   el('tip44').textContent='Dra för att vrida · nyp för zoom';
   msg.textContent=(valid?'Ryms på plattan · stöd '+(meta.support?'på':'av')+(meta.overhang>4&&!meta.support?' · kontrollera överhäng':''):'Kontrollera bottenkontakt och plattans kanter.')+(reduced?' Förenklad vy.':'');
   if(o.x||o.y)scene.view('top');
  }catch(e){if(rev===tick)msg.textContent=e.message||'Kunde inte visa modellen.'}
  finally{waiting=false;if(form.isConnected){if(rev!==tick){clearTimeout(timer);timer=setTimeout(preview,80)}else update()}}
 }
 function change(){
  valid=false;rev++;clearTimeout(timer);update();result.textContent='';table.replaceChildren();
  el('scene44').style.opacity=.45;el('dims44').textContent='–';el('tip44').textContent='Väntar på geometri';
  if(file)timer=setTimeout(preview,280);
 }
 function select(f){
  file=f;el('file44').textContent=f?.name||'Ingen fil vald';
  if(!f||f.size>33554432||!/[.](stl|3mf)$/i.test(f.name)){file=null;msg.textContent='Välj STL eller 3MF upp till 32 MB.'}
  change();
 }
 el('model').onchange=e=>select(e.target.files[0]);
 el('demo44').onclick=()=>{
  const points=[[0,0,0],[36,0,0],[36,20,0],[0,20,0],[0,0,8],[36,0,8],[36,20,8],[0,20,8]];
  const faces=['032','021','456','467','015','054','126','165','237','276','304','347'];
  const stl='solid demo\n'+faces.map(t=>'facet normal 0 0 0\nouter loop\n'+[...t].map(i=>'vertex '+points[i].join(' ')).join('\n')+'\nendloop\nendfacet').join('\n')+'\nendsolid demo\n';
  el('model').value='';select(new File([stl],'Testkloss.stl'));
 };
 el('reset44').onclick=()=>{for(const id of ['rx','ry','rz','x','y'])el(id).value='0';el('scale').value='100';el('orient').value='auto';change()};
 form.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>scene.view(b.dataset.view));
 form.oninput=e=>{
  if(e.target.id==='model')return;
  if(e.target.id==='spool'){shade();single53()}
  if(['quality','strength'].includes(e.target.id)&&el('single53').value){el('single53').value='';preset45()}
  if(['quality','strength','noz','plate','spool'].includes(e.target.id)&&valid){
   result.textContent='';if(e.target.id!=='quality')table.replaceChildren();return;
  }
  change();
 };
 form.onsubmit=async e=>{
  e.preventDefault();if(!valid||working||!file)return;
  const compare=e.submitter?.id==='compareBtn',o=options();
  working=true;table.replaceChildren();for(const field of form.elements)field.disabled=true;
  try{
   for(const quality of compare?Object.keys(qualities):[o.quality]){
    if(!form.isConnected)return;
    result.textContent='Skivar · '+qualities[quality]+'…';
    const j=await api(compare?'estimate':'slice',{...o,quality},file);
    if(!form.isConnected)return;
    const line=document.createElement('p');
    line.textContent=qualityLabel(j)+' · '+j.time+' · '+fmt(j.grams)+' g'+(j.enough?'':' · För lite filament')+' · '+forecast44(j);table.append(line);
    if(!compare){
     await refresh();if(!form.isConnected)return;
     el('jobs').innerHTML=jobList();result.textContent='Sparad i kön. Inget har skickats till skrivaren.';
     if(data.jobs.some(t=>t.job===j.job))review44(j.job);
    }
   }
   if(compare)result.textContent='Jämförelse klar. Välj kvalitet och skiva till kön.';
  }catch(err){result.textContent=err.message}finally{working=false;for(const field of form.elements)field.disabled=false;if(form.isConnected)update()}
 };
}

function review44(id){
 const j=data.jobs.find(t=>t.job===id);
 if(!j)return toast('Jobbet saknas.');
 const ready=['Förberedd','Överförd'].includes(j.stage),spool=data.rolls.find(r=>r.id===j.spool);
 const canStart=C5.control&&ready&&j.enough&&j.placement&&(j.tools||mounted(1)?.id===j.spool)&&!data.active;
 const again=['Klar','Avbruten','Avslutad – kontrollera resultatet'].includes(j.stage);
 const legend=j.tools?.map(t=>'<div class="actions"><b>M'+t.slotId+'</b>'+dot43({color:t.fileColor})+' → '+dot43({color:t.slotColor})+esc(t.name)+' · '+fmt(t.grams)+' g</div>').join('');
 chooser(j.model,'<div id="review44"><small>'+esc(j.stage)+(j.tools?' · PETG · M1–M'+j.tools.length:' · M1 · '+esc(spool?.name||j.material))+'</small>'+(j.tower52?'<p>Temperaturtorn · 240 → 238 → 235 °C · lager 1 / 36 / 66</p>':'')+(j.width?'<p>Rensningstorn · '+j.width+' mm · ≈ '+fmt(j.tower)+' g</p>':'')+(legend?'<p>Fil → skrivare · kontrollera färgordningen</p>'+(j.recipe?'<p>'+esc(j.recipe.mode)+' · '+j.recipe.process.bed+' °C · '+(j.probe==='speed'?125:j.recipe.process.top)+' mm/s</p>'+j.recipe.rolls.map((r,i)=>'<small>M'+(i+1)+' · '+r.first+' → '+r.temp+' °C · '+r.flow+' × · '+r.speed+' mm³/s · '+r.fan+' %</small><br>').join(''):'')+(j.slowTop?'<p>Ovansida · max 40 mm/s</p>':'')+''+legend:'')+'<p>'+esc(qualityLabel(j))+' · '+esc(j.time)+' · '+fmt(j.grams)+' g · '+(j.support?'Med stöd':'Utan stöd')+'</p>'+
 '<p>'+esc(forecast44(j))+'</p><details id="price48"><summary>Jämför starttider</summary><div id="timing48"></div></details><div class="segments"><button data-mode="plate" aria-pressed="true">Skivad modell</button><button data-mode="path" aria-pressed="false">Lagervy</button></div>'+
 '<img id="plate44" alt="Skivarens förhandsvisning" src="/creator5/preview/'+j.job+'"><div id="layer44" hidden><canvas width="720" height="720"></canvas><label id="count44"></label><input aria-label="Välj lager" type="range" min="1" max="'+j.layers+'" value="1"><small>' + (j.tools?'Ovanifrån · filens färger · endast extrudering':'Ovanifrån · turkos modell · orange stöd · endast extrudering') + '</small></div>'+
 (ready&&!canStart?'<p class="warn43">Kontrollera rullplacering, diameter, saldo och pågående jobb.</p>':'')+
 '<div id="launch44">'+(canStart?'<button class="prime" id="check44">Kontrollera inför start</button>':again?'<button id="copy44">Förbered ny kopia i kön</button>':'')+'</div></div>');
 const box=el('review44'),feedback=choose43.querySelector('[role=status]'),area=el('layer44'),slider=area.querySelector('input'),canvas=area.querySelector('canvas'),ctx=canvas.getContext('2d');
 el('price48').ontoggle=e=>{if(e.target.open)timing48(el('timing48'),seconds48(j.time))};
 let seq=0,timer;
 function drawLayer(){
  const number=Number(slider.value),tick=++seq;
  clearTimeout(timer);ctx.clearRect(0,0,720,720);
  el('count44').textContent='Lager '+number+' av '+j.layers+' · läser…';
  timer=setTimeout(async()=>{
   if(!box.isConnected||!choose43.open)return;
   try{
    const paths=await api('layer',{job:id,number});
    if(tick!==seq||!box.isConnected)return;
    const min=[256,256],max=[0,0];
    for(const a of paths)for(const d of [0,1]){min[d]=Math.min(min[d],a[1+d],a[3+d]);max[d]=Math.max(max[d],a[1+d],a[3+d])}
    const k=630/Math.max(3,max[0]-min[0],max[1]-min[1]);
    ctx.save();ctx.translate(360,360);ctx.scale(k,-k);ctx.translate(-(min[0]+max[0])/2,-(min[1]+max[1])/2);
    ctx.lineWidth=Math.max(.22,1/k);
    for(const [type,x,y,X,Y,cx,cy,cw] of paths){
     ctx.beginPath();ctx.moveTo(x,y);ctx.strokeStyle=j.tools?.[type]?.fileColor||(type?'#ffbb58':'#62e3c3');
     if(cx!=null)ctx.arc(cx,cy,Math.hypot(x-cx,y-cy),Math.atan2(y-cy,x-cx),Math.atan2(Y-cy,X-cx),cw);
     else ctx.lineTo(X,Y);
     ctx.stroke();
    }
    ctx.restore();el('count44').textContent='Lager '+number+' av '+j.layers+(paths.length?'':' · inga linjer');
   }catch(err){if(box.isConnected&&tick===seq)el('count44').textContent=err.message}
  },100);
 }
 slider.oninput=drawLayer;
 box.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{
  const path=b.dataset.mode==='path';
  el('plate44').hidden=path;area.hidden=!path;
  box.querySelectorAll('[data-mode]').forEach(t=>t.setAttribute('aria-pressed',String(t===b)));
  if(path)drawLayer();
 });
 if(el('copy44'))el('copy44').onclick=async e=>{
  e.target.disabled=true;
  try{
   const copy=await api('repeat',{job:id});await refresh();
   if(el('jobs'))el('jobs').innerHTML=jobList();
   if(box.isConnected&&choose43.open)review44(copy.job);
  }catch(err){feedback.textContent=err.message;e.target.disabled=false}
 };
 if(!el('check44'))return;
 el('check44').onclick=async e=>{
  const btn=e.target;btn.disabled=true;feedback.textContent='Kontrollerar skrivaren…';
  try{
   const result=await api('launch',{action:'check',job:id});
   if(!box.isConnected||!choose43.open)return;
   feedback.textContent='';
   const holder=el('launch44');
   holder.innerHTML='<form><b>Bekräfta vid skrivaren</b><p>Kontrollen gäller i 90 sekunder.</p>'+
    ['Byggplattan sitter plant och är tom',j.tools?'Jag har kontrollerat färger och PETG i valda munstycken':'Rätt PETG-rulle är laddad i M1','Jag är vid skrivaren och övervakar starten'].map((l,i)=>'<label><input type="checkbox" required name="c'+i+'">'+l+'</label>').join('')+
    '<label>Skriv START för att bekräfta<input name="confirm" required pattern="START" autocomplete="off"></label><button class="prime">Överför och starta utskrift</button></form>';
   const f=holder.querySelector('form');f.scrollIntoView({block:'nearest'});
   f.onsubmit=async ev=>{
    ev.preventDefault();if(f.dataset.sent)return;
    f.dataset.sent='1';f.querySelector('button').disabled=true;
    feedback.textContent='Kontrollerar och skickar…';
    try{
     await api('launch',{action:'start',job:id,nonce:result.nonce,clear:f.elements.c0.checked,material:f.elements.c1.checked,attended:f.elements.c2.checked,confirm:f.elements.confirm.value});
     if(box.isConnected&&choose43.open){choose43.close();setTab('home');scroller().scrollTo(0,0)}
     toast('Startbegäran mottagen. Kontrollera skrivaren.');await refresh();
    }catch(err){feedback.textContent=err.message+' Stäng och kontrollera status före nytt försök.'}
   };
  }catch(err){feedback.textContent=err.message;btn.disabled=false}
 };
}
el('extra').addEventListener('click',e=>{if(e.target.dataset.review)review44(e.target.dataset.review)});

const materialOptions=t=>'<option value="">Välj material</option>'+['PETG','PLA','TPU','ABS','ASA','PC'].map(v=>'<option '+(t===v?'selected':'')+'>'+v+'</option>').join('');
const numeric=(name,title,v='',max=50000,min=0,step='.01',required=true)=>'<label>'+title+'<input type="number" inputmode="decimal" name="'+name+'" value="'+esc(v)+'" min="'+min+'" max="'+max+'" step="'+step+'" '+(required?'required':'')+'></label>';
const named=(s,title='Namn')=>'<label class="wide">'+title+'<input name="name" required maxlength="70" value="'+esc(s.name)+'"></label>';
const typeField=s=>'<label>Material<select required name="type">'+materialOptions(s.type)+'</select></label>';
const detailFields=s=>['diameter','nozzle','bed'].map((k,i)=>'<label>'+['Diameter, mm','Munstycke, °C','Bädd, °C'][i]+'<input name="'+k+'" maxlength="24" value="'+esc(s[k])+'"></label>').join('');
const filePicker=(title,order=false)=>'<button type="button" class="pick">'+title+'</button><input type="file" accept="image/*" hidden data-scan="'+(order?'order':'label')+'">';
const statusBox='<p class="scanStatus" role="status"></p>';
const submitRow=title=>'<div class="actions"><button class="prime">'+title+'</button><button type="button" data-closeform>Stäng</button></div>'+statusBox;
function inventory(x){
 const list=data.rolls,pending=data.pending||[];
 const count=list.filter(r=>r.remaining>0).length;
 const grams=list.reduce((n,r)=>n+r.remaining,0);
 const value=list.reduce((n,r)=>n+r.remaining*(r.price??0)/r.grams,0);
 const unknown=list.filter(r=>r.remaining>0&&r.price==null).length;
 x.innerHTML='<section id="stock42"><h2>Filamentlager</h2><button class="prime" id="cal52">Kalibreringsassistent · 5.2</button><button id="journal45">Profiler och kalibrering</button><div class="splitCost"><div><small>I lager · '+count+(count===1?' rulle':' rullar')+'</small>'+fmt(grams)+' g</div><div><small>'+(unknown?'Känt värde':'Lagervärde')+'</small>'+money(value)+'</div></div>'+
 (unknown?'<p>'+unknown+(unknown===1?' rulle':' rullar')+' saknar pris.</p>':'')+
 '<div class="actions"><button id="label42" class="prime">Skanna etikett</button><button id="order42">Importera order</button><button id="newroll">+ Lägg till rulle</button></div><p>Ta en bild eller välj ett foto. Bilden läses lokalt på servern och sparas inte. Kontrollera alltid förslagen.</p></section>'+
 panel43()+'<section id="pending42"><h2>Beställt · '+pending.length+(pending.length===1?' produkt':' produkter')+'</h2>'+
 (pending.map((r,i)=>item(r.name,r.type+' · '+money(r.price)+(r.price!==r.original?' · före fördelning '+money(r.original):''),'','<div class="actions"><button data-receive="'+i+'">Ta emot</button><button data-discard="'+i+'">Ta bort</button></div>')).join('')||'<small>Inga väntande leveranser.</small>')+'</section><section id="rollform" hidden></section>'+
 '<section><h2>I lager</h2><p>Färdiga jobb dras av automatiskt. Justera vikten vid spill och avbrutna jobb.</p>'+list.map((s,i)=>item(s.name,s.type+' · '+fmt(s.remaining)+' av '+fmt(s.grams)+' g · '+kr(s.price)+(s.price==null?'':' · '+money(s.price*1000/s.grams)+'/kg'),'<i class="swatch" style="background:'+s.color+'"></i>','<progress max="'+s.grams+'" value="'+s.remaining+'"></progress><small>'+esc([s.diameter?s.diameter+' mm':'',s.nozzle?'Munstycke '+s.nozzle:'',s.bed?'Bädd '+s.bed:'',s.type!=='PETG'?'Endast lager · ingen utskriftsprofil':''].filter(Boolean).join(' · '))+'</small>'+rollActions(s)+'<button data-edit="'+i+'">Redigera</button>')).join('')+'</section>';
 x.insertAdjacentHTML('beforeend',trail43());sensors43();
 el('newroll').onclick=()=>rollForm({});
 el('label42').onclick=()=>{rollForm({},true);el('rollform').querySelector('[data-scan]').click()};
 el('order42').onclick=()=>{orderForm();el('rollform').querySelector('[data-scan]').click()};
 x.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>rollForm(list[b.dataset.edit]));
 x.querySelectorAll('[data-receive]').forEach(b=>b.onclick=()=>receiveForm(pending[b.dataset.receive]));
 x.querySelectorAll('[data-discard]').forEach(b=>b.onclick=async()=>{
  const r=pending[b.dataset.discard];
  if(!confirm('Ta bort '+r.name+' från väntande leveranser?'))return;
  try{await api('receive',{id:r.id,discard:true});await refresh();show()}catch(e){toast(e.message)}
 });
}
async function scanImage(file,order){
 if(file.size>30000000)throw Error('Välj en bild under 30 MB.');
 const url=URL.createObjectURL(file),img=new Image();
 try{
  img.src=url;await img.decode();
  const scale=Math.min(1,2200/Math.max(img.naturalWidth,img.naturalHeight));
  let raw=file;
  if(scale<1||file.size>8388608||!['image/png','image/jpeg','image/webp'].includes(file.type)){
   const canvas=document.createElement('canvas');
   canvas.width=Math.round(img.naturalWidth*scale);canvas.height=Math.round(img.naturalHeight*scale);
   canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
   raw=await new Promise(ok=>canvas.toBlob(ok,'image/jpeg',.94));
  }
  if(!raw)throw Error('Välj en JPEG- eller PNG-bild.');
  const res=await fetch('/creator5/scan-'+(order?'order':'label'),{method:'POST',headers:{'X-Panel':'tailscale'},body:raw});
  const result=await res.json();if(!res.ok)throw Error(result.error||'Bilden kunde inte läsas.');
  return result;
 }finally{URL.revokeObjectURL(url)}
}
function openForm(title,html,save,read){
 const panel=el('rollform');panel.hidden=false;
 panel.innerHTML='<h2>'+esc(title)+'</h2><form>'+html+'</form>';
 const f=panel.querySelector('form'),status=f.querySelector(':scope > .scanStatus:last-child');
 f.onclick=e=>{
  const b=e.target.closest('button');
  if(b?.matches('.pick'))b.nextElementSibling.click();
  if(b?.hasAttribute('data-closeform')){panel.hidden=true;panel.innerHTML=''}
 };
 f.onchange=async e=>{
  const input=e.target,file=input.files?.[0];if(!file)return;
  input.value='';
  const msg=input.parentElement.querySelector('.scanStatus')||status;
  msg.textContent='Läser bilden…';
  const controls=[...f.elements].filter(c=>!c.disabled&&!c.hasAttribute('data-closeform'));
  controls.forEach(c=>c.disabled=true);
  try{
   const r=await scanImage(file,input.dataset.scan==='order');
   if(f.isConnected){msg.textContent=read(r,input);msg.scrollIntoView({block:'center'})}
  }catch(err){msg.textContent=err.message+' Du kan fylla i manuellt.'}
  finally{controls.forEach(c=>c.disabled=false)}
 };
 f.onsubmit=async e=>{
  e.preventDefault();if(f.dataset.busy)return;
  f.dataset.busy='1';status.textContent='';
  try{
   const message=await save(f);
   if(message){await refresh();show();toast(message)}
  }catch(err){status.textContent=err.message}
  finally{delete f.dataset.busy}
 };
 panel.scrollIntoView({behavior:'smooth',block:'start'});return f;
}
const rollFields=(s,batch=false)=>'<div class="fields">'+named(s)+(batch?'':typeField(s))+'<label>Färg<input type="color" name="color" value="'+(s.color||'#888888')+'"></label>'+numeric('grams','Nettovikt, g',s.grams,10000,1)+
 (batch?'':numeric('remaining','Kvar, g',s.remaining,10000)+numeric('price','Rullpris, kr',s.price??'',50000,0,'.01',false))+detailFields(s)+'</div>';
function fillLabel(box,r,type){
 if(type&&r.type&&type!==r.type)return 'Etiketten verkar visa '+r.type+'. Kontrollera att du valt rätt produkt.';
 for(const k of ['name','type','grams','color','diameter','bed','nozzle']){
  const input=box.querySelector('[name="'+k+'"]');if(input&&r[k])input.value=r[k];
 }
 const remaining=box.querySelector('[name=remaining]');
 if(remaining&&r.grams)remaining.value=r.grams;
 return (r.type&&!r.grams?'Nettovikt saknas. Ange vikten i gram och kontrollera övriga uppgifter. ':!r.type||r.uncertain?'Osäker avläsning. Kontrollera särskilt vikt och temperatur. ':'Kontrollera alla uppgifter före registrering. ')+(r.type&&r.type!=='PETG'?'Endast för lager. ':'')+'Temperaturerna är anteckningar och styr inte skrivaren.';
}
function rollForm(s,scan=false){
 const f=openForm(s.id?'Redigera rulle':'Ny rulle',(s.id?'':filePicker('Välj etikettbild'))+statusBox+
 rollFields(s.id||scan?s:{type:'PETG',grams:1000,remaining:1000})+submitRow('Spara rulle'),async form=>{
  const a=Object.fromEntries(new FormData(form));if(s.id)a.type=s.type;
  await api('spool',{...a,id:s.id,price:a.price===''?null:+a.price,grams:+a.grams,remaining:+a.remaining,previous:s.remaining});
  return 'Rullen är sparad.';
 },r=>fillLabel(f,r));
 if(!s.id)f.elements.grams.oninput=()=>{f.elements.remaining.value=f.elements.grams.value};
 else f.elements.type.disabled=true;
}
function orderForm(){
 const key=crypto.randomUUID();
 const f=openForm('Ny beställning',filePicker('Välj orderbild',true)+statusBox+'<p>Ange ett radpris per produkt eller flerpack. Kontrollera att alla produkter finns med. Skillnaden mot betalt belopp fördelas proportionellt.</p><div id="orderLines"></div><button type="button" id="addLine">+ Produkt</button>'+numeric('total','Betalt för dessa produkter, kr')+'<p id="adjust42"></p>'+submitRow('Spara som beställt'),async form=>{
  const lines=[...form.querySelectorAll('fieldset')].map(b=>({name:b.elements.name.value,type:b.elements.type.value,price:+b.elements.price.value}));
  if(!lines.length)throw Error('Lägg till en produkt.');
  const total=+form.elements.total.value;
  if(!confirm('Registrera '+lines.length+(lines.length===1?' produkt':' produkter')+' för '+money(total)+' som beställda?'))return;
  await api('purchase',{key,lines,total});return 'Beställningen sparades.';
 },r=>{
  if(!r.lines.length)return 'Inga tydliga produktrader. Fyll i manuellt.';
  el('orderLines').innerHTML='';r.lines.forEach(add);
  f.elements.total.value=r.total??'';update();
  return 'Kontrollera alla priser, antalet produkter och slutbeloppet.';
 });
 function update(){
  const sum=[...f.querySelectorAll('[name=price]')].reduce((n,i)=>n+Number(i.value),0);
  el('adjust42').textContent='Radpriser '+money(sum)+(f.elements.total.value!==''?' · Skillnad '+money(sum-Number(f.elements.total.value)):'');
 }
 function add(s={}){
  const b=document.createElement('fieldset');
  b.innerHTML='<div class="fields">'+named(s,'Produkt eller flerpack')+typeField(s)+numeric('price','Radpris, kr',s.price)+'</div><button type="button">Ta bort rad</button>';
  b.querySelector('button').onclick=()=>{b.remove();update()};el('orderLines').append(b);
 }
 f.oninput=update;el('addLine').onclick=()=>add();add();
}
function receiveForm(line){
 const f=openForm('Ta emot '+line.name,'<p>'+esc(line.type)+' · '+money(line.price)+' för hela produkten. Priset delas lika mellan rullarna med avrundning till ören.</p>'+numeric('count','Antal rullar i leveransen',1,30,1,1)+'<div id="pack42"></div>'+submitRow('Bekräfta och lägg i lager'),async form=>{
  const rolls=[...form.querySelectorAll('fieldset')].map(b=>Object.fromEntries([...b.querySelectorAll('[name]')].map(i=>[i.name,i.name==='grams'?+i.value:i.value])));
  if(rolls.length!==+form.elements.count.value)throw Error('Kontrollera antalet rullar.');
  await api('receive',{id:line.id,rolls});return 'Leveransen finns nu i lagret.';
 },(r,input)=>fillLabel(input.closest('fieldset'),r,line.type));
 function resize(){
  const n=+f.elements.count.value,pack=el('pack42');
  if(!Number.isInteger(n)||n<1||n>30)return;
  while(pack.children.length>n)pack.lastElementChild.remove();
  while(pack.children.length<n){
   const b=document.createElement('fieldset');
   b.innerHTML='<legend>Rulle '+(pack.children.length+1)+'</legend>'+filePicker('Skanna etikett')+statusBox+rollFields({name:line.name},true);pack.append(b);
  }
  for(const [i,b] of [...pack.children].entries()){
   const cents=Math.round(line.price*100);
   b.querySelector('legend').textContent='Rulle '+(i+1)+' · '+money((Math.floor(cents/n)+(i<cents%n?1:0))/100);
  }
 }
 f.elements.count.oninput=resize;resize();
}
async function pushStatus(){
 if(!el('pushstatus'))return;
 if(!C5.pushEnabled){el('join').disabled=true;el('pushstatus').textContent='Konfigurera en separat kontaktadress för Web Push i installationen.';return}
 if(!reg||!window.PushManager||!window.Notification){el('pushstatus').textContent='Notiser kräver en webbläsare med Web Push eller hemskärmsappen på iPhone.';return}
 const sub=await reg.pushManager.getSubscription();if(el('pushstatus'))el('pushstatus').textContent=sub?'Den här enheten har en prenumeration.':'Notiser är av på den här enheten.'
}
async function toggle(on){
 try{
 if(!reg||!window.Notification||!window.PushManager)throw Error('Öppna panelen från hemskärmen på din iPhone.');
 if(on&&!C5.pushEnabled)throw Error('Konfigurera en separat kontaktadress för Web Push i installationen.');
 if(on&&await Notification.requestPermission()!=='granted')throw Error('Tillåt notiser i inställningarna.');
 let sub=await reg.pushManager.getSubscription();
 if(on){
 const k=data.publicKey.replace(/-/g,'+').replace(/_/g,'/');
 sub=sub||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:Uint8Array.from(atob(k+'='.repeat((4-k.length%4)%4)),c=>c.charCodeAt(0))});
 await api('subscribe',{...sub.toJSON(),language:document.documentElement.lang});toast('Testnotis skickad.')
 }else if(sub){await api('unsubscribe',{endpoint:sub.endpoint});await sub.unsubscribe();toast('Notiser avstängda.')}
 await pushStatus()
 }catch(e){toast(e.message)}
}
if('serviceWorker' in navigator)navigator.serviceWorker.register('/creator5/sw.js').then(()=>navigator.serviceWorker.ready).then(r=>{reg=r;pushStatus()}).catch(()=>toast('Kunde inte registrera notiser.'));
async function refresh(){
 if(document.hidden)return;
 try{const first=!data;data=await api('overview');C5.protect(data);sample();deep43();if(first||['home','history'].includes(tab)||tab==='events'&&!el('eventsBusy'))show()}
 catch{if(el('electric'))el('electric').innerHTML='<h2>El och kostnad</h2><p>Mätvärden saknas. Försöker igen.</p>';toast('Övervakningsdata kunde inte hämtas.')}
}
if(!C5.control)el('controls').hidden=true;
C5.redraw=refresh;
el('tabs').onclick=e=>{const b=e.target.closest('button[data-tab]');if(b){setTab(b.dataset.tab);scroller().scrollTo(0,0)}};
el('notices').onclick=()=>{setTab('events');scroller().scrollTo(0,0)};
window.addEventListener('hashchange',()=>{if(choose43.open)choose43.close();setTab(location.hash.slice(1));deep43()});
function calendar48(start,finish){
 const english=globalThis.C5?.locale==='en-GB';
 const stamp=t=>new Date(t).toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';
 return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//AlberiQ 3D Pro//Print planner//'+(english?'EN':'SV'),'BEGIN:VEVENT','UID:print-'+start+'@example.invalid','DTSTAMP:'+stamp(Date.now()),'DTSTART:'+stamp(start),'DTEND:'+stamp(finish),english?'SUMMARY:Planned 3D print':'SUMMARY:Planerad 3D-utskrift',english?'DESCRIPTION:Check the plate and spool. Supervise the start.':'DESCRIPTION:Kontrollera platta och rulle. Starta under tillsyn.','BEGIN:VALARM','TRIGGER:-PT5M','ACTION:DISPLAY',english?'DESCRIPTION:Check the printer before starting':'DESCRIPTION:Kontrollera skrivaren före start','END:VALARM','END:VEVENT','END:VCALENDAR',''].join('\r\n')
}
async function save48(file){
 if(navigator.canShare?.({files:[file]})){await navigator.share({files:[file]});return}
 const url=URL.createObjectURL(file),link=document.createElement('a');
 link.href=url;link.download=file.name;link.target='_blank';link.rel='noopener';link.click();setTimeout(()=>URL.revokeObjectURL(url),60000)
}
function seconds48(t){
 return [...String(t).matchAll(/(\d+)\s*([dhms])/g)].reduce((s,x)=>s+Number(x[1])*({d:86400,h:3600,m:60,s:1}[x[2]]),0)
}
function timing48(box,duration=3600,editable=false){
 box.innerHTML=`<div class="lab47"><div class="fields">
 <label>Tid i minuter<input id="duration48" type="number" min="1" max="10080" value="${Math.ceil(duration/60)}" ${editable?'':'readonly'}></label>
 <label>Klart inom<select id="until48"><option value="">Alla priser</option><option value="6">6 timmar</option><option value="12">12 timmar</option><option value="24">24 timmar</option><option value="48">48 timmar</option></select></label></div>
 <button type="button" class="prime" id="calc48">Hitta billigaste start</button><div id="result48" role="status"></div>
 <small>Jämför nu och kvartsskiften i vald tidszon. Uppskattat elpris från lokal prisfil. Elområde och avgifter är inte verifierade. Inget startas eller bokas.</small></div>`;
 const out=box.querySelector('#result48'),run=box.querySelector('#calc48'),input=box.querySelector('#duration48'),limit=box.querySelector('#until48');
 const date=t=>new Date(t).toLocaleString(globalThis.C5?.locale||'en-GB',{timeZone:globalThis.C5?.zone||'Europe/Stockholm',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});
 let rev=0;
 input.oninput=limit.onchange=()=>{rev++;out.replaceChildren();run.disabled=false};
 run.onclick=async()=>{
  if(!input.reportValidity()||!input.value)return;
  const tick=++rev;run.disabled=true;out.textContent='Jämför kvartspriser…';
  try{
   const r=await api('schedule',{duration:editable?Number(input.value)*60:duration,hours:Number(limit.value)||null});
   if(tick!==rev||!out.isConnected)return;
   if(r.error){out.textContent=r.error;return}
   const b=r.best,values=b.segments.map(s=>s.price),min=Math.min(...values),max=Math.max(...values);
   out.innerHTML=`<article><small>Billigast av ${r.count} möjliga starter</small>
   <b>${date(b.start)} – ${date(b.finish)}</b>
   <div class="splitCost"><div><small>Beräknad el</small>${money(b.cost)}</div><div><small>Jämfört med nu</small>${r.current==null?'Saknas':money(Math.max(0,r.current-b.cost))+' lägre'}</div></div>
   <small>${fixed(r.kWh,3)} kWh · ${fmt(r.profile.mean)} W i snitt från ${r.profile.count} jobb · ${r.profile.curves?'effektkurvor från '+r.profile.curves+' jobb':'jämn effekt antagen'}</small>
   ${data.active?'<p class="warn43">Ett jobb är registrerat som pågående. Förslaget tar inte hänsyn till ledig skrivartid.</p>':''}
   <div class="bars48" aria-hidden="true">${values.map(v=>'<i style="height:'+(max===min?55:15+85*(v-min)/(max-min))+'%"></i>').join('')}</div>
   <small>Pris under jobbet · ${fixed(min,3)} till ${fixed(max,3)} kr/kWh</small>
   <details><summary>Pris per kvart</summary>${b.segments.map(s=>'<small>'+date(s.from)+' · '+fixed(s.price,4)+' kr/kWh · '+fixed(s.kWh,4)+' kWh</small>').join('')}</details>
   ${r.alternatives.length?'<b>Andra starttider</b>'+r.alternatives.map(t=>'<small>'+date(t.start)+' · '+money(t.cost)+'</small>').join(''):''}
   ${b.start>Date.now()+300000?'<button type="button" class="calendar48">Spara kalenderpåminnelse</button><small>Importera filen i kalendern. Påminnelse fem minuter före billigaste start.</small>':''}
   <small>Priser hämtade ${date(r.at)} · jämförelse till ${date(r.until)}</small></article>`
   const button=out.querySelector('.calendar48');
   if(button)button.onclick=async()=>{
    if(b.start<=Date.now()){out.textContent='Starttiden har passerat. Jämför igen.';return}
    try{await save48(new File([calendar48(b.start,b.finish)],'AlberiQ-3D-Pro.ics',{type:'text/calendar'}))}
    catch(e){if(e.name!=='AbortError')labError(e)}
   };
  }catch(e){if(tick===rev)out.textContent=e.message}finally{if(tick===rev)run.disabled=false}
 };
 run.click()
}
function plan48(){
 chooser('Planera utskrift','<div class="lab47"><label>Utskriftsjobb<select id="job48"><option value="">Egen tid</option>'+data.jobs.map((j,i)=>'<option value="'+i+'">'+esc(j.model)+' · '+esc(j.time)+'</option>').join('')+'</select></label><div id="box48"></div></div>');
 const pick=el('job48');
 pick.onchange=()=>timing48(el('box48'),pick.value===''?3600:seconds48(data.jobs[+pick.value].time),pick.value==='');
 pick.onchange()
}
function plan49(){
 const colors=['#68dbc2','#ff9952','#428bfa','#d561ad'];
 chooser('Flerfärg',`<div class="lab47" id="multi49">
 <p>För utskrift behövs 2–4 monterade PETG-rullar, 1,75 mm. Du kan förhandsgranska med virtuella rullar.</p>
 <label>Underlag<select id="source4"><option value="files">Separata delar eller testklossar</option><option value="project">En 3MF med 2–4 verktyg</option></select></label>
 <div id="project4" hidden><label>Välj flerfärgsprojekt<input type="file" id="file4" accept=".3mf"></label><small>Delarna måste vara tilldelade i följd från M1. Endast geometrin används. Appen skivar om med lokal profil. Målad yta eller enbart maskinkod stöds inte.</small></div>
<details id="tips51"><summary>5.1 · Guide för PETG i flera färger</summary>
<p>Inslogic PETG 2.0 · 0,4 mm. Grundvärden att prova. Snabb för prototyper, Standard för vardagsbruk och Premium för små detaljer.</p>
<p>1 · Börja med torrt material. Vid trådar eller läckage anger Inslogic 50 °C i 4 timmar. Förvara torrt. Kontrollera rena munstycken och platta samt färgordningen.</p>
<p>2 · Prova samma modell två gånger. Behåll 240 °C på första lagret och 75 °C på bädden. Jämför 240 och 235 °C på övriga lager. Ändra bara ett värde per prov.</p>
<p>3 · Inslogic anger 230–240 °C vid 50–100 mm/s, 240–270 °C vid 100–200 mm/s och bädd 70–80 °C. För långsammare detaljer är 235 °C ett försök. Appen begränsar munstycket till 235–245 °C. Testa tillverkarens 100 % fläkt separat mot profilens max 70 %. Kontrollera lagerstyrkan.</p>
<p>4 · Kontrollera automatisk PA på skrivaren. Appen kan inte läsa om den användes. Prova flöde per rulle i Orca och välj jämnast ovansida utan glipor eller åsar. Spara sedan profilen. Maxflöde begränsar hastigheten.</p>
<p>5 · Vid förskjutna färger, kontrollera munstyckenas inbördes läge. Vid lodräta ränder, kontrollera vibrationskompensering och VFA. Små omkretsar styrs av motsvarande cirkelradie. Behåll tornet och granska varje lager före start.</p>
<small>Underlag · Inslogic PETG 2.0 · Flashforge FAQ och kalibrering · OrcaSlicer</small></details>
 <label>Sparad profil<select id="multi53"></select></label><div id="picked53"></div><label>Utskriftsprofil<select id="quality51"><option value="">Ursprunglig · 0,20 mm</option><option value="quick">Snabb · 0,24 mm</option><option value="standard">Standard · 0,20 mm</option><option value="premium">Premium · 0,10 mm</option></select></label>
 <label>Rensningstorn<select id="width52"><option value="base">Profilens bredd</option><option value="compact">Prova 36 mm</option></select></label><small>Jämför gram och tid med samma modell. Kontrollera att tornet ryms och står stabilt.</small><div id="process51"></div>
 <label>Ovansida<select id="top4"><option value="standard">Standard</option><option value="slow">Lugnare · max 40 mm/s</option></select></label><label>Jobbnamn<input id="name4" maxlength="64" placeholder="Flerfärg PETG"></label>
 <div class="fields"><label>Verktyg<select id="count49"><option value="2">M1–M2</option><option value="3">M1–M3</option><option value="4" selected>M1–M4</option></select></label>
 <label>Placering<select id="mode49"><option value="aligned">Gemensamt origo</option><option value="apart">Bredvid varandra</option></select></label></div>
 <small>För en sammanhängande modell måste delarna redan vara inpassade i samma koordinatsystem. Bredvid varandra passar för fristående objekt.</small>
 ${colors.map((c,i)=>`<article data-tool="${i}"><b>M${i+1}</b>
 <label>Rulle<select class="sp49"><option value="">Virtuell rulle</option>${data.rolls.map(r=>'<option value="'+esc(r.id)+'" '+(mounted(i+1)?.id===r.id?'selected':'')+'>'+esc(r.name)+'</option>').join('')}</select></label>
 <div class="fields"><label>Material<select class="mat49">${['PETG','PLA','PC','TPU','ABS','ASA'].map(t=>'<option>'+t+'</option>').join('')}</select></label><label>Färg<input class="col49" type="color" value="${c}"></label></div>
 <div class="roll51"></div><label class="roleLabel4">Uppgift<select class="role49"><option value="demo">Testkloss</option><option value="file">Egen STL / 3MF</option>${i?'<option value="support">Stödmaterial</option>':''}</select></label>
 <input aria-label="Modell M${i+1}" type="file" accept=".stl,.3mf"></article>`).join('')}
 <div id="savebox51" hidden><button id="save51">Spara profil för valda rullar</button><button id="reset51">Visa grundvärden</button><p id="saved51" role="status"></p></div>
 <p>Skivningsprognos för PETG. Andra kombinationer visar geometri och färg. Materialens vidhäftning och temperaturer måste kontrolleras separat.</p>
 <button class="prime" id="preview49">Förhandsgranska</button><div id="result49" role="status"></div></div>`);
 const box=el('multi49'),out=el('result49'),run=el('preview49'),cards=[...box.querySelectorAll('article')];
 let rev=0,order=[],last52;
 const mode=el('quality51'),pick53=el('multi53');
 function select53(auto){
  const ids=cards.slice(0,+el('count49').value).map(c=>c.querySelector('.sp49').value);
  const rows=matching53(ids);
  if(auto){
   pick53.innerHTML=options53(rows);pick53.value=rows.find(p=>p.favorite)?.id||'';
   pick53.parentElement.hidden=!rows.length;
  }
  const p=rows.find(p=>p.id===pick53.value);
  mode.parentElement.hidden=el('width52').parentElement.hidden=!!p;
  el('picked53').innerHTML=p?'<article><b>'+esc(p.name)+'</b>'+summary53(p)+'<small>Välj själv för att byta inställningar.</small></article>':'';
  if(p){
   el('process51').hidden=el('savebox51').hidden=el('top4').parentElement.hidden=true;
   cards.forEach(c=>c.querySelector('.roll51').hidden=true)
  }else{
   el('process51').hidden=false;cards.forEach(c=>c.querySelector('.roll51').hidden=false);
   setup()
  }
 }

 const basic={bed:75,outer:45,top:30,small:20,radius:5,wallAccel:2000,topAccel:1000,walls:3,shell:5,fill:15};
 const presets={standard:basic,quick:{...basic,outer:60,top:40,walls:2,shell:4},premium:{...basic,outer:30,top:20,small:15,wallAccel:1500,topAccel:800,shell:6}};
 const keys={bed:['Bädd °C',70,80],outer:['Yttervägg mm/s',15,80],top:['Ovansida mm/s',10,80],radius:['Gränsradie mm',1,12],small:['Små omkretsar mm/s',10,40],wallAccel:['Yttervägg mm/s²',300,5000],topAccel:['Ovansida mm/s²',300,2000],walls:['Väggar',2,5],shell:['Topplager',4,12],fill:['Fyllning %',10,40],first:['Första lagret °C',235,245],temp:['Övriga lager °C',235,245],flow:['Flödesfaktor',0.90,1.05],speed:['Maxflöde mm³/s',2,9],fan:['Maxfläkt %',40,100]};
 const fields=o=>'<div class="fields">'+Object.entries(o).map(([k,v])=>{
  const [label,min,max]=keys[k];
  return '<label>'+label+'<input type="number" required data-k="'+k+'" min="'+min+'" max="'+max+'" step="'+(k==='flow'?0.001:1)+'" value="'+Number(v)+'"></label>'
 }).join('')+'</div>';
 function setup(reset=false,only=null){
  const m=mode.value,saved=reset?null:data.profiles51?.[m];
  if(!only){
   el('top4').parentElement.hidden=!!m;el('savebox51').hidden=!m;
   el('process51').innerHTML=m?'<details><summary>Testprofil · finjustera</summary><p>Första lagret 0,20 mm · rensningstorn på · strykning av · manuell PA av.</p>'+fields(saved?.process||presets[m])+'</details>':'';
  }
  cards.forEach(c=>{
   if(only&&only!==c)return;
   const id=c.querySelector('.sp49').value,r=saved?.rows?.[id];
   c.querySelector('.roll51').innerHTML=m?'<details><summary>'+(r?'Sparad profil':'Testvärden')+' · '+(r?.temp??(m==='premium'?235:240))+' °C</summary>'+fields(r||{first:240,temp:m==='premium'?235:240,flow:0.98,speed:7,fan:70})+'</details>':'';
  })
 }
 function readRecipe(){
  if(!mode.value)return null;
  const read=node=>Object.fromEntries([...node.querySelectorAll('[data-k]')].map(e=>{
   if(!e.validity.valid){e.closest('details').open=true;e.reportValidity();throw Error('Kontrollera profilvärdena.')}
   return [e.dataset.k,e.valueAsNumber];
  }));
  return {mode:mode.value,process:read(el('process51')),rolls:cards.filter(c=>!c.hidden).map(read)};
 }
 el('save51').onclick=async()=>{
  try{
   const ids=cards.filter(c=>!c.hidden).map(c=>c.querySelector('.sp49').value);
   data.profiles51=await api('profiles51',{recipe:readRecipe(),ids});
   el('saved51').textContent='Profil sparad.'
  }catch(e){el('saved51').textContent=e.message}
 };
 el('reset51').onclick=()=>{setup(true);sync()};
 function sync(){
  el('saved51').textContent='';
  rev++;run.disabled=false;out.replaceChildren();
  const project=el('source4').value==='project';
  el('project4').hidden=!project;
  el('mode49').disabled=project;
  if(project){el('mode49').value='aligned'}
  cards.forEach((card,i)=>{
   const count=Number(el('count49').value);
   card.hidden=i>=count;
   const q=s=>card.querySelector(s),role=q('.role49'),r=data.rolls.find(x=>x.id===q('.sp49').value);
   if(i){role.lastElementChild.disabled=i!==count-1;if(role.value==='support'&&i!==count-1)role.value='demo'}
   q('.roleLabel4').hidden=project;q('input[type=file]').hidden=project||role.value!=='file';
   q('.mat49').disabled=q('.col49').disabled=!!r;
   if(r){q('.mat49').value=r.type;q('.col49').value=r.color}
  })
 }
 box.onchange=e=>{
  if(out.contains(e.target))return;
  if(e.target===mode)setup();
  if(e.target.matches('.sp49,#count49'))select53(true);
  if(e.target===pick53)select53(false);
  if(e.target.matches('.role49,#source4,#count49'))order=[];
  sync()
 };
 box.oninput=e=>{if(e.target.matches('[data-k],#name4')){sync();if(e.target.closest('.roll51'))e.target.closest('details').querySelector('summary').textContent='Redigerad profil'}};
 setup();select53(true);sync();
 run.onclick=async()=>{
  const tick=++rev;run.disabled=true;
  out.textContent='Bygger geometrin och kontrollerar verktygsbyten…';
  try{
   const files=[],rolls=[],project=el('source4').value==='project';
   if(project){
    const src=el('file4').files[0];
    if(!src||!/[.]3mf$/i.test(src.name))throw Error('Välj ett flerfärgsprojekt i 3MF-format.');
    files.push(src);
   }
   const parts=cards.filter(c=>!c.hidden).map((card,i)=>{
    const q=s=>card.querySelector(s),id=q('.sp49').value;
    rolls.push(data.rolls.find(x=>x.id===id));
    let ext=project?'demo':q('.role49').value,size=0;
    if(ext==='file'){
     const f=q('input[type=file]').files[0];
     if(!f||!/[.](stl|3mf)$/i.test(f.name))throw Error('Välj en STL eller 3MF för M'+(i+1));
     files.push(f);size=f.size;ext=f.name.split('.').pop().toLowerCase()
    }
    return {id,type:q('.mat49').value,color:q('.col49').value,size,ext}
   });
   const blob=new Blob(files);
   if(blob.size>33554432)throw Error('Välj högst 32 MB totalt.');
   const name=el('name4').value.trim()||files[0]?.name.replace(/[.][^.]+$/,'')||'Flerfärg PETG';
   if(order.length!==parts.length)order=parts.map((_,i)=>i);
   const request52={parts,order,saved53:pick53.value,compact:!pick53.value&&el('width52').value==='compact',recipe:pick53.value?null:readRecipe(),mode:el('mode49').value,name,project,slowTop:el('top4').value==='slow'};
   let x=await api('multi',request52,blob);
   const fallback=out.isConnected&&tick===rev&&request52.compact&&(!x.grams||!x.key)&&parts.every(p=>p.type==='PETG');
   if(fallback){
    out.textContent='Provar profilens vanliga tornbredd…';
    x=await api('multi',{...request52,compact:false},blob);
   }
   if(!out.isConnected||tick!==rev)return;
   const costs=rolls.map((r,i)=>!x.grams||r?.price==null?null:r.price*x.grams[i]/r.grams);
   out.innerHTML=`<article><img src="data:image/png;base64,${x.png}" alt="Delar i valda färger"><b>${x.size.map(fmt).join(' × ')} mm</b>
   ${parts.map((p,i)=>'<p><i class="swatch" style="background:'+p.color+'"></i> M'+(i+1)+' · '+esc(rolls[i]?.name||'Virtuell '+p.type)+(p.ext==='support'?' · stöd':'')+(x.grams?' · '+fmt(x.grams[i])+' g':'')+(costs[i]!=null?' · '+money(costs[i]):'')+(rolls[i]&&x.grams?.[i]>rolls[i].remaining?' · för lite kvar':'')+(rolls[i]&&mounted(i+1)?.id!==p.id?' · ej monterad här':'')+'</p>').join('')}
   ${x.grams?'<b>'+esc(x.time)+' · '+x.changes+' verktygsbyten</b><p>'+fmt(x.grams.reduce((a,b)=>a+b))+' g totalt, varav cirka '+fmt(x.tower)+' g i rensningstornet. '+(costs.every(c=>c!=null)?'Material '+money(costs.reduce((a,b)=>a+b)):'Fullständigt rullpris saknas.')+'</p><details><summary>Jämför elpriser</summary><div id="timing49"></div></details>':'<p class="warn43">'+(x.unverified?'Alla verktyg kunde inte verifieras. Kontrollera om stöd behövs, att delarna inte överlappar och att rensningstornet ryms.':'Ingen verifierad skivningsprofil för kombinationen.')+'</p>'}
   ${x.key?'<button class="prime" id="queue4">Lägg i kön och granska</button><p>Ingen utskrift startas här. Granska den skivade plattan och bekräfta vid skrivaren.</p>':'<p class="warn43">'+esc(x.block||'Endast förhandsvisning. För utskrift behövs 2–4 monterade PETG-rullar och godkänd skivning.')+'</p>'}
   <p>Exporten innehåller endast geometri och färger.</p>
   <button id="export49">Exportera modell som 3MF</button></article>`;
   if(x.key)el('queue4').onclick=async e=>{
    const button=e.currentTarget;
    button.disabled=run.disabled=true;
    button.textContent='Kontrollerar valda munstycken…';
    try{
     const saved=await api('queue-plate',{key:x.key});
     await refresh();
     if(el('jobs'))el('jobs').innerHTML=jobList();
     if(box.isConnected&&choose43.open)review44(saved.job);
     toast('Sparad i kön. Ingen utskrift startad.');
    }catch(err){button.textContent=err.message+' Förhandsgranska på nytt.'}
    finally{run.disabled=false}
   };
   if(x.grams){
    const sig=JSON.stringify([parts,order,pick53.value||readRecipe(),el('mode49').value,el('top4').value,files.map(f=>[f.name,f.lastModified])]);
    const note=document.createElement('p');
    note.textContent=(fallback?'Återgång till profilens bredd. ':'')+'Rensningstorn · '+x.width+' mm'+(last52?.sig===sig&&last52.width!==x.width?' · '+fmt(x.tower-last52.tower)+' g jämfört med '+last52.width+' mm · '+last52.time:'');
    out.querySelector('img').after(note);
    last52={sig,width:x.width,tower:x.tower,time:x.time}
   }
   const swaps=document.createElement('div');
   swaps.innerHTML=parts.map((part,k)=>part.ext==='support'?'':'<label>Del '+(k+1)+' '+dot43(parts[order.indexOf(k)])+'<select data-part="'+k+'">'+parts.map((p,i)=>p.ext==='support'?'':'<option value="'+i+'" '+(order[i]===k?'selected':'')+'>M'+(i+1)+' · '+esc(rolls[i]?.name||p.color)+'</option>').join('')+'</select></label>').join('');
   out.querySelector('img').after(swaps);
   swaps.onchange=e=>{e.stopPropagation();
    const k=+e.target.dataset.part,to=+e.target.value,from=order.indexOf(k);
    [order[from],order[to]]=[order[to],order[from]];
    sync();run.click()
   };
   if(x.grams)out.querySelector('details').ontoggle=e=>{if(e.target.open)timing48(el('timing49'),seconds48(x.time))};
   const file=new File([Uint8Array.from(atob(x.project),v=>v.charCodeAt(0))],'AlberiQ-3D-Pro.3mf',{type:'model/3mf'});
   el('export49').onclick=async()=>{
    try{
     await save48(file)
    }catch(e){if(e.name!=='AbortError')labError(e)}
   };
   out.scrollIntoView({block:'start'})
  }catch(e){if(tick===rev)out.textContent=e.message}finally{if(tick===rev)run.disabled=false}
 }
}
el('extra').addEventListener('click',e=>{
 if(e.target.id==='plan48')plan48();
 if(e.target.id==='plan49')plan49()
});

function calibration52(){
 const rolls=[1,2,3,4].map(mounted);
 const valid=r=>r?.type==='PETG'&&Number(r.diameter?.replace(',','.'))===1.75;
 const stop=rolls.findIndex(r=>!valid(r)),n=stop<0?4:stop;
 chooser('Kalibrering · 5.2','<div class="lab47" id="assistant52">'+
 '<p>1 · Temperatur → 2 · Maxflöde → 3 · Kontrollera PA på skrivaren → 4 · Flödesfaktor</p>'+
 rolls.map((r,i)=>'<div class="actions"><b>M'+(i+1)+'</b>'+(r?dot43(r)+esc(r.name):'—')+(valid(r)?'':' · Kontrollera PETG 1,75 mm')+'</div>').join('')+
 '<label>Välj prov<select id="kind52"><option value="tower">Temperaturtorn · M1</option><option value="temp">Temperatur · flera rullar</option><option value="speed">Maxflöde · flera rullar</option><option value="flow">Flödesfaktor · flera rullar</option></select></label>'+
 '<div id="options52"></div><p id="help52"></p><button class="prime" id="run52">Beräkna prov</button><div id="result52" role="status"></div>'+
 '<button id="ledger52">Betygsätt och jämför prov</button></div>');
 const box=el('assistant52'),kind=el('kind52'),out=el('result52'),run=el('run52');
 const choices={temp:[235,238,240],speed:[5,6,7,8,9],flow:[.94,.96,.98,1,1.02]};
 const units={speed:'mm³/s',temp:'°C',flow:'×'},names={speed:'Maxflöde',flow:'Flödesfaktor',temp:'Temperatur'};
 let revision=0;
 function reset(){
  revision++;out.replaceChildren();
  const k=kind.value,tower=k==='tower';
  run.disabled=n<(tower?1:2);
  el('help52').textContent=run.disabled?'Montera PETG i följd från M1.':tower?
   'Två pelare på gemensam fot. Läs nedifrån och upp. Lager 1–35 vid 240 °C, 36–65 vid 238 °C och 66–95 vid 235 °C. Jämför trådar, hörn och skiktstyrka. Bädd 75 °C.':
   (k==='flow'?'Välj jämnast ovansida utan glipor eller åsar.':k==='speed'?'Börja på 5 mm³/s. Höj ett steg per prov. Avbryt vid matningsproblem och välj en marginal under första tydliga felet. Kylningens hastighetssänkning är av i provet.':'Jämför samma prov vid olika temperaturer. Första lagret är 240 °C.')+' En platta per värde. M1 till vänster. Övriga rullvärden hämtas från Standard.';
 }
 function options(){
  const k=kind.value;
  el('options52').innerHTML=k==='tower'?'':'<div class="fields"><label>Verktyg<select id="count52">'+[2,3,4].filter(i=>i<=n).map(i=>'<option value="'+i+'" '+(n===i?'selected':'')+'>M1–M'+i+'</option>').join('')+'</select></label><label>'+names[k]+'<select id="step52">'+choices[k].map(v=>'<option value="'+v+'">'+fmt(v)+' '+units[k]+'</option>').join('')+'</select></label></div>';
  reset();
 }
 box.onchange=e=>e.target===kind?options():reset();options();
 el('ledger52').onclick=async()=>{try{journal45(null,await labCall({op:'list'}))}catch(e){labError(e)}};
 run.onclick=async()=>{
  const tick=++revision,k=kind.value,tower=k==='tower',id=rolls[0].id;
  run.disabled=true;out.textContent='Skivar prov…';
  try{
   let result,key;
   if(tower){
    const j=await api('tower52',{id,estimate:true});
    result=esc(j.time)+' · '+fmt(j.grams)+' g · '+money(j.cost);
   }else{
    const rows=rolls.slice(0,+el('count52').value),v=+el('step52').value;
    const recipe={mode:'standard',process:{bed:75,outer:45,top:30,small:20,radius:5,wallAccel:2000,topAccel:1000,walls:3,shell:5,fill:15},
     rolls:rows.map(r=>({temp:240,speed:7,flow:.98,fan:70,...data.profiles51?.standard?.rows?.[r.id],first:240,[k]:v}))};
    const x=await api('multi',{parts:rows.map(r=>({id:r.id,ext:'demo',size:0})),mode:'apart',probe:k,compact:true,recipe,name:names[k]+' '+v},new Blob([]));
    if(!x.key)throw Error(x.block||'Skivningen kunde inte verifieras.');
    key=x.key;
    result='<img style="width:100%" alt="Prov" src="data:image/png;base64,'+x.png+'">'+esc(x.time)+' · '+fmt(x.grams.reduce((a,b)=>a+b))+' g · '+money(rows.every(r=>r.price!=null)?rows.reduce((s,r,i)=>s+x.grams[i]*r.price/r.grams,0):null)+'<p>Rensningstorn ≈ '+fmt(x.tower)+' g</p>'+
     (x.peak?'<p>Planerat maxflöde på långa drag · '+x.peak.map((f,i)=>'M'+(i+1)+' '+fmt(f)).join(' / ')+' mm³/s</p>':'');
   }
   if(!box.isConnected||tick!==revision)return;
   out.innerHTML='<article>'+result+'<button class="prime" id="save52">Lägg i kön och granska</button><small>Ingen automatisk start.</small></article>';
   el('save52').onclick=async e=>{
    e.currentTarget.disabled=true;
    try{
     const j=tower?await api('tower52',{id,estimate:false}):await api('queue-plate',{key});
     await refresh();
     if(box.isConnected&&tick===revision)review44(j.job)
    }catch(err){if(tick===revision)out.textContent=err.message}
   }
  }catch(e){if(tick===revision)out.textContent=e.message}
  finally{if(tick===revision)run.disabled=false}
 }
}
async function inspect52(file,node){
 node.replaceChildren();if(!file)return;
 const img=new Image();img.src=await photo45(file);await img.decode();
 const canvas=document.createElement('canvas');canvas.width=canvas.height=160;
 const ctx=canvas.getContext('2d'),size=Math.min(img.width,img.height)*.48;
 ctx.drawImage(img,(img.width-size)/2,(img.height-size)/2,size,size,0,0,160,160);
 const px=ctx.getImageData(0,0,160,160).data;
 let dark=0,light=0,edges=0,total=0;
 for(let i=0;i<px.length;i+=4){
  const y=.299*px[i]+.587*px[i+1]+.114*px[i+2];
  dark+=y<15;light+=y>247;total++;
  if(i>=4&&i%640&&Math.abs(y-(.299*px[i-4]+.587*px[i-3]+.114*px[i-2]))>28)edges++
 }
 const msg=dark/total>.25?'Mörk bild. Prova mer ljus.':light/total>.25?'Ljusa partier saknar detaljer. Minska reflexerna.':edges/total<.002?'Låg detaljkontrast. Kontrollera fokus och sidoljus.':'Granska mittutsnittet. Leta efter glipor, åsar och lösa trådar.';
 canvas.style.width='100%';node.replaceChildren(canvas,msg);
}


const labCall=a=>api('lab',a);
const labError=e=>{const box=choose43.querySelector('[role=status]');if(choose43.open&&box){box.textContent=e.message;box.scrollIntoView({block:'nearest'})}else toast(e.message)};
async function photo45(file){
 if(!file?.size)return null;
 const img=await createImageBitmap(file);
 const c=document.createElement('canvas'),s=Math.min(1,800/Math.max(img.width,img.height));
 c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);
 c.getContext('2d').drawImage(img,0,0,c.width,c.height);img.close();
 const result=c.toDataURL('image/jpeg',.74);
 if(result.length>=480000)throw Error('Bilden är för stor. Beskär den och försök igen.');
 return result
}
function journal45(id,ledger){
 const r=data.rolls.find(x=>x.id===id)||mounted(1)||data.rolls[0];
 if(!r)return toast('Lägg till en rulle först.');
 const all=ledger.entries,rows=all.filter(p=>p.roll===r.id);
 const field=(k,title,v,min,max,step=1)=>'<label>'+title+'<input type="number" step="'+step+'" name="'+k+'" min="'+min+'" max="'+max+'" value="'+v+'" '+(k==='pa'?'':'required')+'></label>';
 const defaults=r.type==='PETG'?{temp:240,bed:75,flow:.98,fan:70,speed:7}:{temp:'',bed:'',flow:'',fan:'',speed:''};
 const active=rows.find(p=>p.id===r.profile?.id);
 const summary=p=>'V'+p.version+' · '+p.rating+'/5 · '+dt(p.at);
 chooser('Kalibrering',`<div class="lab47"><label>Filament<select id="roll45">${data.rolls.map(x=>'<option value="'+esc(x.id)+'" '+(r.id===x.id?'selected':'')+'>'+esc(x.name)+'</option>').join('')}</select></label>
 <p>${active?'M1 använder V'+active.version+' vid ny skivning.':'Ingen aktiv rullprofil.'} ${rows.length} sparade prov.</p>
 <div class="actions"><button id="new45" class="prime">Nytt prov</button>${active?'<button id="off45">Återgå till standard</button>':''}</div>
 <label>Flerfärgsprofil för vald rulle<select id="mode52"><option value="standard">Standard</option><option value="premium">Premium</option><option value="quick">Snabb</option></select></label>
 <small>Jämför betyg, tid för hela jobbet och material för vald rulle. Ett val ändrar bara nya skivningar. Första lagret och bädden behålls.</small>
 <button id="compare52">Jämför provbilder</button><div id="photos52" class="fields"></div><div id="versions45">${rows.map(p=>`<article><b>${summary(p)}${active===p?' · Aktiv':''}</b><small>${esc(p.title||'Fristående prov')}</small>
 ${p.metrics?'<small>'+esc(p.metrics.outcome)+' · M'+p.metrics.slot+' · '+fmt(p.metrics.seconds/60)+' min · '+(p.metrics.grams==null?'—':fmt(p.metrics.grams))+' g · '+money(p.metrics.cost)+'</small>':''}
 <p>${p.temp} / ${p.bed} °C · Flöde ${fixed(p.flow,3)} · ${fmt(p.speed)} mm³/s · Fläkt ${p.fan} % · PA ${p.pa??'–'}</p><p>${esc(p.note)}</p>
 <div class="actions">${p.photo?'<button data-photo="'+p.id+'">Bild</button>':''}${r.type==='PETG'?'<button data-apply52="'+p.id+'">Använd i flerfärg</button>':''}<button data-clone="${p.id}">Kopiera</button>${p!==active&&r.type==='PETG'?'<button data-use="'+p.id+'">Godkänn för M1</button>':''}</div></article>`).join('')}</div>
 <p>För M1 gäller PETG, 235–245 / 70–80 °C, flöde 0,90–1,05, max 1–7 mm³/s och maxfläkt 40–90 %. PA sparas enbart som anteckning. Befintliga jobb ändras aldrig.</p></div>`);
 const roll=r.id,rev=ledger.rev;
 el('compare52').onclick=async()=>{
  const node=el('photos52');
  if(node.childNodes.length){node.replaceChildren();return}
  const photos=rows.filter(p=>p.photo).slice(0,6);
  if(!photos.length){node.textContent='Inga provbilder ännu.';return}
  for(const p of photos){
   if(!node.isConnected)break;
   const cell=document.createElement('div'),image=new Image();
   cell.textContent='V'+p.version+' · '+p.rating+'/5 · '+p.temp+' °C · '+fmt(p.flow)+' ×';
   image.style.width='100%';cell.append(image);node.append(cell);
   try{image.src='data:image/jpeg;base64,'+(await labCall({op:'photo',id:p.id})).photo}catch(e){cell.textContent=e.message}
  }
 };
 el('roll45').onchange=e=>journal45(e.target.value,ledger);
 async function use(p){
  if(!confirm(p?'Använd V'+p.version+' för nya jobb på denna rulle? Bekräfta att du provat profilen. PA tillämpas inte.':'Använd standardinställningarna för nya jobb?'))return;
  try{
   const fresh=await labCall({op:'select',id:p?.id??null,confirm:true,roll,rev});
   await refresh();if(choose43.open)journal45(roll,fresh)
  }catch(e){labError(e)}
 }
 function edit(p){
  chooser('Nytt prov',`<form id="form45" class="lab47"><b>${esc(r.name)}</b>
  <label>Utgå från<select id="base45"><option value="">Egna värden</option>${all.filter(x=>x.type===r.type).map(x=>'<option value="'+x.id+'">'+esc(data.rolls.find(y=>y.id===x.roll)?.name||'Tidigare rulle')+' · '+summary(x)+'</option>').join('')}</select></label>
  <label>Provutskrift<select name="job"><option value="">Fristående prov</option>${data.history.filter(x=>x.tools?x.tools.some(t=>t.spool===roll):!x.spool||x.spool===roll).map(x=>'<option value="'+x.id+'">'+dt(x.start)+' · '+esc(x.name)+'</option>').join('')}</select></label>
  <div class="fields">${field('temp','Munstycke °C','',100,350)}${field('bed','Bädd °C','',0,130)}${field('flow','Flödesfaktor','',.5,1.5,.001)}${field('speed','Max mm³/s','',.1,80,.1)}${field('fan','Maxfläkt %','',0,100)}${field('pa','PA · endast logg','',0,1,.0001)}</div>
  <label>Betyg<select required name="rating"><option value="">Välj 1–5</option>${[5,4,3,2,1].map(n=>'<option>'+n+'</option>').join('')}</select></label>
  <label>Resultat<textarea name="note" maxlength="600" rows="3" placeholder="T.ex. jämn yta, trådar mellan hörnen"></textarea></label>
  <label>Foto av provet · sparas lokalt i journalen<input type="file" name="photo" accept="image/*"></label>
  <small>Placera provytan mitt i bilden. Bildkontrollen granskar exponering och kontrast. Välj själv ytfelet.</small><div id="photo52"></div><label>Hur ser ytan ut?<select id="defect52"><option value="">Välj observation</option><option>Jämn yta</option><option>Glipor</option><option>Åsar</option><option>Trådar</option><option>Matningsproblem</option></select></label><p id="advice52"></p>
  <p>Sparas som ett nytt prov. Du kan godkänna det separat.</p><div class="actions"><button type="button" id="back45">Tillbaka</button><button class="prime">Spara prov</button></div></form>`);
  const form=el('form45'),base=el('base45');
  form.elements.job.onchange=()=>{
   const h=data.history.find(x=>x.id===+form.elements.job.value),j=data.jobs.find(x=>x.filename===h?.file);
   const i=j?.tools?.findIndex(t=>t.spool===roll),v=j?.recipe?.rolls[i]||j?.tuning;
   base.onchange();
   if(v)for(const k of ['temp','flow','speed','fan'])form.elements[k].value=v[k];
   if(j?.bed_C)form.elements.bed.value=Number(j.bed_C);
   if(j?.tower52){form.elements.temp.value='';form.elements.temp.placeholder='235 / 238 / 240'}
   if(j?.probe||j?.tower52)form.elements.note.value=j.model;
  };
  form.elements.photo.onchange=()=>inspect52(form.elements.photo.files[0],el('photo52')).catch(labError);
  el('defect52').onchange=e=>{
   el('advice52').textContent=['','Kontrollera även skiktstyrkan.','Kontrollera matning och maxflöde innan du ökar flödesfaktorn.','Jämför med något lägre flödesfaktor.','Kontrollera fukt och temperatur före retraktion.','Avbryt provet och kontrollera matningen. Sänk maxflödet.'][e.target.selectedIndex];
  };
  base.value=p?.id||'';
  base.onchange=()=>{const v=all.find(x=>x.id===base.value)||defaults;for(const k of ['temp','bed','fan','flow','speed','pa'])form.elements[k].value=v[k]??''};
  base.onchange();
  el('back45').onclick=()=>journal45(roll,ledger);
  form.onsubmit=async e=>{
   e.preventDefault();const button=form.querySelector('.prime');if(button.disabled)return;button.disabled=true;
   try{
    const a=Object.fromEntries(new FormData(form));
    for(const k of ['temp','bed','fan','flow','speed','pa','job','rating'])a[k]=a[k]===''?null:Number(a[k]);
    if(el('defect52').value)a.note=(el('defect52').value+' · '+a.note).slice(0,600);
    a.photo=await photo45(a.photo);
    if(!form.isConnected||!choose43.open)return;
    const fresh=await labCall({...a,op:'add',roll,rev});
    if(form.isConnected&&choose43.open)journal45(roll,fresh)
   }catch(err){labError(err)}finally{button.disabled=false}
  }
 }
 el('new45').onclick=()=>edit(active);
 if(el('off45'))el('off45').onclick=()=>use(null);
 el('versions45').onclick=async e=>{
  const {clone,use:id,photo,apply52}=e.target.dataset;
  if(apply52){
   const mode=el('mode52');
   if(!confirm('Spara provets temperatur, flöde, maxflöde och fläkt för '+r.name+' · '+mode.selectedOptions[0].text+'?'))return;
   try{
    const fresh=await labCall({op:'apply52',mode:mode.value,roll,id:apply52,rev,confirm:true});
    await refresh();if(choose43.open)journal45(roll,fresh);toast('Profil sparad.')
   }catch(err){labError(err)}
   return
  }
  if(clone)edit(rows.find(p=>p.id===clone));
  if(id)use(rows.find(p=>p.id===id));
  if(photo)try{
   const img=e.target.closest('article').querySelector('img');
   if(img){img.remove();return}
   const x=new Image();x.alt='Provbild';x.src='data:image/jpeg;base64,'+(await labCall({op:'photo',id:photo})).photo;
   e.target.closest('article').append(x)
  }catch(err){labError(err)}
 }
}
function preset45(){
 const r=data.rolls.find(r=>r.id===el('spool').value),p=r?.profile;
 el('noz').value=p?.temp??240;el('plate').value=p?.bed??75;
 el('noz').readOnly=el('plate').readOnly=!!p;
 el('use45').dataset.profile=p?.id||'';
 el('use45').textContent=p?'Aktiv V'+p.version+' · '+p.temp+' / '+p.bed+' °C · flöde '+p.flow+' · '+p.speed+' mm³/s · maxfläkt '+p.fan+' %. Ändras under Filament.':'Standardprofil · justera temperaturerna nedan.'
}
function period46(ms,mode){
 const day=new Intl.DateTimeFormat('sv-SE',{timeZone:globalThis.C5?.zone||'Europe/Stockholm'}).format(ms);
 if(mode==='year')return day.slice(0,4);
 if(mode==='month')return day.slice(0,7);
 const d=new Date(day+'T00:00Z');d.setUTCDate(d.getUTCDate()+4-(d.getUTCDay()||7));
 const year=d.getUTCFullYear();
 return year+' · v'+String(Math.ceil(((d-Date.UTC(year,0,1))/86400000+1)/7)).padStart(2,'0')
}
function stats46(mode='month'){
 const groups=new Map();
 for(const h of data.history){
  const key=period46(h.end??h.start,mode);
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(h)
 }
 const blocks=[...groups].sort(([a],[b])=>b.localeCompare(a)).map(([key,rows])=>{
  const sum=f=>rows.reduce((n,r)=>n+(f(r)??0),0);
  const known=rows.filter(h=>h.total!=null).length;
  return {key,rows,known,sum,total:sum(h=>h.total),material:sum(h=>h.cost),power:sum(h=>h.electricity)}
 });
 const max=Math.max(1,...blocks.map(b=>b.material+Math.abs(b.power)));
 chooser('Statistik',`<div class="lab47"><div class="segments">${Object.entries({week:'Vecka',month:'Månad',year:'År'}).map(([m,title])=>'<button data-range46="'+m+'" aria-pressed="'+(mode===m)+'">'+title+'</button>').join('')}</div>
 <p>Avslutade jobb i historiken, grupperade efter lokalt slutdatum. Turkos visar material och blått visar el. Staplarna visar kända belopp.</p>
 ${blocks.map(({key,rows,known,sum,total,material,power})=>{
  const value=(f,format)=>{const count=rows.filter(r=>f(r)!=null).length;return !count?'Saknas':format(sum(f))+(count<rows.length?'*':'')};
  return `<article><div class="row"><b>${key}</b><b>${known===rows.length?money(total):'Ofullständig kostnad'}</b></div>
  <div class="bar46"><i style="width:${100*material/max}%"></i><i style="width:${100*Math.max(0,power)/max}%"></i></div>
  <small>${rows.length} jobb · ${rows.filter(h=>h.outcome==='Klar').length} klara · ${rows.filter(h=>h.outcome==='Avbruten').length} avbrutna</small>
  <div class="splitCost"><div><small>Material</small>${value(h=>h.cost,money)}</div><div><small>El</small>${value(h=>h.electricity,money)}</div></div>
  <small>${value(h=>h.used,n=>fmt(n)+' g')} · ${value(h=>h.energy?.last&&!h.energy.partial?h.energy.kWh:null,n=>fixed(n,3)+' kWh')} · ${fmt(sum(h=>h.end-h.start)/3600000)} h</small>
  ${known<rows.length?'<p>* Delbelopp. Kompletta jobb '+known+'/'+rows.length+(known?' · '+money(total):'')+'</p>':''}
  <details><summary>Jobb och mätkurvor</summary>${rows.map(r=>`<p><b>${esc(r.name)}</b><br>${dt(r.start)} · ${esc(r.outcome)} · ${money(r.total)}
  ${r.prediction?.total!=null?'<br>Prognos '+money(r.prediction.total)+(r.total==null?'':' · differens '+money(r.total-r.prediction.total)):''}
  ${data.curves.includes(r.id)?'<br><button data-curve46="'+r.id+'">Visa mätkurvor</button>':'<br>Äldre jobb eller mätkurva saknas'}</p>`).join('')}</details></article>`
 }).join('')||'<p>Inga avslutade jobb ännu.</p>'}
 </div>`);
 choose43.querySelectorAll('[data-range46]').forEach(b=>b.onclick=()=>stats46(b.dataset.range46));
 choose43.querySelectorAll('[data-curve46]').forEach(b=>b.onclick=async()=>{
  if(b.nextElementSibling){b.nextElementSibling.remove();return}
  b.disabled=true;
  try{
   const rows=await labCall({op:'series',id:+b.dataset.curve46});
   const box=document.createElement('span');
   box.innerHTML=['Effekt · W','Kvartspris · kr/kWh','El hittills · kr'].map((label,i)=>{
    const pts=rows.filter(r=>r[i+1]!=null).map(r=>[r[0],r[i+1]]);
    if(!pts.length)return '<small>'+label+' saknas</small>';
    const vals=pts.map(p=>p[1]),min=Math.min(...vals),max=Math.max(...vals),start=rows[0][0],end=rows.at(-1)[0];
    const path=pts.map(([t,v],j)=>(!j||t-pts[j-1][0]>65000?'M':'L')+(4+292*(t-start)/Math.max(1,end-start)).toFixed(1)+' '+(72-64*(v-min)/Math.max(.0001,max-min)).toFixed(1)).join(' ');
    return '<small>'+label+' · '+fixed(min,3)+' till '+fixed(max,3)+'</small><svg class="graph46" viewBox="0 0 300 80" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" d="'+path+'"/></svg>'
   }).join('')+(rows.length?'<small>'+dt(rows[0][0])+' – '+dt(rows.at(-1)[0])+' · '+rows.length+' mätpunkter</small>':'');
   b.after(box)
  }catch(e){labError(e)}finally{b.disabled=false}
 })
}
function vision47(){
 const v=data.vision,active=data.active;
 const title=!active?'Väntar på utskrift':v?.id!==active.id?'Väntar på första bilden':Date.now()-v.at>95000?'Ingen färsk bild':v.reason?v.reason+' · '+v.streak+' bilder':v.learning?'Lär in normalbild':'Inga tydliga avvikelser';
 return '<section><h2>Bildanalys · beta</h2><b>'+esc(title)+'</b><p>Lokalt på servern. Tre avvikande bilder i följd kan ge en varning. Analysen kan missa fel och pausar aldrig skrivaren.</p>'+
 (v&&v.id===active?.id?'<small>Senast '+dt(v.at)+' · avvikelse '+fmt(v.score)+' / gräns '+fmt(v.limit)+'</small>':'')+
 '<button id="review47">Granska varningar · '+data.warnings.length+'</button></section>'
}
function review47(){
 chooser('Kameravarningar','<div class="lab47"><p>Din bedömning sparas för utvärdering. De senaste 40 varningarna visas. Äldre bilder kan ha rensats.</p>'+data.warnings.map(x=>`<article><b>${esc(x.name)}</b><small>${dt(x.at)} · ${esc(x.reason)}</small>
 <img src="/creator5/frames/${esc(x.frame)}" alt="Kamerabild saknas" loading="lazy"><p>${esc(x.label||'Ej bedömd')}</p><div class="actions"><button data-feedback="${x.frame}">Normal</button><button data-feedback="${x.frame}" data-value="Fel">Fel</button></div></article>`).join('')+(!data.warnings.length?'<p>Inga varningar ännu.</p>':'')+'</div>');
 choose43.querySelectorAll('[data-feedback]').forEach(b=>b.onclick=async()=>{
  try{
   const frame=b.dataset.feedback,label=b.dataset.value||b.textContent;
   await labCall({op:'feedback',frame,label});
   b.closest('article').querySelector('p').textContent=label;
   const w=data.warnings.find(x=>x.frame===frame);if(w)w.label=label
  }catch(e){labError(e)}
 })
}
el('extra').addEventListener('click',async e=>{
 try{
  if(e.target.id==='cal52')calibration52();
  if(e.target.id==='journal45')journal45(null,await labCall({op:'list'}));
  if(e.target.id==='stats46')stats46();
  if(e.target.id==='review47')review47()
 }catch(err){labError(err)}
});

setTab(location.hash.slice(1));refresh();setInterval(refresh,10000)
})();
