(()=>{
const el=id=>document.getElementById(id);
const {esc,fmt,kr,dt}=globalThis.C5Display.formats(C5.locale,globalThis.C5?.zone||'Europe/Stockholm');
const grid=document.querySelector('main>.grid');
grid.insertAdjacentHTML('beforebegin','<nav id="tabs"></nav><button id="notices" hidden></button><div id="extra" hidden></div><div id="toast" role="status" hidden></div>');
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
function provider70(source,raw){
 const moon=source==='moonraker';
 if(!moon&&source!=='stock')throw Error('Okänd anslutning');
 const s=moon?raw?.result?.status?.print_stats:raw;
 return {source,enabled:!moon,status:(moon?s?.state:s?.status)||'unknown',file:(moon?s?.filename:s?.printFileName)||'',
  slots:moon?[]:(s?.slots??[]),canSkip:false};
}
function match71(tools,slots){
 let best=null,score=Infinity;
 function visit(i,used,cost){
  if(cost>=score)return;
  if(i===tools.length){best=used;score=cost;return}
  const t=tools[i];
  slots.forEach((r,k)=>{
   if(!r||used.includes(k)||r.type!=='PETG'||Number(String(r.diameter).replace(',','.'))!==1.75||
      !Number.isFinite(r.remaining)||r.remaining<t.grams+reserve61(t.grams)||
      !t.color||r.color?.toLowerCase()!==t.color.toLowerCase())return;
   visit(i+1,used.concat(k),cost+(k===t.toolId?0:1)+(r.id===t.spool?0:5));
  });
 }
 visit(0,[],0);return best;
}
function guidance71(j,spool){
 const p=provider70('stock',state);
 const tools=j.tools||[{...j,toolId:0,color:spool?.color}];
 const slots=[1,2,3,4].map(n=>sensed(n)==='PETG'?mounted(n):null);
 const match=match71(tools,slots);
 return '<details><summary>7.1 · Kontrollera färger och saldo</summary><p>Flashforge · '+esc(p.status)+' · Moonraker av</p>'+
 (match?tools.map((t,i)=>'<p>'+dot43(slots[match[i]])+' M'+(t.toolId+1)+' → M'+(match[i]+1)+' · '+esc(slots[match[i]].name)+' · '+fmt(t.grams)+' g</p>').join(''):'<p>Ingen fullständig matchning. Kontrollera givare, PETG, färg och saldo inklusive marginal.</p>')+
 '<small>Färg från monterade rullar. Vid ändring krävs ny skivning. Filen är oförändrad.</small></details>';
}
function plate72(host,parts,choose){
 if(!parts.length){host.textContent='Separata objekt saknas i filen. Använd lagervyn.';return}
 host.innerHTML='<p>Välj en del på plattan eller i listan. Framkant nedåt.</p><svg viewBox="0 0 256 256" width="100%" style="max-height:340px;background:#0c1922;border:1px solid #557080">'+parts.map((p,i)=>{
 const pts=p.poly.map(([x,y])=>[x,256-y]),x=pts.map(q=>q[0]),y=pts.map(q=>q[1]);
 return '<g data-part="'+i+'"><polygon fill="'+esc(p.color||'#60dfbf')+'" fill-opacity=".55" stroke="white" points="'+pts.join(' ')+'"/><text fill="white" text-anchor="middle" x="'+((Math.min(...x)+Math.max(...x))/2)+'" y="'+((Math.min(...y)+Math.max(...y))/2+3)+'" font-size="8">'+(i+1)+'</text></g>'
 }).join('')+'</svg><select aria-label="Del">'+parts.map((p,i)=>'<option value="'+i+'">'+(i+1)+' · '+esc(p.name)+'</option>').join('')+'</select><p></p>';
 const list=host.querySelector('select');
 function focus(i){
  list.value=i;host.querySelectorAll('polygon').forEach((q,k)=>q.setAttribute('stroke-width',k===i?2:.4));
  const p=parts[i],x=p.poly.map(q=>q[0]),y=p.poly.map(q=>q[1]);
  host.lastElementChild.textContent=fmt(Math.max(...x)-Math.min(...x))+' × '+fmt(Math.max(...y)-Math.min(...y))+' mm · '+(p.info||'Objektgräns från skivaren');
  if(choose)choose(i);
 }
 list.onchange=()=>focus(+list.value);
 host.querySelector('svg').onclick=e=>{const g=e.target.closest('[data-part]');if(g)focus(+g.dataset.part)};
 focus(0);
}
function sensed(n,s=state){
 const f=provider70('stock',s).slots.find(t=>t.slotId===n);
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
 return (info54(r).low?'Lågt saldo · ':'')+fmt(r.remaining)+' g kvar · '+(r.price==null?'Pris saknas':money(r.remaining*r.price/r.grams)+' kvar');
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
 return '<section><h2>Rullbyten, vägningar och spill</h2>'+(data.mounts?.log.slice(0,20).map(e=>item(e.weighed?'Vägd · '+e.name+' · '+fmt(e.net)+' g':e.waste?'Spill · '+fmt(e.waste)+' g · '+kr(e.cost):'M'+e.slot+' · '+(e.name||'Rulle borttagen'),dt(e.at)+(e.weighed?' · '+fmt(e.gross)+' − '+fmt(e.tare)+' g · tidigare '+fmt(e.previous)+' g':e.waste?' · '+e.name:(e.from?' · från M'+e.from:'')+(e.removed?' · tog bort '+e.removed:'')))).join('')||'<small>Inga byten registrerade.</small>')+'</section>'+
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
  toast(a.action==='weigh'?'Vikten har sparats.':a.action==='waste'?'Spill registrerat.':'Rullvalet är sparat i appen.');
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
 return '<small>'+(n?'Munstycke '+n:'Ej kopplad')+' · '+stockInfo(r)+'</small><div class="actions"><button data-card43="'+r.id+'">QR och plats</button><button data-weigh="'+r.id+'">Väg rulle</button><button data-waste="'+r.id+'">Spill</button></div>';
}
function card43(r){
 if(!r)return toast('Rullen hittades inte.');
 chooser(r.name,'<div class="qr43"><img alt="QR-kod för rullen" src="/creator5/roll-qr/'+r.id+'"><p>'+esc(r.type)+' · '+stockInfo(r)+'</p><button id="printLabel54">Skriv ut QR-etikett</button><small>Skanna med mobilkameran för att öppna rullen via Tailscale.</small></div><p>Välj munstycke</p><div class="actions">'+[1,2,3,4].map(n=>'<button class="'+(position(r.id)===n?'prime':'')+'" data-to="'+n+'">M'+n+'</button>').join('')+'</div>');
 const qr=choose43.querySelector('img');
 el('printLabel54').onclick=()=>{
  if(!qr.naturalWidth)return toast('Vänta tills QR-koden visas.');
  document.getElementById('paper54')?.remove();
  const label=document.createElement('div');label.id='paper54';
  label.append(qr.cloneNode(),document.createTextNode(r.name+' · '+r.type+' · '+r.grams+' g'));
  document.body.append(label);
  window.addEventListener('afterprint',()=>label.remove(),{once:true});
  window.print();
 };
 choose43.querySelector('img').onerror=()=>{choose43.querySelector('[role=status]').textContent='QR-koden kunde inte skapas.'};
 choose43.querySelectorAll('[data-to]').forEach(b=>b.onclick=()=>{selectHead(+b.dataset.to);choose43.querySelector('[data-pick="'+r.id+'"]')?.focus()});
}
const reserve61=g=>Math.max(2,Math.ceil(g*5)/100);
function weigh61(r){
 const revision=data.mounts.revision;
 const last=data.mounts.log.find(e=>e.id===r.id&&e.weighed);
 chooser('Väg rulle','<p>'+esc(r.name)+' · '+stockInfo(r)+'</p><p>Väg rullen utan hållare. Ange vikten av en likadan tom spole. Vägningen ersätter saldot och ändrar inga utskriftskostnader.</p><form>'+numeric('gross','Rulle med filament, g','',50000,.01)+numeric('tare','Tom spole, g',last?.tare??'',50000,.01)+'<p id="net61"></p><button class="prime" disabled>Spara nytt saldo</button></form>');
 const f=choose43.querySelector('form');
 function update(){
  const gross=f.elements.gross.valueAsNumber,tare=f.elements.tare.valueAsNumber;
  const net=Math.round((gross-tare)*100)/100,ok=net>=0&&net<=r.grams&&tare>0;
  el('net61').textContent=ok?'Nytt saldo '+fmt(net)+' g · ändring '+fmt(net-r.remaining)+' g':'Ange båda vikterna. Nettot ska vara mellan 0 och '+fmt(r.grams)+' g.';
  f.querySelector('button').disabled=!ok;
  return ok?{action:'weigh',gross,tare,id:r.id,previous:r.remaining}:null;
 }
 f.oninput=update;update();
 f.onsubmit=e=>{e.preventDefault();const a=update();if(a)commit43(a,revision)};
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
 if(head)selectHead(+head);
 if(id)card43(data.rolls.find(r=>r.id===id));
 if(b.dataset.weigh)weigh61(data.rolls.find(r=>r.id===b.dataset.weigh));
 if(waste)waste43(data.rolls.find(r=>r.id===waste));
});
function deep43(){
 const target59=location.hash.match(/^#plate\/([a-z0-9-]{1,48})$/);
 if(target59&&data?.center59){history.replaceState(null,'','#queue');setTab('queue');plates59(target59[1]);return}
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
 const p=provider70('stock',s);const on=!!p.file||['printing','paused','pause','pausing','resuming'].includes(p.status);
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
 const stamp=v=>new Date(v).toLocaleTimeString(C5.locale,{hour:'2-digit',minute:'2-digit',second:end-start<100000?'2-digit':undefined});
 el('plot').innerHTML=html+'<text x="56" y="181">'+stamp(start)+'</text><text x="531" text-anchor="end" y="181">'+stamp(end)+'</text></svg>';
 if(!t)el('caption').insertAdjacentHTML('beforeend','<span>Sedan panelen öppnades</span>');
}
function finished123(s,h){
 return s?.status==='completed'&&h?.outcome==='Klar'&&Number.isSafeInteger(h.id)&&
  h.file===s.printFileName&&s.targetPrintLayer>0&&s.targetPrintLayer===s.printLayer&&
  ['',0,'0'].includes(s.errorCode)&&s.platTargetTemp===0&&s.nozzleTargetTemps?.length===4&&
  s.nozzleTargetTemps.every(v=>v===0)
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
   live51.innerHTML=(tool?dot43(tool)+' Trolig position M'+slot+' · '+esc(tool.name):'Aktivt munstycke okänt')+remaining;
  }
 }
 const light=s.lightStatus==='open';
 const btn=(act,txt,cls='')=>'<button class="'+cls+'" data-act="'+act+'">'+txt+'</button>';
 el('commands').innerHTML=btn(light?'LightOff':'LightOn',light?'Släck lampan':'Tänd lampan')+(run?btn('Pause','Pausa utskrift','prime'):paused?btn('Resume','Återuppta','prime'):'')+(run||paused?btn('Cancel','Avbryt jobb','warn'):'');
 if(job&&finished123(s,data?.history?.[0])&&!data.active)
  el('commands').insertAdjacentHTML('beforeend',btn('ClearFinished','Kvittera utskrift','prime'))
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
 if(e.missingPrice)return amount+' · pris saknas för del av jobbet · omräkning efter avslut när kvartpriserna finns';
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
 const m=data.meter||{},r=state?.printFileName&&state.printFileName===data.active?.file&&!document.body.classList.contains('stale')&&Date.now()-data.heartbeat<=75000?data.active:null;
 const prior=el('electric').querySelector('details')?.open;
 const cell=(label,v)=>'<div class="cell"><small>'+label+'</small><span>'+v+'</span></div>';
 const incomplete=m.watts==null||m.kWh==null||m.price==null;
 el('electric').innerHTML='<div class="row"><h2>'+svg('bolt')+'El och kostnad</h2><small>'+(m.setup?'Shelly ej ansluten':incomplete?(m.price==null&&m.watts!=null&&m.kWh!=null?'Väntar på elpris':'Mätdata saknas'):new Date(m.at).toLocaleTimeString(C5.locale))+'</small></div><div class="stats">'+cell('Effekt nu',fixed(m.watts,1)+' W')+cell('Elpris · '+esc(m.source||'aktuell kvart'),fixed(m.price,4)+' kr/kWh')+cell('Shelly · mätarställning',fixed(m.kWh)+' kWh')+cell('Pågående utskrift',r?.energy?.last?fixed(r.energy.kWh)+' kWh':'–')+'</div>'+(r?'<p>'+esc(summary(r))+'</p>':'')+'<small>El från registrerad start till avslut. Kvartspriset används utan extra påslag. Totalen omfattar el och filament.</small>';
 const energy=document.createElement('details');
 energy.id='energy131';energy.open=!!prior;
 const summary131=document.createElement('summary');summary131.textContent='El och kostnad';
 const host=el('electric');energy.append(summary131,...host.children);host.append(energy);
 const idle=data.idle124;
 if(idle){
  const line=document.createElement('p'),en=C5.locale==='en-GB';
  line.textContent=(en?'Cold idle':'Kall vila')+' · '+fmt(idle.mean)+' W ('+fmt(idle.min)+'–'+fmt(idle.max)+' W) · n='+idle.count+' · '+(en?'Light ':'Lampa ')+(idle.light==='open'?(en?'on':'på'):(en?'off':'av'));
  energy.append(line)
 }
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
 if(act==='ClearFinished'){
  const h=data?.history?.[0]
  if(!finished123(state,h)||data.active)return
  if(!confirm('Kvittera '+(h.name||file)+'? Bekräfta att delarna är borttagna och byggplattan är tom. Ingen ny utskrift startas.'))return
  Object.assign(a,{run:h.id,clear:true,confirmation:'CLEAR '+file})
 }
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
 try{const r=await api('control',a);toast(r.confirmed?(act==='ClearFinished'?'Kvitterat. Bedöm utskriften i Historik inför nästa start.':'Ändringen är bekräftad.'):'Skrivaren har ännu inte bekräftat ändringen. Kontrollera skärmen.');el('sync').click()}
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
 film.onloadedmetadata=null;film.pause();film.removeAttribute('src');film.load();film.hidden=true;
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
  photoError.hidden=true;film.hidden=false;film.onloadedmetadata=()=>{if(request===movieRequest&&button.dataset.offset!=null)film.currentTime=Number(button.dataset.offset)/6};film.src=objectURL;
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
 return '<p>Avslutade jobb per slutmånad i svensk tid, inklusive avbrutna jobb. Visar de upp till 300 senaste sparade jobben.</p>'+
 monthGroups(data.history).map(([key,g])=>{
  const label=new Date(key+'-15T12:00Z').toLocaleDateString('sv-SE',{month:'long',year:'numeric'});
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
el('extra').addEventListener('click',async e=>{
 if(e.target.dataset.photo87){
  const b=e.target;b.disabled=true;
  try{const img=document.createElement('img');img.alt='Foto av utskriftsresultatet';img.style.width='100%';img.src=(await api('photo87',{id:+b.dataset.photo87})).url;b.replaceWith(img)}
  catch(err){toast(err.message);b.disabled=false}
 }
 if(e.target.dataset.result64)grade121(Number(e.target.dataset.result64))
 if(e.target.dataset.save53)save53(e.target.dataset.save53);
 if(e.target.id==='manage53')manage53()
 if(e.target.id==='lab89')await lab89()
});
const scores121={base:'Första lagret',edge:'Kanter och konturer',top:'Ovansida'}
const dims121={width:'Bredd',depth:'Djup',height:'Höjd'}
function measures121(old,j,open){
 const m=old?.measure121||{}
 const pick=(k,label,options)=>'<label>'+label+'<select name="'+k+'"><option value="">Ej bedömt</option>'+options.map(v=>'<option '+(m[k]===v?'selected':'')+'>'+v+'</option>').join('')+'</select></label>'
 return '<details '+(open?'open':'')+'><summary>Provprotokoll · 12.1</summary><p>Valfritt. 1 = tydliga fel, 3 = acceptabelt, 5 = jämnt utan synliga fel. Bedöm i samma ljus.</p><div class="fields">'+
 Object.entries(scores121).map(([k,label])=>pick(k,label,[1,2,3,4,5])).join('')+pick('fit','Passform',['Passar','För trång','För lös','Passar inte'])+
 '</div><p>Mät samma del när den svalnat. Skriv vilken del i anteckningen.</p><div class="fields">'+Object.entries(dims121).map(([k,label])=>'<label>'+label+', mm<input name="'+k+'" type="number" step="0.01" min="0.01" max="300" value="'+esc(m[k]??'')+'"></label>').join('')+
 '<label>Första fellager<input name="fault" type="number" min="1" max="'+esc(j.layers)+'" value="'+esc(m.fault??'')+'"></label></div></details>'
}
function readMeasure121(form){
 const obj={}
 for(const k of [...Object.keys(scores121),...Object.keys(dims121),'fit','fault']){
  const v=form.elements.namedItem(k).value
  if(v!=='')obj[k]=k==='fit'?v:Number(v)
 }
 return obj
}

function grade121(id,back){
  const r=data.history.find(x=>x.id===id);
  const j=data.jobs.find(x=>x.filename===r?.file),old=data.printResults?.[id];
  if(!j||!r?.outcome)return;
  chooser('Bedöm utskriften','<form class="lab47" id="result64"><b>'+esc(r.name)+'</b><label>Fysiskt resultat<select required name="grade"><option value="">Välj resultat</option>'+['Godkänd','Delvis lyckad','Misslyckad'].map(x=>'<option '+(old?.grade===x?'selected':'')+'>'+x+'</option>').join('')+'</select></label>'+measures121(old,j,!!back)+'<label>Vad fungerade eller behöver ändras nästa gång?<textarea name="note" maxlength="240">'+esc(old?.note||'')+'</textarea></label><label>Missade kameran något fel?<select name="missed"><option value="">Ej granskat</option><option value="yes" '+(old?.missed===true?'selected':'')+'>Ja</option><option value="no" '+(old?.missed===false?'selected':'')+'>Nej</option></select></label><label>'+(old?.photo?'Byt resultatfoto (valfritt)':'Resultatfoto (valfritt)')+'<input type="file" accept="image/*" name="photo"></label><small>Fotot sparas i privat historik. Omdömet visas vid identiska utskriftsbanor.</small><button class="prime">Spara omdöme</button></form>');
  const form=el('result64'),readScore=scores146(form);notes134(form);
  if(back){
   const cancel=document.createElement('button')
   cancel.type='button';cancel.textContent='Tillbaka till jämförelsen';cancel.onclick=back;form.append(cancel)
  }
  form.onsubmit=async ev=>{
   ev.preventDefault();
   try{
    const m=form.elements.missed.value;
    form.querySelector('button').disabled=true;
    await api('print-result',{id,job:j.job,measure121:readMeasure121(form),grade:form.elements.grade.value,note:readScore(),missed:m?m==='yes':null,photo:await photo45(form.elements.photo.files[0])});
    await refresh()
    if(form.isConnected&&choose43.open){if(back)back();else choose43.close()}
   }catch(err){form.querySelector('button').disabled=false;labError(err)}
  }

}
function view89(r){
 const names={printing:'Utskrift pågår',paused:'Pausad',unknown:'Okänt läge'};
 return '<article><b>Simulerat · '+esc(names[r.status]||r.status)+'</b>'+
 r.issues.map(t=>'<p class="warn43">'+esc(t)+'</p>').join('')+
 (r.doors.length?'<p>Frontlucka · '+esc(r.doors[0])+'<br>Topplucka · '+esc(r.doors[1])+'</p>':'')+
 r.tools.map(t=>'<p>T'+t.id+' → M'+t.slot+' · '+(t.temp==null?'Okänd temperatur':fmt(t.temp)+' °C')+(t.active?' · <b>Aktiv</b>':'')+'</p>').join('')+
 (r.objects.length?'<b>Objekt i testfilen</b>'+r.objects.map(o=>'<p>'+esc(o.name)+' · '+(o.excluded?'Överhoppat i testdata':o.current?'Aktivt':'Väntar')+'</p>').join(''):'')+
 '<small>Styrning och överhoppning är avstängda i samtliga testfall.</small></article>'
}
// Offline comparison only. Field names from opencreator-fs 4630d5c, not device verification.
function compare96(input){
 if(!Array.isArray(input)||!input.length||input.length>100)throw Error('Välj en serie med 1–100 prov.')
 const states=['standby','printing','paused','complete','cancelled','error']
 const doors=['gcode_button frontDoor','gcode_button topDoor']
 const tools=['extruder','extruder1','extruder2','extruder3']
 let last=null,job=null,clock=-1
 return input.map((row,i)=>{
  if(!row||!Number.isSafeInteger(row.ms)||row.ms<0||row.ms<clock)throw Error('Kontrollera provens lokala tidsordning.')
  clock=row.ms
  const out={sample:i+1,state:'unknown',tool:null,front:null,top:null,change:null,missing:[],canControl:false,canSkip:false}
  const msg=row.result,s=msg?.status,e=msg?.eventtime
  if(row.disconnect===true){last=job=null;out.issue='Frånkopplad'}
  else if(!Number.isSafeInteger(row.received)||row.received<0||clock<row.received||clock-row.received>5000)out.issue='Ingen färsk avläsning'
  else if(!Number.isFinite(e)||e<0||last!=null&&e<=last)out.issue='Fryst eller försenat svar'
  else{
   last=e
   if(s?.webhooks?.state!=='ready'||!states.includes(s?.print_stats?.state))out.issue='Status saknas eller Klipper ej redo'
   else{
    out.state=s.print_stats.state
    const a=tools.indexOf(s.toolhead?.extruder)
    out.tool=a<0?null:a
    out.missing=tools.flatMap((k,j)=>Number.isFinite(s[k]?.temperature)?[]:[j])
    ;[out.front,out.top]=doors.map(k=>s[k]?.state==='PRESSED'?'closed':s[k]?.state==='RELEASED'?'open':null)
    const name=s.print_stats.filename
    if(typeof name==='string'&&name.trim()){
     out.change=job==null?null:job!==name
     job=name
    }else job=null
   }
  }
  const truth=row.expected
  const keys=['state','front','top','tool','change','missing']
  out.diff=keys.filter(k=>truth&&Object.hasOwn(truth,k)&&JSON.stringify(truth[k])!==JSON.stringify(out[k]))
  out.full=!!truth&&keys.every(k=>Object.hasOwn(truth,k))
  return out
 })
}
function demo96(){
 const test=(ms,eventtime,tool,job,state='printing',front='PRESSED',top='PRESSED')=>{
  const names=['extruder','extruder1','extruder2','extruder3']
  return {ms,received:ms,result:{eventtime,status:{webhooks:{state:'ready'},print_stats:{state,filename:job},toolhead:{extruder:names[tool]},...Object.fromEntries(names.map(k=>[k,{temperature:25}])),['gcode_button frontDoor']:{state:front},['gcode_button topDoor']:{state:top}}}}
 }
 const rows=[test(0,1,0,'A'),test(100,2,1,'A','paused','RELEASED'),test(200,3,2,'A','error','PRESSED','RELEASED'),test(300,4,3,'B'),test(400,5,0,'B'),test(500,5,0,'B'),{ms:600,disconnect:true},test(700,1,3,'C'),{ms:6800,received:700}]
 delete rows[4].result.status.extruder2
 delete rows[4].result.status['gcode_button frontDoor']
 return rows
}
function lab96(){
 chooser('9.6 · Kompatibilitetsprov','<div class="lab47"><b>OpenCreator · fristående test</b><p>Simulerade prov med fältnamn från opencreator-fs 4630d5c. Kompatibilitet med verklig hårdvara är inte verifierad.</p><label>Välj avidentifierad JSON lokalt<input type="file" id="input96" accept=".json,application/json"></label><small>Filen stannar i webbläsaren. Verktyg och luckor styrs inte.</small><button id="demo96">Visa simulering</button><button id="example96">Visa exempel på filformat</button><pre hidden id="format96" style="white-space:pre-wrap"></pre><div id="rows96" role="status"></div></div>')
 const host=el('rows96'),file=el('input96')
 function draw(rows,local){
  const values=compare96(rows)
  const door=x=>x==='closed'?'stängd':x==='open'?'öppen':'okänd'
  host.innerHTML='<h3>'+(local?'Lokal fil · ursprung ej verifierat':'Simulering')+'</h3>'+values.map(r=>'<p><b>#'+r.sample+' · '+esc(r.issue||r.state)+'</b>'+(r.issue?'':' · '+(r.tool==null?'okänt verktyg':'T'+r.tool+' → M'+(r.tool+1))+'<br>Front '+door(r.front)+' · topp '+door(r.top)+(r.change?' · bytt jobb':'')+(r.missing.length?'<br>Temperatur saknas · '+r.missing.map(i=>'T'+i).join(', '):''))+(local?'<br>'+esc(r.diff.length?'Avviker · '+r.diff.join(', '):r.full?'Matchar angivet facit':'Ofullständigt facit'):'')+'</p>').join('')
 }
 file.onchange=async()=>{
  const f=file.files[0];if(!f)return
  try{if(f.size>1000000)throw Error();const v=JSON.parse(await f.text());if(file.files[0]===f)draw(v,true)}
  catch{host.textContent='Kontrollera JSON-formatet, högst 1 MB och 100 prov.'}
 }
 el('example96').onclick=()=>{const p=el('format96');p.hidden=!p.hidden;p.textContent=JSON.stringify([{...demo96()[0],expected:{state:'printing',tool:0,front:'closed',top:'closed',change:null,missing:[]}}],null,2)}
 el('demo96').onclick=()=>{file.value='';draw(demo96(),false)}
 draw(demo96(),false)
}
async function lab89(){
 try{
  const rows=await api('lab89');
  chooser('8.9 · OpenCreator och Moonraker','<div class="lab47"><b>Endast simulerade data</b><p>Välj ett testfall. Skrivaren påverkas inte.</p><label>Testfall<select id="pick89">'+rows.map((r,i)=>'<option value="'+i+'">'+esc(r.name)+'</option>').join('')+'</select></label><div id="output89" aria-live="polite"></div><small>Testgränsen är fem sekunder. Luckgivarnas namn och signaler är exempel. De behöver verifieras på riktig hårdvara.</small></div>');
  const pick=el('pick89');pick.onchange=()=>el('output89').innerHTML=view89(rows[+pick.value]);pick.onchange()
 }catch(err){toast(err.message)}
}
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
 const image=r.archived55?pic('/creator5/final55/'+r.id):r.hasImages?pic('/creator5/frames/'+r.id+'/'+(r.frames-1)):'';
 const title=item(r.name,(r.start?dt(r.start):'Starttid saknas')+' · '+(r.outcome||'Pågår'),image);
 const material=r.manual?.name??r.tools?.map(t=>'M'+t.slotId+' '+t.name+' '+fmt(t.used??t.grams)+' g'+(t.cost!=null?' · '+money(t.cost):t.approxCost!=null?' · ≈ '+money(t.approxCost):'')).join(' · ')??data.rolls.find(s=>s.id===r.spool)?.name;
 const used=r.used==null?(r.review61?'Vikt saknas · kontrollväg rullen':'Vikt saknas'):(r.debit61&&!r.manual?'Beräknat t.o.m. lager '+r.debit61.layer+' · ':'')+fmt(r.used)+' g';
 const power=r.energy?.last?fixed(r.energy.kWh)+' kWh'+(r.energy.partial?' (delmätning)':r.energy.missingPrice?' (pris saknas)':r.energy.method62?' (elkostnad beräknad från effektkurvan)':''):'Elmätning saknas';
 const info=active?'<p>'+esc(summary(r))+'</p>':
 '<div class="row"><small>'+esc(used+' · '+power)+'</small><strong>'+(r.total==null?'Total saknas':'Totalt '+money(r.total))+'</strong></div>'+breakdown(r.cost,r.electricity)+
 '<small>'+esc(material??'Filament ej angivet')+(r.manual?' · Manuellt':'')+'</small>';
 const archived=data.jobs.find(j=>j.filename===r.file);
 const assessed=data.printResults?.[r.id];
 const verdict=active?'':(assessed?.note?'<p class="verdict131">'+esc(visible146(assessed.note))+'</p>':'')+(archived?'<button data-result64="'+r.id+'">Bedöm utskriften</button>':'');
 const reuse=archived&&!active?'<button data-review="'+archived.job+'">Granska och skriv ut igen</button>':'';
 const video=(r.film55??r.hasImages)?'<button class="prime" data-movie="'+r.id+'">▶ Timelapse</button>':'';
 return '<article class="bill">'+title+info+(r.start101?'<p>'+levelLabel122(r.start101)+' · '+(r.start101.firstMs?'Start till rapporterat lager 1 ≈ '+Math.round(r.start101.firstMs/1000)+' s':'Starttid saknas')+'</p>':'')+verdict+(active?'':quality87(r.id))+(r.tower!=null?'<p>Planerat rensningstorn ≈ '+fmt(r.tower)+' g · '+r.changes+' planerade byten</p>':'')+'<div class="actions">'+video+(!active&&r.frames?'<button data-trace94="'+r.id+'">Händelser</button>':'')+reuse+(archived&&r.outcome==='Klar'&&assessed?.grade==='Godkänd'&&!archived.probe&&!archived.tower52?'<button data-save53="'+archived.job+'">Spara profil</button>':'')+(active?'':'<button data-material="'+r.id+'">'+(r.cost==null?'Ange filament':'Ändra material')+'</button>')+'</div>'+
 (video?'<small>'+r.frames+' bilder'+(r.partial?' · del av jobbet':'')+'</small>':'')+'</article>';
}
function summary87(rows){
 const count=fn=>rows.filter(fn).length,sum=k=>rows.reduce((n,r)=>n+r[k],0);
 const assessed=count(r=>['Godkänd','Delvis lyckad','Misslyckad'].includes(r.grade));
 return '<details><summary>Kvalitet · '+assessed+' av '+rows.length+' bedömda</summary><p>'+count(r=>r.grade==='Godkänd')+' godkända · '+count(r=>r.grade==='Delvis lyckad')+' delvis lyckade · '+count(r=>r.grade==='Misslyckad')+' misslyckade</p><p>Varningsbilder · '+sum('errors')+' fel · '+sum('normal')+' normala · '+sum('pending')+' obedömda · '+sum('objects')+' med objektbedömning</p><p>Missade fel rapporterade i '+count(r=>r.missed===true)+' av '+count(r=>typeof r.missed==='boolean')+' kameragranskade jobb.</p><small>Bedöm resultatet efter utskrift. Märk enskilda varningsbilder under Notiser. Flera bilder kan gälla samma händelse.</small></details>'
}
function quality87(id){
 const all=data.quality87||[],r=all.find(x=>x.id===id);
 if(!r)return '';
 const same=r.hash?all.filter(x=>x.hash===r.hash&&x.id!==id):[];
 const profile=r.settings?all.filter(x=>x.settings===r.settings&&x.id!==id):[];
 const compare=(title,rows)=>rows.length?'<p>'+title+' · '+rows.length+' andra körningar</p>'+summary87(rows):'';
 return '<details><summary>8.7 · Kvalitet och kamera'+(r.photo?' · foto':'')+'</summary><small>'+esc(r.profile||'Saknar säker jobbkoppling')+(r.hash?' · banor '+esc(r.hash.slice(0,10)):'')+(r.settings?' · recept '+esc(r.settings.slice(0,10)):' · fullständigt recept saknas')+'</small><p>Varningsbilder · '+r.errors+' fel · '+r.normal+' normala · '+r.pending+' obedömda. '+(r.missed===true?'Missat fel rapporterat.':r.missed===false?'Inget missat fel rapporterat.':'Missade fel ej granskade.')+'</p>'+(r.photo?'<button data-photo87="'+id+'">Visa resultatfoto</button>':'')+compare('Identiska banor',same)+compare('Samma sparade recept',profile)+'</details>'
}
function historyView(x){
 const key=JSON.stringify([monthly,data.quality87,data.printResults,data.history,data.active,data.rolls]);
 if(el('costEdit')||el('report')&&key===reportKey)return;
 const old131=oldReport131();reportKey=key;
 const rows=data.active?[data.active,...data.history]:data.history;
 x.innerHTML='<section id="report"><h2>Historik</h2>'+(data.quality87?.length?summary87(data.quality87):'')+'<div class="actions"><button id="manage53">Sparade profiler</button><button id="stats46">Statistik och mätkurvor</button></div><div class="segments"><button data-report="jobs" aria-pressed="'+!monthly+'">Per utskrift</button><button data-report="month" aria-pressed="'+monthly+'">Per månad</button></div>'+
 (monthly?monthlyReport():'<p>'+data.stats.completed+' slutförda enligt skrivaren · '+fmt(data.stats.used)+' g registrerat</p>'+rows.map(jobCard).join(''))+
 (!(monthly?data.history:rows).length?'<p>Inga jobb att visa ännu.</p>':'')+
 '<p>Material beräknas från vikt och rullpris om du inte anger det själv. Totalen avrundas efter summering.</p></section>';report131(rows,old131);
}
function editCost(button){
 if(el('costEdit'))return;
 const r=data.history.find(j=>j.id===Number(button.dataset.material));
 if(!r)return;
 const name=r.manual?.name??data.rolls.find(s=>s.id===r.spool)?.name;
 const form=document.createElement('form');form.id='costEdit';
 form.innerHTML='<h2>Filament för utskriften</h2><div class="fields"><label class="wide">Filament<input name="filament" required maxlength="70" value="'+esc(name)+'"></label><label>Vikt i gram<input type="number" step=".01" min="0" max="10000" required name="grams" value="'+(r.used??'')+'"></label><label>Kostnad i kr<input type="number" step=".01" min="0" max="50000" required name="cost" value="'+(r.cost??'')+'"></label></div><small>Ange materialkostnaden för just detta jobb. Lagervikten påverkas inte.</small><div class="actions"><button class="prime">Spara</button><button type="button" data-dismiss>Stäng</button>'+(r.manual?'<button formnovalidate name="restore">Återställ beräkning</button>':'')+'</div><p role="status"></p>';
 button.closest('article').append(form);form.scrollIntoView({block:'nearest'});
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
 if(b.dataset.trace94)timeline94(+b.dataset.trace94);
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
 if(grid.hidden)stop();else if(!paused&&!ctrl)play();syncCameras130();
 el('extra').innerHTML='';show()
}
const qualities={fast:'Snabb · 0,24 mm',standard:'Standard · 0,20 mm',fine:'Fin · 0,16 mm',premium:'Premium · 0,10 mm'};
const qualityOptions=Object.entries(qualities).map(([id,label])=>'<option value="'+id+'" '+(id==='standard'?'selected':'')+'>'+label+'</option>').join('');
function contact58(j){
 const c=j.contact58;
 if(!c)return '';
 const tip=c.risk?(c.brim?'Fästkant finns på plattan. Kontrollera respektive yta under 9.7.':'Liten eller smal kontaktyta. Överväg 5 mm fästkant och kontrollera första lagret.'):'Granska första lagret.';
 return '<p class="'+(c.risk&&!c.brim?'warn43':'ok57')+'"><b>Grov plattkontakt ≈ '+fmt(c.area)+' mm²</b> · '+c.patches+(c.patches===1?' kontaktområde':' kontaktområden')+(c.partial?' · delvis beräknat':'')+'<br>'+tip+'</p>';
}
function objects57(j){return contact58(j)+skip57(j)}
function skip57(j){
 if(Number.isInteger(j.objects57)&&j.objects57>1)return '<p class="ok57"><b>'+j.objects57+' separata objekt</b><br>Objektmärkning kontrollerad. Vid fel, använd Exclude Objects på skrivaren om valet visas. Kontrollera vilken del som markeras.</p>';
 return j.tools?'<p>Ingen verifierad möjlighet att hoppa över enskilda delar i den här filen.</p>':'';
}
const surfaces60={texture:'Texturerad framsida',fine:'Fin ovansida utan strykning',iron:'Struken ovansida'};
function surface60(id){
 return `<label>Ytfinish<select id="surface${id}"><option value="">Följ profilen</option>${Object.entries(surfaces60).map(([v,n])=>'<option value="'+v+'">'+n+'</option>').join('')}</select></label>
 <small id="hint60${id}"></small><div id="iron60${id}" hidden><label>Strykning · gemensamt testvärde<select id="pair60${id}">${[10,20,30].flatMap(s=>[5,10,15,20].map(f=>'<option value="'+s+','+f+'" '+(s===20&&f===10?'selected':'')+'>'+s+' mm/s · '+f+' %</option>')).join('')}</select></label></div>`;
}
function read60(id){
 const surface=el('surface'+id).value;
 return {surface,iron:surface==='iron'?el('pair60'+id).value.split(',').map(Number):undefined}
}
function hint60(id){
 const {surface}=read60(id);
 el('iron60'+id).hidden=surface!=='iron';
 el('hint60'+id).textContent=({texture:'Vänder hela modellen 180° runt Y. Välj bara för plan framsida uppåt. Kontrollera första lagret.',fine:'Högst 20 mm/s och 800 mm/s² på ovansidan. Ingen strykning.',iron:'Stryker plana ovansidor. Standardavstånd 0,15 mm. Prova på en liten yta först.'})[surface]||'';
}
const qualityLabel=j=>j.finish59?(surfaces60[j.finish59.surface]?surfaces60[j.finish59.surface]+' · ':'')+({quick:'Snabb · 0,24 mm',standard:j.recipe?.options103?.zone&&j.recipe.options103.zone!=='off'?'Variabel · 0,20 → 0,10 mm':'Standard · 0,20 mm',premium:'Premium · 0,10 mm',plus:'Premium Plus · 0,10 mm'})[j.finish59.mode]:qualities[j.quality]|| (j.layer_mm===0.2?qualities.standard:fmt(j.layer_mm)+' mm');
let folder100='queue',order154='normal';
el('extra').addEventListener('change',event=>{
 if(event.target.id!=='order154')return;
 order154=event.target.value;
 el('jobs').innerHTML=jobList();
 el('order154').focus({preventScroll:true})
});
function ledger156(jobs,queue=false){
 if(!jobs.length)return '';
 const l=label134,{items,cost,incomplete}=globalThis.C5Display.budget156(jobs,data.rolls);
 const mass=n=>n==null?'—':fmt(n)+' g';
 const heading=queue?l('Material i hela kön','Material in full queue')+' · '+jobs.length:l('Per rulle','Per spool');
 const line=r=>'<p><b>'+esc(r.name||l('Okänd rulle','Unknown spool'))+'</b> · '+mass(r.grams)+' · '+esc(kr(r.cost))+
  '<br>'+l('Kvar efteråt ','Left afterwards ')+mass(r.left)+' · '+l('Behövs med reserv ','Required with reserve ')+mass(r.needed)+
  (r.margin==null?'<br>'+l('Saldo saknas','Stock unknown'):r.margin< -1e-8?'<br><strong class="warn43">'+l('Saknas ','Short by ')+mass(Math.ceil(-r.margin*100)/100)+'</strong>':'')+'</p>';
 return '<details class="budget156"><summary>'+heading+' · '+esc(kr(cost))+'</summary>'+
  (queue?'<small>'+l('Förberedda och överförda jobb i köordning. Pågående jobb ingår inte.','Prepared and transferred jobs in queue order. Active jobs excluded.')+'</small>':'')+
  items.map(line).join('')+(incomplete?'<p>'+l('Ofullständiga materialuppgifter för jobb','Jobs missing material data')+' · '+incomplete+'</p>':'')+
  '<small>'+l('Ögonblicksbild vid öppning. Reserven förbrukas inte i kalkylen. El tillkommer.','Snapshot at opening. Reserve is not charged. Electricity excluded.')+'</small></details>'
}
function jobList(){
 const names={queue:'Kö',later:'Sparade',removed:'Borttagna',history:'Tidigare filer'};
 const group=j=>j.folder100||'queue';
 const tabs='<div class="actions">'+Object.entries(names).map(([k,name])=>'<button data-folder100="'+k+'" aria-pressed="'+(k===folder100)+'" class="'+(k===folder100?'prime':'')+'">'+name+' ('+data.jobs.filter(j=>group(j)===k).length+')</button>').join('')+'</div>';
 const help={queue:'Granska lager och pris före start. Inget startas automatiskt.',later:'Sparade jobb kan läggas tillbaka när du vill skriva ut.',removed:'Återställ till kön eller spara till senare. Filer och historik finns kvar.',history:'Tidigare utskrifter kan granskas och kopieras.'};
 const l=label134,items=data.jobs.filter(j=>group(j)===folder100);
 const rows=globalThis.C5Display.queue154(items,folder100==='queue'?order154:'normal');
 const choices=[['normal',l('Köordning','Queue order')],['time',l('Kortast tid','Shortest time')],['mass',l('Minst filament','Least filament')],['review',l('Granska rullar, fäste eller paus','Review rolls, adhesion or pause')]];
 const view=folder100==='queue'&&items.length?'<div class="order154"><label>'+l('Visning','View')+'<select id="order154">'+choices.map(([v,name])=>'<option value="'+v+'"'+(order154===v?' selected':'')+'>'+name+'</option>').join('')+'</select></label><small aria-live="polite">'+rows.length+' / '+items.length+' · '+l('Ändrar bara visningen','View only')+'</small></div>':'';
 const ledger=folder100==='queue'?ledger156(items.filter(j=>['Förberedd','Överförd'].includes(j.stage)),true):'';
 return tabs+'<p>'+help[folder100]+'</p>'+ledger+view+(rows.map(j=>{
 const ready=['Förberedd','Överförd'].includes(j.stage);
 const dimensions=j.size?'<small>'+j.size.map(fmt).join(' × ')+' mm</small>':'';
 const move=(to,label)=>'<button data-move100="'+to+'" data-id="'+j.job+'" data-rev="'+j.rev100+'">'+label+'</button>';
 const controls=ready||['Sparad','Borttagen'].includes(j.stage)?'<div class="actions">'+(ready?'':move('queue','Tillbaka till kön'))+(j.stage==='Sparad'?'':move('later','Spara till senare'))+(j.stage==='Borttagen'?'':move('removed','Ta bort'))+'</div>':'';
 const tools=ready?'<div class="actions">'+(order154==='normal'?'<button data-first="'+j.job+'">Flytta först</button>':'')+'<button data-copy="'+j.job+'">Kopiera ID</button></div>':'';
 return queueItem131(j,ready,'<small>'+esc(j.material)+(j.tuning?' · V'+j.tuning.version:'')+' · '+esc(j.nozzle_C)+' / '+esc(j.bed_C)+' °C · '+(j.support?'Med stöd':'Utan stöd')+'</small>'+objects57(j)+dimensions+'<small>'+esc(j.job)+'</small>',controls+tools)
 }).join('')||(items.length?'<p>'+l('Inga träffar i den här vyn.','No matches in this view.')+'</p>':'<p>Här finns inga jobb.</p>'))}
el('extra').addEventListener('click',async e=>{
 const {first,copy}=e.target.dataset;
 try{
 const b=e.target,{move100:to,folder100:folder,id,rev}=b.dataset;
 if(b.id==='jump100'){pane131('queue');scroller().scrollTo(0,0);return}
 if(folder){folder100=folder;el('jobs').innerHTML=jobList();return}
 if(to){
  const j=data.jobs.find(x=>x.job===id);
  if(!j||j.rev100!==Number(rev)){await refresh();el('jobs').innerHTML=jobList();return toast('Kön ändrades. Välj igen.')}
  if(to==='removed'&&!confirm('Ta bort ”'+j.model+'” från listan? Du kan återställa jobbet under Borttagna. En fil som redan överförts finns kvar på skrivaren.'))return;
  b.disabled=true;
  try{
   await api('queue100',{job:id,from:j.stage,to,rev:j.rev100});
   toast(to==='later'?'Sparad till senare.':to==='queue'?'Tillbaka i kön.':'Flyttad till Borttagna.')
   }finally{await refresh();if(el('jobs')){el('jobs').innerHTML=jobList();const head=document.querySelector('.center59');if(head){head.outerHTML=home59();pane131(el('workspace131').dataset.pane)}}b.disabled=false}
  return
 }
 if(first){await api('priority',{job:first});await refresh();if(el('jobs'))el('jobs').innerHTML=jobList()}
 if(copy){await navigator.clipboard.writeText(copy);toast('Jobb-ID kopierat.')}
 }catch(err){toast(err.message)}
});
function show(){
 if(!data||viewer.open)return;
 const x=el('extra');
 const warning=(!data.heartbeat||Date.now()-data.heartbeat>75000);
 const low=data.rolls.find(r=>r.remaining>0&&r.remaining<100);
 el('notices').hidden=!(warning||low);el('notices').dataset.dest=warning?'events':'rolls';
 el('notices').textContent=warning?'Övervakningen svarar inte. Kontrollera servern.':low?'Lite kvar av '+low.name+' · '+fmt(low.remaining)+' g':'';
 if(tab==='home'){if(state)toolheads(state);power();draw();costLine();overview130();return}
 if(tab==='events'){
 const more=el('pushDetails131')?.open;
 x.innerHTML='<section id="activity131"><div class="row"><h2>Notiser</h2><small>'+(!warning&&data.heartbeat?'Övervakningen svarar':'Kontrollera anslutningen')+'</small></div><div class="actions"><button id="recent131">Senaste händelser</button><button id="settings131">Notisinställningar</button></div></section>'+vision47()+'<section><details id="pushDetails131"'+(more?' open':'')+'><summary>Notiser till telefonen</summary><p>Efter en klar eller avbruten utskrift får du en separat notis när skrivaren har svalnat. Ingen automatisk avstängning sker.</p><p>På iPhone behöver du lägga till den här HTTPS-sidan på hemskärmen i Safari. Öppna sedan appen därifrån och tillåt notiser. Tailscale behövs för att visa bilder.</p><div class="actions"><button id="join" class="prime">Aktivera och testa</button><button id="leave">Stäng av här</button></div><p id="pushstatus"></p></details></section><section id="eventLog131"><h2>Händelser</h2>'+(!data.events.length?'<p>Inga registrerade händelser.</p>':'')+'<p>Kameran letar efter tecken på trassel, förskjutning och plast vid munstycket. En notis betyder att du behöver titta närmare.</p>'+data.events.map(e=>item(e.title,dt(e.time)+' · '+e.body,e.frame?pic('/creator5/frames/'+e.frame):'')).join('')+'</section>';
 actions132();el('recent131').onclick=()=>el('eventLog131').scrollIntoView({block:'start'});
 el('settings131').onclick=()=>{el('pushDetails131').open=true;el('pushDetails131').scrollIntoView({block:'start'})};
 el('join').onclick=()=>toggle(true);el('leave').onclick=()=>toggle(false);pushStatus()
 }
 if(tab==='history')historyView(x);
 if(tab==='rolls')inventory(x);
 if(tab==='queue')studio44(x);
}
// Orthographic view of the exact positioned binary STL returned by the importer.
function info54(r){
 const row=data.care54?.[r.id]||{};
 const limit=row.limit??Math.min(50,Math.floor(r.grams*.15));
 return {...row,limit,low:r.remaining<=limit,rev:row.rev||0};
}
function careDialog54(r){
 if(position(r.id))goal132(2);
 const c=info54(r),rows=data.prices54?.[r.id]||[];
 const prices=rows.length?rows:r.price==null?[]:[r];
 chooser(r.name,`<form id="care54" class="lab47"><p>${dot43(r)} ${stockInfo(r)}</p>
 <div class="fields"><label>Öppnad<input type="date" name="opened" value="${c.opened||''}"></label>
 <label>Senast torkad<input type="date" name="dried" value="${c.dried||''}"></label>
 <label>Varna vid, g<input name="limit" type="number" min="0" max="${r.grams}" value="${c.limit}" required></label></div>
 <label><input name="buy" type="checkbox" ${c.buy?'checked':''}> På inköpslistan</label>
 <button class="prime">Spara</button><h3>Prishistorik</h3>${prices.slice().reverse().map(p=>'<p>'+(p.at?dt(p.at):'Ingående pris')+' · '+money(p.price)+' / '+fmt(p.grams)+' g · '+money(p.price*1000/p.grams)+'/kg</p>').join('')||'Pris saknas'}
 <h3>Kalibrering</h3><p>${r.profile?fmt(r.profile.temp)+' °C · bädd '+fmt(r.profile.bed)+' °C · flöde '+fmt(r.profile.flow):'Ingen godkänd profil. Använd kalibreringsassistenten för att spara ett prov.'}</p>
 <button type="button" id="qr54">Visa QR-etikett</button></form>`);
 el('qr54').onclick=()=>card43(r);
 const form=el('care54');
 form.onsubmit=async e=>{
  e.preventDefault();
  const a=Object.fromEntries(new FormData(form));
  try{
   const row=await api('care54',{...a,id:r.id,rev:c.rev,buy:!!a.buy,limit:+a.limit});
   (data.care54??={})[r.id]=row;
   if(form.isConnected){choose43.close();inventory(el('extra'));toast('Rullkortet är sparat.')}
  }catch(err){if(form.isConnected)choose43.querySelector('[role=status]').textContent=err.message}
 };
}
function stock54(){
 const buy=data.rolls.filter(r=>info54(r).buy),low=data.rolls.filter(r=>info54(r).low&&!info54(r).buy);
 const rows=a=>a.map(r=>'<button class="pickRow43" data-care54="'+r.id+'">'+dot43(r)+'<span>'+esc(r.name)+'<small>'+fmt(r.remaining)+' g kvar · '+kr(r.price)+'</small></span></button>').join('');
 return '<section><h2>Inköpslista · '+buy.length+'</h2>'+(rows(buy)||'<small>Lägg till rullar via Rullkort.</small>')+
 (low.length?'<h3 class="warn43">Lågt saldo · '+low.length+'</h3>'+rows(low):'')+'</section>';
}
function same80(p,x,slots){
 return p.time===x.time&&JSON.stringify(p.recipe)===JSON.stringify(x.recipe)&&JSON.stringify(p.ids)===JSON.stringify(x.ids)&&p.info.rolls.every((r,i)=>{
  const live=mounted(r.id+1),old=slots[r.id];
  return live&&old&&live.id===old.id&&live.color===old.color&&live.price===old.price&&live.remaining===old.remaining&&live.type==='PETG'&&sensed(r.id+1)==='PETG'&&r.grams===x.grams?.[i]&&live.remaining>=r.grams+reserve61(r.grams)
 })
}
function title81(mode){
 if(/^face[0-5]$/.test(mode))return ['−Z · original','+Z','−Y','+Y','−X','+X'][+mode[4]]+' mot plattan'
 return {original:'Original utan stöd',support:'Original med automatiska stöd',auto:'Optimerat läge och stöd',pack:'Kompakt placering utan stöd'}[mode]||''
}
function fitView82(r,i){
 const f=r.fit82;if(!f)return '';
 const lead='<p><b>Del '+(i+1)+' · Lager och passning</b></p>';
 const load=f.force?'Drag längs '+esc(f.force)+' · '+(f.across?'tvärs genom lagren, granska risken för skiktbrott':'i lagerplanet'):'Ingen dragriktning angiven';
 const text=f.holes.map(h=>{
 const plane={X:'YZ',Y:'XZ',Z:'XY'}[h.axis];
 return '<p>'+(h.shape==='hex'?'Sexkant mellan flatsidor ':'Hål Ø ')+fmt(h.size)+' mm · '+esc(h.axis)+' · '+(h.vertical?'stående':'liggande, kontrollera stöd')+
 '<br><small>Centrum '+plane+' · '+h.center.map(fmt).join(' / ')+' mm</small>'+
 (h.gap!=null?'<br>Diameterspel '+esc(h.gap.toFixed(3).replace('.',','))+' mm · '+(h.within?'inom valt intervall':'utanför valt intervall'):'')+'</p>'
 }).join('');
 return lead+
 '<p>'+load+'</p>'+(f.target!=null?'<small>Motdel Ø '+esc(f.target)+' mm · valt spel '+esc(f.low)+'–'+esc(f.high)+' mm</small>':'')+
 (text||'<small>Inga säkert identifierade hål längs modellaxlarna.</small>')+
 (f.target!=null&&!f.holes.some(h=>h.shape==='round')?'<p>Spelet kunde inte bedömas.</p>':'')+
 (f.limited?'<p>Ofullständig hålanalys.</p>':'')
}
function inputs82(m){
 return '<details><summary>8.2 · Dragriktning och passning</summary><label>Huvudsaklig dragriktning i originalfilen<select data-fit82="force">'+['','X','Y','Z'].map(v=>'<option value="'+v+'" '+(m.force===v?'selected':'')+'>'+(v||'Okänd')+'</option>').join('')+'</select></label>'+
 '<small>Valfritt för Optimera byggplattan. Ange alla tre mått för att jämföra med runda hål. Spel avser skillnad i diameter, inte per sida.</small>'+
 [['diameter','Motdel Ø'],['low','Minsta spel'],['high','Största spel']].map(([k,label])=>'<label>'+label+' i mm<input type="number" step="any" min="0" data-fit82="'+k+'" value="'+(m[k]??'')+'"></label>').join('')+'</details>'
}
function detail97(f){
 if(!f)return ''
 return '<details><summary>9.7 · Modell ≈ '+fmt(f.area)+' mm² · stöd '+fmt(f.support)+' mm² · fästkant '+fmt(f.brim)+' mm²</summary><p>Första lagret i 0,25 mm rutnät. Närhet till fästkant visar inte om plasten sitter fast. Sammanhängande ytor kan omfatta flera delar.</p>'+
 (f.partial?'<p>Ofullständig analys. Kontrollera lagervyn.</p>':'')+f.patches.map((p,i)=>'<p>Yta '+(i+1)+' · X '+fmt(p.x)+' Y '+fmt(p.y)+' · '+fmt(p.area)+' mm²<br>'+fmt(p.width)+' × '+fmt(p.depth)+' mm · '+(p.brim?'kant intill':'ingen kant intill')+'</p>').join('')+'</details>'
}
function compare98(r){
 if(!r.comparison98?.length)return ''
 return '<details><summary>9.8 · '+r.comparison98.length+' orienteringar · '+(r.locked98?'låst läge':'jämför')+'</summary><small>Geometrisk prognos. Endast vald riktning skivas i detta förslag. Marginal är avståndet från tyngdpunktens projektion till fotens stödpolygon vid jämn densitet. Negativt innebär utanför. Stöd kan lämna märken på undersidan.</small>'+
 r.comparison98.map(o=>'<p><b>'+esc(o.face)+(o.face===r.face?' · vald':'')+'</b> · '+fmt(o.height)+' mm hög<br>Fot '+fmt(o.foot)+' mm² · bredd '+fmt(o.width)+' mm · marginal '+fmt(o.margin)+' mm<br>Överhäng '+fmt(o.over)+' mm² · plana uppåtvända ytor '+fmt(o.top)+' mm²<br>'+o.sideholes+' liggande runda hål'+(o.across?' · last tvärs lagren':'')+'</p>').join('')+'</details>'
}
function summary81(x){
 const p=x.plan81;if(!p)return '';
 return '<h3>'+title81(p.mode)+'</h3><p>'+(p.generated?'Stöd finns i utskriftsbanorna':p.requested?'Skivaren skapade inga stöd':'Utan stöd')+'</p>'+
 p.parts.map((r,i)=>'<small>Del '+(i+1)+' · '+(r.face==='−Z'?'originalsida':esc(r.face)+' mot plattan')+(r.turn?' · vriden 90°':'')+' · '+fmt(r.height)+' mm hög · fot '+fmt(r.foot)+' mm² · överhäng '+fmt(r.over)+' mm²'+(r.stable?'':' · kontrollera balansen')+'</small>').join('')+
 (p.support100?.hits.length?'<p class="warn43">Stödbanor överlappar hål i projektionen · '+p.support100.hits.map(h=>(h.shape==='hex'?'sexkant ':'runt hål ')+fmt(h.size)+' mm').join(', ')+'. Kontrollera djup och åtkomst i lagervyn.</p>':'')+
 (p.generated?'<small>Spår och klämspalter kräver manuell kontroll. En projektion kan även träffa stöd utanför hålet.</small>':'')+
 p.parts.map(fitView82).join('')+p.parts.map(compare98).join('')+
 (p.parts.some(r=>r.fit82)?'<small>Spel utgår från minsta bredd i modellens hålprofil. Samma profil kan förekomma flera gånger. Verifiera med provbit. Analysen beräknar inte bärförmåga.</small>':'')+
 '<small>Beräknade ytor. Överhäng är en projektion av branta undersidor, inklusive möjliga broar.</small>'
}
function criteria100(z){
 const a=z.info,p=z.plan81,f=a.foot97,parts=p.parts;
 const fail=(a.similar||[]).some(h=>h.match==='Identiska banor'&&['Misslyckad','Delvis lyckad'].includes(h.grade));
 const ok=(a.similar||[]).some(h=>h.match==='Identiska banor'&&h.grade==='Godkänd');
 return [
 ['tillåten riktning',Number(!!p.study100)],
 ['fullständigare underlag',Number(!f||!!f.partial)+Number(!a.contact||!!a.contact.partial||!!p.support100?.partial||a.level==='Ofullständig')],
 ['färre tidigare haverier med samma banor',Number(fail)],
 ['bättre balans',parts.filter(r=>!r.stable).length],
 ['mindre överhäng utan stöd',Number(!p.generated&&parts.some(r=>r.over>=.5))],
 ['färre möjliga stöd i passytor',p.support100?.hits.length||0],
 ['färre dragkrafter tvärs lagren',parts.filter(r=>r.fit82?.across).length],
 ['färre liggande hål',parts.reduce((s,r)=>s+(r.sideholes||0),0)],
 ['lägre risk',({'Hög':2,'Förhöjd':1,'Ofullständig':3}[a.level]||0)],
 ['tidigare godkända banor',Number(!ok)],
 ['större stabilitetsmarginal i förhållande till höjden',-Math.min(...parts.map(r=>Math.min(.25,(r.margin??Math.sqrt(r.foot)/4)/Math.max(.1,r.height))))],
 ['mindre stöd mot plattan',Math.round(f?.support||0)],
 ['kortare tid',seconds48(z.time)],['lägre materialåtgång',(a.rolls||[]).reduce((n,r)=>n+r.grams,0)]]
}
function reason100(top,next){
 const a=criteria100(top),b=next&&criteria100(next),d=b&&a.findIndex((v,i)=>Math.abs(v[1]-b[i][1])>.0001);
 return (a.slice(0,6).some(v=>v[1])||['Hög','Ofullständig'].includes(top.info.level)?'Granska före val':'Förslag')+' · '+title81(top.plan81.mode)+(next?(d<0?' · likvärdigt med nästa alternativ':' · '+a[d][0]+' jämfört med '+title81(next.plan81.mode)):' · enda verifierade läget')+'.'
}
function order81(x,y){
 const a=criteria100(x).map(r=>r[1]),b=criteria100(y).map(r=>r[1]);
 for(let i=0;i<a.length;i++)if(Math.abs(a[i]-b[i])>.0001)return a[i]-b[i];
 return 0
}
function rank80(a,goal){
 const q=a.info,mode=a.mode;
 const quality={quick:2,standard:1,premium:0,plus:0}[mode];
 const risk={'Ofullständig':3,'Hög':2,'Förhöjd':1,'Inga särskilda risktecken':0}[q.level]??3;
 const fit=q.similar.some(x=>x.grade==='Godkänd'&&x.match==='Identiska banor')?0:1;
 const time=seconds48(a.time),mass=q.rolls.reduce((n,r)=>n+r.grams,0);
 const criteria=goal==='fast'?[time,q.changes,mass]:goal==='fine'?[quality,q.changes,time]:[Math.abs(quality-1),q.changes,time,mass];
 return [risk,q.serviceChecks.length,fit,...criteria,-q.profileCount,-Math.min(...q.rolls.map(r=>r.remaining))]
}
function order80(a,b,goal){
 const x=rank80(a,goal),y=rank80(b,goal);
 for(let i=0;i<x.length;i++)if(x[i]!==y[i])return x[i]-y[i];
 return 0
}
function modes80(mode,goal){
 if(mode==='plus')return [mode];
 const want={fine:'premium',fast:'quick',normal:'standard'}[goal];
 return [...new Set([want,mode===want?(want==='standard'?'premium':'standard'):mode])]
}
function why80(best,other,goal){
 const a=rank80(best,goal),b=rank80(other,goal),diff=a.findIndex((v,i)=>v!==b[i]);
 const reasons=['lägre risk','färre servicepunkter','tidigare godkända banor',...(goal==='fast'?['kortare tid','färre verktygsbyten','mindre material']:['bättre matchning mot önskad lagerhöjd','färre verktygsbyten','kortare tid',...(goal==='normal'?['mindre material']:[])]),'fler exakta kalibreringar','större kvarvarande marginal'];
 return '<p>'+(diff===-1?'De två första alternativen är likvärdiga.':'Första valet går före nästa på grund av '+reasons[diff]+'.')+'</p>'
}
function scenario88(s){
 const a=s?.tower88;
 if(!a)return '';
 const g=n=>Number(n).toLocaleString(C5.locale,{maximumFractionDigits:3});
 const sec=n=>fmt(n)+' s';
 const title='8.8 · NoTower och avstrykare';
 const guide='<small>Endast jämförelse. Originalfirmware och skivning behålls. OpenCreator kräver uppsamlare och rekommenderar avstrykare. Extra avtorkning kräver en kompatibel dyna bredvid uppsamlaren. OpenCreator utgår från X265-fästet. Kontrollera dynans höjd, fästet och frigången mot bakvägg och dockade huvuden på just din maskin. Montering är inte verifierad.</small><p>Jämför samma modell, rullar och profil. Kontrollera trådar, färgspill och första linjen efter byten. Spara foto och omdöme i Historik.</p>';
 let body='';
 if(!a.comparable)body='<p>'+(!s.changes&&!a.toolMoves?'Inga verktygsbyten under utskriften. NoTower ger ingen jämförelse här.':!a.grams?'Ingen separat tornmängd hittades.':'Osäkra materialvärden eller olika antal byten. Jämförelsen utgår.')+'</p>';
 else {
  const net=a.net===0?'Samma beräknade mängd':g(Math.abs(a.net))+' g '+(a.net>0?'mindre':'mer')+' med NoTower';
  body='<p><b>'+net+'</b></p><p>Torn '+g(a.grams)+' g · uppsamlare '+g(a.bucket)+' g vid '+a.toolMoves+' byten × 0,05 g. Lika mycket material vid cirka '+g(a.threshold)+' g per byte.</p>';
  if(a.seconds!=null){
   const fan=a.toolMoves*2;
   body+='<small>Extra avtorkning med standardinställning innebär även '+sec(fan)+' fläkttid för dessa byten.</small>';
   const budget=(a.seconds-a.purgeSeconds)/a.toolMoves;
   body+='<p>Tornets materialbanor ≈ '+sec(a.seconds)+' · enbart utmatning i uppsamlare ≈ '+sec(a.purgeSeconds)+' vid 10 mm³/s.</p><p>'+(budget>0?'Tidsutrymme för extra moment ≈ '+sec(budget)+' per byte.':'Enbart utmatningen tar minst lika lång tid i beräkningen.')+'</p>'
  }
  body+='<small>Oförändrat antal byten antas. Faktisk tid beror även på acceleration, temperatur, resor och avtorkning. Stöd och fästkant är oförändrade i kalkylen.</small>'
 }
 return '<details><summary>'+title+'</summary>'+body+guide+'</details>'
}
function spill83(s){
 if(!s)return '';
 const [model,tower,support,edge,unknown]=s.mass;
 return '<p><b>8.3 · Planerat spill ≈ '+fmt(s.loss)+' g'+(s.total?' · '+fmt(100*s.loss/s.total)+' %':'')+'</b><br>Modell '+fmt(model)+' g · torn/rensning '+fmt(tower)+' g · stöd '+fmt(support)+' g · fästkant/kjol '+fmt(edge)+' g'+(unknown?' · övrigt '+fmt(unknown)+' g':'')+'</p><small>Procent av beräknade utskriftsbanor. Matning utanför banorna ingår inte.</small>'+s.warnings.map(w=>'<p class="warn43">'+esc(w)+'</p>').join('')+scenario88(s)
}
function choices84(current,available){
 if(!available.length)return [];
 if(available.length**current.length<=16)return current.reduce(a=>a.flatMap(v=>available.map(k=>[...v,k])),[[]]);
 const same=available.map(k=>current.map(()=>k));
 if(current.every(k=>available.includes(k))&&new Set(current).size>1)same.unshift(current);
 return same
}
function map84(flex,k){return flex.map((i,j)=>'Del '+(i+1)+' → M'+(k[j]+1)).join(' · ')}
function order84(a,b){
 const score=x=>[...rank80(x,'normal').slice(0,2),x.info.changes,x.info.sim85?.loss??1e9,seconds48(x.time),x.info.rolls.reduce((n,r)=>n+r.grams,0)];
 const x=score(a),y=score(b);
 for(let i=0;i<x.length;i++)if(x[i]!==y[i])return x[i]-y[i];
 return 0
}
function card80(x,n){
 const a=x.info,p=x.recipe.process,c=a.contact;
 const heading=(x.values?esc(x.assignment)+' · ':'')+(x.plan81?title81(x.plan81.mode)+' · ':'')+{standard:'Standard · 0,20 mm',premium:'Premium · 0,10 mm',quick:'Snabb · 0,24 mm',plus:'Premium Plus · 0,10 mm'}[x.mode];
 const estimated=a.cost==null?'Materialpris saknas':money(a.cost)+' material';
 const body=describe120(x.recipe)+summary103(x)+(x.assignment?'<b>'+esc(x.assignment)+'</b>':'')+spill83(a.sim85)+show135(a)+detail97(a.foot97)+summary81(x)+'<p>'+esc(x.time)+' · '+fmt(a.rolls.reduce((s,r)=>s+r.grams,0))+' g · '+esc(estimated)+'</p><p>'+a.changes+' byten</p>'+
 a.rolls.map((r,i)=>{const f=x.recipe.rolls[i];return '<p>M'+(r.id+1)+' · '+esc(r.name)+' · '+fmt(r.grams)+' g<br><small>'+fmt(r.remaining)+' g kvar · '+f.first+' → '+f.temp+' °C · flöde '+fmt(f.flow)+'</small></p>'}).join('')+
 '<small>Bädd '+p.bed+' °C · yttervägg/topp '+p.outer+'/'+p.top+' mm/s · '+p.wallAccel+'/'+p.topAccel+' mm/s² · '+p.walls+' väggar · '+p.fill+' % · '+a.profileCount+' exakta provprofiler</small>'+
 '<p>'+esc(x.size.map(fmt).join(' × '))+' mm · '+(c?c.patches+' kontaktytor · cirka '+c.area+' mm²':'Kontakt ej bedömd')+'</p>'+
 '<b>'+esc(a.level)+'</b>'+[...a.issues,...a.serviceChecks].map(s=>'<p class="warn43">'+esc(s)+'</p>').join('')+
 '<small>'+esc(a.travel||'')+'</small><p>'+ (a.similar.length?a.similar.map(h=>esc(h.match+' · '+h.name+' · '+h.grade+' · '+h.note)).join('<br>'):'Inga bedömda jobb med tydlig koppling.')+'</p>'+
 (x.plan81?.study100?'<p class="warn43">Endast simulering · avviker från modellens anvisning.</p>':'<button data-pick80="'+n+'">Använd och skiva på nytt</button>');
 return '<article>'+(n?'<details><summary>'+heading+' · '+esc(x.time)+' · '+a.rolls.map(r=>'M'+(r.id+1)).join('/')+' · '+esc(a.level)+'</summary>'+body+'</details>':'<b>'+heading+'</b>'+body)+'</article>'
}
const choices103={
 top:['Ovansidans mönster',{monotonicline:'Monotona linjer',monotonic:'Monoton',concentric:'Koncentrisk',rectilinear:'Rätlinjig'}],
 seam:['Söm',{aligned:'Samlad',back:'Baksida',nearest:'Närmaste',random:'Slumpmässig',scarf:'Avfasad yttersöm'}],
 zone:['Lagerhöjd',{off:'Följ profilen',cap:'Övre fjärdedelen 0,10 mm',half:'Övre halvan 0,10 mm'}],
 spacing:['Linjeavstånd vid manuell strykning',{'0.15':'0,15 mm','0.1':'0,10 mm','0.2':'0,20 mm'}],
 pattern:['Fyllning',{gyroid:'Gyroid',cubic:'Kubisk',adaptivecubic:'Adaptiv kubisk',rectilinear:'Rätlinjig',grid:'Rutnät',honeycomb:'Bikaka',lightning:'Blixt',concentric:'Koncentrisk'}]
}
const nums103={walls:['Väggar',2,8],fill:['Fyllning %',0,100],shell:['Topplager',3,14],bottom:['Bottenlager',3,14]}
function controls103(){
 const select=k=>'<label>'+choices103[k][0]+'<select id="'+k+'103">'+Object.entries(choices103[k][1]).map(([v,n])=>'<option value="'+v+'">'+n+'</option>').join('')+'</select></label>'
 return '<details id="controls103"><summary>Finishcenter och styrka · 10.3</summary><label><input type="checkbox" id="custom103"> Använd egna val</label><small>Ändringar aktiverar egna val. Avmarkera för att följa originalprofilen.</small><h3>Finishcenter</h3>'+['top','seam','zone','spacing'].map(select).join('')+
 '<small>Variabel höjd kräver Standard och en enda solid minst 3 mm hög. Börjar på 0,20 mm. Välj Strykning under Ytfinish för eget linjeavstånd. Premium Plus behåller 0,15 mm.</small><h3>Styrka och vikt</h3><label>Utgångspunkt<select id="preset103"><option value="">Egna värden</option><option value="light">Lätt dekor</option><option value="daily">Vardag</option><option value="strong">Förstärkt</option><option value="heavy">Extra vikt</option></select></label>'+select('pattern')+
 Object.entries(nums103).map(([k,[n,min,max]])=>'<label>'+n+'<input id="'+k+'103" type="number" step="1" min="'+min+'" max="'+max+'" placeholder="Följ profilen"></label>').join('')+
 '<small>Fler väggar förstärker skalet. Tätare fyllning ökar normalt vikt och tid. Vid 100 % välj rätlinjig. Kontrollera tak över hålrum vid låg fyllning. Provbelasta funktionsdelar.</small></details>'
}
function bind103(reset){
 const preset=el('preset103')
 el('controls103').oninput=e=>{
  if(e.target!==el('custom103'))el('custom103').checked=true
  if(e.target===preset){
   const values=({light:[2,10,4,4,'adaptivecubic'],daily:[3,20,5,5,'gyroid'],strong:[6,50,6,6,'gyroid'],heavy:[5,80,6,6,'cubic']})[preset.value]
   if(values)[...Object.keys(nums103),'pattern'].forEach((k,i)=>el(k+'103').value=values[i])
  }else if([...Object.keys(nums103),'pattern'].some(k=>e.target===el(k+'103')))preset.value=''
  reset()
 }
}
function read103(){
 if(!el('custom103').checked)return
 const o={}
 for(const k of Object.keys(choices103))o[k]=el(k+'103').value
 o.spacing=Number(o.spacing)
 for(const k of Object.keys(nums103)){
  const field=el(k+'103')
  o[k]=field.validity.badInput||field.validity.rangeUnderflow?-1:field.value===''?(k==='fill'?null:0):field.value==='0'&&k!=='fill'?-1:Number(field.value)
 }
 return o
}
function summary103(j){
 const o=j.recipe?.options103,p=j.recipe?.process
 if(!o||!p)return ''
 return '<p>'+esc([p.walls+' väggar',p.fill+' % '+choices103.pattern[1][o.pattern],p.shell+' topp / '+o.bottom+' botten',...['top','seam','zone'].map(k=>choices103[k][1][o[k]]),o.spacing?'Strykning '+fmt(o.spacing)+' mm':''].filter(Boolean).join(' · '))+'</p>'
}
function profiles104(){
 const profile=(walls,fill,shell,pattern='gyroid',mode='standard',surface='')=>({mode,surface,options:{walls,fill,shell,bottom:shell,pattern,zone:'off',top:'monotonicline',seam:'back',spacing:.15}})
 return {
 yarn:{name:'Garnförvaring',material:'PETG för kroppen och separat halkskydd i silikon eller TPU.',build:'Ge botten bred anläggning. Lägg en fixerad stålbricka i ett förslutet bottenfack efter utskrift för låg tyngdpunkt. Räkna vikt och kostnad för insatsen separat.',finish:'Runda garnutloppet och håll söm och stöd borta från garnet. Välj en färg för kroppen.',check:'Prova ett nästan tomt nystan på slätt bord. Dra åt sidan och uppåt. Kontrollera glidning, tippning och att garnet löper fritt.',p:profile(4,25,5)},
 marker:{name:'Stickmarkör',material:'PETG för en lätt, styv ring. För mjuk känsla kan du prova TPU separat. Jämför hur lätt garnet glider.',build:'Runda innerkanten. Lägg ringen plant och undvik stöd i hålet. Smala delar kan bli massiva oavsett fyllning.',finish:'Fin ovansida utan strykning. Välj kontrast mot garnet och gruppera samma färg per platta.',check:'Trä på rätt stickstorlek och dra tunt garn över sömmen från båda håll. Kontrollera att inget hakar fast.',p:profile(3,20,5,'gyroid','premium','fine')},
 badge:{name:'Skylt eller nyckelring',material:'PETG för bruk och slitage. PLA är ett alternativ för detaljerad inomhusdekor.',build:'Lägg en plan sida mot plattan och förstärk öglan. Begränsa färgbyten till dekorlagren.',finish:'Fin ovansida med texten uppåt. För plattans struktur kan du manuellt välja texturerad framsida. Kontrollera vändningen och läsbarheten först.',check:'Granska att bokstäver och ögla finns i lagervyn. Prova öglan före användning.',p:profile(4,20,6,'gyroid','premium','fine')},
 bracket:{name:'Fäste eller hållare',material:'PETG för en tålig funktionsdel.',build:'Rikta huvudlasten längs lagren när det går. Kontrollera första kontaktytan och stöd under utsprång. Använd en färg.',finish:'Håll söm och stöd borta från passytor. Lämna strykning avstängd.',check:'Prova passning och avsedd last. Fler väggar kan inte kompensera för ett fäste som lossnar från plattan.',p:profile(6,50,6)},
 weight:{name:'Tung fot eller bordsställ',material:'PETG för en fristående bas. Använd denna profil på själva foten.',build:'Tät fyllning tillför vikt i hela delen. Jämför gram och tid med en lättare kropp och en separat låg insats.',finish:'Lägg den breda basen plant. Gör halkskyddet separat så att det kan bytas.',check:'Väg foten och testa stabiliteten med lasten monterad i yttersta läget.',p:profile(5,80,6,'cubic')},
 draft:{name:'Passprov eller prototyp',material:'PETG om slutdelen ska göras i PETG. PLA kan passa för en enkel formstudie.',build:'Skriv bara ut området som ska passa. Behåll skala och orientering. Använd en färg.',finish:'Kontrollera hål och kanter i lagervyn. Undvik stöd på mätytor.',check:'Mät och provmontera. Gör ett nytt hållfasthetsprov med slutprofilen.',p:profile(2,10,4,'adaptivecubic')},
 grip:{name:'Mjukt grepp eller halkfot',material:'TPU för en följsam del. Jämför med färdiga silikonfötter.',build:'Gör greppet som separat del med mekanisk infästning. Prova flera tjocklekar för önskad fjädring.',finish:'Lägg kontaktytan plant och undvik stöd där det är svårt att ta bort.',check:'Prova grepp på rätt underlag. Kontrollera materialets hårdhet och skrivarens matning. TPU kräver en egen verifierad profil.'}
 }
}
function panel104(inline){
 return '<label>Vad ska du göra?<select id="purpose104"><option value="">Välj användning</option>'+Object.entries(profiles104()).map(([k,v])=>'<option value="'+k+'">'+v.name+'</option>').join('')+'</select></label><div id="advice104" aria-live="polite"></div>'+
 (inline?'<button type="button" id="apply104" hidden>Använd PETG-förslaget på hela plattan</button><small id="status104" role="status"></small>':'')
}
function bind104(reset,slots){
 const list=profiles104(),pick=el('purpose104'),out=el('advice104'),apply=reset&&el('apply104')
 function show(){
  const item=list[pick.value],p=item?.p,o=p?.options
  if(apply){apply.hidden=!p;el('status104').textContent=''}
  if(!item){out.innerHTML='';return}
  const stock=slots.map((r,i)=>r&&r.remaining>0?'M'+(i+1)+' · '+esc(r.name)+' · '+fmt(r.remaining)+' g'+(sensed(i+1)==='PETG'?'':' · kontrollera material'):'').filter(Boolean)
  out.innerHTML='<article><h3>'+item.name+'</h3><p>'+item.material+'</p><p><b>Konstruktion</b> · '+item.build+'</p><p><b>Yta och färg</b> · '+item.finish+'</p><p><b>Prova</b> · '+item.check+'</p>'+
   (p?'<b>Förslag för PETG</b><p>'+(p.mode==='premium'?'Premium 0,10 mm · Fin ovansida':'Standard 0,20 mm')+' · '+o.walls+' väggar · '+o.fill+' % '+choices103.pattern[1][o.pattern]+' · '+o.shell+' lager uppe och nere · monotona linjer · söm bak</p><small>Kopplad PETG vid öppning<br>'+(stock.join('<br>')||'Ingen rulle med positivt saldo')+'</small><p>'+(apply?'Ersätter kvalitet, ytfinish och styrka. Färg, munstycke och orienteringsval styr du själv. Tidigare texturvändning försvinner.':'Öppna Ny byggplatta och välj samma användning i Materialrådgivaren för att använda förslaget.')+'</p>':'<b>Endast materialråd. Byggplattan stöder PETG.</b>')+'</article>'
 }
 pick.onchange=show
 if(apply)apply.onclick=()=>{
  const p=list[pick.value]?.p
  if(!p)return
  el('quality59').value=p.mode
  el('surface54').value=p.surface
  hint60(54)
  el('custom103').checked=true
  el('preset103').value=''
  for(const [k,v] of Object.entries(p.options))el(k+'103').value=String(v)
  reset()
  el('controls103').open=true
  el('status104').textContent='Förslaget är inlagt. Granska orientering och provskiva för att kontrollera gram, tid och rullsaldo.'
 }
 show()
}
function open104(){
 chooser('Materialrådgivaren · 10.4','<div class="lab47">'+panel104(false)+'</div>')
 bind104(null,data.mounts.slots.map(id=>data.rolls.find(r=>r.id===id&&r.type==='PETG'&&Number(r.diameter?.replace(',','.'))===1.75)))
}
function inputs106(){
 return {
  count:['Antal produkter',1],min:['Minimivikt, g',0],rate:['Maskin, kr/h',10],
  weight:['En metallvikt, g',77.91],price:['Metall, kr/st',21.25],
  ten:['Från 10 st, kr/st',''],fifty:['Från 50 st, kr/st',''],
  lid:['Viktlock, g',0],lidCost:['Lockfilament, kr',0],lidTime:['Lock, min',0],
  glue:['Lim per produkt, kr',0],freight:['Metallfrakt per serie, kr',0],minutes:['Montage, min/st',0],labor:['Arbete, kr/h',0],common:['Gemensamt, kr/st',0]
 }
}
function parse106(raw){
 const c={}
 for(const [k,v] of Object.entries(raw)){
  const s=String(v).trim()
  if(!s&&['ten','fifty'].includes(k))continue
  if(!/^\d{1,6}([.,]\d{1,3})?$/.test(s))throw Error('Ange positiva tal eller noll i kostnadsfälten.')
  c[k]=Number(s.replace(',','.'))
 }
 if(!(c.count>=1&&c.count<=10000&&Number.isInteger(c.count)&&c.weight>0))throw Error('Välj 1–10 000 hela produkter och en metallvikt större än noll.')
 return c
}
function compare106(parts,c){
 const lines=[]
 for(const p of parts)for(const n of [0,1,2]){
  const quantity=c.count*n
  const unit=quantity>=50&&c.fifty!=null?c.fifty:quantity>=10&&c.ten!=null?c.ten:c.price
  const grams=p.g+n*c.weight+(n?c.lid:0)
  const sec=p.sec+(n?c.lidTime*60:0)
  const machine=sec*c.rate/3600,metal=unit*n,extras=c.common+(n?c.glue+c.freight/c.count+c.minutes*c.labor/60:0)
  const plastic=Number.isFinite(p.cost)?p.cost+(n?c.lidCost:0):null
  const cost=plastic==null?null:plastic+machine+metal+extras
  lines.push({...p,n,grams,sec,machine,metal,extras,plastic,cost,batch:cost==null?null:cost*c.count,ok:grams+1e-8>=c.min})
 }
 return lines.sort((a,b)=>Number(b.ok)-Number(a.ok)||(a.cost??Infinity)-(b.cost??Infinity)||a.grams-b.grams)
}
function costPanel106(){
 const fields=Object.entries(inputs106()).map(([k,[name,v]])=>'<label>'+name+'<input type="text" inputmode="decimal" id="c106'+k+'" value="'+v+'"></label>').join('')
 return '<details id="cost106"><summary>Seriekalkyl · filament eller metall</summary><p>'+
 'En hel platta räknas som en produkt. Ange priset för eventuella insatser separat. Kontrollera att ytterligare vikter får plats.'+
 '</p><small>Jämför 0, 1 och 2 extra vikter. Med metall räknas ett lock och ett montage per produkt. Exempelpriser för M20, 21 × 60 × 4 mm. Kontrollera offerter och använd samma momsgrund. Tomma mängdpriser ger föregående pris. Antalet vikter i hela serien avgör prissteget.</small><div class="fields">'+fields+'</div><small>Fyll i egna kostnader för el, arbete, fötter och övrigt. Inga påslag för svinn. Endast en kalkyl, inga ändringar i modellen eller kön.</small><div id="sum106" aria-live="polite"></div></details>'
}
function bind106(rows,target){
 const box=el('cost106')
 if(!box)return
 const out=el('sum106')
 el('c106min').value=String(target)
 function calculate(){
  try{
   const c=parse106(Object.fromEntries(Object.keys(inputs106()).map(k=>[k,el('c106'+k).value])))
   const parts=rows.map(r=>({label:r.fill+' % · '+r.x.info.level,g:r.total,cost:r.x.info.cost,sec:seconds48(r.x.time)}))
   const lines=compare106(parts,c)
   const a=lines.find(r=>r.ok&&r.n===0&&r.cost!=null),b=lines.find(r=>r.ok&&r.n&&r.cost!=null)
   const diff=a&&b?a.cost-b.cost:null
   const headline=diff==null?'Ingen prisjämförelse mellan två lösningar över viktgränsen.':(Math.abs(diff)<.005?'Likvärdig styckkostnad':(diff>0?'Metall':'Enbart filament')+' kostar '+kr(Math.abs(diff))+' mindre per produkt · '+kr(Math.abs(diff)*c.count)+' per serie')
   const winners=[0,1,2].map(n=>lines.find(r=>r.n===n&&r.ok&&r.cost!=null)).filter(Boolean)
   out.innerHTML='<h3>'+headline+'</h3><small>Lägsta kända kostnad per alternativ som når minimivikten. Kontrollera utskriftsrisk och tyngdpunkt före val. Vikt av lim och fötter ingår bara om angiven som insats.</small>'+
    winners.map(r=>'<article><b>'+r.n+(r.n===1?' vikt · ':' vikter · ')+esc(r.label)+' · '+fmt(r.grams)+' g</b><p>'+kr(r.cost)+'/st · '+kr(r.batch)+' för '+c.count+' st</p><small>Filament '+kr(r.plastic)+' · metall '+kr(r.metal)+' · maskin '+kr(r.machine)+' · övrigt '+kr(r.extras)+'<br>Serien kräver '+fmt(c.count*r.sec/3600)+' maskintimmar och '+c.count*r.n+' metallvikter.</small></article>').join('')+
    '<details><summary>Alla alternativ · '+lines.length+'</summary><div style="overflow:auto"><table style="white-space:nowrap"><thead><tr><th>Fyllning</th><th>Vikter</th><th>Gram</th><th>Kr/st</th><th>Serie</th></tr></thead><tbody>'+lines.map(r=>'<tr><td>'+esc(r.label)+'</td><td>'+r.n+'</td><td>'+fmt(r.grams)+(r.ok?'':' · under mål')+'</td><td>'+kr(r.cost)+'</td><td>'+kr(r.batch)+'</td></tr>').join('')+'</tbody></table></div></details>'
  }catch(e){out.textContent=e.message}
 }
 box.oninput=e=>{e.stopPropagation();calculate()}
 calculate()
}
async function library110(ref={}){
 chooser('Produktbibliotek · 11.1','<div id="library110" class="lab47">Hämtar produkter…</div>')
 const box=el('library110')
 try{
  const {list,p}=await api('products110',{action:'view',...ref})
  if(!box.isConnected)return
  const job=l=>data.jobs.find(j=>j.job===l.job)
  const latest=!list.some(v=>v.id===p.id&&v.rev>p.rev)
  box.innerHTML='<label>Sök produkt<input id="search111" type="search" placeholder="Sök…"></label><label>Produkt och version<select id="choose110">'+list.map((v,i)=>'<option value="'+i+'" '+(v.id===p.id&&v.rev===p.rev?'selected':'')+'>'+esc(v.name)+' · v'+v.rev+'</option>').join('')+'</select></label><div class="actions"><button id="new110">Ny produkt</button>'+(latest?'<button id="edit110">Ny version</button>':'')+'</div><div id="detail110"></div>'
  const options111=Array.from(el('choose110').options)
  el('search111').oninput=e=>{
   const words=e.target.value.toLowerCase().trim().replace('.',',').split(/\s+/)
   const select=el('choose110')
   const matches=options111.filter(opt=>words.every(w=>opt.text.toLowerCase().includes(w)))
   const hint=new Option(matches.length?'Välj bland '+matches.length+' träffar':'Inga träffar','')
   hint.disabled=true
   select.replaceChildren(hint,...matches)
   select.selectedIndex=0
  }
  el('choose110').onchange=e=>{const v=list[+e.target.value];library110({id:v.id,rev:v.rev})}
  const detail=el('detail110')
  function edit(base){
   const keys={name:'Namn',note:'Profil och versionsnotering',supplies:'Material och tillbehör',assembly:'Montering',checks:'Kvalitetskontroller'}
   detail.innerHTML=Object.entries(keys).map(([k,label])=>'<label>'+label+'<textarea id="v110'+k+'" rows="'+(k==='name'?1:4)+'" style="width:100%;font:inherit" maxlength="'+(k==='name'?50:1500)+'">'+esc(base?.[k])+'</textarea></label>').join('')+'<p>Välj skivade jobb. Första plattans förhandsbild visas på produktkortet.</p><div id="parts110"></div><button id="more110">Lägg till platta</button><button class="prime" id="store110">Spara som v'+((base?.rev||0)+1)+'</button><button id="back110">Avbryt</button><p id="err110"></p>'
   const add=l=>{
    const row=document.createElement('article')
    row.innerHTML='<label>'+esc(l?.label||'Platta')+'<select><option value="">Välj jobb</option>'+data.jobs.filter(j=>j.folder100!=='removed').map(j=>'<option value="'+esc(j.job)+'" '+(l?.job===j.job?'selected':'')+'>'+esc(j.model)+' · '+esc(j.job.slice(-5))+'</option>').join('')+'</select></label><label>Satser per platta<input type="number" min="1" max="1000" value="'+(l?.units||1)+'"></label>'+('<button>Ta bort rad</button>')
    if(row.querySelector('button'))row.querySelector('button').onclick=()=>row.remove()
    el('parts110').append(row)
   }
   if(base?.lines.length)base.lines.forEach(add);else add()
   el('more110').onclick=()=>add()
   el('back110').onclick=()=>library110(ref)
   el('store110').onclick=async()=>{
    const a={action:'save',id:base?.id,rev:base?.rev,lines:[...el('parts110').children].map(r=>({job:r.querySelector('select').value,units:r.querySelector('input').valueAsNumber}))}
    for(const k of Object.keys(keys))a[k]=el('v110'+k).value
    box.inert=true
    try{const saved=await api('products110',a);if(box.isConnected&&choose43.open)library110(saved)}
    catch(e){if(box.isConnected)el('err110').textContent=e.message}
    finally{box.inert=false}
   }
  }
  el('new110').onclick=()=>edit()
  if(!list.length){el('edit110').hidden=true;edit();return}
  if(latest)el('edit110').onclick=()=>edit(p)
  detail.innerHTML='<h3>'+esc(p.name)+' · v'+p.rev+'</h3><p>'+esc(p.note)+'</p>'+
   '<details><summary>Material, montering och kvalitetskontroll</summary>'+[p.supplies,p.assembly,p.checks].map((s,i)=>'<b>'+['Tillbehör','Montering','Kontroll'][i]+'</b><p style="white-space:pre-line">'+esc(s)+'</p>').join('')+'</details>'+
   (p.marker?'':'<div class="fields"><label>Antal produkter<input id="count110" type="number" min="1" max="10000" value="10"></label><label>Maskin kr/h<input id="rate110" type="number" value="10"></label><label>El kr/h<input id="power110" type="number" value="0"></label><label>Extra min/platta<input id="change110" type="number" value="10"></label><label>Övrigt kr/st inkl. tillbehör<input id="other110" type="number" value="0"></label></div><small>Ange kostnaden för metall, fötter, lim och arbete under övrigt. Inga priser hämtas från seriekalkylen.</small><div id="status110"></div><button class="prime" id="try110">Beräkna produktionsplan</button><div id="preview110"></div><div id="batch111"></div><div id="plates110"></div>')
  const weights=()=>0
  function draw(){
   const lines=p.lines
   el('status110').textContent=lines.length+' plattor i receptet · '+lines.filter(l=>l.approved).length+' med godkänd utskrift i historiken. Kontrollera monterad produkt separat.'
   el('try110').disabled=lines.some(l=>l.missing||!job(l))
   el('plates110').innerHTML=lines.map(l=>{
    const j=job(l)
    if(!j||l.missing)return '<p>Jobb saknas eller är borttaget. Återställ eller skapa ny version.</p>'
    return '<article><b>'+esc(l.label||j.model)+'</b><img style="display:block;width:100%;max-height:145px;object-fit:contain" loading="lazy" src="/creator5/preview/'+j.job+'" alt="Skivad platta"><small>'+esc(j.model)+' · '+esc(j.job.slice(-5))+' · '+l.units+' satser</small><p>'+esc(j.time)+' · '+fmt(j.grams)+' g · '+esc(j.material)+'<br>'+fmt(j.layer_mm)+' mm · '+esc(j.nozzle_C)+' °C · bädd '+esc(j.bed_C)+' °C</p>'+summary103(j)+'<p>'+esc(l.grade)+' · '+esc(l.comment)+'</p><button data-plate110="'+j.job+'">Granska jobb</button></article>'
   }).join('')
   for(const b of detail.querySelectorAll('[data-plate110]'))b.onclick=()=>review44(b.dataset.plate110)
  }
  draw()
  detail.oninput=()=>{if(el('preview110'))el('preview110').innerHTML=''}
  el('try110').onclick=async()=>{
   const a={action:'preview',product110:p.id,version110:p.rev,weights:weights(),start:Date.now()}
   for(const k of ['count','change','rate','other','power'])a[k]=el(k+'110').valueAsNumber
   const dest=el('preview110')
   box.inert=true
   try{
    const x=await api('production109',a)
    if(!box.isConnected)return
    dest.innerHTML=result109(x)+'<button class="prime" id="save110">Spara serie utan utskriftsstart</button>'
    el('save110').onclick=async e=>{
     e.target.disabled=true
     try{const y=await api('production109',{...a,action:'create'});if(box.isConnected&&choose43.open)production109(y.p.id)}
     catch(err){dest.textContent=err.message}
    }
   }catch(err){dest.textContent=err.message}
   finally{box.inert=false}
  }
 }catch(e){box.textContent=e.message}
}
function result109({report:r,p,active}){
 const hours=s=>s==null?'Tid saknas':fmt(s/3600)+' h'
 const mass=g=>g==null?'Vikt saknas':fmt(g)+' g'
 const end=r.finish?new Date(r.finish).toLocaleString(C5.locale,{dateStyle:'medium',timeStyle:'short'}):'Alla satser klara'
 const risk=r.runs.some(x=>x.partial)
 const quote=r.materials.every(v=>Number.isFinite(v.price))?r.materials.reduce((n,v)=>n+v.price,0):null
 return '<article><h3>'+esc(p.name)+' · '+r.done+' av '+p.count+' klara</h3><b>'+r.left+' av '+r.plates+' plattor återstår</b><p>Beräknat klart · '+esc(end)+'</p><small>Sammanhängande körning från tidigast nu, med '+fmt(p.change)+' min extra per platta. Andra jobb, nattuppehåll och framtida omtryck ingår inte.</small>'+
 (active?'<p class="warn43">En utskrift pågår. Tid och saldo kan ändras när den är bokförd.</p>':'')+
 '<p>Skivartid '+hours(r.planned)+' · kvar '+hours(r.remaining)+'<br>Planerat filament '+kr(r.filament)+' · maskin '+kr(r.planned*p.rate/3600)+' · el '+kr(r.planned*p.power/3600)+' · övrigt '+kr(p.other*p.count)+'</p><b>Plan '+kr(r.expected)+' · '+kr(r.expected==null?null:r.expected/p.count)+'/st</b>'+
 r.lines.map(l=>'<p>'+esc(l.name)+' · '+l.units+' satser/platta<br>'+l.plates+' planerade · '+l.left+' kvar · '+l.good+' godkända satser · '+l.rejected+' kasserade eller uteblivna</p>').join('')+'</article>'+
 '<article><h3>Material och inköp</h3><small>Hela serien / återstående åtgång. Saldo per kopplad rulle, utan avdrag för andra planer. Största plattan räknas först, med startmarginal per rulle. Kontrollera andra rullar i lager före köp.</small>'+
 r.materials.map(v=>'<p><b>'+esc(v.name)+'</b> · '+mass(v.grams)+' / '+mass(v.left)+'<br>Saldo '+mass(v.stock)+' · marginal '+mass(v.reserve)+'<br>'+(v.stock==null?'Okänt saldo':!v.fit?'Plattan kräver större rulle':v.buy?'Köp uppskattningsvis '+v.buy+' rullar · '+kr(v.price)+' · underskott minst '+mass(v.gap):'Saldot räcker')+'</p>').join('')+
 '<b>Inköpsbudget '+kr(quote)+'</b><small> Kostnaden för hela rullar läggs inte ovanpå filamentförbrukningen.</small></article>'+
 '<article><h3>Efterkalkyl · '+r.runs.length+' försök</h3><p>Registrerad tid '+hours(r.secondsUsed)+' · '+mass(r.used)+'<br>Filament '+kr(r.cost)+' · el '+kr(r.power)+' · maskin '+kr(r.secondsUsed==null?null:r.secondsUsed*p.rate/3600)+'<br>Övrigt enligt schablon '+kr(p.other*r.done)+'</p>'+
 '<b>Hittills '+kr(r.actual)+'</b><p>'+(r.done===p.count?'Per produkt '+kr(r.actual==null?null:r.actual/p.count):'Styckkostnad visas när serien är klar.')+'</p>'+
 '<small>Avvikelse mot skivarkalkylen för samma försök '+kr(r.variance)+'. Kassation ingår i utfallet. Övrigt räknas på kompletta produkter. Tid enligt skrivaren. Saknade mätvärden lämnas öppna.</small>'+
 (risk?'<p class="warn43">Delvis eller uppskattat underlag i historiken.</p>':'')+'</article>'
}
async function production109(selected=''){
 chooser('Produktion · 10.7–10.9','<div id="prod109" class="lab47"><p>Hämtar serier…</p></div>')
 const box=el('prod109')
 const open=()=>box.isConnected&&choose43.open
 const date=new Date()
 const field=(k,title,v,type='text')=>'<label>'+title+'<input id="p109'+k+'" type="'+type+'" '+(type==='text'&&k!=='name'?'inputmode="decimal"':'')+' value="'+esc(v)+'"></label>'
 const items=data.jobs.filter(j=>j.folder100!=='removed')
 const setup=()=>'<h3>Ny serie</h3>'+field('name','Produktnamn','Min serie')+'<div class="fields">'+field('count','Antal produkter',1)+field('start','Tidigaste start',new Date(+date-date.getTimezoneOffset()*60000).toISOString().slice(0,16),'datetime-local')+field('change','Extra min/platta',10)+field('rate','Maskin kr/h utan el',10)+field('power','Planerad el kr/h',0)+field('other','Övrigt kr/produkt',0)+'</div><small>Övrigt kan omfatta metall, lim och arbete. Använd samma momsgrund. Varje vald platta ska bidra till varje produkt. Ange hur många produkter en platta ger delar till.</small>'+
 '<div id="parts109"></div><button id="add109">Lägg till platta</button><button id="try109">Beräkna utan att spara</button><button class="prime" id="save109">Spara serie</button>'
 function add(){
  const row=document.createElement('article')
  row.innerHTML='<label>Skivat jobb<select><option value="">Välj jobb</option>'+items.map((j,i)=>'<option value="'+i+'">'+esc(j.model)+' · '+esc(j.time)+' · '+esc(j.stage)+' · '+esc(j.job.slice(-5))+'</option>').join('')+'</select></label><label>Satser per platta<input type="number" min="1" max="1000" value="1"></label><button>Ta bort rad</button>'
  row.querySelector('button').onclick=()=>{row.remove();el('output109').innerHTML=''}
  el('parts109').append(row)
 }
 function read(action){
  const value=k=>el('p109'+k).value.trim()
  const num=k=>value(k)?Number(value(k).replace(',','.')):null
  return {action,name:value('name'),start:Date.parse(value('start')),count:num('count'),change:num('change'),rate:num('rate'),power:num('power'),other:num('other'),lines:[...el('parts109').children].map(r=>({job:items[r.querySelector('select').value]?.job,units:r.querySelector('input').valueAsNumber}))}
 }
 async function load(a){
  if(box.inert)return
  box.inert=true
  try{
   const x=await api('production109',a)
   if(!open())return
   if(a.action==='preview'){
    el('error109').textContent=''
    el('output109').innerHTML=result109(x)
    el('output109').scrollIntoView({block:'start'});return
   }
   const {p,report:r,available}=x
   box.innerHTML='<label>Gemensamma serier<select id="choose109"><option value="">Ny serie</option>'+x.list.map(l=>'<option value="'+esc(l.id)+'" '+(l.id===p?.id?'selected':'')+'>'+esc(l.name)+' · '+l.count+' st</option>').join('')+'</select></label><small>Planeringen påverkar inte utskriftskön, rullsaldot eller skrivaren.</small><div id="form109">'+(p?'':setup())+'</div><p role="status" id="error109"></p><div id="output109">'+(p?result109(x):'')+'</div><div id="runs109"></div>'
   el('choose109').onchange=e=>load({action:'view',id:e.target.value})
   if(!p){
    add()
    el('form109').oninput=()=>{el('output109').innerHTML=''}
    el('add109').onclick=()=>{add();el('output109').innerHTML=''}
    el('try109').onclick=()=>load(read('preview'))
    el('save109').onclick=()=>load(read('create'))
   }else{
    const reload={action:'view',id:p.id}
    el('runs109').innerHTML='<button id="reload109">Uppdatera saldo och historik</button><h3>Koppla utskriftsförsök</h3><small>Välj rätt tillfälle och ange antal användbara satser. Ange 0 vid helt misslyckad körning. Varje försök räknas bara en gång.</small>'+
     (available.length?'<label>Matchande historik<select id="match109"><option value="">Välj utskrift</option>'+available.map((v,i)=>'<option value="'+i+'">'+esc(dt(v.start))+' · '+esc(v.name)+' · '+esc(v.outcome)+' → '+esc(v.label)+' (max '+v.units+')</option>').join('')+'</select></label>'+field('good','Godkända satser','')+'<button id="link109">Bokför i serien</button>':'<p>Inga fler matchande utskrifter i historiken.</p>')+
     r.runs.map((v,i)=>'<article>'+esc(dt(v.start))+' · '+esc(v.name)+' · '+esc(v.outcome)+'<br>'+v.good+' godkända · filament '+kr(v.cost)+' · el '+kr(v.electricity)+'<button data-undo109="'+i+'">Ångra koppling</button></article>').join('')
    el('reload109').onclick=()=>load(reload)
    if(available.length)el('link109').onclick=()=>{
     const v=available[el('match109').value],n=el('p109good').value.trim()
     if(!v||!/^\d+$/.test(n)||Number(n)>v.units)return toast('Välj utskrift och ange 0 till antalet satser på plattan.')
     load({action:'assign',id:p.id,rev:p.rev,run:v.id,job:v.job,good:Number(n)})
    }
    for(const b of box.querySelectorAll('[data-undo109]'))b.onclick=()=>load({action:'undo',id:p.id,rev:p.rev,run:r.runs[+b.dataset.undo109].id})
   }
  }catch(e){if(open()){const status=el('error109')||box;status.textContent=e.message;status.scrollIntoView({block:'center'})}}
  finally{box.inert=false}
 }
 await load({action:'view',id:selected})
}
function panel105(){
 return '<details><summary>Viktoptimering · 10.5</summary><p>Ange önskad totalvikt för alla delar på plattan tillsammans. Jämför upp till sju fyllningsgrader med samma väggar, mönster och ytval.</p><div class="fields"><label>Målvikt, g<input type="text" inputmode="decimal" id="target105" placeholder="350"></label><label>Insatser, g<input type="text" inputmode="decimal" id="fixed105" placeholder="0"></label></div><small>Insatser är vikten av redan planerade delar som skruvar eller bottenvikt. Extra ballast ingår inte. Jämför efter val av orientering. Granska stöd, styrka och passning separat.</small><button type="button" id="compare105">Provskiva för målvikt</button></details>'
}
function goals105(target,fixed){
 const parse=s=>/^\d{1,5}([.,]\d{1,2})?$/.test(s.trim())?Number(s.trim().replace(',','.')):NaN
 const goal=parse(target),extra=parse(fixed.trim()||'0')
 if(!(goal>extra&&extra>=0))throw Error('Ange ett positivt mål större än insatserna, med högst två decimaler.')
 return {goal,extra}
}
function score105(x,g){
 const s=x?.info?.sim85,model=s?.mass?.[0]
 if(!Number.isFinite(model)||model<=0||s.mass[4]>.01||s.warnings.length||!seconds48(x.time))return null
 const grams=x.info.rolls.reduce((sum,r)=>sum+r.grams,0)
 if(!Number.isFinite(grams)||Math.abs(grams-s.total)>Math.max(.15,.03*grams))return null
 const total=model+g.extra,delta=Math.round((total-g.goal)*1000)/1000
 return {x,model,total,grams,delta,fill:x.recipe.process.fill}
}
function refine105(rows,seen){
 const sorted=[...rows].sort((a,b)=>a.fill-b.fill)
 for(let i=1;i<sorted.length;i++){
  const a=sorted[i-1],b=sorted[i]
  if(a.delta*b.delta>=0)continue
  const p=Math.round(a.fill-a.delta*(b.fill-a.fill)/(b.delta-a.delta))
  for(const n of [p,Math.round((a.fill+b.fill)/2)])if(!seen.has(n)&&n>a.fill&&n<b.fill)return n
 }
}
function order105(a,b){
 const ra=rank80(a.x,'normal'),rb=rank80(b.x,'normal')
 return ra[0]-rb[0]||ra[1]-rb[1]||Math.abs(a.delta)-Math.abs(b.delta)||seconds48(a.x.time)-seconds48(b.x.time)
}
function result105(r,i){
 const {x,total,model,delta,grams,fill}=r,a=x.info
 return '<article><h3>'+fill+' % · ≈ '+fmt(total)+' g</h3><b>'+(delta<0?'Saknas ≈ '+fmt(-delta)+' g · möjlig extra ballast':delta>0?'Över målet ≈ '+fmt(delta)+' g':'Beräknat på målet')+'</b><p>Modell '+fmt(model)+' g · insatser '+fmt(total-model)+' g<br>Filament '+fmt(grams)+' g · '+kr(a.cost)+' · '+esc(x.time)+'</p>'+summary103(x)+'<p>Risk · '+esc(a.level)+'</p>'+[...a.serviceChecks,...a.issues].map(v=>'<p class="warn43">'+esc(v)+'</p>').join('')+'<button type="button" data-weight105="'+i+'">Skiva med '+fill+' %</button></article>'
}
const inputs120={
 'Första lager':{initial_layer_speed:'Kontur mm/s',initial_layer_infill_speed:'Fyllning mm/s',initial_layer_acceleration:'Acceleration mm/s²'},
 'Ytfinish · övre gränser':{outer:'Yttervägg mm/s',top:'Topp mm/s',small:'Små konturer mm/s',wallAccel:'Yttervägg mm/s²',topAccel:'Topp mm/s²'},
 'Rörelse och broar':{travel_speed:'Förflyttning mm/s',travel_acceleration:'Förflyttning mm/s²',inner_wall_speed:'Innervägg mm/s',inner_wall_acceleration:'Innervägg mm/s²',bridge_speed:'Bro mm/s'},
 'Retraktion · gemensamt för alla huvuden':{retraction_length:'Längd mm',retraction_speed:'Hastighet mm/s',z_hop:'Z-lyft mm'},
 'Stöd · vid stödjämförelse':{support_object_xy_distance:'XY-gap mm',support_top_z_distance:'Övre Z-gap mm',support_interface_top_layers:'Lager i stödtak',support_interface_spacing:'Avstånd i stödtak mm'}
}
function fields120(){
 return '<details id="tune120"><summary>Utskriftsteknik · 12.0</summary><p>Tomma fält följer profilen. Ytgränser kan bara sänka värden. Alla förslag kräver fysisk kontroll.</p>'+
 '<label>Förslag<select id="preset120"><option value="">Följ vald profil</option><option value="soft">Mjukare ytacceleration</option><option value="travel">Lugnare förflyttningar</option><option value="fine">Fina synliga ytor</option><option value="texture">Text på PEI · för redan vänd modell</option></select></label>'+
 Object.entries(inputs120).map(([group,fields])=>'<details><summary>'+group+'</summary><div class="fields">'+Object.entries(fields).map(([k,label])=>'<label>'+label+'<input type="number" step="any" data-tech120="'+k+'" placeholder="Profil"></label>').join('')+'</div></details>').join('')+
 '<label>Vid vald strykning<select data-tech120="ironHighest"><option value="">Alla ovansidor</option><option value="1">Bara högsta ovansidan</option></select></label><label>Torn vid flera färger<select data-tech120="prime_tower_width"><option value="">Följ profilen</option><option value="36">36 mm</option><option value="55">55 mm</option></select></label>'+
 '<small>Stödvärden används vid jämförelse med stöd. Välj ytbehandling, söm, fyllning och variabel höjd i Finishcenter. Temperatur, kylning och flöde hämtas från valda rullprofiler. Torn och startkontroller behålls.</small><p id="chosen120"></p>'+
 '<button id="ab120">A/B · profil mot teknikval</button><button id="support120">A/B · med och utan stöd</button><button id="tower120">A/B · rensningstorn 36 och 55 mm</button></details>'
}
function describe120(r){
 if(!r)return ''
 const p=r.process
 return '<details><summary>Teknikval · '+p.outer+' / '+p.top+' mm/s · '+p.wallAccel+' / '+p.topAccel+' mm/s²</summary><small>Yttervägg / ovansida. Bädd '+p.bed+' °C. Skivningsvärden.</small>'+
 r.rolls.map((t,i)=>'<p>Rulle '+(i+1)+' · '+t.first+' → '+t.temp+' °C · flöde '+t.flow+' · högst '+t.speed+' mm³/s · fläkt '+t.fan+' %'+(t.bridgeFan!=null?' · överhäng '+t.bridgeFan+' %':'')+(t.fanOff!=null?' · start utan fläkt '+t.fanOff+' lager':'')+'</p>').join('')+
 Object.entries({...r.extra,...r.motion120}).map(([k,v])=>'<small>'+esc(k)+' · '+esc(String(v))+'</small><br>').join('')+(r.ironHighest?'Endast högsta yta · ':'')+(r.tower120?'Torn '+r.tower120+' mm':'')+'</details>'
}
function bench54(initial=[],batch=null){
 const revision59=data.center59.rev;
 const rev=data.mounts.revision,slots=data.mounts.slots.map(id=>data.rolls.find(r=>r.id===id&&r.type==='PETG'&&Number(r.diameter?.replace(',','.'))===1.75));
 const first=batch?slots.findIndex(r=>r&&r.id===batch.j.spool):slots.findIndex(Boolean);
 if(batch&&first<0)return toast('Koppla rätt rulle först · '+batch.j.material);
 if(first<0)return toast('Koppla PETG 1,75 mm till ett munstycke under Filament.');
 chooser('Byggplatta · 12.0',`<div id="bench54" class="lab47">
 <label>Jobbnamn<input id="name54" maxlength="64" value="Min byggplatta"></label>
 <label class="file44">Lägg till STL eller 3MF<input id="files54" type="file" multiple accept=".stl,.3mf"></label>
 <small>En färg per fil. För färdiga flerfärgsprojekt, välj Flerfärg. Standard 0,20 mm · 4 väggar · 30 % · utan stöd.</small>
 <div id="items54"></div><button id="compare71">Provskiva valfri färg på laddade PETG-rullar</button><small>8.4 · Markera en eller flera delar. Övriga behåller sina färger. Granska förslaget före ny skivning.</small><button id="auto54">Placera automatiskt</button>
 <small>Minst 6 mm mellan delar. X och Y i mm från gruppens nedre vänstra hörn. Gruppen centreras vid skivning. Max 136 × 244 mm med rensningstorn eller 244 × 244 mm med en färg.</small>
 <details><summary>Materialrådgivaren · 10.4</summary>${panel104(true)}</details>
 <label>Kvalitet<select id="quality59"><option value="quick">Snabb · 0,24 mm</option><option value="standard" selected>Standard · 0,20 mm</option><option value="premium">Premium · 0,10 mm</option><option value="plus">Premium Plus · 0,10 mm med strykning</option></select></label>
 ${surface60(54)}${fields120()}${controls103()}${panel105()}
 <label><input type="checkbox" id="use59"> Använd sparade flöden för första lager och ovansida</label>
 <small>Individuella flöden gäller en färg. Premium Plus använder dem automatiskt och kräver sparad ovansida och strykning.</small>
 <label><input type="checkbox" id="auto76" checked> 7.6 · Prioritera senaste godkända prov för exakt rulle, plats och platta</label><label><input type="checkbox" id="cal54" checked> Använd godkända rullprofiler där de finns</label>
 <article class="plan136"><h3>13.6 · ${label134('En eller flera plattor?','One plate or several?')}</h3>
 <small>${label134('2–6 delar. En skivning per rad och en gemensam. Behåller färg och rotation. Varje enskild del centreras. Väntar på ledig skrivare.','2–6 parts. One trial per row, then a shared plate. Keeps color and rotation. Individual parts are centered. Requires idle.')}</small>
 <label><input id="support136" type="checkbox"> ${label134('Automatiska stöd på alla prov','Automatic supports for all trials')}</label>
 <button type="button" id="suite150">${label134('15.0 · Jämför fem mål','15.0 · Compare five goals')}</button>
 <small>${label134('1–6 delar · upp till 12 provskivningar. Behåller rullarna. Överför inget till kön.','1–6 parts · up to 12 trials. Keeps spool assignments. Nothing queued.')}</small>
 <button type="button" id="compare136">${label134('Jämför separat och ihop','Compare split and shared')}</button></article>
 <article><h3>Utskriftsassistent · 12.0</h3><label>Prioritera<select id="goal80"><option value="normal">Balanserad</option><option value="fine">Fin yta</option><option value="fast">Kort tid</option></select></label>
 <label><input id="all120" type="checkbox" checked> Jämför Snabb, Standard och Premium</label><small>Avmarkera för två profiler. Premium Plus och variabel höjd behåller vald profil. Med flera valfria delar behålls vald profil. Upp till 16 kombinationer provas. Vid fler kombinationer jämförs ursprungsvalet och samma färg på alla markerade delar. Inget läggs i kön.</small>
 <button class="prime" id="assist80">Jämför profiler och färger</button></article>
 <article><h3>10.0 · Orientering, stöd och passning</h3>
 <small>Ange dragriktning och mått under varje del. Utan angiven riktning görs ingen bedömning av drag. Jämför med vald kvalitet och färg. Upp till sex sidor per enskild solid. Ange X/Y eller egen rotation för att behålla läget. Delar med flera kroppar behåller undersidan. Kontrollera hållfasthet, passytor och att stöden går att ta bort.</small>
 <label><input id="lock81" type="checkbox"> Behåll undersidor och undvik stöd, exempelvis för rörliga leder</label>
 <button class="prime" id="assist81">Optimera byggplattan</button><small>En fri solid provskivas på upp till sex sidor med automatiskt stöd vid behov. Jämförelsen kan ta några minuter. Låsta anvisningar gäller även efter optimering.</small></article>
 <div class="actions"><button id="view54">Visa i 3D</button><button class="prime" id="slice54">Skiva och beräkna</button></div>
 <p role="status" id="msg54"></p><div id="render54" hidden><div id="objects72"></div><canvas width="640" height="640"></canvas>
 <div class="actions"><button data-view="bed">Platta</button><button data-view="top">Ovanifrån</button><button data-view="fit">Detalj</button></div></div><div id="out54"></div></div>`);
 const box=el('bench54'),items=[],out=el('out54'),msg=el('msg54'),render=el('render54');
 let tick=0,scene,active81=null;
 function reset(){tick++;active81=null;out.innerHTML='';msg.textContent='';render.hidden=true}
 bind103(reset)
 bind104(reset,slots)
 const fields120a=[...box.querySelectorAll('[data-tech120]')]
 const read120=()=>Object.fromEntries(fields120a.filter(e=>e.value!==''||e.validity.badInput).map(e=>[e.dataset.tech120,e.validity.badInput?null:Number(e.value)]))
 const display120=()=>{
  reset()
  const labels=Object.assign({},...Object.values(inputs120),{prime_tower_width:'Torn mm',ironHighest:'Endast högsta yta'})
  el('chosen120').textContent=Object.entries(read120()).map(([k,v])=>labels[k]+' '+v).join(' · ')
 }
 const fill120=values=>{
  for(const f of fields120a)f.value=values[f.dataset.tech120]??''
  display120()
 }
 for(const f of fields120a)f.oninput=()=>{el('preset120').selectedIndex=-1;display120()}
 el('preset120').onchange=e=>fill120(({soft:{wallAccel:1500,topAccel:800},travel:{travel_acceleration:5000,travel_speed:250},fine:{wallAccel:1500,topAccel:800,outer:30,small:15,top:20},texture:{wallAccel:1000,topAccel:1000,outer:30,top:30,initial_layer_speed:15,initial_layer_infill_speed:15}})[e.target.value]||{})
 el('ab120').onclick=()=>experiment120(false)
 el('support120').onclick=()=>experiment120(true)
 el('tower120').onclick=()=>experiment120(false,true)
 async function experiment120(support,tower=false){
  const settings=read120(),selected=el('preset120').selectedIndex
  if(!items.length||data.active)return msg.textContent='Välj delar och vänta tills skrivaren är ledig.'
  if(tower&&new Set(items.map(m=>m.tool)).size<2)return msg.textContent='Välj minst två färger för tornjämförelsen.'
  if(!tower&&!support&&!Object.keys(settings).length)return msg.textContent='Välj minst ett teknikvärde att jämföra.'
  if(!support&&Object.keys(settings).some(k=>k.startsWith('support_')))return msg.textContent='Använd stödjämförelsen för stödvärden.'
  if(support&&(el('lock81').checked||el('surface54').value==='texture'))return msg.textContent='Stöd kan inte jämföras med låst undersida eller texturyta.'
  const ok=()=>!data.active&&box.isConnected&&choose43.open&&data.mounts.revision===rev&&data.center59.rev===revision59&&items.every(m=>sensed(m.tool+1)==='PETG'&&mounted(m.tool+1)?.id===slots[m.tool]?.id)
  const results=[]
  box.inert=true
  try{
   for(let i=0;i<2;i++){
    if(!ok())throw Error('Kontrollera laddade rullar, platta och skrivarstatus.')
    const label=tower?(i?'B · 55 mm':'A · 36 mm'):support?(i?'B · automatiska stöd':'A · utan stöd'):(i?'B · teknikval':'A · ursprungsprofil')
    const values=tower?{...settings,prime_tower_width:i?55:36}:support||i?settings:{}
    const x=await run(false,true,'Provskivar '+label,null,support?(i?'support':'original'):null,null,values)
    if(!x?.info||!ok())throw Error(label+' · '+(x?.block||(typeof x==='string'?x:'Kontrollera material och geometri.')))
    results.push({...x,mode:el('quality59').value,assignment:label,values})
   }
   reset()
   const [a,b]=results,grams=x=>x.info.rolls.reduce((s,r)=>s+r.grams,0)
   msg.textContent=(tower?'Torn '+fmt(a.tower)+' → '+fmt(b.tower)+' g. ':'')+'B jämfört med A · '+fmt((seconds48(b.time)-seconds48(a.time))/60)+' min · '+fmt(grams(b)-grams(a))+' g · '+(b.info.changes-a.info.changes)+' byten. Kontrollera riskerna för båda.'
   out.innerHTML=(support&&!b.plan81?.generated?'<p>Skivaren skapade inget stöd på B.</p>':'')+(support?compare135(results):'')+results.map(card80).join('')
   for(const btn of out.querySelectorAll('[data-pick80]'))btn.onclick=()=>{
    if(!ok())return reset()
    const result=results[+btn.dataset.pick80]
    el('preset120').selectedIndex=tower?-1:support||result===b?selected:0
    fill120(result.values)
    run(false,false,null,result)
   }
  }catch(e){msg.textContent=e.message}finally{box.inert=false}
 }

 function draw(){
  reset();
  el('items54').innerHTML=items.map((m,i)=>`<article data-index="${i}"><strong>${i+1}. ${esc(m.src.name)}</strong>
   ${inputs82(m)}
   <label><input type="checkbox" name="flex71" ${m.flex?"checked":""}> Valfri färg för jämförelse</label><label>Färg och munstycke<select data-prop="tool">${slots.map((r,j)=>r?'<option value="'+j+'" '+(m.tool===j?'selected':'')+'>M'+(j+1)+' · '+esc(r.name)+' · '+fmt(r.remaining)+' g</option>':'').join('')}</select></label>
   <div class="fields">${['x','y','angle'].map(k=>'<label>'+({x:'X',y:'Y',angle:'Rotation °'})[k]+'<input type="number" min="0" max="'+(k==='angle'?359:255)+'" step="'+(k==='angle'?1:.0001)+'" data-prop="'+k+'" placeholder="Auto" value="'+(m[k]??'')+'"></label>').join('')}</div>
   <div class="actions"><button data-act="turn">↻ 90°</button><button data-act="copy">Duplicera</button><button data-act="remove">Ta bort</button></div></article>`).join('');
 }
 el('files54').onchange=e=>{
  const files=[...e.target.files];e.target.value='';
  if(files.some(f=>!/[.](stl|3mf)$/i.test(f.name))||items.length+files.length>24)return msg.textContent='Välj högst 24 delar i STL eller 3MF.';
  for(const src of files)items.push({src,tool:first,x:null,y:null,angle:0});
  draw();
 };
 box.oninput=e=>{
  if(e.target.type==='file')return;
  reset();
  if(e.target.name==='flex71')items[+e.target.closest('article').dataset.index].flex=e.target.checked??true;
  const fit=e.target.dataset.fit82;
  if(fit)items[e.target.closest('article').dataset.index][fit]=fit==='force'?e.target.value:e.target.value===''?null:e.target.valueAsNumber;
  const k=e.target.dataset.prop;
  if(k)items[e.target.closest('article').dataset.index][k]=e.target.value===''?null:+e.target.value;
 };
 box.onclick=e=>{
  const act=e.target.dataset.act;
  if(e.target.dataset.view)scene?.view(e.target.dataset.view);
  if(!act)return;
  const i=+e.target.closest('article').dataset.index,m=items[i];
  if(act==='remove')items.splice(i,1);
  if(act==='turn')m.angle=(m.angle+90)%360;
  if(act==='copy'&&items.length<24)items.splice(i+1,0,{...m,flex:false,x:null,y:null});
  draw();
 };
 el('surface54').onchange=el('pair6054').onchange=()=>{if(el('surface54').value&&el('quality59').value==='plus')el('quality59').value='premium';hint60(54);reset()};
 el('quality59').onchange=()=>{if(el('quality59').value==='plus'){el('surface54').value='';hint60(54)}reset()};
 el('auto76').onchange=el('use59').onchange=el('cal54').onchange=reset;
 el('auto54').onclick=()=>{items.forEach(m=>{m.x=m.y=null});draw();run(true)};
 el('view54').onclick=()=>active81?run(false,false,null,active81):run(true);
 el('slice54').onclick=()=>run(false,false,null,active81);
 el('compare71').onclick=async()=>{
  if(items.filter(m=>m.flex).length>1)return compare80(false);
  const idx=items.findIndex(m=>m.flex);
  if(idx<0)return msg.textContent='Välj en del med valfri färg först.';
  if(data.active)return msg.textContent='Vänta tills pågående jobb är klart.';
  const saved=items[idx].tool,results=[],miss=[];
  const set=k=>{items[idx].tool=k;box.querySelector('[data-index="'+idx+'"] [data-prop="tool"]').value=k};
  box.inert=true;
  try{
   for(let k=0;k<4;k++){
    if(!box.isConnected||!choose43.open||data.active)return;
    if(!slots[k]||sensed(k+1)!=='PETG')continue;
    set(k);
    const x=await run(false,true);
    if(!x?.key||!Number.isInteger(x.changes)||!seconds48(x.time)||!x.ids.every((id,i)=>slots[id].remaining>=x.grams[i]+reserve61(x.grams[i])))miss.push('M'+(k+1));
    else results.push({k,time:x.time,changes:x.changes,grams:x.grams.reduce((a,b)=>a+b,0)});
   }
  }finally{set(saved);box.inert=false;reset()}
  results.sort((a,b)=>a.changes-b.changes||seconds48(a.time)-seconds48(b.time)||a.grams-b.grams);
  msg.textContent=(results.length?'Förslag för del '+(idx+1)+' · minst antal byten, sedan kortast tid.':'Inga verifierade alternativ med tillräckligt saldo.')+(miss.length?' Kontrollera skivning eller saldo för '+miss.join(', '):'');
  results.forEach(r=>{
   const b=document.createElement('button');
   b.textContent='Skiva med M'+(r.k+1)+' · '+r.changes+' byten · '+r.time+' · '+fmt(r.grams)+' g';
   b.onclick=()=>{set(r.k);run(false)};out.append(b)
  });
 };
 el('target105').oninput=el('fixed105').oninput=e=>{e.stopPropagation();const saved=active81;reset();active81=saved}
 el('compare105').onclick=async()=>{
  let goal
  try{goal=goals105(el('target105').value,el('fixed105').value)}catch(e){msg.textContent=e.message;msg.scrollIntoView({block:'center'});return}
  const current=read103()||{top:'monotonicline',seam:'aligned',zone:'off',pattern:'gyroid',spacing:.15,walls:0,fill:null,shell:0,bottom:0}
  const saved=active81,plan=saved?.plan81?.mode||null
  const ready=()=>!data.active&&rev===data.mounts.revision&&revision59===data.center59.rev&&items.every(({tool:k})=>{
   const live=mounted(k+1),r=slots[k]
   return r&&live&&live.id===r.id&&live.remaining===r.remaining&&live.price===r.price&&live.color===r.color&&sensed(k+1)==='PETG'
  })
  const show=s=>{msg.textContent=s;msg.scrollIntoView({block:'center'})}
  if(!items.length)return show('Lägg till STL eller 3MF först.')
  if(!ready())return show('Vänta på ledig skrivare och kontrollera PETG, rullar och platta.')
  const fills=[...new Set([current.fill??30,10,35,60,current.pattern==='rectilinear'?100:90])]
  const rows=[],failed=[],seen=new Set(),cancel=document.createElement('button')
  let stop=false
  cancel.textContent='Avbryt viktjämförelsen'
  cancel.onclick=()=>{stop=true;cancel.disabled=true;cancel.textContent='Avslutar pågående prov…'}
  const open=()=>box.isConnected&&choose43.open
  box.inert=true;box.after(cancel);cancel.scrollIntoView({block:'center'})
  try{
   while(seen.size<7&&open()&&ready()&&!stop){
    const fill=fills.length?fills.shift():refine105(rows,seen)
    if(fill==null)break
    seen.add(fill)
    const x=await run(false,true,'Viktprov '+seen.size+' · '+fill+' %',null,plan,{...current,fill})
    if(!open()||stop||!ready())break
    const row=score105(x,goal)
    if(row&&row.fill===fill&&(!plan||JSON.stringify(x.plan81)===JSON.stringify(saved.plan81)))rows.push(row)
    else failed.push(fill+' % · '+(typeof x==='string'?x:x?.block||x?.info?.sim85?.warnings?.join(' ')||'Vikt eller profil kunde inte verifieras.'))
   }
   }finally{cancel.remove();box.inert=false}
  if(!open())return
  reset();active81=saved
  if(stop||!ready())return show('Jämförelsen avbröts. Kontrollera platta och rullar innan nytt försök.')
  rows.sort(order105)
  const best=rows[0]
  show(best?'Mål '+fmt(goal.goal)+' g · '+rows.length+' prov. Lägre risk och färre servicepunkter först, sedan närmast målet och kortast tid.':'Inget verifierat viktförslag.')
  out.innerHTML=(best?'<p>Beräknad vikt utan stöd, torn och fästkant. Kostnad för hela filamentåtgången. Öppna seriekalkylen för att jämföra kostnaden med metallvikter. Väg den färdiga delen och kontrollera att eventuell ballast ryms och kan fästas.</p>':'')+rows.map(result105).join('')+failed.map(v=>'<p>'+esc(v)+'</p>').join('')
  if(best){
   out.innerHTML=costPanel106()+out.innerHTML
   if(el('c106min')?.tagName==='INPUT')bind106(rows,goal.goal)
  }
  out.querySelectorAll('[data-weight105]').forEach(b=>b.onclick=()=>{
   if(!ready()){reset();return show('Rullar eller status ändrades. Jämför igen.')}
   const r=rows[Number(b.dataset.weight105)]
   for(const [k,v] of Object.entries({...current,fill:r.fill}))el(k+'103').value=v===null||v===0&&k!=='fill'?'':String(v)
   el('custom103').checked=true;el('preset103').value=''
   run(false,false,null,r.x)
  })
 }
 el('assist80').onclick=()=>compare80(false);
 el('assist81').onclick=()=>compare80(true);
 async function compare80(geometry){
  if(geometry&&items.some(m=>{
   const a=[m.diameter,m.low,m.high];return a.some(n=>n!=null)&&(!a.every(Number.isFinite)||m.diameter<=0||m.diameter>150||m.low<0||m.high<m.low||m.high>20)
  }))return msg.textContent='Ange motdelens diameter (högst 150 mm) och båda spelgränserna (0–20 mm) eller lämna alla tre tomma.';
  if(geometry&&el('surface54').value==='texture')return msg.textContent='Vald framsida är låst mot plattan. Använd profiljämförelsen eller ändra ytval.';
  if(!items.length)return msg.textContent='Lägg till STL eller 3MF först.';
  if(data.active)return msg.textContent='Vänta tills pågående jobb är klart.';
  const idx=geometry?-1:items.findIndex(m=>m.flex),goal=el('goal80').value,original=el('quality59').value,selected=items.map(m=>m.tool);
  const flex=geometry?[]:items.flatMap((m,i)=>m.flex?[i]:[]),multi=flex.length>1;
  const available=slots.flatMap((r,k)=>r&&sensed(k+1)==='PETG'?[k]:[]);
  const keys=idx<0?[-1]:multi?choices84(flex.map(i=>selected[i]),available):available;
  if(!keys.length)return msg.textContent='Ingen laddad PETG bekräftad. Kontrollera anslutning och rullar.';
  const modes=multi?[original]:geometry?(el('lock81').checked?['original','pack']:(items.length===1&&items[0].x===null&&!items[0].angle?['face0','face1','face2','face3','face4','face5','original']:['original','auto','support'])):read103()?.zone&&read103().zone!=='off'?[original]:original==='plus'?[original]:el('all120').checked?[...new Set([...modes80(original,goal),'standard','quick','premium'])]:modes80(original,goal),results=[],failed=[];
  const set=(mode,k)=>{
   el('quality59').value=mode;
   flex.forEach((i,j)=>{items[i].tool=multi?k[j]:k;box.querySelector('[data-index="'+i+'"] [data-prop="tool"]').value=items[i].tool})
  };
  const same=()=>!data.active&&data.mounts.revision===rev&&data.center59.rev===revision59&&slots.every((r,i)=>!r||r.id===mounted(i+1)?.id&&r.remaining===mounted(i+1)?.remaining&&r.color===mounted(i+1)?.color);
  let stop=false,count=0;
  reset();box.inert=true;
  const cancel=document.createElement('button');cancel.textContent='Avbryt jämförelse';box.after(cancel);
  cancel.onclick=()=>{stop=true;cancel.disabled=true;cancel.textContent='Avslutar efter aktuell skivning…'};
  const open=()=>box.isConnected&&choose43.open;
  const restore=()=>{if(box.isConnected)set(original,multi?flex.map(i=>selected[i]):selected[idx])};
  try{
   for(const mode of modes)for(const k of keys){
    if(!open()||stop||!same()){stop=true;break}
    set(geometry?original:mode,k);
    const label=(geometry?title81(mode):mode)+(multi?' · '+map84(flex,k):k>=0?' · M'+(k+1):'');
    const mountsOK=()=>items.every(m=>slots[m.tool]&&sensed(m.tool+1)==='PETG');
    if(!mountsOK()){failed.push(label+' · kontrollera laddad PETG');continue}
    const x=await run(false,true,'Provskivar '+(++count)+' av '+(modes.length*keys.length)+' · '+label,null,geometry?mode:null);
    if(!open()||stop||!same()){stop=true;break}
    if(mode==='face0'&&typeof x==='string'&&x.includes('flera kroppar'))modes.splice(1,6,'original','auto','support');
    if(mode==='original'&&results.some(y=>y.plan81?.mode==='face0'&&!y.plan81.requested))continue;
    if(!x?.info||geometry&&!x.plan81||!seconds48(x.time)||!mountsOK())failed.push(label+' · '+(x?.block||(typeof x==='string'?x:'kunde inte verifieras, kontrollera montering och saldo')));
    else results.push({...x,mode:geometry?original:mode,k,assignment:multi?map84(flex,k):null})
   }
  }finally{restore();cancel.remove();box.inert=false}
  if(!open())return;
  reset();
  if(stop||!same())return msg.textContent='Avbrutet eller ändrad skrivarstatus. Öppna plattan igen vid ändrade värden.';
  results.sort(geometry?order81:multi?order84:(a,b)=>order80(a,b,goal));
  const top=results[0];
  const rule=goal==='fast'?'kortast tid':goal==='fine'?'finast lager och sedan färre byten':'standardlager och sedan färre byten';
  msg.textContent=top?(['Hög','Ofullständig'].includes(top.info.level)?'Granska riskerna innan du väljer. ':'Förslag · ')+results.length+' verifierade alternativ. Risk, servicebehov och identiska godkända banor väger först, sedan '+rule+'.':'Inget verifierat förslag.';
  if(multi&&top)msg.textContent=results.length+' av '+keys.length+' provade färgval godkända för jämförelse. '+(available.length**flex.length>16?'Urval av kombinationer. ':'')+'Risk och service först, sedan färre byten, mindre spill och kortare tid. Kontrollera färgerna före skivning.';
  if(geometry&&top)msg.textContent=results.length+' skivade alternativ. '+reason100(top,results[1])+' Kontrollera fot, stöd och passning.';
  const table100=geometry&&top?'<div style="overflow:auto"><table style="width:100%;text-align:left"><thead><tr><th>Läge</th><th>Tid</th><th>Gram</th><th>Stödfot mm²</th></tr></thead><tbody>'+results.map(x=>'<tr><td>'+esc(title81(x.plan81.mode))+(x.plan81.study100?' · låst':'')+'</td><td>'+esc(x.time)+'</td><td>'+fmt(x.info.rolls.reduce((n,r)=>n+r.grams,0))+'</td><td>'+(x.info.foot97?fmt(x.info.foot97.support):'–')+'</td></tr>').join('')+'</tbody></table></div>':'';
  out.innerHTML=geometry?table100+compare135(results)+results.map(card80).join('')+failed.map(s=>'<p>'+esc(s)+'</p>').join(''):(top?'<small>Endast markerade delar får ändra färg. Orientering och ytval behålls. Utan stöd. Kontrollera själv överhäng och passform.</small>':'')+(top&&!multi&&results.length>1?why80(top,results[1],goal):'')+results.map(card80).join('')+failed.map(s=>'<p>'+esc(s)+'</p>').join('');
  msg.scrollIntoView({block:'center'});
  out.querySelectorAll('[data-pick80]').forEach(b=>b.onclick=()=>{
   const r=results[Number(b.dataset.pick80)];
   if(!same()||r.ids.some(k=>sensed(k+1)!=='PETG')){reset();msg.textContent='Kontrollera rullarna och öppna plattan igen.';return}
   set(r.mode,r.k);run(false,false,null,r)
  })
 };
 el('suite150').onclick=async()=>{
  const l=label134,group=items.map(m=>({...m})),n=group.length;
  const mode=el('quality59').value,tex=el('surface54').value==='texture',locked=el('lock81').checked;
  const support=el('support136').checked,zone=read103()?.zone;
  reset();
  if(!n||n>6||group.some(m=>(m.x===null)!==(m.y===null)))return msg.textContent=l('Välj 1–6 delar med båda koordinaterna eller ingen.','Select 1–6 parts with both coordinates or neither.');
  if(support&&(locked||tex)||!support&&Object.keys(read120()).some(k=>k.startsWith('support_')))return msg.textContent=l('Kontrollera låsning, yta och stödval.','Check locks, surface and support choices.');
  const trials=plans149(group,mode,locked||tex,support,zone&&zone!=='off');
  let stop=false;
  const cancel=document.createElement('button');cancel.type='button';cancel.textContent=l('Avbryt jämförelsen','Stop comparing');
  const check=()=>{
   if(stop||!box.isConnected||!choose43.open||data.active||data.mounts.revision!==rev||data.center59.rev!==revision59||
    group.some(({tool:i})=>!slots[i]||sensed(i+1)!=='PETG'||mounted(i+1)?.id!==slots[i].id||mounted(i+1)?.remaining!==slots[i].remaining))
    throw Error(l('Jämförelsen stoppad. Kontrollera ledig skrivare och laddade PETG-rullar.','Comparison stopped. Check idle status and loaded PETG rolls.'));
  };
  box.after(cancel);box.inert=true;cancel.onclick=()=>{stop=true;cancel.disabled=true};
  try{
   for(const [i,t] of trials.entries()){
    check();
    const label=l('Provskivar ','Slicing ')+(i+1)+'/'+trials.length+' · '+t.mode;
    try{
     t.x=await run(false,true,label,null,t.plan,null,null,t.parts,t.mode);
     if(!t.x?.info)t.reason=typeof t.x==='string'?t.x:t.x?.block;
    }catch(e){t.reason=e.message}
    check();
   }
   const result=compare149(trials,n,data);
   const times=new Map();
   for(const row of result.rows){
    check();
    if(!times.has(row.seconds))times.set(row.seconds,await api('schedule',{duration:row.seconds,hours:null}).catch(()=>null));
    row.schedule=times.get(row.seconds);
   }
   check();
   msg.textContent=l('Jämförelse klar. Kön är oförändrad.','Comparison finished. Queue unchanged.');
   result150(out,result);out.scrollIntoView({block:'nearest'});
  }catch(e){out.textContent='';msg.textContent=e.message}
  finally{box.inert=false;cancel.remove()}
 };
 el('compare136').onclick=async()=>{
  const l=label134,group=items.map(m=>({...m})),n=group.length;
  const ready=()=>!data.active&&box.isConnected&&choose43.open&&data.mounts.revision===rev&&data.center59.rev===revision59&&
   group.every(m=>slots[m.tool]&&sensed(m.tool+1)==='PETG'&&mounted(m.tool+1)?.id===slots[m.tool].id);
  reset();
  if(n<2||n>6)return msg.textContent=l('Lägg till 2–6 delar.','Add 2–6 parts.');
  if(!ready())return msg.textContent=l('Vänta på ledig skrivare och kontrollera PETG-rullarna.','Wait for idle and check the PETG spools.');
  if(group.some(m=>(m.x===null)!==(m.y===null)))return msg.textContent=l('Ange både X och Y eller lämna båda tomma.','Enter both coordinates or neither.');
  const support=el('support136').checked;
  if(support&&(el('lock81').checked||el('surface54').value==='texture'))return msg.textContent=l('Låst orientering eller texturyta hindrar stödjämförelsen.','Locked orientation or texture conflicts with support trials.');
  const err=l('Avbruten jämförelse. Kontrollera skrivare, platta och rullar.','Comparison interrupted. Check printer, plate and spools.');
  const names=group.map(m=>m.src.name),single=[];
  let joint=null;
  box.inert=true;
  try{
   for(let i=0;i<=n;i++){
    if(!ready())throw Error(err);
    const choice=i===n?group:[{...group[i],x:null,y:null}];
    const label=(i+1)+'/'+(n+1)+' · '+(i===n?l('Gemensam platta','Shared plate'):'#'+(i+1)+' '+names[i]);
    const x=await run(false,true,label,null,support?'support':null,null,null,choice);
    if(!ready())throw Error(err);
    if(!x?.info){
     if(i!==n)throw Error(label+' · '+(typeof x==='string'?x:x?.block||err));
     msg.textContent=l('Gemensam skivning misslyckades. ','Shared trial failed. ')+(typeof x==='string'?x:x?.block||err);
     out.innerHTML=single.map((y,j)=>'<p>#'+(j+1)+' '+esc(names[j])+' · '+esc(y.time)+' · '+fmt(y.info.rolls.reduce((sum,r)=>sum+r.grams,0))+' g</p>').join('');
     return;
    }
    if(i===n)joint=x;else single.push(x);
   }
   const result=plate136(single,joint,data);
   msg.textContent=l('Provskivat. Inget har lagts i kön.','Trials complete. Nothing queued.');
   out.innerHTML=report136(result,names)+[...single,joint].map((x,i)=>'<details><summary>'+esc(names[i]?'#'+(i+1)+' '+names[i]:l('Gemensam platta','Shared plate'))+'</summary>'+show135(x.info)+
    [...x.info.issues,...x.info.serviceChecks].map(t=>'<p>'+esc(t)+'</p>').join('')+'</details>').join('');
   out.scrollIntoView({block:'nearest'});
  }catch(e){out.textContent='';msg.textContent=e.message}
  finally{box.inert=false}
 };

 async function run(preview,trial=false,assist=null,proposal=null,plan81=null,weight105=null,overrides120=null,group136=items,trialMode=null){
  reset();
  const id=tick,files=[...new Set(group136.map(m=>m.src))],blob=new Blob(files);
  if(!group136.length||files.length>16||blob.size>33554432)return msg.textContent='Välj 1–16 filer, totalt högst 32 MB.';
  if(group136.some(m=>(m.x===null)!==(m.y===null)))return msg.textContent='Ange både X och Y eller lämna båda tomma.';
  const params={rev,preview,finish59:{...read60(54),rev:revision59,mode:trialMode??el('quality59').value,use:el('use59').checked},name:el('name54').value,auto76:el('auto76').checked,calibrated:el('cal54').checked,items:group136.map(({src,flex,...m})=>({...m,file:files.indexOf(src)})),files:files.map(f=>({size:f.size,ext:f.name.split('.').pop().toLowerCase()}))};
  params.options103=weight105||read103();
  if(plan81||proposal?.plan81)params.plan81=plan81||proposal.plan81.mode;
  const tech=overrides120??read120()
  if(Object.keys(tech).some(k=>k.startsWith('support_'))&&!params.plan81&&!preview)return msg.textContent='Använd stödjämförelsen eller återställ stödvärdena.'
  if(!preview&&Object.keys(tech).length)params.tech120=tech
  if(assist){params.assist80=true;params.files.forEach((f,i)=>f.name=files[i].name.slice(0,40))}
  msg.textContent=assist||(preview?'Bygger vyn…':'Skivar och kontrollerar färger…');
  try{
   const x=await api('bench54',params,blob);
   if(id!==tick||!box.isConnected||!choose43.open)return;
   if(trial)return x;
   if(proposal){
    const same=same80(proposal,x,slots)&&JSON.stringify(proposal.plan81)===JSON.stringify(x.plan81);
    if(!same||data.active||data.mounts.revision!==rev||data.center59.rev!==revision59){msg.textContent='Underlaget har ändrats. Kontrollera rullar och platta och jämför igen.';return}
   }
   if(proposal?.plan81)active81=proposal;
   render.hidden=false;
   scene??=scene44(render.querySelector('canvas'));
   scene.multi(x.meshes,x.ids.map(i=>slots[i].color),x.size);
   x.positions.forEach((p,i)=>{
    const row=box.querySelector('[data-index="'+i+'"]');
    for(const k of ['x','y'])row.querySelector('[data-prop="'+k+'"]').placeholder=String(k==='x'?p.left:p.front);
   });
   const host=document.createElement('div');
   plate72(host,x.positions.map(({left:a,front:b,w,h},i)=>({name:items[i].src.name,color:slots[items[i].tool].color,info:'M'+(items[i].tool+1)+' · yttermått före centrering',poly:[[a,b],[a+w,b],[a+w,b+h],[a,b+h]]})),i=>box.querySelectorAll('[data-index]').forEach((q,k)=>q.style.outline=k===i?'2px solid var(--accent)':''));
   el('objects72').replaceChildren(host);
   msg.textContent=x.size.map(fmt).join(' × ')+' mm · dra för att rotera'+(active81?' · '+title81(active81.plan81.mode)+'. Ändringar återställer ursprungsläget. Stöd syns i lagervyn efter köläggning.':'');
   render.scrollIntoView({block:'nearest'});
   if(preview)return;
   if(!x.grams)return out.textContent=x.block;
   const rolls=x.ids.map(i=>slots[i]);
   const cost=rolls.some(r=>r.price==null)?null:rolls.reduce((sum,r,i)=>sum+r.price*x.grams[i]/r.grams,0);
   out.innerHTML=describe120(x.recipe)+summary81(x)+(proposal?'<p>10.0 · '+esc(proposal.info.level)+' · '+proposal.info.changes+' byten. Granska lagren innan du startar.</p>'+proposal.info.issues.map(s=>'<p class="warn43">'+esc(s)+'</p>').join(''):'')+summary76(x)+(x.key?objects57(x):'')+'<h3>'+esc(x.time)+' · '+fmt(x.grams.reduce((a,b)=>a+b,0))+' g</h3><p>'+esc(forecast44({time:x.time,cost}))+'</p>'+
    rolls.map((r,i)=>'<p>'+dot43(r)+' M'+(x.ids[i]+1)+' · '+esc(r.name)+' · '+fmt(x.grams[i])+' g · '+x.recipe.rolls[i].temp+' °C<br>'+ (r.remaining+1e-8<x.grams[i]+reserve61(x.grams[i])?'För lite filament':fmt(r.remaining-x.grams[i])+' g kvar efteråt')+'</p>').join('')+
    '<details><summary>Skivad platta med rensningstorn där det behövs</summary><img alt="Skivad platta" src="data:image/png;base64,'+x.png+'"></details><details><summary>Jämför elpriser</summary><div id="schedule54"></div></details>'+
    (x.key?'<button class="prime" id="queue54">Lägg i kön och granska</button>':'<p class="warn43">'+esc(x.block||'Kontrollera rullarna.')+'</p>');
   el('schedule54').parentNode.ontoggle=e=>{if(e.target.open)timing48(el('schedule54'),seconds48(x.time))};
   if(x.key)el('queue54').onclick=async e=>{
    e.target.disabled=true;
    try{
     const saved=await api('queue-plate',{key:x.key});
     folder100='queue';
     await refresh();
     if(el('jobs'))el('jobs').innerHTML=jobList();
     if(box.isConnected&&choose43.open)review44(saved.job);
     toast('Sparad i kön. Ingen utskrift startad.');
    }catch(err){msg.textContent=err.message}
   };
  }catch(err){if(trial)return err.message;if(id===tick)msg.textContent=err.message}
 }
 if(initial.length){
  initial.forEach((src,i)=>{
   const c=batch?.cells[i]
   items.push({src,tool:first,x:c?.x??null,y:c?.y??null,angle:c?.angle||0})
  })
  if(batch){
   el('custom103').checked=true
   for(const [k,v] of Object.entries({walls:2,fill:15,shell:5,pattern:'grid'}))el(k+'103').value=v
  }
  el('name54').value=batch?(initial.length+' x '+batch.j.model).slice(0,64):initial.map(f=>f.name.slice(0,-4)).join(' + ').slice(0,64);
  draw();
 }
}

function scene44(canvas){
 let groups=[];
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
   if(groups.length){for(const g of groups){uniform('tint',g.color);gl.drawArrays(gl.TRIANGLES,g.start/6,g.length/6)}}else gl.drawArrays(gl.TRIANGLES,0,vertices.length/6);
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
    const l=.62+.35*vertices[i+5]-.22*vertices[i+3];c.fillStyle='rgb('+(groups.find(g=>i>=g.start&&i<g.start+g.length)?.color||color).map(x=>Math.round(x*l*240+18)).join(',')+')';c.fill();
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
 return {view,multi(meshes,colors,size){
  const merged=new Float32Array(meshes.reduce((sum,b)=>sum+(atob(b).length-84)/50*18,0));
  let start=0;
  groups=meshes.map((b,k)=>{
   const bytes=Uint8Array.from(atob(b),c=>c.charCodeAt(0)).buffer;
   this.load(bytes,{size},{x:0,y:0},true);
   merged.set(vertices,start);
   const g={start,length:vertices.length,color:colors[k].slice(1).match(/../g).map(x=>parseInt(x,16)/255)};
   start+=g.length;
   return g;
  });
  vertices=merged;view('fit');
 },shade(hex){color=hex.slice(1).match(/../g).map(x=>parseInt(x,16)/255);draw()},load(bytes,meta,o,quiet=false){
  const src=new DataView(bytes),count=src.getUint32(80,true);
  if(count>500000||bytes.byteLength!==84+count*50)throw Error('Ogiltig 3D-vy.');
  vertices=new Float32Array(count*18);
  for(let i=0,b=84;i<count;i++,b+=50)for(let v=0;v<3;v++)for(let d=0;d<3;d++){
   const j=i*18+v*6+d;
   vertices[j]=src.getFloat32(b+12+v*12+d*4,true);vertices[j+3]=src.getFloat32(b+d*4,true);
  }
  focus=[128+o.x,128+o.y,meta.size[2]/2];fit=Math.min(150,305/Math.hypot(...meta.size));
  if(!quiet)view('fit');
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
function library55(section='files'){
 const x=el('extra'),catalog=data.catalog55;
 if(!catalog)return toast('Ladda om panelen för att öppna biblioteket.');
 const files=catalog.files.map(f=>({...f,key:'sp-'+f.id,group:f.folder.split('/')[0]||'Att printa'}));
 const jobs=data.jobs.filter(j=>j.folder100!=='removed').map(j=>({...j,key:'job-'+j.job,name:j.model,group:'Utskriftsjobb'}));
 const selected=new Set();
 const meta=r=>catalog.marks[r.key]||{};
 const category=r=>meta(r).category||r.group;
 const sections={files:'Att printa',jobs:'Jobb',stars:'Favoriter',archive:'Bildarkiv'};
 const state=catalog.state||{};
 x.innerHTML=`<section id="lib55"><div class="row"><small>ALBERIQ 3D PRO · 15.7</small><button id="back55">Till verkstaden</button></div>
 <h2>Utskriftsbibliotek</h2>
 <div id="nav55">${Object.entries(sections).map(([k,v])=>'<button data-section="'+k+'">'+v+'</button>').join('')}</div>
 <label>Sök<input id="search55" type="search" placeholder="Modell eller kategori"></label>
 <select aria-label="Kategori" id="cat55"></select>
 <small id="count55"></small>
 <div id="basket55" hidden><button class="prime" id="use55"></button><button id="clear55">Rensa</button></div>
 <p role="status" id="error55"></p><div id="tiles55"></div>
 <small>Modeller · ${files.length} modeller${state.at?' · inlästa '+dt(state.at):''} · ${state.error?'Senaste synkningen misslyckades':state.auto?'Automatisk synk':'Manuell synk'}</small></section>`;
 const box=el('lib55'),tiles=el('tiles55'),cat=el('cat55'),search=el('search55');
 function basket(){
  el('basket55').hidden=!selected.size;
  el('use55').textContent='Bygg platta · '+selected.size+' valda';
 }
 function card(r){
  const job=!!r.job;
  const thumb=job?'/creator5/preview/'+r.job:'/creator5/catalog55/'+r.sha+'.png';
  const star=meta(r).favorite;
  const successful=job&&data.history.some(h=>h.file===r.filename&&h.outcome==='Klar');
  const related=job?[]:jobs.filter(j=>j.sources55?.includes(r.sha)&&j.stage==='Klar');
  const label=job?r.stage+' · '+r.time+' · '+fmt(r.grams)+' g':r.name.split('.').pop().toUpperCase()+' · '+r.tools+(r.tools===1?' färg':' färger');
  const tags=job?r.tools?.map(t=>t.fileColor)||[]:r.colors;
  return `<article data-key="${r.key}"><div class="img55">${pic(thumb)}<button data-op="star" aria-label="Favorit" aria-pressed="${!!star}">${star?'★':'☆'}</button></div>
  <div class="copy55"><strong>${esc(r.name)}</strong><small>${esc(label)}</small>
  ${r.sizeMM?'<small>'+r.sizeMM.map(fmt).join(' × ')+' mm</small>':''}
  <div>${tags.map(color=>dot43({color})).join('')}</div>
  <button class="tag55" data-op="cat">${esc(category(r))} ✎</button>
  ${job?`<button data-review="${r.job}">Granska</button>
  ${successful?'<button class="prime" data-op="again">Skriv ut igen</button>':''}
  ${successful&&data.history.some(h=>h.file===r.filename&&data.printResults?.[h.id]?.grade==='Godkänd')&&!r.probe&&!r.tower52?'<button data-save53="'+r.job+'">Spara profil</button>':''}
  ${data.library53.filter(p=>p.job===r.job).map(p=>'<small>✓ '+esc(p.name)+'</small>').join('')}`:
  `<button class="prime" data-op="open">${r.tools>1?'Flerfärg':'Öppna modell'}</button>
  ${r.tools===1?'<button data-op="pick" aria-pressed="'+selected.has(r.key)+'">'+(selected.has(r.key)?'✓ Vald':'+ Byggplatta')+'</button>':''}
  ${related.map(j=>'<button data-review="'+j.job+'">Tidigare jobb · '+esc(j.model)+'</button>').join('')}`}
  </div></article>`;
 }
 function draw(reset=false){
  const q=search.value.trim().toLocaleLowerCase('sv');
  const rows=section==='files'?files:section==='jobs'?jobs:section==='stars'?[...files,...jobs].filter(r=>meta(r).favorite):data.history.filter(r=>r.hasImages||r.film55);
  const album=section==='archive';
  cat.hidden=album;
  if(reset){
   const names=album?[]:[...new Set(rows.map(category))].sort();
   cat.innerHTML='<option value="">Alla kategorier</option>'+names.map(n=>'<option>'+esc(n)+'</option>').join('');
   box.querySelectorAll('[data-section]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.section===section)));
  }
  const visible=rows.filter(r=>(album||!cat.value||category(r)===cat.value)&&(r.name+' '+(album?'':category(r))).toLocaleLowerCase('sv').includes(q));
  el('count55').textContent=visible.length+' av '+rows.length+(album?' · senast avslutade jobb':'');
  tiles.innerHTML=visible.map(r=>album?`<article><div class="img55">${pic(r.archived55?'/creator5/final55/'+r.id:'/creator5/frames/'+r.id+'/'+(r.frames-1))}</div><div class="copy55"><strong>${esc(r.name)}</strong><small>${dt(r.start)} · ${esc(r.outcome)}</small>${r.film55?'<button class="prime" data-movie="'+r.id+'">▶ Timelapse</button>':''}</div></article>`:card(r)).join('')||'<p>Inga träffar.</p>';
  basket();
 }
 function fail(e){toast(e.message);if(box.isConnected)el('error55').textContent=e.message}
 async function fetchModel(r){
  const res=await fetch('/creator5/catalog55/'+r.sha+'.bin',{headers:{'X-Panel':'tailscale'}});
  if(!res.ok)throw Error('Modellen kunde inte hämtas. Uppdatera biblioteket.');
  return new File([await res.blob()],r.name);
 }
 async function mark(r,values){
  const old=meta(r);
  catalog.marks[r.key]=await api('mark55',{key:r.key,category:old.category||'',favorite:!!old.favorite,rev:old.rev||0,...values});
  if(box.isConnected)draw(true);
 }
 el('back55').onclick=()=>studio44(x);
 el('clear55').onclick=()=>{selected.clear();draw()};
 el('use55').onclick=async e=>{
  const btn=e.currentTarget;btn.disabled=true;
  try{
   const src=[];
   for(const f of files.filter(r=>selected.has(r.key)))src.push(await fetchModel(f));
   if(box.isConnected)bench54(src)
  }catch(err){fail(err)}finally{btn.disabled=false}
 };
 cat.onchange=()=>draw();search.oninput=()=>draw();
 box.onclick=async e=>{
  const b=e.target.closest('button');
  if(!b)return;
  if(b.dataset.section){section=b.dataset.section;search.value='';draw(true);return}
  if(!b.dataset.op)return;
  const r=[...files,...jobs].find(v=>v.key===b.closest('article').dataset.key);
  b.disabled=true;
  try{
   switch(b.dataset.op){
    case 'star':await mark(r,{favorite:!meta(r).favorite});break;
    case 'cat':{
     chooser('Ändra kategori','<form class="lab47" id="edit55"><label>Kategori<input maxlength="40" name="category" placeholder="'+esc(r.group)+'" value="'+esc(meta(r).category||'')+'"></label><button class="prime">Spara</button></form>');
     el('edit55').onsubmit=async ev=>{ev.preventDefault();try{await mark(r,{category:ev.target.elements.category.value});choose43.close()}catch(err){labError(err)}};
     break;
    }
    case 'pick':
     if(selected.has(r.key))selected.delete(r.key);
     else if(selected.size<16)selected.add(r.key);
     else throw Error('Välj högst 16 filer.');
     draw();break;
    case 'open':{
     const file=await fetchModel(r);
     if(!box.isConnected)return;
     if(r.tools>1)plan49({file,...r});else studio44(x,file);
     break;
    }
    case 'again':{
     const copy=await api('repeat',{job:r.job});await refresh();
     if(box.isConnected)review44(copy.job);
     toast('Kopia i kön. Kontrollera material och platta före start.');
    }
   }
  }catch(err){fail(err)}finally{b.disabled=false}
 };
 draw(true);scroller().scrollTo(0,0);
}


function studio44(x,source=null){
 const rolls=data.rolls.filter(r=>r.type==='PETG');
 const num=(id,label,value,min,max,step=1)=>'<label>'+label+'<input type="number" id="'+id+'" value="'+value+'" min="'+min+'" max="'+max+'" step="'+step+'" required></label>';
 const angle=axis=>'<label>'+axis+'-rotation<select id="r'+axis.toLowerCase()+'">'+[0,90,180,270].map(n=>'<option value="'+n+'">'+n+'°</option>').join('')+'</select></label>';
 x.innerHTML='<section id="studio44"><div class="row"><h2>Modellverkstad</h2><small>M1 · PETG · 0,4 mm</small></div>'+
 '<div class="actions launch130"><button class="prime" id="benchOpen54">Ny byggplatta</button><button id="library55">Utskriftsbibliotek</button><button id="products110">Produkter</button><button id="plan49">Flerfärg · 2–4</button></div><details><summary>Produktion, material och elpris</summary><div class="actions plan49"><button id="production109">Produktion</button><button id="advisor104">Materialrådgivaren</button><button id="plan48">Planera med elpris</button><button id="lab89">Testa Moonraker</button></div></details><details id="import130"><summary>Skiva en STL eller 3MF</summary><form id="prepare"><label class="file44">Välj STL eller 3MF · upp till 32 MB<input type="file" id="model" accept=".stl,.3mf"></label>'+
 '<div class="row"><small id="file44">Endast modellens geometri används.</small><button type="button" id="demo44">Prova testkloss</button></div>'+
 '<div class="stage44"><canvas width="960" height="720" id="scene44" aria-label="Vrid 3D-vyn med ett finger och zooma med två"></canvas><span id="dims44">256 × 256 mm</span><small id="tip44">Välj en modell</small></div>'+
 '<div class="actions"><button type="button" data-view="fit">Modell</button><button type="button" data-view="bed">Byggplatta</button><button type="button" data-view="top">Ovanifrån</button></div>'+
 '<p id="geo44" role="status">Dra för att vrida vyn. Nyp för att zooma.</p>'+
 '<details><summary>Rotation, skala och placering</summary><p>Vrid modellen efter grundorienteringen. X och Y anger avstånd från plattans mitt.</p><div class="fields">'+
 '<label>Grundläge<select id="orient"><option value="auto">Automatiskt</option><option value="keep">Som i filen</option><option value="flat">Största plana sida</option></select></label>'+num('scale','Skala, %',100,1,1000,.1)+angle('X')+angle('Y')+num('rz','Z-rotation, °',0,-360,360)+num('x','X, mm',0,-125,125,.1)+num('y','Y, mm',0,-125,125,.1)+'</div><button id="reset44" type="button">Återställ placering</button></details>'+
 '<div class="fields"><label class="wide">Material och färg<select id="spool">'+rolls.map(r=>'<option value="'+r.id+'">'+esc(r.name)+' · '+fmt(r.remaining)+' g</option>').join('')+'</select></label>'+
 '<label class="wide">Sparad profil<select id="single53"></select></label><label class="wide">Kvalitet<select id="quality">'+qualityOptions+'</select></label><label>Styrka<select id="strength"><option value="light">Lätt · 10 %</option><option selected value="normal">Normal · 15 %</option><option value="strong">Stark · 30 %</option></select></label><label>Stöd<select id="supports"><option value="auto">Automatiskt</option><option value="on">På</option><option value="off">Av</option></select></label></div>'+
 '<p id="use45"></p><details><summary>Temperaturer och profil</summary><p>Första lagret är 0,25 mm. Lätt och normal har två väggar, stark har fyra. Övriga material saknar verifierad profil.</p><div class="fields">'+num('noz','Munstycke °C',240,235,245)+num('plate','Byggplatta °C',75,70,80)+'</div></details>'+
 '<div class="actions"><button id="compareBtn" disabled>Jämför fyra lägen</button><button class="prime" id="prepareBtn" disabled>Skiva till kön</button></div><p id="sliceStatus" role="status"></p><div id="estimates"></div></form></details></section>'+home59()+
 '<section><h2>Utskriftskö</h2><div id="jobs">'+jobList()+'</div></section>';
 queueShell131();prefer43();single53();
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
    line.textContent=qualityLabel(j)+' · '+j.time+' · '+fmt(j.grams)+' g'+(j.enough?'':' · För lite filament')+' · '+forecast44(j);table.append(line);if(j.contact58)line.insertAdjacentHTML("afterend",contact58(j));
    if(!compare){
     await refresh();if(!form.isConnected)return;
     folder100='queue';el('jobs').innerHTML=jobList();result.textContent='Sparad i kön. Inget har skickats till skrivaren.';const next=document.createElement('button');next.type='button';next.textContent='Visa kön';next.onclick=()=>go131('queue','queue');result.append(' ',next);
     if(data.jobs.some(t=>t.job===j.job))review44(j.job);
    }
   }
   if(compare)result.textContent='Jämförelse klar. Välj kvalitet och skiva till kön.';
  }catch(err){result.textContent=err.message}finally{working=false;for(const field of form.elements)field.disabled=false;if(form.isConnected)update()}
 };
 if(source){pane131('create');el('import130').open=true;select(source);el('file44').scrollIntoView({block:'center'})}
}

const phases95={prep:'Förberedelse',print:'Utskrift',pause:'Paus och återupptagning',gap:'Kontaktlucka'}
async function timeline94(id,initial){
 const job=data.history.find(r=>r.id===id)
 if(!job)return toast('Öppna ett avslutat jobb.')
 const call=a=>api('trace95',{id,...a})
 chooser('Händelser · 9.4','<div id="trace94" class="lab47">Hämtar bilder…</div>')
 const box=el('trace94')
 try{
  let d=await call({}),i=initial??d.events[0]?.index??0,onset=null
  if(!box.isConnected)return
  function render(){
   const tags=Object.values(d.tags).filter(x=>x?.label==='Missat')
   const jumps=(list,fn)=>list.map(x=>'<button data-idx="'+x.index+'">'+esc(fn(x))+'</button>').join('')
   box.innerHTML='<b>'+esc(job.name)+'</b><p>'+esc(job.outcome)+' · '+(d.group==='dev'?'Utvecklingsjobb':'Utvärdering')+'</p>'+
    (d.phases?'<small>'+Object.entries(d.phases).map(([k,v])=>phases95[k]+' '+fmt(v/60000)+' min').join(' · ')+' · uppskattat från statusprov</small>':'<small>Fasdata saknas för jobbet.</small>')+
    d.transitions.map(x=>'<br><small>'+dt(x.at)+' · '+(x.back?'Återansluten · ':'')+esc(phases95[x.phase])+'</small>').join('')+
    '<p>Varningar och missade fel</p>'+ (jumps(d.events,x=>'#'+(x.index+1)+' · '+(x.label||x.reason||'Varning'))+jumps(tags,x=>'#'+(x.index+1)+' · Missat')||'<small>Inga registrerade</small>')+
    (d.analysis?.length?'<p>Bildanalys · separat från larmstatistik</p>'+jumps(d.analysis,x=>'#'+(x.index+1)+' · '+x.label):'')+
    (d.replay.length?'<p>9.5 · Simulerade larm · äldre lagerdata ofullständiga</p>'+jumps(d.replay,x=>'#'+(x.index+1)+' · '+x.kind):'')+
    '<div id="frames94"></div><label>Välj bild<input style="width:100%" type="range" min="0" max="'+(d.frames.length-1)+'" value="'+i+'"></label><div class="actions"><button data-step="-1">← Föregående</button><button data-step="1">Nästa →</button></div><div id="focus94"></div><p role="alert"></p><button data-mark="complete">'+(d.tags.complete?'Öppna bedömning igen':'Hela filmen granskad, alla fel markerade')+'</button><p><small>Markera varje missat fel en gång. För fördröjning, välj första synliga felet och gå sedan till rätt varning. Bilderna visas med cirka en halv minuts mellanrum.</small></p>'
   const slider=box.querySelector('input')
   function showFrame(n){
    i=Math.max(0,Math.min(n,d.frames.length-1));slider.value=i
    const f=d.frames[i],e=d.events.find(x=>x.index===i),path=id+'/'+i,tag=d.tags[path]
    el('frames94').innerHTML='<div style="display:flex;gap:4px">'+[i-1,i,i+1].filter(k=>d.frames[k]).map(k=>'<div style="flex:1;min-width:0"><small>'+(['Före','Vald','Efter'][k-i+1])+'</small>'+(d.frames[k].raw?'<img data-idx="'+k+'" style="width:100%" alt="Bild '+(k+1)+'" src="/creator5/frames/'+id+'/'+k+'">':'<p>Saknas</p>')+'</div>').join('')+'</div>'
    el('focus94').innerHTML='<p>Bild '+(i+1)+' av '+d.frames.length+' · '+(f.at?dt(f.at):'Okänd tid')+' · lager '+(f.layer||e?.layer||'?')+' · '+(f.tool?'M'+f.tool:'okänt huvud')+(d.closed[i]?' · skymd':'')+'</p>'+
    (f.raw?'<img style="width:100%" alt="Vald bild" src="/creator5/frames/'+path+'">':'')+
    (job.film55?'<button data-seek94>▶ Spela härifrån</button>':'')+
    (e?'<p>'+esc(e.reason||'Varning')+' · '+esc(e.label||'Obedömd')+(tag?.onset?' · fördröjning '+fmt((e.at-tag.onset)/1000)+' s':'')+'</p>'+(data.warnings.some(x=>x.frame===path)?'<button data-scene86="'+path+'">Möjliga objekt</button><div></div>':''):'')+
    '<button data-onset>Första synliga fel'+(onset!=null?' · #'+(onset+1):'')+'</button><div class="actions">'+(e?'<button data-mark="Fel">Verkligt fel</button><button data-mark="Normal">Falsklarm</button>':'<button data-mark="Missat">Missat fel</button>')+(tag?'<button data-mark="Ångra">Ångra markering</button>':'')+'</div>'
    if(e&&Number.isFinite(e.at)){
     el('focus94').insertAdjacentHTML('afterbegin',pairView133(id,e.at,f.layer||e.layer,f.tool,f.raw?path:null));
    }
    const scene=box.querySelector('[data-scene86]')
    if(scene)scene.onclick=()=>inspect86(scene)
   }
   slider.oninput=()=>showFrame(+slider.value)
   box.onclick=async ev=>{
    const b=ev.target.dataset
    if(b.idx!=null)showFrame(+b.idx)
    if(b.step)showFrame(i+Number(b.step))
    if(b.seek94!=null){ev.target.dataset.movie=id;ev.target.dataset.offset=i;playMovie(ev.target)}
    if(b.onset!=null){if(!d.frames[i].at)return toast('Bildtid saknas.');onset=onset===i?null:i;showFrame(i)}
    if(b.mark){
     const btn=ev.target;btn.disabled=true
     try{d=await call({op:'save',rev:d.tags.rev,index:i,label:b.mark,onset});onset=null;if(box.isConnected)render()}
     catch(err){box.querySelector('[role=alert]').textContent=err.message;btn.disabled=false}
    }
   }
   showFrame(i)
  }
  render()
 }catch(err){box.textContent=err.message}
}
async function drift95(){
 chooser('Drift och kamerakvalitet · 9.5','<div id="health95" class="lab47">Hämtar status…</div>')
 const box=el('health95')
 try{
  const v=await api('trace95',{op:'health'}),s=v.link
  if(!box.isConnected)return
  const list=a=>a.map(x=>'<p>'+dt(x.at)+' · '+esc(x.action||'M'+x.slot)+' · '+esc(x.name||'Avmonterad')+'</p>').join('')||'<p>Inga poster</p>'
  box.innerHTML='<b>Flashforge · '+(s.ok?esc(phases95[s.phase]||'Ingen aktiv utskrift'):'Okänd status')+'</b><p>Senaste kontakt vid hämtning · '+(s.age==null?'okänd':s.age+' s sedan')+'<br>Återanslutningar · '+s.count+(s.last?' · senast '+dt(s.last):'')+'<br>Rullkoppling under jobb · '+(s.matched==null?'okänd':s.matched?'stämmer med registrering':'kontrollera')+'</p><button id="refresh95">Uppdatera status</button>'+
   v.stats.map((x,i)=>'<h3>'+(i?'Utvärdering':'Utveckling')+'</h3><p>'+x.reviewed+' av '+x.jobs+' jobb granskade · '+x.pending+' öppna larm<br>Upptäckta fel · '+(x.hit+x.miss?x.hit+' av '+(x.hit+x.miss):'underlag saknas')+'<br>Falsklarm per timme · '+(x.rate==null?'okänt':fmt(x.rate))+'<br>Genomsnittlig fördröjning · '+(x.delay==null?'okänd':x.delay+' s ('+x.pairs+' larm)')+'<br>Skymd kamera · '+(x.viewSec?'≈ '+fmt(x.hiddenSec/60)+' av '+fmt(x.viewSec/60)+' min':'okänd')+'</p>').join('')+
   '<small>Larmmått omfattar hela granskade jobb. Ett bekräftat larm räknas som en träff. Äldre jobb används för utveckling.</small><details><summary>Materialbyten</summary>'+list(v.mounts)+'</details><details><summary>Torkjournal</summary>'+list(v.dry)+'</details><details><summary>Servicehistorik</summary>'+list(v.service)+'</details><button id="service95">Underhåll och torkning · '+v.due+' kontroller</button><button id="export95">Spara avidentifierad rapport</button><small>Endast driftvärden och summeringar. Sparas lokalt.</small>'
  el('refresh95').onclick=drift95;el('service95').onclick=()=>service79()
  el('export95').onclick=()=>{
   const a=document.createElement('a');a.download='drift-95.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(v.export95,null,2)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
  }
 }catch(e){box.textContent=e.message}
}
function audit93(x){
 if(!x)return '<p>Ladda om panelen för den nya granskningen.</p>';
 const {cards,manifest:m,reference:r,map}=x;
 const hue=c=>/^#[a-f0-9]{6}$/i.test(c)?dot43({color:c})+esc(c):'okänd';
 return '<section style="overflow-wrap:anywhere"><h3>9.1 · Granska jobbet</h3><small>Jobbets inställningar. Sparade standardvärden ändras inte.</small>'+
 cards.map(t=>'<p><b>M'+t.slot+' · '+esc(t.name||'Rulle saknas')+'</b><br>Fil '+hue(t.file)+' · registrerad '+hue(t.color)+' '+esc(t.type)+'<br>Sensor · '+esc(sensed(t.slot)||'okänt')+' · skrivarens färginställning '+hue(document.body.classList.contains('stale')?null:state?.slots?.find(s=>s.slotId===t.slot)?.materialColor)+' · kontrollera visuellt'+
 (t.roll!==t.planned?'<br><strong>Fel rulle för jobbet</strong>':'')+
 '<br>'+fmt(t.grams)+' + '+fmt(t.reserve)+' g reserv = <b>'+fmt(t.grams+t.reserve)+' g</b> · kvar '+(t.left==null?'okänt':fmt(t.left)+' g')+
 '<br>'+esc(t.first||'?')+' → '+esc(t.temp||'?')+' °C · '+esc(t.profile||'profilkälla saknas')+
 (t.pending.length?'<br>Kontrollera efter byte · '+esc(t.pending.join(', ')):'')+'</p>').join('')+
 (r?'<p>Senast godkänd · '+esc(r.name)+' · '+esc(r.reason)+'<br>'+esc(r.changes.length?'Skillnader i registrerade uppgifter · '+r.changes.join(', '):'Inga kända skillnader')+'</p>':'<p>Ingen godkänd motsvarighet hittad.</p>')+
 '<details><summary>9.2 · Objektkarta och jobbunderlag</summary><p>'+esc(map.errors.length?'Ofullständig karta · '+map.errors.join(', '):map.estimated?'Uppskattade kontaktytor från första lagret. Leder och bokstäver kan ingå i samma yta.':'Kontrollerade objektmarkeringar i filen')+'</p>'+
 (map.areas.length?'<svg viewBox="0 0 256 256" style="width:100%;max-width:320px;background:#10202a" aria-label="Byggplatta framifrån, framkant nedåt">'+map.areas.map((a,i)=>'<polygon stroke="#61ddbf" fill="#287569" points="'+a.poly.map(([x,y])=>x+','+(256-y)).join(' ')+'"><title>'+esc(a.id)+'</title></polygon>').join('')+'</svg><p>'+map.areas.map(a=>esc(a.id)+(a.tools?' · '+a.tools.map(n=>'M'+n).join(', '):'')).join('<br>')+'</p>':'<p>Ingen säker avgränsning.</p>')+
 '<p>'+esc(m.slicer||'Okänd skivare')+' · '+esc(m.layer)+' mm · '+esc(m.bed)+' °C · '+esc(plate59(m.plate)?.name||m.plate||'Okänd platta')+'</p>'+
 (x.missing.length?'<p>Saknas · '+esc(x.missing.join(', '))+'</p>':'')+
 '<details><summary>Recept, källor och kontrollsummor</summary><pre style="white-space:pre-wrap;overflow-wrap:anywhere">'+esc(JSON.stringify({...m,tools:cards.map(t=>[t.slot,t.planned,t.file])},null,2))+'</pre></details></details></section>'
}
function log93(){
 const slots=[1,2,3,4].filter(n=>mounted(n))
 if(!slots.length)return toast('Registrera en rulle först.')
 chooser('9.3 · Kalibreringsjournal','<label>Registrerat huvud<select id="head93">'+slots.map(n=>'<option value="'+n+'">M'+n+' · '+esc(mounted(n).name)+'</option>').join('')+'</select></label><div id="body93" class="lab47"></div>')
 const head=el('head93'),box=el('body93')
 let token=0
 async function render(saved){
  const turn=++token,slot=Number(head.value),call=a=>api('journal93',{slot,...a})
  box.textContent='Hämtar journal…'
  try{
   const d=saved||await call({})
   if(turn!==token||!box.isConnected)return
   box.innerHTML='<p>'+esc(d.roll)+' · '+esc(d.plate)+'<br>'+esc(d.tip?'Munstycke bytt '+dt(d.tip):'Inget byte registrerat')+'</p><small>Registrera munstycksbyte i Underhåll. Ändra en variabel åt gången och fotografera i samma ljus och vinkel. Journalen styr inga skrivarvärden.</small><form><label>Prov<select name="kind">'+d.keys.map(k=>'<option>'+esc(k)+'</option>').join('')+'</select></label><label>Underlag<select name="status"><option>Föreslaget</option><option>Uppmätt</option><option>Okänt</option></select></label><label>Värde med enhet eller observation<input name="value" required maxlength="200"></label><label>Bild<input type="file" name="photo" accept="image/*"></label><button class="prime">Spara prov</button><p role="alert"></p></form><h3>Historik</h3>'+d.keys.map(k=>{
    const rows=d.rows.filter(x=>x.kind===k)
    return '<details><summary>'+esc(k)+' · '+(!rows.length?'Okänt':rows[0].stale?'Kontrollera igen':esc(rows[0].status))+'</summary><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px">'+rows.map(x=>'<div style="overflow-wrap:anywhere"><small>'+dt(x.at)+' · '+esc(x.status)+(x.stale?' · tidigare munstycke':'')+'</small><p>'+esc(x.value)+'</p>'+(x.photo?'<button data-img93="'+esc(x.id)+'">Visa bild</button>':'')+'</div>').join('')+'</div></details>'
   }).join('')
   for(const b of box.querySelectorAll('[data-img93]'))b.onclick=async()=>{try{const p=await call({image:b.dataset.img93}),img=new Image();img.style.width='100%';img.alt='Provbild';img.src=p.src;b.replaceWith(img)}catch(e){toast(e.message)}}
   const form=box.querySelector('form')
   form.onsubmit=async e=>{
    e.preventDefault()
    const f=form.elements,btn=form.querySelector('button')
    btn.disabled=head.disabled=true
    try{const x=await call({save:true,revision:d.revision,kind:f.kind.value,status:f.status.value,value:f.value.value,photo:await photo45(f.photo.files[0])});await render(x);toast('Prov sparat')}
    catch(e){form.querySelector('[role=alert]').textContent=e.message}
    finally{head.disabled=btn.disabled=false}
   }
  }catch(e){box.textContent=e.message}
 }
 head.onchange=()=>render();render()
}
function levelForm122(result){
 const message=(result.firmware?'<small>Firmware '+esc(result.firmware)+'</small>':'')+
  '<p>'+esc(result.level101||'Ny nivellering är förvald.')+'</p>'+
  (result.firmware==='2.0.2'?'<small>Om du behöver avbryta nivelleringen använder du skrivarens skärm. Kontrollera vad skrivaren gör därefter.</small>':'')+
  (result.mapping124?.length?'<p>Kontrollerad 3MF · '+result.mapping124.map(t=>'T'+esc(String(t.toolId))+' → M'+esc(String(t.slotId))+' '+esc(t.name)).join(' · ')+'</p>':'')
 if(!Number.isSafeInteger(result.trial122))return message
 return '<fieldset><legend>Nivellering · endast denna start</legend>'+message+
  '<label><input type="checkbox" autocomplete="off" name="levelTrial"> Starta utan ny nivellering</label>'+
  '<div data-trial122 hidden><p class="warn43">Skrivaren kan fortfarande göra en höjdkontroll. Vilken bäddmätning den använder går inte att läsa av. Välj ny nivellering om du är osäker.</p>'+
  (result.manual123?'<label><input type="checkbox" autocomplete="off" name="manual123" disabled> Jag såg att skrivaren nivellerade inför det senaste jobbet.</label>':'')+
  '<label><input type="checkbox" autocomplete="off" name="unchanged" disabled> Jag såg att senaste nivelleringen slutfördes utan avbrott. Samma platta och sida sitter kvar. Ingen omstart, flytt, justering eller ändring av munstycken sedan dess. Första lagret var bra och jag följer det nu.</label></div></fieldset>'
}
function bindLevel122(f,result){
 const choice=f.elements.levelTrial,ack=f.elements.unchanged
 if(!choice)return ()=>({})
 choice.checked=false
 function update(){
  f.querySelector('[data-trial122]').hidden=!choice.checked
  ack.checked=false
  ack.disabled=!choice.checked
  ack.required=choice.checked
  const manual=f.elements.manual123
  if(manual){manual.checked=false;manual.disabled=!choice.checked;manual.required=choice.checked}
  f.querySelector('button.prime')?.replaceChildren(choice.checked?'Överför och starta utan ny nivellering':'Överför och starta med nivellering')
 }
 choice.addEventListener('change',update)
 update()
 return ()=>choice.checked?{levelTrial:true,reference:result.trial122,unchanged:ack.checked,...(result.manual123?{manual123:f.elements.manual123.checked}:{})}:{}
}
// 14.4–14.6. Read-only advice. Keep decisions independent of control and slicing.
function advisor146(){
 const hash=j=>/^[0-9a-f]{64}$/.test(j?.pathHash||j?.sha256)?j.pathHash||j.sha256:null;
 const surface=j=>j.finish59?.values?.iron?'iron':j.finish59?.surface||j.surface60||'';
 const plate=j=>j.finish59?.plate||j.setup92?.plate||j.coupon59?.plate;
 const source=j=>Array.isArray(j.sources55)&&j.sources55.length&&j.sources55.every(k=>/^[a-f0-9]{64}$/.test(k))?JSON.stringify(j.sources55):null;
 const positive=n=>Number.isFinite(n)&&n>0;
 function tools(j){
  const list=j.tools?.length?j.tools:j.spool?[{slotId:1,spool:j.spool}]:[];
  if(!list.length||list.some(t=>!t.spool||!Number.isInteger(t.slotId)||t.slotId<1||t.slotId>4))return null;
  return JSON.stringify(list.map(t=>[t.slotId,t.spool]).sort((a,b)=>a[0]-b[0]));
 }
 function unpack(note){
  const m=/^\[Y146 ([0-5])([0-5])([0-5])\](?:\n|$)/.exec(note||'');
  return m?{text:note.slice(m[0].length),scores:m.slice(1).map(Number)}:{text:note||'',scores:[0,0,0]};
 }
 function pack(text,scores){
  if(scores.length!==3||scores.some(s=>!Number.isInteger(s)||s<0||s>5))throw Error('Invalid score');
  return scores.some(Boolean)?('[Y146 '+scores.join('')+']\n'+text).trimEnd():text;
 }
 function delta(a,b){
  const seconds=t=>typeof t==='string'&&/^\s*(?:\d+\s*[dhms]\s*)+$/.test(t)?seconds48(t):null;
  const diff=(x,y)=>positive(x)&&positive(y)?y-x:null;
  return {seconds:diff(seconds(a.time),seconds(b.time)),grams:diff(a.grams,b.grams),
   cost:[a.cost,b.cost].every(n=>Number.isFinite(n)&&n>=0)?b.cost-a.cost:null};
 }
 function learn(j,db,goal){
  const sha=hash(j),key=source(j),mapping=tools(j),bed=plate(j)||db.center59?.plate;
  const jobs=db.jobs||[],history=db.history||[],seen=new Set(),rows=[];
  const files=new Map();
  for(const item of jobs)if(item.filename)files.set(item.filename,files.has(item.filename)?null:item);
  for(const h of history){
   if(h.id==null||!h.outcome||seen.has(String(h.id)))continue;
   seen.add(String(h.id));
   const old=files.get(h.file),r=db.printResults?.[h.id];
   if(!old||!hash(old)||!sha)continue;
   const exact=hash(old)===sha;
   if(!exact&&(!key||source(old)!==key))continue;
   const bound=r?.hash===hash(old);
   const adverse=h.outcome!=='Klar'||!!h.partial||(bound&&['Misslyckad','Delvis lyckad'].includes(r.grade));
   const match=!!bed&&!!mapping&&h.plate59===bed&&(!plate(old)||plate(old)===bed)&&
     tools(old)===mapping&&tools(h)===mapping&&!!j.material&&j.material===old.material;
   const approved=bound&&match&&!adverse&&!h.manual&&r.grade==='Godkänd';
   const scores=bound?unpack(r.note).scores:[0,0,0];
   const quality={touch:scores[0],look:scores[1],letters:scores[2],edge:r?.measure121?.edge};
   const score=quality[goal];
   rows.push({old,h,exact,match,approved,adverse,score:approved&&Number.isInteger(score)&&score>=1&&score<=5?score:null});
  }
  const peers=jobs.filter(p=>p.job!==j.job&&p.folder100!=='removed'&&hash(p)&&sha&&hash(p)!==sha&&key&&source(p)===key);
  const candidates=[];
  for(const p of [j,...peers]){
   if(!['fine','texture','iron'].includes(surface(p))||candidates.some(c=>hash(c.p)===hash(p)))continue;
   const runs=rows.filter(x=>hash(x.old)===hash(p));
   const rated=runs.filter(x=>x.score!==null&&surface(x.old)===surface(p));
   if(!rated.length||runs.some(x=>x.adverse)||tools(p)!==mapping||plate(p)&&plate(p)!==bed)continue;
   const avg=rated.reduce((n,x)=>n+x.score,0)/rated.length;
   if(avg>=4&&rated.every(x=>x.score>=3))candidates.push({p,n:rated.length,avg});
  }
  candidates.sort((a,b)=>b.avg-a.avg||b.n-a.n);
  return {rows,peers,candidates,bed,failures:rows.filter(x=>x.adverse),approved:rows.filter(x=>x.approved)};
 }
 function risk(j,r,parts=[]){
  const f=r?.foot97,span=r?.sim85?.access135;
  const height=positive(j.height97)?j.height97:positive(j.layers)&&positive(j.layer_mm)?j.layers*j.layer_mm:null;
  const regions=parts.filter(p=>Array.isArray(p?.poly)&&p.poly.length>=3).slice(0,100).map(p=>{
   const x=p.poly.map(v=>v[0]),y=p.poly.map(v=>v[1]);
   return {name:p.name,estimated:!!p.info,minX:Math.min(...x),maxX:Math.max(...x),minY:Math.min(...y),maxY:Math.max(...y)};
  });
  const patches=(f?.patches||[]).filter(p=>[p.area,p.width,p.depth].every(positive)&&[p.x,p.y].every(Number.isFinite));
  const rows=patches.map(p=>{
   const w=Math.min(p.width,p.depth),cx=p.x+p.width/2,cy=p.y+p.depth/2;
   const owners=regions.filter(o=>cx>=o.minX&&cx<=o.maxX&&cy>=o.minY&&cy<=o.maxY);
   const small=p.area<48||w<5,slim=height!=null&&height/w>4,thin=w<2;
   return {p,owner:owners.length===1?owners[0].name:null,small,slim,thin,
    level:thin||((small||slim)&&!p.brim)?2:small||slim?1:0};
  }).sort((a,b)=>b.level-a.level||a.p.area-b.p.area);
  const flagged=rows.filter(x=>x.level>0);
  const partial=!height||!rows.length||f.partial||f.count!==rows.length||!span||!!span.issues?.length||!!r.sim85?.warnings?.length;
  return {rows,partial,height,flagged,mixed:flagged.length>0&&rows.length>1,span,pins:f?.thinEnds||0};
 }
 function trial(j,r,goal){
  if(/tpu|flex|transparent|clear/i.test(j.material||''))return 'material';
  if(r?.marks?.thin||goal==='letters')return 'fine';
  if(goal==='touch')return 'iron';
  return j.tools?.length>1?'texture':'fine';
 }
 return {learn,risk,trial,unpack,pack,surface,delta,hash};
}
function visible146(note){
 const {text,scores}=advisor146().unpack(note);
 if(!scores.some(Boolean))return text;
 return [text,label134('Känsla / utseende / läsbarhet','Touch / appearance / legibility')+' · '+scores.map(v=>v||'—').join(' / ')].filter(Boolean).join(' · ');
}
function scores146(form){
 const l=label134,engine=advisor146(),note=form.elements.note;
 const prior=engine.unpack(note.value);
 note.value=prior.text;
 const box=document.createElement('details');
 box.className='support135';
 box.innerHTML='<summary>'+l('Bedöm ytan','Rate the finish')+'</summary><small>'+
 l('Valfritt · 1 dålig, 5 utmärkt. Jämför samma ljus och samma sida.','Optional · 1 poor, 5 excellent. Compare the same face and lighting.')+'</small>'+
 [l('Känsla','Touch'),l('Utseende','Appearance'),l('Läsbarhet','Legibility')].map((k,i)=>'<label>'+k+
 '<select data-score146><option value="0">—</option>'+[1,2,3,4,5].map(v=>'<option '+(prior.scores[i]===v?'selected':'')+'>'+v+'</option>').join('')+'</select></label>').join('');
 note.closest('label').before(box);
 return ()=>{
  const value=engine.pack(note.value,Array.from(box.querySelectorAll('select'),s=>Number(s.value)));
  if(value.length>240)throw Error(l('Korta anteckningen med ','Shorten the note by ')+(value.length-240)+l(' tecken.',' characters.'));
  return value;
 };
}
// 14.8. A bounding experiment, never a set of machine instructions.
function lab148(paths,sim,audit){
 let left=256,right=0,front=256,back=0,valid=Array.isArray(paths)&&paths.length>0;
 function add(x,y){
  if(![x,y].every(v=>Number.isFinite(v)&&v>=0&&v<=256))valid=false;
  left=Math.min(x,left);right=Math.max(x,right);front=Math.min(y,front);back=Math.max(y,back);
 }
 if(valid)for(const p of paths){
  if(!Array.isArray(p)||![5,8].includes(p.length)){valid=false;break}
  const [,x,y,u,v,c,d]=p;add(x,y);add(u,v);
  if(p.length===8){
   const radius=Math.max(Math.hypot(x-c,y-d),Math.hypot(u-c,v-d));
   add(c-radius,d-radius);add(c+radius,d+radius);
  }
 }
 const grids=[];
 if(valid&&!sim?.warnings?.length)for(const margin of [5,10,15]){
  const w=Math.min(256,right+margin)-Math.max(0,left-margin),h=Math.min(256,back+margin)-Math.max(0,front-margin);
  const pts=n=>Math.max(3,1+Math.ceil(n*6/256));
  grids.push({margin,w,h,n:pts(w)*pts(h)});
 }
 const t=sim?.tower88,purge=[];
 if(t?.comparable&&Number.isFinite(t.grams)&&t.grams>0&&Number.isInteger(t.toolMoves)&&t.toolMoves>0&&t.toolMoves===sim.changes){
  for(const g of [.025,.05,.1,t.grams/t.toolMoves]){
   const budget=Number.isFinite(t.seconds)&&Number.isFinite(t.purgeSeconds)?(t.seconds-t.purgeSeconds*g/.05)/t.toolMoves-2:null;
   purge.push({g,net:t.grams-g*t.toolMoves,budget});
  }
 }
 const steps=audit?.switches||[],first=steps[0];
 return {grids,purge,first,hot:steps.filter(v=>v.heat>0).length,restarts:steps.filter(v=>v.at===v.layer&&v.role).length,count:steps.length};
}
function study148(panel,j,r,a){
 const l=label134,host=document.createElement('details');
 host.id='study148';
 const line=(s,tag='p')=>{const t=document.createElement(tag);t.textContent=s;host.append(t)};
 line(l('Uppstart och verktygsbyten · simulering','Startup and tool changes · simulation'),'summary');
 panel.append(host);
 let read=false;
 host.ontoggle=async()=>{
  if(read||!host.open)return;
  read=true;
  const paths=await api('layer',{job:j.job,number:1}).catch(()=>null);
  if(!host.isConnected)return;
  const z=lab148(r?.foot97?.partial?null:paths,r?.sim85,a);
  line(l('Lager 1 · ram runt ritade banor. Exempel med 7 × 7 punkter på 256 mm och minst tre per axel.','Layer 1 · displayed path envelope. Example using 7 × 7 points over 256 mm and at least three per axis.'),'b');
  if(!z.grids.length)line(l('Otillräckliga banor.','Insufficient paths.'));
  for(const g of z.grids)line('+'+g.margin+' mm · '+fmt(g.w)+' × '+fmt(g.h)+' mm · '+g.n+'/49');
  const hash=advisor146().hash(j);
  const samples=data.history.filter(h=>hash&&h.file===j.filename&&data.jobs.filter(m=>m.filename===h.file).length===1&&
   h.start101?.firstMs>0&&!h.manual&&!h.partial&&h.outcome==='Klar'&&data.printResults?.[h.id]?.hash===hash&&data.printResults[h.id].grade==='Godkänd');
  for(const level of [true,false]){
   const rows=samples.filter(h=>h.start101.leveling===level);
   line(l(level?'Ny mätning':'Utan ny mätning',level?'Fresh probing':'No new probe')+' · '+l('till lager 1','to layer 1')+' · '+(rows.length?fmt(rows.reduce((s,h)=>s+h.start101.firstMs,0)/rows.length/1000)+' s':'—')+' · n='+rows.length);
  }
  line(l('Ritade banor kan sakna startrörelser. Tider inkluderar värmning. Aktiv höjdkarta är okänd. Behåll full nivellering.','Displayed paths may omit startup moves. Times include heating. Active mesh unknown. Keep full leveling.'),'small');
  line(l('Verktygsordning och rensning','Tool order and purge'),'b');
  if(z.count){
   line(l('Värmeväntan M109 efter val','M109 heat wait after selection')+' '+z.hot+'/'+z.count+' · '+l('återstart samma lager','same-layer restart')+' '+z.restarts+'/'+z.count+' · '+l('max 100','up to 100'));
   for(const v of a.switches.slice(0,6))line('#'+v.layer+' '+v.old+' → '+v.new+' · '+(v.heat?v.heat+' °C':'—')+' → '+(v.role||'—')+' · '+(v.gap==null?'—':fmt(v.gap)+' mm'),'small');
  }
  if(!z.purge.length)line(l('Jämförbart torn saknas.','No comparable tower.'));
  else{
   line(l('NoTower · gram per byte → sparade gram och tidsutrymme per byte efter utmatning och 2 s fläkt. Sista raden är brytpunkten för material.','NoTower · grams per change → grams saved and seconds available per change after purge and 2 s fan. Final row is mass break-even.'));
   for(const v of z.purge)line(v.g.toFixed(3)+' g → '+v.net.toFixed(2)+' g · '+(v.budget==null?'—':fmt(v.budget)+' s'));
  }
  line(l('Ingen styrning. Behåll tornet. Verifiera firmwarestöd, värmeordning, avtorkning, frigång, färgspill och första linjen efter byte innan en ändring.','Simulation only. Retain the tower. Verify firmware support, heating order, wiping, clearance, contamination and restart lines before any change.'),'small');
 };
}
function guide146(box,j,report){
 const l=label134,e=advisor146();
 const panel=document.createElement('details');
 panel.className='support135';panel.id='guide146';
 panel.innerHTML='<summary>'+l('Yta, fäste och tidigare resultat','Finish, adhesion and past results')+'</summary>'+
 '<label>'+l('Viktigast för den här delen','Priority for this part')+'<select id="goal146">'+
 [['look','Utseende','Appearance'],['touch','Känsla','Touch'],['letters','Läsbarhet','Legibility'],['edge','Skarpa kanter','Sharp edges']].map(([v,s,t])=>'<option value="'+v+'">'+l(s,t)+'</option>').join('')+'</select></label>'+
 '<div id="advice146"></div><div id="inspect146" role="status"></div><div id="map146"></div>';
 box.querySelector('.summary131').after(panel);
 const priorIssues=e.learn(j,data,'look').failures.length;
 if(priorIssues)panel.querySelector('summary').textContent+=' · '+l('Tidigare avvikelser ','Prior issues ')+priorIssues;
 const pick=panel.querySelector('select'),advice=panel.querySelector('#advice146'),map=panel.querySelector('#map146'),status=panel.querySelector('#inspect146');
 const title=k=>({texture:l('Mot plattan','Plate facing'),fine:l('Fin ovansida','Fine top'),iron:l('Strykning','Ironing'),material:l('Separat materialprov','Separate material test')})[k]||l('Okänd yta','Unknown finish');
 const line=(node,text,tag='p')=>{const p=document.createElement(tag);p.textContent=text;node.append(p);return p};
 const signed=(v,u)=>v==null?'—':(v>0?'+':'')+fmt(v)+u;
 const spoolNames=(j.tools?.length?j.tools:[{slotId:1,spool:j.spool}]).map(t=>{
  const roll=data.rolls?.find(m=>m.id===t.spool);
  return 'M'+(t.slotId||'?')+' '+(roll?.name||t.name||j.material||'—');
 }).join(' · ');
 let r,a,started=false;
 function draw(){
  advice.replaceChildren();
  const learned=e.learn(j,data,pick.value),best=learned.candidates[0];
  const test=e.trial({...j,material:[j.material,spoolNames].join(' ')},r,pick.value);
  line(advice,spoolNames+' · '+(learned.bed||l('Platta okänd','Unknown plate')),'small');
  const proven=best&&test!=='material';
  line(advice,proven?l('Bäst betyg i jämförbara prov','Highest rated in comparable samples')+' · '+title(e.surface(best.p))+' · '+fmt(best.avg)+'/5 · n='+best.n:
   l('Förslag till prov','Trial suggestion')+' · '+title(test),'b');
  if(proven)line(advice,best.p.model+' · '+best.p.job.slice(-5)+' · '+(best.n===1?l('Endast ett prov','Single sample'):l('Kontrollera spridningen','Check variation')));
  else line(advice,({
   fine:l('Granska små tecken uppåt utan strykning. Jämför topp och konturer före en ändring.','Inspect small lettering face up without ironing. Compare the top and outlines first.'),
   texture:l('Prova en plan framsida mot plattan. Kontrollera spegling och små färgfält på lager 1.','Try a flat plate-facing front. Check mirroring and small color areas on layer 1.'),
   iron:l('Jämför en halvstruken plan provyta med samma rulle. Bedöm känslan separat.','Compare a half-ironed flat coupon on this spool. Rate touch separately.'),
   material:l('Kontrollera matning, flöde och fäste på just den här rullen först.','Verify feed, flow and adhesion on this spool first.')
  })[test]);
  const privateNote146 = '';
  if(privateNote146&&pick.value==='touch')line(advice,privateNote146,'small');
  const motion=a?.motion?.['Top surface'],s=a?.settings;
  if(s){
   const cap=Number(s.top_surface_speed),acc=Number(s.top_surface_acceleration),width=Number(s.top_surface_line_width);
   line(advice,l('Topp · farttak, acceleration, linjebredd','Top · speed limit, acceleration, line width')+' · '+[s.top_surface_speed,s.top_surface_acceleration,s.top_surface_line_width].map((v,i)=>v?v+[' mm/s',' mm/s²',' mm'][i]:'—').join(' · '));
   if(motion?.v?.[1]>0&&cap>motion.v[1]*1.3)line(advice,l('Banornas 95:e percentil ligger under farttaket. Kontrollera flöde och kylning först.','Path speed p95 falls below the limit. Check flow and cooling first.'));
   if(cap>20||acc>800)line(advice,l('För fin topp, jämför profilens tak på 20 mm/s och 800 mm/s². Ändra ett värde i taget och behåll lägre gränser.','For a fine top compare the profile caps of 20 mm/s and 800 mm/s². Change one value at a time and retain lower limits.'));
   if(width>0&&r?.marks?.thin)line(advice,l('Mät minsta strecket mot ','Compare minimum stroke width with ')+fmt(width)+l(' mm. Granska om konturen är sammanhängande i lagervyn.',' mm. Check contour continuity in layer view.'));
   line(advice,a.motion?.Ironing?l('Strykning hittad i banorna.','Ironing found in the paths.'):l('Ingen strykning identifierad i analysen.','No ironing identified in the audit.'),'small');
  }
  if(r?.marks?.thin)line(advice,l('Tunna banor eller spaltfyllning från lager ','Thin paths or gap fill from layer ')+r.marks.thin).className='warn43';
  const {approved,failures,rows,peers}=learned;
  line(advice,l('Jämförbara godkända prov','Comparable approvals')+' · '+approved.length+' / '+rows.length+' · '+l('Tidigare avvikelser','Prior issues')+' '+failures.length);
  if(failures.length)line(advice,l('Kontrollera innan omtryck','Check before repeating')+' · '+failures.map(x=>x.old.model).slice(0,3).join(', ')).className='warn43';
  line(advice,l('Samma banor eller källfiler. Betyg kräver matchande platta, rullar, verktyg och omdöme. Kontrollera munstyckena.','Same paths or source files. Scores require matching plate, rolls, tools and review. Verify nozzles.'),'small');
  const measured=rows.filter(x=>x.exact&&x.match&&x.h.end>x.h.start&&!x.h.partial&&!x.h.manual&&x.h.outcome==='Klar');
  if(measured.length){
   const avg=k=>{
    const v=measured.map(x=>k(x.h)).filter(n=>Number.isFinite(n)&&n>=0);
    return v.length?fmt(v.reduce((a,b)=>a+b,0)/v.length)+' (n='+v.length+')':'—';
   };
   line(advice,l('Samma banor · medelvärden för registrerade körningar','Same paths · recorded averages')+' · min '+avg(h=>(h.end-h.start)/60000)+' · g '+avg(h=>h.used)+' · Wh '+avg(h=>h.energy?.last&&!h.energy.partial&&Number.isFinite(h.energy.kWh)?h.energy.kWh*1000:null),'small');
  }
  if(rows.length){
   const log=document.createElement('details');advice.append(log);
   line(log,l('Underlag per körning','Evidence by run'),'summary');
   for(const x of rows)line(log,[x.old.model,dt(x.h.start),x.exact?l('Samma banor','Same paths'):l('Samma källa','Same source'),
    x.adverse?l('Avvikelse','Issue'):x.approved?l('Godkänd','Approved'):l('Ej jämförbar eller ej bedömd','Unmatched or unrated'),
    x.score?x.score+'/5':'—',x.h.used!=null?fmt(x.h.used)+' g':'—',x.h.energy?.last&&!x.h.energy.partial&&Number.isFinite(x.h.energy.kWh)?fmt(x.h.energy.kWh*1000)+' Wh':'—',data.printResults?.[x.h.id]?.missed===true?l('Rapporterad kameramiss','Reported camera miss'):''].filter(Boolean).join(' · '),'small');
  }
  if(peers.length){
   const list=document.createElement('details');advice.append(list);
   line(list,l('Jämför skivningar','Compare slices')+' · '+peers.length,'summary');
   line(list,l('Skillnad mot valt jobb för hela plattan. Även andra inställningar kan skilja.','Whole plate difference vs selected job. Other settings may differ.'),'small');
   for(const p of peers){
    const d=e.delta(j,p);
    const b=line(list,p.model+' · '+title(e.surface(p))+' · '+signed(d.seconds,' s')+' · '+signed(d.grams,' g')+' · '+signed(d.cost,' kr'),'button');
    b.type='button';b.onclick=()=>review44(p.job);
   }
  }else line(advice,l('Skiva ett andra alternativ från samma källfiler för att jämföra tid, gram och kostnad.','Slice a second option from the same source files to compare time, mass and cost.'),'small');
  line(advice,l('Endast råd. Välj och kontrollera själv innan du skivar om.','Advisory only. Review and choose before slicing again.'),'small');
 }
 function contact(parts){
  map.replaceChildren();
  const x=e.risk(j,r,parts),span=x.span;
  line(map,l('Kontrollera fotytor','Check footprints')+' · '+x.flagged.length+' / '+x.rows.length,'b');
  if(x.partial)line(map,l('Ofullständig analys. Granska hela första lagret.','Incomplete analysis. Review the entire first layer.')).className='warn43';
  if(x.pins||x.mixed)line(map,l('En liten del kan lossna och störa resten. Prova stift separat eller med lokala fästöron och kontrollera rundheten.','A small part could detach and affect others. Try pins separately or with local tabs and check roundness.')).className='warn43';
  if(span?.best)line(map,l('Längsta banavsnitt utan nära underlag','Longest path without nearby support')+' · '+fmt(span.best.mm)+' mm · '+l('lager ','layer ')+span.best.layer+l('. Jämför orientering och lokalt stöd.','. Compare orientation and local support.'));
  if(span?.blocked||span?.pinched)line(map,l('Begränsad åtkomst. Granska hur stödet kan lossas på lager ','Restricted access. Check support removal at layer ')+(span.blocked||span.pinched).layer);
  line(map,l('Ungefärlig koppling till objekt via omgivande rektangel. Fotytor kan höra ihop. Höjden gäller hela jobbet.','Approximate object association by bounding box. Footprints can be connected. Height covers the entire job.'),'small');
  const list=document.createElement('details');map.append(list);
  line(list,l('Fotytor i riskordning','Footprints by risk')+(x.height?' · Z ≈ '+fmt(x.height)+' mm':''),'summary');
  for(const [i,t] of x.rows.entries()){
   const p=t.p;
   line(list,(i+1)+'. '+(t.owner||l('Område','Region'))+' · X '+fmt(p.x)+' Y '+fmt(p.y)+' · '+fmt(p.area)+' mm² · '+fmt(p.width)+' × '+fmt(p.depth)+' mm','b');
   line(list,[t.thin?l('Mycket smal','Very narrow'):t.small?l('Liten fot','Small base'):'',t.slim?l('Kontrollera lokal höjd','Check local height'):'',
    p.brim?l('Fästkant nära. Kontrollera grepp och borttagning.','Brim nearby. Check contact and removal.'):t.level?l('Prova lokal fästkant. Håll spalter fria.','Try a local brim. Keep slots clear.'):l('Kontrollera första lagret.','Check first layer.')].filter(Boolean).join(' · '),'small');
  }
 }
 pick.onchange=draw;
 panel.ontoggle=async()=>{
  if(!panel.open||started)return;
  started=true;draw();
  status.textContent=l('Läser skivade banor…','Reading sliced paths…');
  try{
   r=await report();
   if(!panel.isConnected)return;
   const parts=await api('objects72',{job:j.job}).catch(()=>[]);
   if(!panel.isConnected)return;
   contact(Array.isArray(parts)?parts:[]);
   const audit=await api('tech120',{job:j.job}).catch(()=>null);
   if(audit?.sha===e.hash(j))a=audit;
   panel.querySelector('#study148')?.remove();
   study148(panel,j,r,a);
   draw();
   status.textContent=a?'':l('Teknikvärden saknas. Öppna igen för nytt försök.','Technical values unavailable. Reopen to retry.');
   if(!a)started=false;
  }catch{
   status.textContent=l('Bananalys saknas. Kontrollera lagren manuellt och öppna igen.','No path analysis. Review layers manually and reopen.');
   started=false;
  }
 };
}

function preflight155(box,j,report){
 const l=label134,section=document.createElement('details');
 section.className='support135';section.id='preflight155';
 box.querySelector('.summary131').after(section);
 section.insertAdjacentHTML('afterend',ledger156([j]));
 const title=document.createElement('summary'),out=document.createElement('div');
 out.setAttribute('role','status');section.append(title,out);
 const prior=previous134(j,data).some(x=>x.rank===0&&(x.h.outcome!=='Klar'||(x.r&&x.r.grade!=='Godkänd')));
 const advice={
  placement:l('Verifiera rullarnas plats och diameter.','Verify tool assignment and diameter.'),
  stock:l('Verifiera mängden filament inklusive reserv.','Check stock including reserve.'),
  adhesion:l('Kontrollera fästet på första lagret.','Inspect first-layer adhesion.'),
  previous:l('Samma banor har en tidigare avvikelse. Läs omdömet.','A previous run of these paths needs review. Read the notes.'),
  pause:l('Planerad paus före lager ','Planned pause before layer ')+Number(j.pauseLayer),
  unknown:l('Öppna för att granska de skivade banorna.','Open to inspect sliced paths.'),
  partial:l('Ofullständig analys. Kontrollera lagren manuellt.','Partial analysis. Inspect the layers manually.'),
  pin:l('Smal kontaktyta under 2 mm. Kontrollera stift och fästkant.','Footprint under 2 mm wide. Check pins and brim.'),
  span:l('Minst ett drag på 10 mm eller mer saknar nära underlag. Granska stöd.','At least one move spans 10 mm or more without a nearby base. Check supports.'),
  checks:l('Öppna riskanalysen för fler kontrollpunkter.','Open risk analysis for further checks.')
 };
 function draw(result){
  const flags=globalThis.C5Display.quality155(j,result,prior);
  const count=flags.filter(x=>x!=='unknown').length;
  title.textContent=l('Kvalitetskontroll','Quality review')+' · '+(count?l('Granska ','Review ')+count:result?l('Inga nya signaler','No new flags'):l('Banor ej granskade','Paths not reviewed'));
  out.replaceChildren();
  for(const key of flags){
   const line=document.createElement('p');line.textContent=advice[key];out.append(line)
  }
  const note=document.createElement('small');
  note.textContent=l('Rådgivande. Kontrollera alltid platta, huvuden och fri matning på plats.','Advisory only. Always check the plate, tools and free feed in person.');
  out.append(note)
 }
 draw();
 let pending=false,done=false;
 async function inspect(){
  if(done||pending||!box.isConnected)return;
  pending=true;
  try{
   const result=await report();
   if(box.isConnected){draw(result);done=true}
  }catch{
   title.textContent=l('Analys saknas · öppna igen','Analysis unavailable · reopen to retry')
  }finally{pending=false}
 }
 section.ontoggle=()=>{if(section.open)inspect()};
 // Reuse the read-only slice report. Avoid starting heavy work on a busy printer.
 if(['Förberedd','Överförd'].includes(j.stage)&&!data.active&&!overviewUnavailable&&
    !document.body.classList.contains('stale')&&['ready','idle'].includes(state?.status))queueMicrotask(inspect)
}
function review44(id){
 const j=data.jobs.find(t=>t.job===id);
 if(!j)return toast('Jobbet saknas.');
 const ready=['Förberedd','Överförd'].includes(j.stage),spool=data.rolls.find(r=>r.id===j.spool);
 const canStart=C5.control&&ready&&j.enough&&j.placement&&(j.tools||mounted(1)?.id===j.spool)&&!data.active;
 const again=['Klar','Avbruten','Avslutad – kontrollera resultatet'].includes(j.stage);
 const legend=j.tools?.map(t=>'<div class="actions"><b>M'+t.slotId+'</b>'+dot43({color:t.fileColor})+' → '+dot43({color:t.slotColor})+esc(t.name)+' · '+fmt(t.grams)+' g</div>').join('');
 chooser(j.model,'<div id="review44"><small>'+esc(j.stage)+(j.tools?' · PETG · '+j.tools.map(t=>'M'+t.slotId).join(', '):' · M1 · '+esc(spool?.name||j.material))+'</small>'+(j.tower52?'<p>Temperaturtorn · 240 → 238 → 235 °C · lager 1 / 36 / 66</p>':'')+(j.width?'<p>Rensningstorn · '+j.width+' mm · ≈ '+fmt(j.tower)+' g</p>':'')+(legend?'<p>Fil → skrivare · kontrollera färgordningen</p>'+(j.recipe?'<p>'+esc(j.recipe.mode)+' · '+j.recipe.process.bed+' °C · '+(j.probe==='speed'?125:j.recipe.process.top)+' mm/s</p>'+j.recipe.rolls.map((r,i)=>'<small>M'+(j.tools[i]?.slotId??i+1)+' · '+r.first+' → '+r.temp+' °C · '+r.flow+' × · '+r.speed+' mm³/s · '+r.fan+' %</small><br>').join(''):'')+(j.slowTop?'<p>Ovansida · max 40 mm/s</p>':'')+''+legend:'')+'<p>'+esc(qualityLabel(j))+' · '+esc(j.time)+' · '+fmt(j.grams)+' g · '+(j.support?'Med stöd':'Utan stöd')+'</p>'+
 (j.pauseLayer?'<p><b>Planerad paus före lager '+Number(j.pauseLayer)+' · '+fmt(j.pauseZ)+' mm</b><br>Invänta bekräftad paus och stillastående skrivhuvud. Återuppta manuellt.</p>':'')+details59(j)+summary76(j)+summary81(j)+'<p>Startmarginal · '+(j.tools||[j]).map(t=>'M'+(t.slotId||1)+' +'+fmt(reserve61(t.grams))+' g').join(' · ')+'<br>Marginalen dras inte från saldot.</p>'+objects57(j)+guidance71(j,spool)+'<details id="risk77"><summary>Risker, objektkarta och simulering</summary><div></div></details><details id="map72"><summary>Objekt på plattan</summary><div></div></details><p>'+esc(forecast44(j))+'</p><details id="price48"><summary>Jämför starttider</summary><div id="timing48"></div></details><div class="segments"><button data-mode="plate" aria-pressed="true">Skivad modell</button><button data-mode="path" aria-pressed="false">Lagervy</button></div>'+
 '<img id="plate44" alt="Skivarens förhandsvisning" src="/creator5/preview/'+j.job+'"><div id="layer44" hidden><div class="actions"><button id="play85">Spela från valt lager</button><button id="first85">Från början</button></div><canvas width="720" height="720"></canvas><label id="count44"></label><input aria-label="Välj lager" type="range" min="1" max="'+j.layers+'" value="1"><p id="frame85"></p><small>Lager för lager · uppspelning i fri takt. Visar materialbanor, simulerar inte kollisioner, värme eller vidhäftning.</small><small>' + (j.tools?'Ovanifrån · filens färger · endast extrudering':'Ovanifrån · turkos modell · orange stöd · endast extrudering') + '</small></div>'+
 (ready&&!canStart?'<p class="warn43">Kontrollera rullplacering, diameter, saldo och pågående jobb.</p>':'')+
 '<button id="reviewTech120">Jämför G-kod</button><div id="launch44">'+(canStart?'<button class="prime" id="check44">Kontrollera inför start</button>':again?'<button id="copy44">Förbered ny kopia i kön</button>':'')+'</div></div>');
 const box=el('review44'),feedback=choose43.querySelector('[role=status]'),area=el('layer44'),slider=area.querySelector('input'),canvas=area.querySelector('canvas'),ctx=canvas.getContext('2d');
 review131(box,j);review134(box,j);guide146(box,j,report85);preflight155(box,j,report85);el('reviewTech120').onclick=()=>tech120(id)
 let sim85,reading85,playing85=false,next85;
 const play=box.querySelector('#play85'),frame=box.querySelector('#frame85');
 function stop85(){playing85=false;clearTimeout(next85);play.textContent='Spela från valt lager'}
 function show85(number){
  const r=sim85?.frames[number-1];if(!r)return;
  const [z,g,w,mask,c]=r;
  frame.textContent='Z '+(z??'–')+' mm · '+fmt(g)+' g varav '+fmt(w)+' g spill · '+c+' byten · '+[0,1,2,3].filter(i=>mask&(1<<i)).map(i=>'M'+(j.tools?.find(t=>t.toolId===i)?.slotId??i+1)).join(', ')
 }
 function report85(){
  if(!reading85)reading85=api('review77',{job:j.job}).then(r=>{sim85=r.sim85;return r}).catch(err=>{reading85=null;throw err});
  return reading85
 }
 play.onclick=async()=>{
  if(playing85)return stop85();
  playing85=true;play.textContent='Pausa';
  try{await report85();if(!playing85||!box.isConnected||area.hidden)return;
   if(sim85?.frames.length!==j.layers)throw Error('Kontrollera antalet lager. Uppspelning saknas.');
   if(+slider.value===j.layers)slider.value=1;
   drawLayer()
  }catch(err){stop85();frame.textContent=err.message}
 };
 box.querySelector('#first85').onclick=()=>{stop85();slider.value=1;play.click()};
 el('risk77').ontoggle=async e=>{
 const d=e.currentTarget,b=d.querySelector('div');if(!d.open)return;
 b.textContent='Analyserar skivade banor…';
 try{
 const r=await report85();
 const previous=(data.quality87||[]).filter(q=>q.hash&&q.hash===(j.pathHash||j.sha256));
 b.innerHTML=show135(r)+detail97(r.foot97)+audit93(r.audit93)+(previous.length?'<b>Identiska banor</b>'+summary87(previous):'')+spill83(r.sim85)+'<p>8.5 · '+r.sim85.frames.length+' lager · '+r.sim85.changes+' byten mellan extruderande verktyg</p><button data-play85>Spela upp hela jobbet</button>'+r.checks.map(s=>'<p class="warn43">'+esc(s)+'</p>').join('')+r.notes.map(s=>'<p>'+esc(s)+'</p>').join('')+'<small>Uppskattning från skivarens markeringar och modellnamn. Kontrollera själv spel, stöd och vidhäftning.</small>';
 b.querySelector('[data-play85]').onclick=()=>{box.querySelector('[data-mode="path"]').click();box.querySelector('#first85').click();area.scrollIntoView({block:'center'})};
 for(const n of new Set([1,...layers135(r),...Object.values(r.marks),...Object.values(r.sim85.marks)])){
 const btn=document.createElement('button');btn.textContent='Visa lager '+n+Object.keys(sim85.marks).filter(k=>sim85.marks[k]===n).map(k=>' · '+k).join('');
 btn.onclick=()=>{slider.value=n;box.querySelector('[data-mode="path"]').click();slider.oninput();area.scrollIntoView({block:'center'})};b.append(btn)
 }
 }catch(err){b.textContent=err.message}
 };
 el('map72').ontoggle=async e=>{
  const host=e.target.querySelector('div');
  if(!e.target.open||host.childNodes.length)return;
  host.textContent='Hämtar objekt…';
  try{plate72(host,await api('objects72',{job:id}))}catch(err){host.textContent=err.message}
 };
 el('price48').ontoggle=e=>{if(e.target.open)timing48(el('timing48'),seconds48(j.time))};
 let seq=0,timer;
 function drawLayer(){
  const number=Number(slider.value),tick=++seq;
  clearTimeout(timer);clearTimeout(next85);
  if(!playing85)el('count44').textContent='Lager '+number+' av '+j.layers+' · läser…';
  timer=setTimeout(async()=>{
   if(!box.isConnected||!choose43.open||area.hidden)return;
   try{
    const paths=await api('layer',{job:id,number});
    if(tick!==seq||!box.isConnected||!choose43.open||area.hidden)return;
    ctx.clearRect(0,0,720,720);
    const min=[256,256],max=[0,0];
    for(const a of paths)for(const d of [0,1]){min[d]=Math.min(min[d],a[1+d],a[3+d]);max[d]=Math.max(max[d],a[1+d],a[3+d])}
    if(playing85){min.fill(0);max.fill(256)}
    const k=630/Math.max(3,max[0]-min[0],max[1]-min[1]);
    ctx.save();ctx.translate(360,360);ctx.scale(k,-k);ctx.translate(-(min[0]+max[0])/2,-(min[1]+max[1])/2);
    ctx.lineWidth=Math.max(.22,1/k);
    for(const [type,x,y,X,Y,cx,cy,cw] of paths){
     ctx.beginPath();ctx.moveTo(x,y);ctx.strokeStyle=j.tools?.find(t=>t.toolId===type)?.fileColor||(type?'#ffbb58':'#62e3c3');
     if(cx!=null)ctx.arc(cx,cy,Math.hypot(x-cx,y-cy),Math.atan2(y-cy,x-cx),Math.atan2(Y-cy,X-cx),cw);
     else ctx.lineTo(X,Y);
     ctx.stroke();
    }
    ctx.restore();el('count44').textContent='Lager '+number+' av '+j.layers+(paths.length?'':' · inga linjer');
    show85(number);
    if(playing85){
     if(number>=j.layers)stop85();
     else next85=setTimeout(()=>{if(!box.isConnected||area.hidden||!choose43.open||document.hidden||!playing85)return stop85();slider.value=number+1;drawLayer()},180)
    }
   }catch(err){if(box.isConnected&&tick===seq){stop85();el('count44').textContent=err.message}}
  },100);
 }
 slider.oninput=()=>{stop85();drawLayer()};
 box.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{
  stop85();const path=b.dataset.mode==='path';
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
   if(!result.report||!result.digest)throw Error('Ladda om panelen för att granska lärdomarna.');
   const report=detail97(result.report.foot97)+audit93(result.report.audit93)+'<b>Erfarenheter och kontroller</b>'+result.report.checks.map(x=>'<p class="warn43">'+esc(x)+'</p>').join('')+result.report.notes.map(x=>'<p>'+esc(x)+'</p>').join('');
   holder.innerHTML='<form>'+levelForm122(result)+lessons134(j)+report+'<label><input type="checkbox" required name="reviewed"> Jag har granskat punkterna för det här jobbet</label><b>Bekräfta vid skrivaren</b><p>Kontrollen gäller i 90 sekunder.</p>'+
    ['Byggplattan sitter plant och är tom',j.tools?'Jag har kontrollerat färger och PETG i valda munstycken':'Rätt PETG-rulle är laddad i M1','Jag är vid skrivaren och övervakar starten'].map((l,i)=>'<label><input type="checkbox" required name="c'+i+'">'+l+'</label>').join('')+
    '<label>Skriv START för att bekräfta<input name="confirm" required pattern="START" autocomplete="off"></label><button class="prime">Överför och starta utskrift</button></form>';
   const f=holder.querySelector('form'),levelChoice=bindLevel122(f,result);f.scrollIntoView({block:'nearest'});
   f.onsubmit=async ev=>{
    ev.preventDefault();if(f.dataset.sent)return;
    f.dataset.sent='1';f.querySelector('button').disabled=true;
    feedback.textContent='Kontrollerar och skickar…';
    try{
     const sent=await api('launch',{action:'start',job:id,nonce:result.nonce,...levelChoice(),reviewed:f.elements.reviewed.checked?result.digest:null,clear:f.elements.c0.checked,material:f.elements.c1.checked,attended:f.elements.c2.checked,confirm:f.elements.confirm.value});
     if(box.isConnected&&choose43.open){choose43.close();setTab('home');scroller().scrollTo(0,0)}
     toast(sent.leveling===false?'Start utan ny nivellering begärd. Följ första lagret.':'Start med nivellering begärd. Följ första lagret.');await refresh();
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
 x.innerHTML='<section id="stock42"><h2>Filamentlager</h2><div class="splitCost"><div><small>I lager · '+count+(count===1?' rulle':' rullar')+'</small>'+fmt(grams)+' g</div><div><small>'+(unknown?'Känt värde':'Lagervärde')+'</small>'+money(value)+'</div></div>'+
 (unknown?'<p>'+unknown+(unknown===1?' rulle':' rullar')+' saknar pris.</p>':'')+
 '<div class="actions"><button id="label42" class="prime">Skanna etikett</button><button id="order42">Importera order</button><button id="newroll">+ Lägg till rulle</button></div><p>Ta en bild eller välj ett foto. Bilden läses lokalt på servern och sparas inte. Kontrollera alltid förslagen.</p><details><summary>Kalibrering och profiler</summary><div class="actions"><button id="cal52">Kalibreringsassistent</button><button id="journal45">Profiler och kalibrering</button></div></details></section>'+
 panel43()+stock54()+'<section id="pending42"><h2>Beställt · '+pending.length+(pending.length===1?' produkt':' produkter')+'</h2>'+
 (pending.map((r,i)=>item(r.name,r.type+' · '+money(r.price)+(r.price!==r.original?' · före fördelning '+money(r.original):''),'','<div class="actions"><button data-receive="'+i+'">Ta emot</button><button data-discard="'+i+'">Ta bort</button></div>')).join('')||'<small>Inga väntande leveranser.</small>')+'</section><section id="rollform" hidden></section>'+
 '<section id="rollList131"><h2>I lager</h2><p>Avbrutna jobb beräknas per munstycke till och med senast registrerade lager när utskriftsfilen kan verifieras. Registrera separat spill vid manuell rensning. Vid start krävs 5 % extra per rulle, minst 2 g.</p>'+list.map((s,i)=>item(s.name,s.type+' · '+fmt(s.remaining)+' av '+fmt(s.grams)+' g · '+kr(s.price)+(s.price==null?'':' · '+money(s.price*1000/s.grams)+'/kg'),'<i class="swatch" style="background:'+s.color+'"></i>','<progress max="'+s.grams+'" value="'+s.remaining+'"></progress><small>'+esc([s.diameter?s.diameter+' mm':'',s.nozzle?'Munstycke '+s.nozzle:'',s.bed?'Bädd '+s.bed:'',s.type!=='PETG'?'Endast lager · ingen utskriftsprofil':''].filter(Boolean).join(' · '))+'</small>'+rollActions(s)+'<button data-care54="'+s.id+'">Rullkort</button><button data-edit="'+i+'">Redigera</button>')).join('')+'</section>';
 x.insertAdjacentHTML('beforeend',trail43());sensors43();rolls131(list);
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
 if(!C5.pushEnabled){el('join').disabled=true;el('pushstatus').textContent='Konfigurera en separat kontaktadress för Web Push i installationen.';return}
 if(!el('pushstatus'))return;
 if(!reg||!window.PushManager||!window.Notification){el('pushstatus').textContent='Notiser kräver en webbläsare med Web Push eller hemskärmsappen på iPhone.';return}
 const sub=await reg.pushManager.getSubscription();if(el('pushstatus'))el('pushstatus').textContent=sub?'Den här enheten har en prenumeration.':'Notiser är av på den här enheten.'
}
async function toggle(on){
 if(on&&!C5.pushEnabled)throw Error('Konfigurera en separat kontaktadress för Web Push i installationen.');
 try{
 if(!reg||!window.Notification||!window.PushManager)throw Error('Öppna panelen från hemskärmen på din iPhone.');
 if(on&&await Notification.requestPermission()!=='granted')throw Error('Tillåt notiser i inställningarna.');
 let sub=await reg.pushManager.getSubscription();
 if(on){
 const k=data.publicKey.replace(/-/g,'+').replace(/_/g,'/');
 sub=sub||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:Uint8Array.from(atob(k+'='.repeat((4-k.length%4)%4)),c=>c.charCodeAt(0))});
 await api('subscribe',sub.toJSON());toast('Testnotis skickad.')
 }else if(sub){await api('unsubscribe',{endpoint:sub.endpoint});await sub.unsubscribe();toast('Notiser avstängda.')}
 await pushStatus()
 }catch(e){toast(e.message)}
}
if('serviceWorker' in navigator)navigator.serviceWorker.register('/creator5/sw.js').then(()=>navigator.serviceWorker.ready).then(r=>{reg=r;pushStatus()}).catch(()=>toast('Kunde inte registrera notiser.'));
let overviewEpoch=0,overviewAway=false;
function invalidateOverview(){
 overviewEpoch++;overviewUnavailable=true;overview130()
}
async function refresh(){
 if(document.hidden||overviewAway)return;
 const epoch=overviewEpoch;
 try{
  const next=await api('overview');
  if(epoch!==overviewEpoch||document.hidden)return;
  const first=!data;data=next;C5.protect(data);overviewUnavailable=false;sample();deep43();if(first||['home','history'].includes(tab)||tab==='events'&&!el('eventsBusy'))show()}
 catch{if(epoch!==overviewEpoch||document.hidden)return;overviewUnavailable=true;overview130();if(el('electric'))el('electric').innerHTML='<h2>El och kostnad</h2><p>Mätvärden saknas. Försöker igen.</p>';toast('Övervakningsdata kunde inte hämtas.')}
}
el('tabs').onclick=e=>{const b=e.target.closest('button[data-tab]');if(b){
  if(tab===b.dataset.tab)return;
  if((el('costEdit')||el('rollform')&&!el('rollform').hidden||el('model')?.files?.length)&&!confirm(label134('Lämna det öppna formuläret utan att spara?','Leave this form without saving?')))return;
  setTab(b.dataset.tab);scroller().scrollTo(0,0)
 }};
el('notices').onclick=()=>{setTab(el('notices').dataset.dest||'events');scroller().scrollTo(0,0)};
window.addEventListener('hashchange',()=>{if(choose43.open)choose43.close();if(!C5.control)el('controls').hidden=true;
C5.redraw=refresh;
setTab(location.hash.slice(1));deep43()});
function calendar48(start,finish){
 const stamp=t=>new Date(t).toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';
 return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Creator5//Print planner//SV','BEGIN:VEVENT','UID:print-'+start+'@example.invalid','DTSTAMP:'+stamp(Date.now()),'DTSTART:'+stamp(start),'DTEND:'+stamp(finish),'SUMMARY:Planerad 3D-utskrift','DESCRIPTION:Kontrollera platta och rulle. Starta under tillsyn.','BEGIN:VALARM','TRIGGER:-PT5M','ACTION:DISPLAY','DESCRIPTION:Kontrollera skrivaren före start','END:VALARM','END:VEVENT','END:VCALENDAR',''].join('\r\n')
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
 <small>Jämför uppskattade kostnader. Inget startas eller bokas.</small></div>`;
 const out=box.querySelector('#result48'),run=box.querySelector('#calc48'),input=box.querySelector('#duration48'),limit=box.querySelector('#until48');
 const date=t=>new Date(t).toLocaleString(C5.locale,{timeZone:globalThis.C5?.zone||'Europe/Stockholm',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});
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
    try{await save48(new File([calendar48(b.start,b.finish)],'Creator5.ics',{type:'text/calendar'}))}
    catch(e){if(e.name!=='AbortError')labError(e)}
   };
  }catch(e){if(tick===rev)out.textContent=e.message}finally{if(tick===rev)run.disabled=false}
 };
 run.click()
}
function plan48(){
 chooser('Planera utskrift','<div class="lab47"><label>Utskriftsjobb<select id="job48"><option value="">Egen tid</option>'+data.jobs.filter(ready59).map(j=>'<option value="'+data.jobs.indexOf(j)+'">'+esc(j.model)+' · '+esc(j.time)+'</option>').join('')+'</select></label><div id="box48"></div></div>');
 const pick=el('job48');
 pick.onchange=()=>timing48(el('box48'),pick.value===''?3600:seconds48(data.jobs[+pick.value].time),pick.value==='');
 pick.onchange()
}
function plan49(source=null){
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
 ${surface60(4)}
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
 const box=el('multi49'),out=el('result49'),run=el('preview49'),cards=[...box.querySelectorAll('article[data-tool]')];
 let rev=0,order=[],last52;
 const revision60=data.center59.rev;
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
   el('process51').innerHTML=m?'<details><summary>Testprofil · finjustera</summary><p>Första lagret 0,20 mm · rensningstorn på · strykning enligt ytfinish · manuell PA av.</p>'+fields(saved?.process||presets[m])+'</details>':'';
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
  if(read60(4).surface&&!pick53.value&&!mode.value){mode.value='standard';setup()}
  hint60(4);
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
  if(e.target===el('file4')||e.target===el('source4')){source=null;order=[];el('from55')?.remove()}
  if(e.target===mode&&!mode.value)el('surface4').value='';
  if(e.target===mode)setup();
  if(e.target.matches('.sp49,#count49'))select53(true);
  if(e.target===pick53)select53(false);
  if(e.target.matches('.role49,#source4,#count49'))order=[];
  sync()
 };
 box.oninput=e=>{if(e.target.matches('[data-k],#name4')){sync();if(e.target.closest('.roll51'))e.target.closest('details').querySelector('summary').textContent='Redigerad profil'}};
 if(source){
  el('source4').value='project';
  el('count49').value=String(source.tools);
  el('name4').value=source.name.slice(0,-4);
  const original=source.colors.map(c=>c.toLowerCase());
  const mapping=original.map((_,i)=>original.indexOf(mounted(i+1)?.color?.toLowerCase()));
  const matched=original.length===source.tools&&mapping.every(i=>i>=0)&&new Set(mapping).size===source.tools;
  if(matched)order=mapping;
  el('project4').insertAdjacentHTML('beforeend','<p id="from55">'+esc(source.name)+' · '+(matched?'Färgerna matchar monterade rullar.':'Kontrollera färgordningen före utskrift.')+'</p>');
 }
 setup();select53(true);sync();
 run.onclick=async()=>{
  const tick=++rev;run.disabled=true;
  out.textContent='Bygger geometrin och kontrollerar verktygsbyten…';
  try{
   const files=[],rolls=[],project=el('source4').value==='project';
   if(project){
    const src=el('file4').files[0]||source?.file;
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
   if(read60(4).surface)request52.finish59={...read60(4),rev:revision60};
   let x=await api('multi',request52,blob);
   const fallback=out.isConnected&&tick===rev&&request52.compact&&(!x.grams||!x.key)&&parts.every(p=>p.type==='PETG');
   if(fallback){
    out.textContent='Provar profilens vanliga tornbredd…';
    x=await api('multi',{...request52,compact:false},blob);
   }
   if(!out.isConnected||tick!==rev)return;
   const costs=rolls.map((r,i)=>!x.grams||r?.price==null?null:r.price*x.grams[i]/r.grams);
   out.innerHTML=`<article><img src="data:image/png;base64,${x.png}" alt="Delar i valda färger"><b>${x.size.map(fmt).join(' × ')} mm</b>
   ${parts.map((p,i)=>'<p><i class="swatch" style="background:'+p.color+'"></i> M'+(i+1)+' · '+esc(rolls[i]?.name||'Virtuell '+p.type)+(p.ext==='support'?' · stöd':'')+(x.grams?' · '+fmt(x.grams[i])+' g':'')+(costs[i]!=null?' · '+money(costs[i]):'')+(rolls[i]&&x.grams?.[i]>rolls[i].remaining-reserve61(x.grams[i])+1e-8?' · för lite kvar':'')+(rolls[i]&&mounted(i+1)?.id!==p.id?' · ej monterad här':'')+'</p>').join('')}
   ${x.key?objects57(x):''}${x.grams?'<b>'+esc(x.time)+' · '+x.changes+' verktygsbyten</b><p>'+fmt(x.grams.reduce((a,b)=>a+b))+' g totalt, varav cirka '+fmt(x.tower)+' g i rensningstornet. '+(costs.every(c=>c!=null)?'Material '+money(costs.reduce((a,b)=>a+b)):'Fullständigt rullpris saknas.')+'</p><details><summary>Jämför elpriser</summary><div id="timing49"></div></details>':'<p class="warn43">'+(x.unverified?'Alla verktyg kunde inte verifieras. Kontrollera om stöd behövs, att delarna inte överlappar och att rensningstornet ryms.':'Ingen verifierad skivningsprofil för kombinationen.')+'</p>'}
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
    const sig=JSON.stringify([project,parts,order,pick53.value||readRecipe(),el('mode49').value,el('top4').value,files.map(f=>[f.name,f.lastModified])]);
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
   const file=new File([Uint8Array.from(atob(x.project),v=>v.charCodeAt(0))],'Creator5-farger.3mf',{type:'model/3mf'});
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
 if(e.target.id==='library55')library55();
 if(e.target.id==='advisor104')open104();
 if(e.target.id==='products110')library110();
 if(e.target.id==='production109')production109();
 if(e.target.id==='benchOpen54')bench54();
 const card=e.target.closest('[data-care54]');
 if(card)careDialog54(data.rolls.find(r=>r.id===card.dataset.care54));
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
 <p>Avslutade jobb i historiken, grupperade efter slutdatum i Sverige. Turkos visar material och blått visar el. Staplarna visar kända belopp.</p>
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
 const v=data.vision,active=data.active,fresh=!!active&&!!v&&v.id===active.id&&v.version===56;
 const stale=fresh&&Date.now()-v.at>95000;
 const title=!active?'Väntar på utskrift':!fresh?'Väntar på första bilden':active.cameraState56&&active.cameraState56!=='printing'?'Analysen vilar':stale?'Ingen färsk bild':v.reason?v.reason:v.hidden?'Sikten är begränsad':v.learning?'Lär in plattans utseende':'Inga tydliga avvikelser i synliga områden';
 const line=fresh&&!stale?(v.reason?(v.streak>=3?'Ihållande förändring':v.streak+' av 3 bilder · inväntar fler'):(v.masked?'Skrivarhuvudet skymmer en del av bilden.':'') ):'';
 const first=fresh&&v.firstFrame;
 return '<section id="camera56"><small>SKRIVARKAMERA · BILDANALYS</small><h2>'+esc(title)+'</h2>'+
 (line?'<p>'+esc(line)+'</p>':'')+
 (fresh?'<div class="pair56">'+(first?'<div>'+pic('/creator5/frames/'+v.firstFrame)+'<small>Första lagret</small></div>':'')+
 '<div>'+pic('/creator5/frames/'+v.frame)+'<small>Lager '+v.layer+' · '+dt(v.at)+'</small></div></div>':'')+
 '<div class="actions"><button id="review47">Granska varningar · '+data.warnings.length+'</button>'+
 '<button id="first56" aria-pressed="'+!!data.firstPush56+'">Notis efter första lagret · '+(data.firstPush56?'På':'Av')+'</button></div>'+
 '<small>' + (fresh&&v.projected?'Extra kontroll längs modellernas bakre kant. ':'') + 'Lokal kontroll av trådmönster, förflyttningar och upprepade bilder. Följdhändelser kan sparas utan ny notis. Första lagret behöver granskas visuellt. Fel kan missas. Ingen automatisk paus.</small></section>';
}
function image78(frame,z){
 const mark=z&&[z.x,z.y,z.w,z.h].every(Number.isFinite)?'<span aria-hidden="true" style="position:absolute;pointer-events:none;border:2px solid #ffc44d;box-shadow:0 0 0 1px #172433;box-sizing:border-box;left:'+z.x/3.2+'%;top:'+z.y/2.4+'%;width:'+z.w/3.2+'%;height:'+z.h/2.4+'%"></span>':'';
 return '<div style="position:relative"><img style="height:auto;width:100%;margin:0" src="/creator5/frames/'+esc(frame)+'" alt="Kamerabild saknas" loading="lazy">'+mark+'</div>'
}
function hits86(parts,z){
 if(!z||![z.x,z.y,z.w,z.h].every(Number.isFinite))return [];
 const x=z.x+z.w/2,y=z.y+z.h/2,tol=4+Math.hypot(z.w,z.h)/2;
 return parts.flatMap(({poly},i)=>{
  let inside=false;
  for(let j=0;j<poly.length;j++){
   const [a,b]=poly[j],[c,d]=poly[(j+1)%poly.length],u=c-a,v=d-b;
   const t=Math.max(0,Math.min(1,((x-a)*u+(y-b)*v)/(u*u+v*v||1)));
   if(Math.hypot(x-a-u*t,y-b-v*t)<=tol)return [i];
   if((b>y)!==(d>y)&&x<a+u*(y-b)/v)inside=!inside
  }
  return inside?[i]:[]
 })
}
async function inspect86(btn){
 const x=data.warnings.find(w=>w.frame===btn.dataset.scene86),host=btn.nextElementSibling;
 if(host.childNodes.length){host.replaceChildren();return}
 btn.disabled=true;
 try{
  const {parts,hash,delta,head}=await api('scene86',{frame:x.frame});
  if(!host.isConnected)return;
  host.innerHTML='<small>8.6 · Uppskattning i utskriftsplanet för den fasta kameran. Höjd, stöd, flyttad kamera och skrivhuvud kan ge fel placering. Tryck på bilden för att undersöka en punkt.</small>'+
   '<div style="position:relative">'+image78(x.frame,x.zone||delta)+'<svg viewBox="0 0 320 240" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%;cursor:crosshair">'+parts.map(({poly},i)=>{
   const mid=k=>poly.reduce((s,p)=>s+p[k],0)/poly.length;
   return '<polygon points="'+poly.join(' ')+'" fill="#24cfaa" fill-opacity=".08" stroke="#61f7cc" stroke-width=".8"/><text x="'+mid(0)+'" y="'+mid(1)+'" fill="white" stroke="#13222d" stroke-width="2" paint-order="stroke" font-size="10">'+(i+1)+'</text>'
  }).join('')+'<circle r="3" fill="#ffc44d" visibility="hidden"/></svg></div><b></b><label>Berörd del<select><option value="">Okänd del</option>'+parts.map((p,i)=>'<option value="'+i+'">'+(i+1)+' · '+esc(p.name)+(p.estimated?' (lager 1)':'')+'</option>').join('')+'</select></label><label>Din kontroll<select>'+['Oklar','Skymd','Förskjuten','På plats','Trassel'].map(v=>'<option>'+v+'</option>').join('')+'</select></label><button>Spara objektbedömning</button><small role="status"></small>';
  const svg=host.querySelector('svg'),[part,status]=host.querySelectorAll('select'),note=host.querySelector('[role=status]'),image=host.querySelector('img');
  function mark(z){
   const ids=hits86(parts,z);
   svg.querySelectorAll('polygon').forEach((p,i)=>p.setAttribute('fill-opacity',ids.includes(i)?.48:.08));
   host.querySelector('b').textContent=!z?'Ingen sparad larmzon. Välj punkt.':!ids.length?'Ingen säker koppling. Kontrollera även lösa delar och torn.':(ids.length>1?'Flera möjliga områden · ':'Möjligt område · ')+ids.map(i=>i+1).join(', ');
  }
  mark(x.zone||delta);
  if(delta)host.querySelector('b').before('Gul ram · uppskattad färgförändring, även reflexer kan ge utslag. ');
  if(head)host.querySelector('b').before('Skrivhuvudet kan skymma delar av bilden. ');
  if(x.object86?.hash===hash){part.value=x.object86.part??'';status.value=x.object86.status}
  image.onerror=()=>{svg.style.display='none';host.querySelector('b').textContent='Bild saknas. Kontrollera arkivet.'};if(image.complete&&!image.naturalWidth)image.onerror();
  svg.onclick=e=>{
   const r=svg.getBoundingClientRect(),a=320*(e.clientX-r.left)/r.width,b=240*(e.clientY-r.top)/r.height,c=svg.querySelector('circle');
   c.setAttribute('cx',a);c.setAttribute('cy',b);c.setAttribute('visibility','visible');mark({x:a,y:b,w:0,h:0})
  };
  host.querySelector('button').onclick=async e=>{
   const save=e.currentTarget;save.disabled=true;
   try{
    if(part.value===''&&!['Skymd','Oklar'].includes(status.value))throw Error('Välj en del eller markera bilden som skymd eller oklar.');
    x.object86=await api('scene86',{frame:x.frame,hash,part:part.value===''?null:+part.value,status:status.value});
    note.textContent='Sparat · '+x.object86.status;await refresh()
   }catch(err){note.textContent=err.message}finally{save.disabled=false}
  }
 }catch(err){host.textContent=err.message}finally{btn.disabled=false}
}
function review47(){
 const errors=data.warnings.filter(x=>x.label==='Fel').length,normal=data.warnings.filter(x=>x.label==='Normal').length;
 const stats=data.score73||{tested:0,correct:0};
 chooser('Kameravarningar','<div class="lab47"><p>'+errors+' fel · '+normal+' normala · '+(data.warnings.length-normal-errors)+' ej bedömda</p><p>Historisk kontroll · '+stats.correct+' rätt av '+stats.tested+' bedömda varningar med jämförelseunderlag. Varje jobb jämförs med andra jobb. Minst fyra märkta jobb och båda utfallen krävs. Din märkning ändrar inte larmgränserna.</p><p>Jämför bilderna. Din bedömning sparas för uppföljning. Äldre bilder kan ha rensats.</p>'+data.warnings.map(x=>`<article><b>${esc(x.name)}</b><small>${dt(x.at)} · ${esc(x.reason)}${x.layer?' · lager '+x.layer:''}</small>
 ${x.before?'<small>Före förändringen</small>'+image78(x.before,x.zone)+'<small>Vid varningen</small>':''}
 ${image78(x.frame,x.zone)}<button data-jump94="${esc(x.frame)}">Visa i tidslinjen</button><button data-scene86="${esc(x.frame)}">8.6 · Visa objekt på bilden${x.object86?' · '+esc(x.object86.status):''}</button><div></div>${x.zone?'<small>Gul ram visar området att granska.</small>':''}${x.action==='log'?'<small>Följdhändelse · sparad utan ytterligare notis</small>':''}<small>${x.vote?x.vote.errors+' av 3 liknande jobb markerade som fel':'Otillräckligt jämförelseunderlag'}</small><p>${esc(x.label||'Ej bedömd')}</p><div class="actions"><button data-feedback="${x.frame}">Normal</button><button data-feedback="${x.frame}">Fel</button></div></article>`).join('')+(!data.warnings.length?'<p>Inga varningar ännu.</p>':'')+'</div>');
 choose43.querySelectorAll('[data-scene86]').forEach(b=>b.onclick=()=>inspect86(b));
 choose43.querySelectorAll('[data-jump94]').forEach(b=>b.onclick=()=>timeline94(...b.dataset.jump94.split('/').map(Number)));
 choose43.querySelectorAll('[data-feedback]').forEach(b=>b.onclick=async()=>{
  try{
   const frame=b.dataset.feedback,label=b.textContent;
   await labCall({op:'feedback',frame,label});
   b.closest('article').querySelector('p').textContent=label;
   const w=data.warnings.find(x=>x.frame===frame);if(w)w.label=label;await refresh();if(b.isConnected&&choose43.open)review47()
  }catch(e){labError(e)}
 })
}
el('extra').addEventListener('click',async e=>{
 try{
  if(e.target.id==='cal52')calibration52();
  if(e.target.id==='journal45')journal45(null,await labCall({op:'list'}));
  if(e.target.id==='stats46')stats46();
  if(e.target.id==='first56'){
   const b=e.target;b.disabled=true;
   try{
    data.firstPush56=(await labCall({op:'first56',enabled:!data.firstPush56})).enabled;
    if(el('camera56'))el('camera56').outerHTML=vision47()
   }catch(err){b.disabled=false;toast(err.message)}
  }
  if(e.target.id==='review47')review47()
 }catch(err){labError(err)}
});

const labels59={first:'Första lagret',top:'Ovansida',iron:'Strykning'};
const reading59=v=>v.length===2?v[0]+' mm/s · '+v[1]+' %':v[0]+' %';
const ready59=j=>['Förberedd','Överförd'].includes(j?.stage);
const by59=id=>data.jobs.find(j=>j.job===id);
const plate59=id=>data.center59.plates.find(p=>p.id===id);
const act59=async a=>{
 const c=await api('center59',{rev:data.center59.rev,...a});
 if(a.op!=='coupon')data.center59=c;
 await refresh();if(tab==='queue')show();return c
};
function details59(j){
 const q=j.coupon59,f=j.finish59;
 if(!q&&!f)return '';
 const name=esc(plate59((q||f).plate)?.name||'Texturerad PEI');
 if(q)return '<p>'+name+' · '+labels59[q.kind]+' · M'+(q.toolId+1)+'</p><small>240 → 235 °C · bädd 75 °C · basflöde 0,98 · ett lager vid första lagrets prov, då enbart 240 °C</small><p>'+q.rows.map((v,i)=>(i+1)+' · '+reading59(v)).join(' / ')+'</p>';
 const v=f.values;
 return '<p>'+name+'</p><small>'+[v.first&&'Första lagret '+v.first+' %',v.top&&'Ovansida '+v.top+' %',v.iron&&'Strykning '+reading59(v.iron)+' · 0,15 mm'].filter(Boolean).join(' · ')+'</small>'
}
async function service79(v){
 if(!v)try{v=await api('service79',{op:'read'})}catch(e){return toast(e.message)}
 const list=v.items,s=v.settings,heads=list.filter(x=>/^M[1-4]$/.test(x.key)),dry=list.filter(x=>x.key.startsWith('dry:')).sort((a,b)=>Number(b.active)-Number(a.active)||a.slot-b.slot);
 const render=x=>{
 const i=list.indexOf(x),m=x.life!=null,r=x.key==='rail',f=x.key.startsWith('dry:');
 const desc=m?'≈ '+fmt(x.life)+' h sedan byte eller första jobb · '+fmt(x.used)+' h sedan service · '+fmt(x.total)+' h totalt':r?fmt(x.avg)+' h/dag · var '+x.months+' mån · nästa '+x.next+(x.date?'':' (från första jobbet)'):f?'Torkad '+(x.date||'–')+' · öppnad '+(x.opened||'–')+(x.next?' · kontroll '+x.next:''):x.used+' jobb sedan rengöring'+(x.active?' · monterad':'');
 return '<article><b>'+esc((x.slot?'M'+x.slot+' · ':'')+x.name)+'</b>'+(x.due?'<p class="warn43">Dags att kontrollera</p>':'')+'<p>'+esc(desc)+'</p><small>'+esc(x.at?(x.action||'Rengjord')+' '+dt(x.at):r?x.date||'Service ej registrerad':m?'Service ej registrerad':'')+'</small><button data-log79="'+i+'">'+(f?'Logga torkning':'Registrera service')+'</button></article>'
 };
 chooser('Underhåll · 7.9','<div class="lab47"><h3>'+fmt(v.total)+' utskriftstimmar · '+v.count+' jobb</h3><p>'+v.due.length+' kontroller för skrivaren och monterad utrustning.</p>'+
 '<small>Avslutade jobb inklusive avbrott. Tid per plats uppskattas efter gram i flerfärgsjobb och inkluderar jobbets övriga tid. '+v.partial+' ofullständiga jobb · '+fmt(v.unknown)+' h utan tilldelning. Ange byte när ett munstycke ersätts.</small>'+
 '<details open><summary>Munstycken M1–M4</summary>'+heads.map(render).join('')+'</details><details open><summary>Byggplattor och Y-axel</summary>'+list.filter(x=>x.key.startsWith('plate:')||x.key==='rail').map(render).join('')+'<small>Flashforge rekommenderar 1 månad vid minst 5 h/dag, 2 vid 1–5 och 3 under 1. Snitt från registrerade jobb under högst 30 dagar.</small></details>'+
 '<details><summary>Filament · torkning</summary><p>Kontrollera rullens skick och följ tillverkarens anvisningar. Datum visar inte faktisk fukt.</p>'+dry.map(render).join('')+'</details>'+
 '<details><summary>Intervall och påminnelser</summary><form id="settings79"><p>Egna kontrollgränser. Torkning räknas från senaste torkning eller öppningsdatum.</p>'+
 [['hours','Munstycke · timmar',1,2000],['jobs','Platta · jobb',1,300],['days','Fuktkontroll · dagar (0 = av)',0,365]].map(([k,label,min,max])=>'<label>'+label+'<input required type="number" min="'+min+'" max="'+max+'" name="'+k+'" value="'+s[k]+'"></label>').join('')+
 '<label><input type="checkbox" name="push" '+(s.push?'checked':'')+'> Skicka till anslutna enheter vid nytt behov, högst en gång per dag efter avslutat jobb eller vid vila</label><button class="prime">Spara intervall</button></form></details>'+
 '<details><summary>Servicehistorik · '+v.log.length+'</summary>'+v.log.map(e=>'<article><b>'+esc(e.name)+'</b><p>'+esc(e.date+' · '+e.action)+'</p><small>'+esc(e.note)+'</small></article>').join('')+'</details></div>');
 const submit=async(form,a)=>{
 const btn=form.querySelector('button.prime');btn.disabled=true;
 try{
 const next=await api('service79',{...a,rev:v.rev});
 await refresh();if(tab==='queue')show();
 if(form.isConnected&&choose43.open){service79(next);toast('Sparat')}
 }catch(e){btn.disabled=false;const msg=choose43.querySelector('[role=status]');if(msg){msg.textContent=e.message;msg.scrollIntoView({block:'nearest'})}}
 };
 el('settings79').onsubmit=e=>{
 e.preventDefault();const f=e.currentTarget,d=new FormData(f);
 submit(f,{op:'settings',hours:+d.get('hours'),jobs:+d.get('jobs'),days:+d.get('days'),push:d.has('push')})
 };
 choose43.querySelectorAll('[data-log79]').forEach(btn=>btn.onclick=()=>{
 const x=list[+btn.dataset.log79],f=x.key.startsWith('dry:'),actions=f?['Torkad']:x.key==='rail'?['Servad']:x.life!=null?['Rengjort','Bytt']:['Rengjord'];
 chooser(x.name,'<form id="log79" class="lab47"><p>Registrera endast utfört underhåll.</p><label>Åtgärd<select name="action">'+actions.map(s=>'<option>'+s+'</option>').join('')+'</select></label>'+
 (f?'<label>Torkdatum<input type="date" name="date" required max="'+v.today+'" value="'+v.today+'"></label>':'')+
 '<label>Anteckning<textarea maxlength="200" name="note" placeholder="Exempelvis observationer eller utförd åtgärd"></textarea></label><button class="prime">Bekräfta och spara</button><button type="button" id="cancel79">Tillbaka</button></form>');
 el('cancel79').onclick=()=>service79(v);
 el('log79').onsubmit=e=>{e.preventDefault();const form=e.currentTarget;submit(form,{op:'record',key:x.key,revision:x.revision,previous:x.at||0,...Object.fromEntries(new FormData(form))})}
 })
}
function levelLabel122(a){
 return a.leveling===false?'Start utan ny nivellering begärd':'Ny nivellering begärd'
}
function monitor120(){
 const h=data.history.filter(h=>h.start101)
 const fmtTime=t=>t==null?'–':Math.round(t/1000)+' s'
 const x=h.find(r=>r.start101.firstMs),last=data.history[0],grade=last&&data.printResults?.[last.id]
 return '<details><summary>Uppstart och nivellering · '+h.length+' starter</summary><p>Ny nivellering är förvald. Efter en godkänd utskrift med slutförd nivellering kan du välja bort nästa mätning inom två timmar. Behåll samma platta, sida, rullar, munstycken och firmware (2.0.0 eller 2.0.2). Vid modellbyte krävs 75 °C för båda jobben.</p><p>Med 2.0.2 krävs en loggad start utan efterföljande kontaktavbrott och minst 4 av 5 för första lagret i Historik. Efter snabbstart, flytt, omstart eller avbruten nivellering behövs en ny referens. Appen kan inte läsa vilken bäddmätning skrivaren använder.</p>'+
 (last?'<p>Senast · '+esc(last.name)+' · '+esc(grade?.grade||'Ej bedömd')+'</p>':'')+
 (x?'<p>Senast uppmätt till lager 1 · '+fmtTime(x.start101.firstMs)+'</p>':'')+
 h.slice(0,6).map(r=>{
  const a=r.start101,b=a.leveling===false&&h.find(q=>q.id===a.reference)?.start101
  const exact=a.firstMs&&b?.firstMs
  const delta=a.hash!==b?.hash?null:exact?Math.round((a.firstMs-b.firstMs)/1000):a.phaseMs&&b?.phaseMs?Math.round((a.phaseMs-b.phaseMs)/1000):null
  return '<article>'+esc(r.name)+'<br>'+levelLabel122(a)+'<br><small>Aktiv '+fmtTime(a.activeMs)+' · bädd nära mål '+fmtTime(a.bedMs)+' · första varma munstycke '+fmtTime(a.hotMs)+' · lager 1 '+fmtTime(a.firstMs)+
   (a.phaseMs?' · utskriftsfas '+fmtTime(a.phaseMs):'')+
   (a.leveling===false?(delta==null?' · ofullständig tidsjämförelse':' · till '+(exact?'lager 1':'utskriftsfas')+' jämfört med referensen '+(delta>0?'+':'')+delta+' s'):'')+'</small></article>'
 }).join('')+
 '<small>Tid från startbegäran. Utskriftsfas är första avläsningen med lager över noll efter förberedelse. Den kan komma efter lager 1. Moment kan överlappa. Tiden för enbart nivellering kan inte läsas av.</small></details>'
}
function matches121(a,b){
 return !!a&&!!b&&a.job!==b.job&&a.sources55?.length>0&&a.sources55.every(k=>/^[a-f0-9]{64}$/.test(k))&&JSON.stringify(a.sources55)===JSON.stringify(b.sources55)
}
function trials121(aid,bid,chosen={}){
 const jobs=data.jobs.filter(j=>j.folder100!=='removed'&&j.sources55?.length&&j.pathHash)
 const eligible=jobs.filter(a=>jobs.some(b=>matches121(a,b)))
 if(!eligible.length)return toast('Förbered två jobb från samma modell i Ny byggplatta.')
 const a=eligible.find(j=>j.job===aid)||eligible.find(j=>/12\.1 prov A(?: |$)/.test(j.model))||eligible[0]
 const peers=eligible.filter(j=>matches121(a,j))
 const b=peers.find(j=>j.job===bid)||peers.find(j=>/12\.1 prov B(?: |$)/.test(j.model))||peers[0]
 const select=(k,options,j)=>'<label>'+k+'<select id="'+k+'121">'+options.map(o=>'<option value="'+esc(o.job)+'" '+(o===j?'selected':'')+'>'+esc(o.model)+' · '+esc(o.job.slice(-5))+'</option>').join('')+'</select></label>'
 const sample=(j,k)=>{
  const list=data.history.filter(h=>h.file===j.filename&&h.outcome).sort((a,b)=>b.start-a.start)
  const h=list.find(r=>r.id===chosen[j.job])||list[0],item=data.printResults?.[h?.id]
  const g=h&&item?.hash===j.pathHash?item:null
  const p=j.recipe?.process
  const tool=j.tools?.map(t=>'M'+t.slotId+' '+t.name).join(', ')
  const desc=p?'<small>Yttervägg / topp / små detaljer i mm/s<br>'+[p.outer,p.top,p.small].map(esc).join(' / ')+' · acceleration vägg / topp '+[p.wallAccel,p.topAccel].map(esc).join(' / ')+' mm/s²</small>':''
  const run=list.length?'<label>Körning '+k+'<select data-run121="'+j.job+'">'+list.map(x=>'<option value="'+x.id+'" '+(h===x?'selected':'')+'>'+esc(new Date(x.start).toLocaleString(C5.locale))+' · '+esc(x.outcome)+'</option>').join('')+'</select></label>':'<small>Inväntar avslutad körning</small>'
  return {j,h,g,m:g?.measure121||{},html:'<article><b>'+k+' · '+esc(j.model)+'</b><p>'+esc(tool)+' · '+esc(j.time)+' · '+esc(j.grams)+' g</p>'+desc+run+'<div class="actions"><button data-view121="'+j.job+'">Granska '+k+'</button>'+(h?'<button data-grade121="'+h.id+'">Bedöm '+k+'</button>':'')+'</div></article>'}
 }
 const x=sample(a,'A'),y=sample(b,'B')
 const key=r=>JSON.stringify([r.j.setup92?.layout,r.h?r.h.plate59:r.j.setup92?.plate,(r.h?.tools||r.j.tools)?.map(t=>[t.spool,t.toolId]),r.j.layer_mm,r.j.support])
 const warn=key(x)!==key(y)||[x,y].some(r=>!r.j.setup92?.layout||!(r.h?r.h.plate59:r.j.setup92?.plate)||!(r.h?.tools||r.j.tools)?.every(t=>t.spool&&Number.isInteger(t.toolId)))
 const row=(s,f)=>'<div style="display:grid;grid-template-columns:1.2fr 1fr 1fr;gap:6px;padding:8px 0;border-bottom:1px solid #8095a440;overflow-wrap:anywhere"><span>'+s+'</span>'+[x,y].map(r=>'<strong>'+esc(f(r)??'–')+'</strong>').join('')+'</div>'
 const table=row('Resultat',r=>r===x?'A':'B')+row('Omdöme',r=>r.g?.grade)+Object.entries({...scores121,fit:'Passform',...dims121,fault:'Fellager'}).map(([k,s])=>row(s,r=>r.m[k]==null?null:String(r.m[k]).replace('.',',')+(k in dims121?' mm':k in scores121?' / 5':''))).join('')
 const image=r=>'<div style="min-width:0;overflow-wrap:anywhere"><b>'+(r===x?'A':'B')+'</b>'+(r.g?.photo?'<button data-img121="'+r.h.id+'">Visa foto</button>':'<p>Inget foto</p>')+'<p>'+esc(r.g?.note)+'</p></div>'
 chooser('Fysiska prov · 12.1','<div id="trials121" class="lab47"><p>B visar jobb med samma källfil som A. Märk exemplaren direkt och fotografera dem i samma ljus.</p>'+select('A',eligible,a)+select('B',peers,b)+
 (warn?'<p class="warn43">Platta, rulle, huvud, lagerhöjd, stöd eller placering skiljer sig eller saknar uppgift. Resultatet kan ha flera orsaker.</p>':'')+
 x.html+y.html+'<button id="paths121">Jämför A och B i G-koden</button>'+table+'<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">'+image(x)+image(y)+'</div><small>Bedöm yta, passform och mått tillsammans. Ingen profil ändras automatiskt.</small></div>')
 const box=el('trials121'),again=()=>trials121(a.job,b.job,chosen)
 el('A121').onchange=e=>trials121(e.target.value,null,chosen)
 el('B121').onchange=e=>trials121(a.job,e.target.value,chosen)
 el('paths121').onclick=()=>tech120(a.job,b.job)
 for(const s of box.querySelectorAll('[data-run121]'))s.onchange=()=>{chosen[s.dataset.run121]=+s.value;again()}
 for(const t of box.querySelectorAll('[data-view121]'))t.onclick=()=>review44(t.dataset.view121)
 for(const t of box.querySelectorAll('[data-grade121]'))t.onclick=()=>grade121(+t.dataset.grade121,again)
 for(const t of box.querySelectorAll('[data-img121]'))t.onclick=async()=>{
  t.disabled=true
  try{
   const img=document.createElement('img');img.alt='Provfoto';img.style.width='100%';img.src=(await api('photo87',{id:+t.dataset.img121})).url;t.replaceWith(img)
  }catch(e){t.disabled=false;toast(e.message)}
 }
}

function tech120(id,peer){
 const jobs=data.jobs.filter(j=>j.folder100!=='removed'&&/^[a-f0-9]{16}$/.test(j.job))
 const grade=j=>(j.pathHash||j.sha256)&&data.history.map(h=>({h,g:data.printResults?.[h.id]})).find(x=>x.g?.hash===(j.pathHash||j.sha256)&&x.h.outcome==='Klar'&&x.g?.grade==='Godkänd')
 const a=jobs.find(j=>j.job===id)||jobs[0]
 if(!a)return toast('Inga skivade jobb hittades.')
 const refs=jobs.filter(j=>grade(j)&&j.job!==a.job)
 const b=jobs.find(j=>j.job===peer&&j!==a)||refs.find(j=>j.layer_mm===a.layer_mm)||refs[0]||jobs.find(j=>j!==a)||a
 const options=j=>jobs.map(k=>'<option value="'+k.job+'" '+(k===j?'selected':'')+'>'+(grade(k)?'★ ':'')+esc(k.model)+' · '+k.job.slice(-5)+'</option>').join('')
 chooser('Utskriftsteknik · 12.0','<div id="lab120" class="lab47"><small>★ Historiskt godkänt exemplar med samma banor. Kontrollera aktuella rullar och platta separat.</small>'+
 '<label>A · Granska<select id="file120">'+options(a)+'</select></label><label>B · Jämför med<select id="ref120">'+options(b)+'</select></label>'+
 '<button id="review120">Granska A i lagervyn</button><button id="build120">Provskiva en ny byggplatta</button>'+
 '<div id="metrics120" role="status"></div>'+monitor120()+
 '<h3>Fysiska prov · '+esc(plate59(data.center59.plate)?.name)+'</h3><p>Kontrollera torr och fritt löpande rulle. Testa temperatur, volymgräns, PA, flöde och därefter retraktion. Ändra en sak i taget.</p>'+
 data.mounts.slots.map((_,i)=>mounted(i+1)?.type==='PETG'?'<button data-roll120="'+i+'">M'+(i+1)+' · '+esc(mounted(i+1).name)+'</button>':'').join('')+'</div>')
 const box=el('lab120'),dest=el('metrics120'),one=el('file120'),two=el('ref120')
 el('review120').onclick=()=>review44(one.value)
 el('build120').onclick=()=>bench54()
 for(const b of box.querySelectorAll('[data-roll120]'))b.onclick=()=>open76(+b.dataset.roll120)
 let tick=0
 async function load(){
  const rev=++tick,ids=[one.value,two.value],pair=[]
  dest.textContent='Verifierar G-kod och analyserar rörelser…'
  try{
   for(const job of ids){
    pair.push(await api('tech120',{job}))
    if(!box.isConnected||tick!==rev)return
   }
   const [x,y]=pair,s=x.settings,top=x.motion['Top surface'],v=k=>Number(s[k]?.split(',')[0])
   const label={Travel:'Förflyttning','Outer wall':'Yttervägg','Inner wall':'Innervägg','Top surface':'Ovansida','Bottom surface':'Undersida','Internal Bridge':'Intern bro',Bridge:'Bro','Prime tower':'Torn','Support interface':'Stödtak',Support:'Stöd','Sparse infill':'Fyllning',Ironing:'Strykning'}
   const display=v=>v==null?'–':esc(String(v))
   const table=rows=>'<div style="overflow:auto"><table style="width:100%;text-align:left;font-size:.9em"><tr><th>Värde</th><th>A</th><th>B</th></tr>'+rows.map(([k,a,b])=>'<tr><td style="overflow-wrap:anywhere;max-width:38vw">'+esc(k)+'</td><td style="'+(a!==b?'color:var(--accent);font-weight:bold':'')+'">'+display(a)+'</td><td>'+display(b)+'</td></tr>').join('')+'</table></div>'
   const rows=(obj,fn)=>[...new Set(pair.flatMap(j=>Object.keys(j[obj])))].sort().map(k=>[k,...pair.map(j=>fn(j[obj][k]))])
   const settings=rows('settings',a=>a==null?null:new Set(a.split(',')).size===1?a.split(',')[0]:a.split(',').join(' / ')).filter(([k])=>/speed|acceleration|layer|shell|width|temperature|plate_temp|flow|fan|cooling|retract|hop|pressure|overhang|support|bridge|brim|tower|ironing|seam|pattern|wall|filament_diameter|elefant|infill/.test(k))
   const tips=[]
   if(x.sha===y.sha)tips.push('Identisk G-kod. Kontrollera platta, rulle och föregående omdömen även vid omtryck.')
   if(x.previous.some(h=>['Misslyckad','Delvis lyckad'].includes(h.grade)||h.outcome==='Avbruten'))tips.push('Tidigare avvikelse på A. Läs omdömet och kontrollera att orsaken är åtgärdad.')
   if(s.initial_layer_print_height!==y.settings.initial_layer_print_height)tips.push('Första lagrets höjd skiljer sig. Kontrollera spårbredd och fäste innan du jämför finish.')
   if(top&&v('top_surface_speed')>top.v[1]*1.3)tips.push('Toppen ligger under profilens farttak. Kontrollera flödesgräns och kylning innan du höjer hastigheten.')
   if(v('outer_wall_acceleration')>2000)tips.push('Vid ringningar, jämför med 1 500 mm/s² på ytterväggen och behåll övriga värden.')
   if(x.changes.length>10)tips.push('Många byten. Granska om färgerna kan begränsas till färre lager eller om fristående delar kan grupperas per färg.')
   if(x.marks.Support&&v('support_object_xy_distance')>1)tips.push('Stort avstånd i sidled till stöd. Följ första överhänget och jämför kontakt med stödtaket innan du ändrar Z.')
   if(x.marks.Ironing)tips.push('Strykning finns i banorna. Kontrollera kantvallar och jämför med samma topp utan strykning.')
   dest.innerHTML='<h3>Bananalys</h3>'+table([['Lager',...pair.map(j=>j.layers)],['Verktygsbyten',...pair.map(j=>j.changes.length)],['Tornandel %',...pair.map(j=>j.tower_pct)],['PA-kommandon',...pair.map(j=>j.pa)]])+
   '<small>Andel positiv extrudering längs XY till tornet. PA i firmware kan inte avläsas här.</small>'+
   tips.map(t=>'<p class="warn43">'+t+'</p>').join('')+
   pair.map((j,i)=>'<p><b>'+('AB'[i])+'</b> · '+(j.previous.map(h=>esc([h.outcome,h.grade||'Ej bedömd',h.note,plate59(h.plate)?.name].filter(Boolean).join(' · '))).join('<br>')||'Saknar jämförbar historik')+'</p>').join('')+
   '<label>Rörelsevärde<select id="measure120"><option value="v">Hastighet mm/s</option><option value="a">Acceleration mm/s²</option><option value="fan">Modellfläkt %</option><option value="q">Plastflöde mm³/s</option></select></label><select aria-label="Mätmetod" id="stat120"><option value="1">P95 av sträckan</option><option value="2">Max</option><option value="0">Vanligast längs banan</option></select><div id="moves120"></div><small>Begärda kommandon. Vid P95 har 95 % av sträckan detta värde eller lägre. Första lagret visas även separat.</small>'+
   '<details><summary>Inställningar · skillnader</summary>'+table(settings.filter(([,a,b])=>a!==b))+'</details>'+
   '<details><summary>Hela parameterurvalet</summary>'+table(settings)+'</details>'+
   '<details><summary>Verktygsbyten och kritiska lager · A</summary><p>'+Object.entries(x.marks).map(([k,l])=>esc(label[k]||k)+' · '+l).join('<br>')+'</p><small>Första lager per typ. Upp till 100 byten. Avståndet är fågelvägen från sista tornsträng till första modellsträng.</small>'+
   x.switches.map(t=>'<p>Lager '+t.layer+' · '+esc(t.old)+' → '+esc(t.new)+' · '+(t.heat??'–')+' °C (M109) · '+(t.gap??'–')+' mm · '+esc(label[t.role]||t.role||'–')+'</p>').join('')+'</details>'
   const show=()=>el('moves120').innerHTML=table(rows('motion',a=>a?.[el('measure120').value]?.[+el('stat120').value]).map(([k,...v])=>[(k.startsWith('L1 ')?'Lager 1 · ':'')+(label[k.replace(/^L1 /,'')]||k.replace(/^L1 /,'')),...v]))
   el('measure120').onchange=el('stat120').onchange=show;show()
  }catch(e){if(rev===tick)dest.textContent=e.message}
 }
 one.onchange=two.onchange=load;load()
}
function home59(){
 const c=data.center59;if(!c)return '';
 const jobs=c.list.map(by59).filter(ready59);
 return `<section class="center59" aria-label="Verktyg">
 <h3>Planera</h3><div class="actions"><button data-go59="plan">Smart kö · ${jobs.length}</button><button data-go59="plate">Byggplattor</button></div>
 <p>${esc(plate59(c.plate).name)} · ${jobs.length?'Nästa jobb · '+esc(jobs[0].model):'Ingen körordning vald'}</p>
 <h3>Kalibrera och jämför</h3><div class="actions"><button data-go59="cal">Kalibreringscenter</button><button data-go59="trials">Fysiska prov</button><button data-go59="tech">Utskriftsteknik</button><button data-go59="log">Kalibreringsjournal</button></div>
 <h3>Sköt skrivaren</h3><div class="actions"><button data-go59="service">Underhåll${data.service79?.due.length?' · '+data.service79.due.length+' att kontrollera':''}</button><button data-go59="drift">Drift och kamerakvalitet</button><button data-go59="compat">OpenCreator</button></div></section>`
}
function plan59(){
 const c=data.center59,all=data.jobs.filter(ready59);
 let list=c.list.map(by59).filter(ready59),minutes=c.minutes;
 function render(){
  const time=j=>[...String(j.time).matchAll(/(\d+)\s*([dhms])/g)].reduce((s,m)=>s+Number(m[1])*({d:86400,h:3600,m:60,s:1}[m[2]]),0);
  const a=data.active;
  let secs=a?.remaining59??(a?.progress>0?a.seconds*(1-a.progress)/a.progress:0);
  const left=Object.fromEntries(data.rolls.map(r=>[r.id,r.remaining]));
  function deduct(j){
   for(const t of j.tools||[j])left[t.spool]-=t.grams;
   return (j.tools||[j]).every(t=>left[t.spool]+1e-8>=reserve61(t.grams));
  }
  if(a)deduct(a);
  const entries=list.map((j,i)=>{
   secs+=time(j)+(i||a?minutes*60:0);
   const stock=deduct(j),match=(j.coupon59?.plate||j.finish59?.plate||c.plate)===c.plate;
   return `<article><b>${i+1}. ${esc(j.model)}</b><p>${esc(j.time)} · ${fmt(j.grams)} g · ${!match?'Byt byggplatta':!j.placement?'Kontrollera rullarna':stock?'Filament räcker':'För lite filament'}</p><div class="actions"><button data-up59="${i}" ${i?'':'disabled'}>Flytta upp</button><button data-del59="${i}">Ta ur kön</button></div></article>`
  }).join('');
  const finish=new Date(Date.now()+secs*1000).toLocaleString(C5.locale,{weekday:'short',hour:'2-digit',minute:'2-digit'});
  chooser('Smart utskriftskö',`<div class="center59"><small>${a?'Pågår · '+esc(a.name):'Manuell start vid skrivaren'}</small>
   <h2>${list.length?'Beräknat klart '+finish:'Välj jobb nedan'}</h2><label>Minuter per plattbyte<input type="number" id="delay59" min="0" max="240" value="${minutes}"></label>
   <p>Tiden räknar med direkt start efter varje byte. Pauser och extra avsvalning kan förlänga tiden. Notis efter avslutat jobb och avsvalning om push är aktivt.</p>
   ${entries}<div class="actions"><button class="prime" id="savePlan59">Spara körordning</button>${list.length&&!a?'<button id="next59">Plattan är bytt – granska nästa</button>':''}</div>
   <h3>Förberedda jobb</h3>${all.filter(j=>!list.some(t=>t.job===j.job)).map(j=>`<button data-add59="${j.job}">＋ ${esc(j.model)}</button>`).join('')}</div>`);
  el('delay59').onchange=e=>{minutes=Math.max(0,Math.min(240,Math.round(+e.target.value||0)));render()};
  const save=()=>act59({op:'plan',rev:c.rev,list:list.map(j=>j.job),minutes});
  el('savePlan59').onclick=()=>save().then(()=>{choose43.close();toast('Körordningen är sparad')}).catch(labError);
  if(el('next59'))el('next59').onclick=()=>save().then(()=>review44(list[0].job)).catch(labError);
  choose43.querySelectorAll('[data-add59],[data-up59],[data-del59]').forEach(b=>b.onclick=()=>{
   const {add59,up59,del59}=b.dataset;
   if(add59)list.push(all.find(j=>j.job===add59));else if(del59!=null)list.splice(+del59,1);else list.splice(+up59-1,0,list.splice(+up59,1)[0]);
   render()
  })
 }
 render()
}
function plates59(selected){
 const c=data.center59;
 chooser('Byggplattor',`<div class="center59"><p>Texturerad PEI · PETG 75 °C som grundvärde. Jobbets temperatur gäller. Skanna QR-koden och bekräfta plattan efter byte. Sätt etiketten på förvaringen.</p>
 ${c.plates.slice().sort((a,b)=>Number(b.id===selected)-Number(a.id===selected)).map(p=>{
 const jobs=data.history.filter(h=>h.plate59===p.id);
 return `<article><b>${esc(p.name)} ${c.plate===p.id?'· Monterad':''}</b><p>${jobs.length} registrerade jobb · ${p.issues?.length||0} fästproblem</p><small>${p.clean?'Rengjord '+dt(p.clean):'Rengöring ej registrerad'} ${jobs.filter(h=>h.end>(p.clean||0)).length>=(data.service79?.jobs??10)?'· Dags att kontrollera ytan':''}</small>
 <div class="actions">${c.plate!==p.id?'<button data-plate59="'+p.id+'">Bekräfta monterad</button>':''}<button data-clean59="${p.id}">Rengjord</button><button data-issue59="${p.id}">Logga fästproblem</button></div>
 <details><summary>QR-kod och historik</summary><img width="180" alt="QR för plattbyte" loading="lazy" src="/creator5/plate-qr/${p.id}">${(p.issues||[]).map(t=>'<p>Fästproblem · '+dt(t)+'</p>').join('')}</details></article>`
 }).join('')}
 <label>Ny texturerad PEI-platta<input id="plateName59" maxlength="45" placeholder="Namn på plattan"></label><button id="newPlate59">Registrera som monterad</button></div>`);
 const change=a=>act59(a).then(()=>plates59()).catch(labError);
 el('newPlate59').onclick=()=>change({op:'plate',textured:true,name:el('plateName59').value});
 choose43.querySelectorAll('[data-plate59],[data-clean59],[data-issue59]').forEach(b=>b.onclick=()=>{
 const {plate59,clean59,issue59}=b.dataset;
 change({op:plate59?'plate':'care',event:clean59?'clean':'adhesion',id:plate59||clean59||issue59})
 })
}
async function open76(slot){
 const roll=mounted(slot+1),ctx={slot,plate:data.center59.plate,roll:roll?.id,rev:data.mounts.revision};
 if(!roll)return toast('Välj en monterad rulle.');
 const call=a=>api('profiles76',{...ctx,...a});
 try{
 const {list,key,reference}=await call({}),best=list.find(p=>p.approved),base=best||reference;
 const fields={first:['Första lagret °C',240,235,245],temp:['Övriga lager °C',235,235,245],flow:['Flödesfaktor',.98,.9,1.05],bed:['Bädd °C',75,70,80],wallAccel:['Yttervägg mm/s²',1500,300,5000],topAccel:['Ovansida mm/s²',800,300,2000],pa:['PA · mätvärde','',0,.2],fan:['Normal maxfläkt %','',40,100],bridgeFan:['Överhäng %','',40,100],fanOff:['Start utan fläkt, lager','',1,5],speed:['Volymgräns mm³/s','',2,7]};
 const label=p=>new Date(p.at).toLocaleDateString('sv-SE')+' · '+(p===best?'Aktiv · ':'')+p.note;
 const options=list.map((p,i)=>'<option value="'+i+'">'+esc(label(p))+'</option>').join('');
 chooser('7.6 · M'+(slot+1)+' · '+roll.name,'<div class="center59"><p>'+esc(plate59(ctx.plate).name)+' · 0,4 mm · '+(best?esc(label(best)):reference?'Förslag från godkänd utskrift · '+esc(reference.note)+' · spara för att aktivera.':'Inget godkänt prov. Visar startvärden.')+'</p>'+
 (list.length?'<h3>Jämför prov</h3><div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">'+[0,1].map(i=>'<div><select aria-label="Prov '+(i+1)+'" style="width:100%">'+options+'</select><div id="cmp76'+i+'"></div></div>').join('')+'</div>':'')+
 '<h3>Nytt prov</h3><div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">'+Object.entries(fields).map(([k,[name,v,min,max]])=>'<label>'+name+'<input type="number" step="any" min="'+min+'" max="'+max+'" id="v76'+k+'" value="'+(base?base.v[k]??'':v)+'"></label>').join('')+'</div><small>PA sparas bara som anteckning. Tomma kyl- och volymfält följer grundprofilen. Acceleration används som tak i Byggplatta. Godkänn enbart värden som gett ett bra resultat.</small><label>Prov och resultat<input id="note76" maxlength="160"></label><label>Foto<input id="pic76" type="file" accept="image/*"></label><label><input id="ok76" type="checkbox"> Godkänd för automatiskt val</label><p id="err76" role="alert"></p><button class="prime" id="save76">Spara prov</button>'+(best?'<button id="off76">Avaktivera automatiska val här</button>':'')+'<button id="back76">Till kalibrering</button></div>');
 if(!best&&reference)el('note76').value=reference.note;
 if(list.length)for(const i of [0,1]){
 const box=el('cmp76'+i),sel=box.previousElementSibling;
 sel.selectedIndex=i===1&&list.length>1?1:0;
 sel.onchange=async()=>{
 const p=list[sel.selectedIndex],v=p.v;
 box.innerHTML='<p style="overflow-wrap:anywhere">'+esc(p.note)+'</p><small>'+v.first+' → '+v.temp+' °C · bädd '+v.bed+' °C<br>Flöde '+v.flow+' · PA '+(v.pa??'–')+'<br>'+v.wallAccel+' / '+v.topAccel+' mm/s²<br>Fläkt '+(v.fan??'–')+' % · överhäng '+(v.bridgeFan??'–')+' % · start utan fläkt '+(v.fanOff??'–')+' lager · volym '+(v.speed??'–')+' mm³/s</small>'+(p.photo?'<img style="width:100%" alt="Provfoto">':'<p>Utan foto</p>')+'<button>Återanvänd</button>';
 box.querySelector('button').onclick=()=>Object.keys(fields).forEach(k=>el('v76'+k).value=v[k]??'');
 const img=box.querySelector('img');
 if(img)try{img.src=(await call({image:p.id})).url}catch{img.alt='Foto saknas'}
 };sel.onchange()
 }
 el('back76').onclick=cal59;
 for(const id of ['save76','off76'])if(el(id))el(id).onclick=async e=>{
 const btn=e.currentTarget,msg=el('err76'),save=id==='save76';btn.disabled=true;
 try{
 const values=Object.fromEntries(Object.keys(fields).map(k=>[k,el('v76'+k).value===''?null:el('v76'+k).valueAsNumber]));
 await call({save,disable:!save,last:list[0]?.id||'',key,values,note:el('note76').value,approved:el('ok76').checked,photo:save?await photo45(el('pic76').files[0]):null});
 if(btn.isConnected)await open76(slot)
 }catch(err){msg.textContent=err.message;btn.disabled=false}
 }
 }catch(e){toast(e.message)}
}
function summary76(j){
 return summary103(j)+(j.finish59?.profile76||[]).map(p=>'<p>7.6 · M'+(p.slot+1)+' · '+p.first+' → '+p.temp+' °C · bädd '+p.bed+' °C · flöde '+p.flow+' · vägg/topp '+p.wall+' / '+p.top+' mm/s² · PA (anteckning) '+(p.pa??'–')+'</p>').join('')
}
function cal59(){
 const c=data.center59,roll=id=>esc(data.rolls.find(r=>r.id===id)?.name||'Tidigare rulle');
 chooser('Kalibreringscenter',`<div class="center59"><small>${esc(plate59(c.plate).name)} · PETG · 0,4 mm</small>
 <label>Monterad rulle<select id="slot59">${data.mounts.slots.map((id,i)=>id?`<option value="${i}">M${i+1} · ${roll(id)}</option>`:'').join('')}</select></label>
 <label>Prov<select id="kind59"><option value="top">Ovansida · 5 flöden</option><option value="iron">Strykning · 12 kombinationer</option><option value="first">Första lagret · 5 flöden</option></select></label>
 <button id="open76">7.6 · Profiler och provbilder för vald rulle</button><button class="prime" id="create59">Förbered numrerat prov</button><p id="msg59"></p><h3>Provplattor</h3>
 ${data.jobs.filter(j=>j.coupon59).map(j=>`<article><b>${esc(j.model)} · ${esc(j.stage)}</b><p>${roll(j.coupon59.id)} · M${j.coupon59.toolId+1} · ${esc(plate59(j.coupon59.plate)?.name||'PEI')}</p><div class="actions"><button data-check59="${j.job}">Granska</button><button data-rate59="${j.job}">Foto och val</button></div></article>`).join('')}
 <h3>Sparade resultat</h3>${c.records.map(r=>`<article><b>${labels59[r.kind]} · nr ${r.index+1} · ${reading59(r.value)}</b><p>${roll(r.roll)} · M${r.slot+1} · ${esc(plate59(r.plate).name)}</p><small>${dt(r.at)}${r.manual?' · manuellt prov':''}</small></article>`).join('')||'Inga resultat ännu.'}</div>`);
 el('open76').onclick=()=>open76(Number(el('slot59').value));
 el('create59').onclick=async e=>{
 const b=e.target;b.disabled=true;const toolId=+el('slot59').value,msg=el('msg59');msg.textContent='Skivar och mäter flödet på varje provbit…';
 try{const j=await act59({op:'coupon',kind:el('kind59').value,roll:data.mounts.slots[toolId],toolId});if(b.isConnected&&choose43.open)review44(j.job)}
 catch(err){msg.textContent=err.message;b.disabled=false}
 };
 choose43.querySelectorAll('[data-check59],[data-rate59]').forEach(b=>b.onclick=()=>b.dataset.check59?review44(b.dataset.check59):rate59(by59(b.dataset.rate59)))
}
function score59(ctx,i,cols){
 const x=i%cols*116+58,y=Math.floor(i/cols)*136+58;
 const b=ctx.getImageData(x-26,y-26,52,52).data;
 let sum=0,light=0,clip=0;
 for(let k=0;k<b.length;k+=4){
  const v=(b[k]+2*b[k+1]+b[k+2])/4;
  light+=v;if(v<6||v>248)clip++;
  if(k>=208)for(const d of [4,208])for(let c=0;c<3;c++)sum+=Math.abs(b[k+c]-b[k+c-d])
 }
 light/=2704;
 return clip>540||light<18||light>235?null:sum/(2704*6*Math.sqrt(light))
}
function rate59(j){
 const q=j.coupon59,cols=q.kind==='iron'?4:5,rows=q.rows.length/cols;
 let suggestion=null;
 chooser(labels59[q.kind]+' · välj provbit',`<div class="center59"><p>Fotografera rakt uppifrån i jämnt ljus. Lägg bitarna i nummerordning, från vänster till höger med siffrorna nedåt. Beskär till hela provrutnätets ytterkanter.</p>
 <label>Foto<input id="file59" type="file" accept="image/*"></label>
 <canvas hidden id="grid59" width="${cols*116}" height="${rows*136}"></canvas><p id="score59">Du kan också välja manuellt.</p>
 <p>Kontrollera att rutorna hamnar på plana ytor. Bildförslaget jämför lokala ljusvariationer och kan missa glipor, blänk och dåligt fäste.</p>
 <div class="samples59">${q.rows.map((v,i)=>`<button data-index59="${i}">${i+1} · ${reading59(v)}</button>`).join('')}</div>
 <p>${q.kind==='first'?'Välj sammanhängande linjer utan glipor eller upphöjda kanter.':'Välj jämnast yta utan ränder, plastansamling eller gropar.'}</p>
 ${j.stage!=='Klar'?'<label><input id="manual59" type="checkbox"> Jag har skrivit ut och granskat provet manuellt</label>':''}
 <button id="winner59" disabled class="prime">Spara val för rullen och plattan</button></div>`);
 let index=null;
 const grid=el('grid59'),msg=el('score59'),save=el('winner59');
 el('file59').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  suggestion=null;grid.hidden=true;
  const url=URL.createObjectURL(file);
  try{
   const img=new Image();img.src=url;await img.decode();
   if(img.naturalWidth<cols*60||img.naturalHeight<rows*60)throw Error();
   const ctx=grid.getContext('2d',{willReadFrequently:true});
   const w=grid.width,h=grid.height;
   ctx.drawImage(img,18,18,w-36,h-36);
   const scores=q.rows.map((v,i)=>score59(ctx,i,cols));
   const sorted=scores.map((value,i)=>({value,i})).filter(a=>a.value!=null).sort((a,b)=>a.value-b.value);
   if(sorted.length===scores.length&&sorted[0].value>.001&&sorted[1].value>sorted[0].value*1.04)suggestion=sorted[0].i;
   scores.forEach((v,i)=>{const x=i%cols*116,y=Math.floor(i/cols)*136;ctx.strokeStyle=i===suggestion?'#66ffbd':'#fff';ctx.lineWidth=2;ctx.strokeRect(x+32,y+32,52,52);ctx.fillStyle='#061d24';ctx.fillRect(x+20,y+10,25,20);ctx.fillStyle='#fff';ctx.font='15px sans-serif';ctx.fillText(i+1,x+23,y+26)});
   grid.hidden=false;
   msg.textContent=suggestion==null?'Inget tydligt förslag. Välj manuellt.':'Jämnast på bilden · nr '+(suggestion+1)+' · '+reading59(q.rows[suggestion]);
  }catch{msg.textContent='Prova en större JPEG-bild eller välj manuellt.'}finally{URL.revokeObjectURL(url)}
 };
 choose43.querySelectorAll('[data-index59]').forEach(b=>b.onclick=()=>{
  index=+b.dataset.index59;choose43.querySelectorAll('[data-index59]').forEach(t=>t.setAttribute('aria-pressed',String(t===b)));save.disabled=false;save.textContent='Spara nr '+(index+1)+' · '+reading59(q.rows[index])
 });
 save.onclick=async()=>{save.disabled=true;try{await act59({op:'winner',job:j.job,index,suggestion,id:q.plate,manual:!!el('manual59')?.checked});cal59()}catch(e){labError(e);save.disabled=false}}
}
el('extra').addEventListener('click',e=>{
 const go=e.target.closest('[data-go59]')?.dataset.go59;
 if(go==='trials')trials121();if(go==='tech')tech120();if(go==='compat')lab96();if(go==='drift')drift95();if(go==='log')log93();if(go==='service')service79();if(go==='cal')cal59();if(go==='plan')plan59();if(go==='plate')plates59()
});


if(!C5.control)el('controls').hidden=true;
let overviewUnavailable=true;
C5.redraw=refresh;
// 13.0 · Use the panel's authenticated, same-origin feeds only.
// 13.7. Pure functions and bounded per-view state. No images in the session log.
// A unit of evidence is one newly decoded, changed image per sampling tick.
function detector137(){
 const empty=()=>({history:[],run:0,kind:'',cells:[]});
 const state=[empty(),empty()];
 function features(rgba){
  if(!rgba||rgba.length!==128*96*4)return null;
  let hash=2166136261;
  const y=new Uint8Array(128*96),tiles=[];
  for(let i=0;i<y.length;i++){
   const j=i*4;
   y[i]=(rgba[j]+rgba[j+1]*2+rgba[j+2])>>2;
   hash=Math.imul(hash^y[i],16777619);
  }
  // 14 x 9 cells. Ignore the top and the outer rim of the frame.
  for(let by=16;by<88;by+=8)for(let bx=8;bx<120;bx+=8){
   let sum=0,edges=0,peaks=0;
   for(let j=by;j<by+8;j++)for(let i=bx;i<bx+8;i++){
    const p=j*128+i,v=y[p];sum+=v;
    if(Math.max(Math.abs(v-y[p+1]),Math.abs(v-y[p+128]))>35)edges++;
    if((v-y[p-1])*(v-y[p+1])>1600||(v-y[p-128])*(v-y[p+128])>1600)peaks++;
   }
   tiles.push([sum/64,edges,peaks]);
  }
  return {hash,tiles};
 }
 function adjacent(cells){
  const set=new Set(cells);
  return cells.filter(i=>set.has(i-14)||set.has(i+14)||(i%14&&set.has(i-1))||(i%14<13&&set.has(i+1)));
 }
 const median=a=>a.sort((x,y)=>x-y)[a.length>>1];
 function sample(index,rgba,at){
  const s=state[index],f=rgba?.tiles?rgba:features(rgba);
  function clear(quality){
   state[index]=empty();return {quality};
  }
  if(!f||!Number.isFinite(at))return clear('missing');
  if(s.tick!=null&&(at<=s.tick||at-s.tick>5000))Object.assign(s,empty(),{hash:null});
  s.tick=at;
  const t=f.tiles;
  if(t.filter(([v])=>v>12&&v<244).length<65||t.filter(([,e])=>e>=2).length<4)return clear('blocked');
  if(f.hash===s.hash){
   if(at-s.at>=5000){
    Object.assign(s,empty());return {quality:'frozen'};
   }
   return {quality:'repeat'};
  }
  s.hash=f.hash;s.at=at;
  const learn=()=>{s.history.push(t);if(s.history.length>7)s.history.shift()};
  if(s.history.length<5){learn();return {quality:'learning'}}
  const delta=t.map((cell,i)=>cell.map((v,k)=>v-median(s.history.map(row=>row[i][k]))));
  const light=median(delta.map(a=>a[0]));
  const dark=[],bright=[],mesh=[];
  let changed=0;
  delta.forEach(([l,e,p],i)=>{
   const d=l-light;
   if(Math.abs(d)>28||Math.abs(e)>12)changed++;
   if(d>38)bright.push(i);
   if(d< -38)dark.push(i);
   if(e>=13&&p>=6&&t[i][1]>=17)mesh.push(i);
  });
  if(Math.abs(light)>24||changed>50)return clear('unstable');
  const knots=adjacent(mesh),loss=adjacent(dark),gain=adjacent(bright);
  const kind=knots.length>=3?'strings':loss.length>=2&&gain.length>=2?'shift':'';
  const cells=kind==='strings'?knots:[...loss,...gain];
  const same=kind&&kind===s.kind&&cells.filter(i=>s.cells.includes(i)).length>=2;
  s.run=kind?(same?s.run+1:1):0;
  s.cells=cells;s.kind=kind;
  if(!kind||s.run>=5)learn();
  return {quality:'usable',kind,run:s.run};
 }
 sample.describe=features;
 return sample;
}
// Each strategy runs on the same timeline. A second view can accelerate an
// alert, but a blocked view cannot veto a sustained single-camera event.
// 14.7. Mark the same stable footprint in both views. No cross-camera pixel mapping.
function watch147(){
 const refs=[null,null];
 function mark(i,k,frame,layer){
  if(![0,1].includes(i)||!Number.isInteger(k)||k<0||k>=126||!frame?.tiles||!Number.isInteger(layer)||layer<1)return false;
  refs[i]={k,base:frame.tiles,layer,run:0};
  return true;
 }
 function check(i,f,view,layer){
  const r=refs[i];
  if(!r)return;
  r.run=(view.quality==='usable'&&f?.tiles&&Number.isInteger(layer)&&layer>=r.layer)?r.run:-1;
  if(r.run<0){r.run=0;return}
  const deltas=f.tiles.map(([y],j)=>y-r.base[j][0]);
  const light=[...deltas].sort((a,b)=>a-b)[63];
  const changed=j=>Math.abs(deltas[j]-light)>24||Math.abs(f.tiles[j][1]-r.base[j][1])>12;
  const near=j=>Math.abs(j%14-r.k%14)<=1&&Math.abs(Math.floor(j/14)-Math.floor(r.k/14))<=1;
  const count=deltas.reduce((n,_,j)=>n+Number(changed(j)),0);
  // Reject broad changes and isolated noise. A local occluder can still look like loss.
  const suspect=count<=20&&changed(r.k)&&deltas.some((_,j)=>j!==r.k&&near(j)&&changed(j));
  r.run=suspect?r.run+1:0;
  if(r.run&&view.kind!=='strings'){
   view.run=Math.max(view.kind==='shift'?view.run:0,r.run);
   view.kind='shift';view.local=true;
  }
 }
 return {mark,check,reset:()=>refs.fill(null)};
}
function replay147(trace,truth,local=true){
 const s=session137();
 for(const t of trace){
  s.tick(t.at,t.frames,t.layer);
  if(local){
   if(t.clear)s.watch.reset();
   for(const [i,k] of t.marks)s.watch.mark(i,k,t.frames[i],t.layer);
  }
 }
 return s.report(truth);
}
function session137(){
 const watch=watch147();
 const sample=detector137(),logs=[[],[],[]],usable=[0,0,0],seen=[0,0],last=[null,null];
 let start=null,end=null,ticks=0,previous=[false,false,false];
 function tick(at,pixels,layer){
  if(!Number.isFinite(at)||at<0||end!=null&&at<=end)throw Error('clock');
  if(start==null)start=at;
  const gap=end==null?0:at-end;
  end=at;ticks++;
  const views=[0,1].map(i=>sample(i,pixels[i],at));
  views.forEach((v,i)=>watch.check(i,pixels[i],v,layer));
  const ok=views.map(v=>v.quality==='usable');
  ok.push(ok[0]||ok[1]);
  ok.forEach((v,i)=>{if(v&&previous[i]&&gap<=5000)usable[i]+=gap});
  previous=ok;
  const alerts=[];
  function emit(i,kind,source){
   const log=logs[i];
   if(log.some(e=>e.kind===kind&&at-e.at<60000))return;
   const event={at,kind,source};
   log.push(event);
   if(i===2)alerts.push(event);
  }
  views.forEach((v,i)=>{
   if(ok[i])seen[i]++;
   if(!ok[i]||!v.kind){last[i]=null;return}
   last[i]={at,kind:v.kind,run:v.run};
   if(v.run>=4){emit(i,v.kind,i);emit(2,v.kind,i)}
  });
  if(last[0]&&last[1]&&last[0].kind===last[1].kind&&last.every(x=>x.run>=2)&&gap<=5000)
   emit(2,last[0].kind,2);
  return {views,alerts};
 }
 function report(truth=null){
  const duration=end==null?0:end-start;
  if(truth!==null&&(!Array.isArray(truth)||truth.some(t=>!['strings','shift'].includes(t.kind)||!Number.isFinite(t.at)||t.at<start||t.at>end)))throw Error('labels');
  return {duration,ticks,seen:[...seen],reviewed:truth!==null,rows:logs.map((events,i)=>{
   const row={usableMs:usable[i],events:events.map(e=>({...e,at:e.at-start}))};
   if(!truth||!duration)return row;
   const left=new Set(events),delays=[];
   for(const incident of [...truth].sort((a,b)=>a.at-b.at)){
    const hit=events.find(e=>left.has(e)&&e.kind===incident.kind&&e.at>=incident.at&&e.at-incident.at<=30000);
    if(hit){left.delete(hit);delays.push(hit.at-incident.at)}
   }
   // Same wall-clock denominator and labels even when a camera is unavailable.
   return {...row,delays,missed:truth.length-delays.length,falseCount:left.size,falsePerHour:left.size*3600000/duration};
  })};
 }
 return {tick,report,watch,describe:sample.describe};
}

function pilot137(panel,images,badges,visible){
 const tr=(sv,en)=>document.documentElement.lang.startsWith('en')?en:sv;
 const names=[tr('Skrivaren','Printer'),tr('Kamera 2','Camera 2'),tr('Båda','Both')];
 const labels={missing:tr('Ingen ny bild','No new frame'),blocked:tr('Skymd eller för låg kontrast','Blocked or low contrast'),unstable:tr('Stor bildförändring','Scene changed'),frozen:tr('Frusen bild','Frozen frame'),repeat:tr('Upprepad bild','Repeated frame'),learning:tr('Lär in bakgrund','Learning background'),usable:tr('Analyserar','Analyzing'),strings:tr('Möjligt trassel','Possible tangle'),shift:tr('Möjlig förskjutning','Possible displacement')};
 const box=document.createElement('section');
 box.id='pilot137';box.hidden=true;
 box.innerHTML='<div class="row137"><strong>'+tr('Bildanalys · prov','Camera pilot')+'</strong><button type="button" id="toggle137"></button></div>'+
 '<small id="hint137"></small><div id="health137"></div><div role="alert" id="alarm137" hidden></div>'+
 '<details id="stats137" hidden><summary>'+tr('Jämför kamerorna','Compare cameras')+'</summary>'+
 '<small>'+tr('Markera när du själv såg ett fel, även om ingen varning kom. Ange antal sekunder sedan det började.','Mark observed incidents even if there was no alert. Enter seconds since onset.')+'</small>'+
 '<div class="row137"><label>'+tr('Sekunder','Seconds')+' <input id="ago137" type="number" value="0" min="0" step="1"></label>'+
 '<button type="button" data-mark="strings">'+tr('Trassel','Tangle')+'</button><button type="button" data-mark="shift">'+tr('Lossnat','Detached')+'</button></div>'+
 '<div id="marks137"></div><button type="button" id="undo137">'+tr('Ångra senaste','Undo last')+'</button>'+
 '<label class="review137"><input type="checkbox" id="review137">'+tr('Jag har granskat hela provtiden och markerat alla fel.','I reviewed this entire session and marked all incidents.')+'</label>'+
 '<div id="table137"></div><small>'+tr('Första matchande larm inom 30 s. Frekvens per provtimme. Kort tid ger osäkra värden.','First matching alert within 30 s. Rates use elapsed session hours. Short samples are uncertain.')+'</small>'+
 '<button type="button" id="save137">'+tr('Spara mätvärden','Save metrics')+'</button></details>';
 panel.append(box);
 const btn=el('toggle137'),hint=el('hint137'),stats=el('stats137'),alarm=el('alarm137'),review=el('review137');
 const canvas=document.createElement('canvas');canvas.width=128;canvas.height=96;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 const region=document.createElement('details');
 region.innerHTML='<summary>'+tr('Följ en del per kamera','Watch a part in each view')+'</summary><small>'+tr('Starta provet. Tryck på samma synliga, färdiga bas i varje vy. Referensen gäller från visat lager. Ny tillväxt, rörelse eller skymd sikt kan ge falsklarm. Små delar kan missas.','Start the pilot. Tap the same visible, completed base in each view. Reference starts at the displayed layer. Growth, movement or occlusion may trigger alerts. Tiny parts may be missed.')+'</small>';
 const selected=[null,null],views147=[];
 let trace=[],last147=null,truncated=false;
 for(let i=0;i<2;i++){
  const c=document.createElement('canvas'),note=document.createElement('small');
  c.width=128;c.height=96;c.style.cssText='display:block;width:100%;max-width:320px;cursor:crosshair';
  region.append(c,note);views147.push({c,note});
  c.onclick=e=>{
   if(!timer||!visible()||!last147||performance.now()-last147.at>1800||!last147.ok[i]||!last147.layer)return;
   const b=c.getBoundingClientRect(),x=Math.floor((e.clientX-b.left)*16/b.width)-1,y=Math.floor((e.clientY-b.top)*12/b.height)-2;
   if(x<0||x>=14||y<0||y>=9)return;
   const k=y*14+x;
   if(session.watch.mark(i,k,last147.frames[i],last147.layer)){
    last147.marks.push([i,k]);selected[i]={x,y,layer:last147.layer};paint147();
   }
  };
 }
 function paint147(){
  for(const [i,{c,note}] of views147.entries()){
   const pen=c.getContext('2d'),v=selected[i];
   pen.clearRect(0,0,128,96);
   note.textContent=names[i]+(v?' · '+tr('referenslager ','reference layer ')+v.layer:'');
   if(!timer||!region.open||!last147?.ok[i]||!last147.layer){note.textContent+=' · '+tr('Väntar på bild och lager','Waiting for image and layer');continue}
   pen.drawImage(images[i],0,0,128,96);
   if(session.describe(pen.getImageData(0,0,128,96).data).hash!==last147.frames[i].hash){
    pen.clearRect(0,0,128,96);last147.ok[i]=false;continue;
   }
   pen.strokeStyle='#fc0';pen.strokeRect(8,16,112,72);
   if(v)pen.strokeRect(8+8*v.x,16+8*v.y,8,8);
  }
 }
 const clear=document.createElement('button'),replay=document.createElement('button'),result=document.createElement('p');
 clear.type=replay.type='button';clear.textContent=tr('Rensa referenser','Clear references');
 clear.onclick=()=>{session?.watch.reset();selected.fill(null);if(last147){last147.clear=true;last147.marks=[]}paint147()};
 replay.textContent=tr('Jämför med och utan markering','Compare with and without marks');
 replay.onclick=()=>{
  if(timer||!review.checked||truncated||trace.length<2){
   result.textContent=tr('Avsluta och granska hela provet först. Högst 600 tidpunkter i minnet.','Stop and review the full session first. Limit of 600 samples in memory.');return;
  }
  result.textContent=[false,true].map(on=>(on?tr('Med','With'):tr('Utan','Without'))+' · '+
   replay147(trace,marks,on).rows.map((r,i)=>names[i]+' '+(r.usableMs?
    [r.delays.map(seconds).join(', ')||'—',r.falsePerHour.toFixed(1)+'/h',r.missed+' '+tr('missade','missed')].join(' · '):'—')).join(' / ')).join(' | ');
 };
 region.append(clear);stats.before(region);stats.append(replay,result);
 region.ontoggle=()=>{if(region.open)paint147()};
 stats.addEventListener('click',e=>{if(e.target!==replay)result.textContent=''});
 const loaded=[null,null],consumed=[null,null];
 let session=null,job,timer,start,end,marks=[],lastReport=0;
 images.forEach((img,i)=>img.addEventListener('load',()=>{
  if(!timer||!visible()||!ctx||img.hidden||!img.naturalWidth||!badges[i].classList.contains('ok'))return;
  const at=performance.now();
  if(loaded[i]&&at-loaded[i].at<450)return;
  // Sample on decode. At the timer tick the next JPEG may already be loading.
  try{
   ctx.drawImage(img,0,0,128,96);
   loaded[i]={at,features:session.describe(ctx.getImageData(0,0,128,96).data)};
  }catch{loaded[i]=null}
  finally{ctx.clearRect(0,0,128,96)}
 }));
 function pixels(img,i,now){
  const fresh=loaded[i];
  if(!fresh||fresh===consumed[i]||now-fresh.at>1800||img.hidden||!badges[i].classList.contains('ok'))return null;
  consumed[i]=fresh;
  return fresh.features;
 }
 function report(){
  return session.report(review.checked&&!timer?marks:null);
 }
 const seconds=n=>(n/1000).toFixed(1)+' s';
 function redraw(){
  if(!session)return;
  const r=report();
  el('marks137').textContent=tr('Markerade fel','Marked incidents')+' · '+marks.length+(marks.length?' · '+labels[marks.at(-1).kind]+' +'+seconds(marks.at(-1).at-start):'');
  el('undo137').disabled=!marks.length;
  const columns=[tr('Vy','View'),tr('Analyserad tid','Usable time'),tr('Larm','Alerts')];
  if(r.reviewed)columns.push(tr('Första träff','First hit'),tr('Falska/h','False/h'),tr('Missade','Missed'));
  el('table137').innerHTML='<table><caption>'+tr('Provtid','Elapsed')+' '+seconds(r.duration)+'</caption><thead><tr>'+columns.map(c=>'<th>'+c+'</th>').join('')+'</tr></thead><tbody>'+r.rows.map((v,i)=>{
   const cells=[names[i],seconds(v.usableMs),v.events.length];
   if(r.reviewed)cells.push(v.delays?.length?seconds(v.delays[0]):'—',v.usableMs?v.falsePerHour?.toFixed(1)??'—':'—',v.usableMs?v.missed??'—':'—');
   return '<tr>'+cells.map(c=>'<td>'+c+'</td>').join('')+'</tr>';
  }).join('')+'</tbody></table>';
 }
 function finish(){
  clearInterval(timer);timer=null;paint147();
  loaded.fill(null);consumed.fill(null);
  btn.textContent=tr('Starta prov','Start pilot');
  hint.textContent=session?tr('Provet avslutat. Granska mätvärdena före nästa prov.','Session ended. Review metrics before the next session.'):tr('Analyserar här när båda vyerna är öppna. Inga bilder sparas. Pausar aldrig skrivaren.','Runs here while both views are open. Saves no images. Never pauses the printer.');
  el('health137').textContent='';review.disabled=false;
  if(session){alarm.hidden=true;redraw()}
 }
 function tick(){
  const now=performance.now();
  if(!visible()||data?.active?.id!==job||now-end>5000||now-start>=8*3600000){finish();return}
  end=now;
  const frames=images.map((img,i)=>pixels(img,i,now));
  const live=run133(),state=last133?.s;
  const layer=live&&state&&state.printFileName===live.file&&Date.now()-last133.at<6000?state.printLayer:null;
  const r=session.tick(end,frames,layer);
  last147={at:end,frames,layer,ok:r.views.map(v=>v.quality==='usable'),marks:[]};
  if(!truncated&&trace.length<600)trace.push(last147);
  else if(!truncated){trace=[];truncated=true}
  if(region.open)paint147();
  el('health137').textContent=r.views.map((v,i)=>names[i]+' · '+labels[v.quality]).join('   /   ');
  if(r.alerts.length){
   alarm.hidden=false;
   alarm.textContent=r.alerts.map(a=>labels[a.kind]+' · '+names[a.source]).join(' / ')+' · '+tr('Kontrollera utskriften nu.','Inspect the print now.');
   const dismiss=document.createElement('button');dismiss.type='button';dismiss.textContent=tr('Dölj','Dismiss');
   dismiss.onclick=()=>alarm.hidden=true;alarm.append(dismiss);
  }
  if(stats.open&&now-lastReport>=3000){lastReport=now;redraw()}
 }
 btn.onclick=()=>{
  if(timer){finish();return}
  if(!visible())return;
  if(session&&!confirm(tr('Ersätta förra provets mätvärden?','Replace the previous session metrics?')))return;
  job=data?.active?.id;session=session137();marks=[];review.checked=false;review.disabled=true;
  stats.hidden=false;alarm.hidden=true;start=end=performance.now();session.tick(start,[null,null]);
  last147=null;selected.fill(null);result.textContent='';truncated=false;
  trace=[{at:start,frames:[null,null],marks:[]}];
  btn.textContent=tr('Avsluta prov','End pilot');
  hint.textContent=tr('Endast lokala varningar här. Kontrollera alltid själv. Provet avslutas när du lämnar dubbelvyn.','Local notices only. Keep supervising. Leaving the dual view ends the session.');
  timer=setInterval(tick,1500);redraw();
 };
 box.querySelectorAll('[data-mark]').forEach(b=>b.onclick=()=>{
  const ago=el('ago137'),value=ago.valueAsNumber,at=end-value*1000;
  if(!Number.isInteger(value)||value<0||at<start){ago.setCustomValidity(tr('Ange hela sekunder inom provtiden.','Use whole seconds within this session.'));ago.reportValidity();return}
  ago.setCustomValidity('');
  marks.push({kind:b.dataset.mark,at});ago.value='0';review.checked=false;redraw();
 });
 el('ago137').oninput=e=>e.target.setCustomValidity('');
 el('undo137').onclick=()=>{marks.pop();review.checked=false;redraw()};
 review.onchange=redraw;stats.ontoggle=redraw;
 el('save137').onclick=()=>{
  const payload={version:137,...report(),labels:marks.map(m=>({...m,at:m.at-start}))};
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}));
  link.download='camera-137.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
 };
 finish();
 return ()=>{box.hidden=!visible();if(box.hidden&&timer)finish()};
}

function cameras130(){
 const video=el('video'),source=el('camera-source'),live=el('live'),frame=el('frame');
 const canPair=source&&C5.secondaryCamera&&source.querySelector('option[value="camera-secondary"]')&&!el('pause').disabled;
 const panel=document.createElement('div');
 panel.id='cameras130';video.before(panel);panel.append(video);
 const clearOld=()=>{
  if(!live.classList.contains('ok'))frame.hidden=true;
 };
 new MutationObserver(clearOld).observe(live,{attributes:true,attributeFilter:['class'],childList:true});
 function recovery(target,indicator,connect){
  const button=document.createElement('button');
  button.type='button';button.className='recover153';
  button.textContent=document.documentElement.lang.startsWith('en')?'Reconnect camera':'Återanslut kamera';
  const display=()=>{button.hidden=paused||indicator.classList.contains('ok')};
  button.onclick=()=>{if(!paused&&!document.hidden)connect()};
  target.append(button);
  new MutationObserver(display).observe(indicator,{attributes:true,childList:true});
  display()
 }
 recovery(video,live,play);
 if(!canPair)return ()=>{if(grid.hidden&&video.classList.contains('expanded'))el('expand').click()};
 source.hidden=true;
 panel.insertAdjacentHTML('afterbegin','<div id="views130" role="group" aria-label="Kameravy"><button data-view130="camera">Skrivaren</button><button data-view130="camera-secondary">Kamera 2</button><button data-view130="both">Båda</button></div>');
 panel.insertAdjacentHTML('beforeend','<section class="video" id="side130" hidden><img id="image130" alt="Kamera 2" hidden><span class="badge" id="status130">Ansluter…</span><div class="tools"><button id="solo130">Visa bara Kamera 2</button><button id="expand130" aria-label="Helskärm för Kamera 2">'+el('expand').innerHTML+'</button></div></section>');
 const side=el('side130'),image=el('image130'),status=el('status130'),buttons=[...el('views130').children];
 const label=document.createElement('span');
 label.className='source130';video.append(label);
 side.insertAdjacentHTML('beforeend','<span class="source130">Kamera 2</span>');
 let choice='camera',connection=null,url='',retryTimer,delay=1500,leaving=false;
 function message(text,ok=false){
  if(status.textContent!==text)status.textContent=text;
  status.classList.toggle('ok',ok);
  if(!ok){image.hidden=true;image.removeAttribute('src');if(url)URL.revokeObjectURL(url);url=''}
 }
 function wanted(){
  return choice==='both'&&!paused&&!document.hidden&&!leaving&&!grid.hidden&&!video.classList.contains('expanded');
 }
 async function startSide(){
  if(!wanted()||connection)return;
  const c=connection=new AbortController();
  let timer;
  function reset(){clearTimeout(timer);timer=setTimeout(()=>c.abort(),11000)}
  reset();message('Ansluter…');
  try{
   const res=await fetch('/creator5/camera-secondary',{headers,signal:c.signal,cache:'no-store'});
   if(!res.ok)throw Error();
   const reader=res.body.getReader(),head=new Uint8Array(4);
   let count=0,packet=null;
   while(wanted()&&connection===c){
    const {value,done}=await reader.read();
    if(done||connection!==c||c.signal.aborted)break;
    // A chunk can split the header or contain several complete JPEGs.
    for(let i=0;i<value.length;){
     const out=packet||head,n=Math.min(value.length-i,out.length-count);
     out.set(value.subarray(i,i+n),count);i+=n;count+=n;
     if(count!==out.length)continue;
     count=0;
     if(!packet){
      const size=new DataView(head.buffer).getUint32(0);
      if(size<4||size>3000000)throw Error();
      packet=new Uint8Array(size);continue;
     }
     if(packet[0]!==255||packet[1]!==216||packet.at(-2)!==255||packet.at(-1)!==217)throw Error();
     const old=url;
     url=URL.createObjectURL(new Blob([packet],{type:'image/jpeg'}));packet=null;
     image.src=url;image.hidden=false;if(old)URL.revokeObjectURL(old);
     message('Live',true);delay=1500;reset();
    }
   }
  }catch{/* Independent retries keep the printer camera available. */}
  finally{
   clearTimeout(timer);c.abort();
   if(connection===c){
    connection=null;message('Ingen kontakt · försöker igen');
    if(wanted()){retryTimer=setTimeout(()=>{retryTimer=null;startSide()},delay);delay=Math.min(delay*2,30000)}
   }
  }
 }
 image.onerror=()=>{if(url)connection?.abort()};
 function resetSide(){
  clearTimeout(retryTimer);retryTimer=null;
  connection?.abort();connection=null;delay=1500;
  message(paused?'Bild pausad':'Ansluter…');
 }
 recovery(side,status,()=>{resetSide();sync()});
 window.addEventListener('offline',resetSide);
 window.addEventListener('online',()=>{if(wanted()&&!connection){resetSide();sync()}});
 const pilotSync=pilot137(panel,[frame,image],[live,status],()=>wanted()&&!side.classList.contains('expanded'));
 function sync(){
  pilotSync();
  const both=choice==='both';
  side.hidden=!both;panel.classList.toggle('dual130',both);
  label.textContent=choice==='camera-secondary'?'Kamera 2':'Skrivaren';
  el('pause').textContent=paused?'Visa live':both?'Pausa bilder':'Pausa bild';
  el('pause').setAttribute('aria-label',paused?'Visa live':both?'Pausa båda kamerabilderna':'Pausa kamerabilden');
  if(wanted()){if(!retryTimer)startSide();return}
  resetSide()
 }
 function select(value){
  choice=buttons.some(b=>b.dataset.view130===value)?value:'camera';
  for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.view130===choice));
  const primary=choice==='camera-secondary'?choice:'camera';
  // Release the second feed before switching the main viewer to Kamera 2.
  if(choice!=='both')sync();
  if(source.value!==primary){source.value=primary;source.dispatchEvent(new Event('change'))}
  if(choice==='both')sync();
  try{localStorage.setItem('c5-view130',choice)}catch{}
 }
 for(const b of buttons)b.onclick=()=>select(b.dataset.view130);
 function zoom(on){
  side.classList.toggle('expanded',on);pilotSync();
  document.body.style.overflow=on?'hidden':'';
  el('expand130').setAttribute('aria-label',on?'Stäng helskärm':'Helskärm för Kamera 2');
 }
 el('expand130').onclick=()=>zoom(!side.classList.contains('expanded'));
 el('solo130').onclick=()=>{zoom(false);select('camera-secondary');buttons[1].focus()};
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&side.classList.contains('expanded'))zoom(false)});
 el('pause').addEventListener('click',sync);
 new MutationObserver(sync).observe(video,{attributes:true,attributeFilter:['class']});
 document.addEventListener('visibilitychange',sync);
 window.addEventListener('pagehide',()=>{leaving=true;stop();sync()});
 window.addEventListener('pageshow',()=>{if(leaving){leaving=false;if(!ctrl)play();sync()}});
 try{choice=localStorage.getItem('c5-view130')||choice}catch{}
 select(choice);
 return ()=>{
  if(grid.hidden){
   if(side.classList.contains('expanded'))zoom(false);
   if(video.classList.contains('expanded'))el('expand').click();
  }
  sync()
 };
}
// 13.0 · Presentation only. Never infer material consumed from time or layer %.
const card130=el('jobcard'),title130=card130.querySelector('.eyebrow');
document.querySelector('header .title small').textContent='AlberiQ 3D Pro · 15.7';
document.title='Creator 5 Pro · AlberiQ 15.7';
rightStack.prepend(card130);
card130.querySelector('.timing small').textContent='Beräknad tid kvar';
card130.insertAdjacentHTML('beforeend','<div id="metrics130"></div><div id="guide130"><p id="tip130"></p><button id="next130" hidden></button></div>');
const open130=target=>{setTab(target);scroller().scrollTo(0,0)};
el('next130').onclick=()=>{folder100='queue';open130(el('next130').dataset.dest)};
function fold130(node,text){
 const d=document.createElement('details');
 d.className='fold130';d.innerHTML='<summary>'+esc(text)+'</summary>';
 node.prepend(d);d.append(...[...node.children].filter(child=>child!==d));
}
fold130(graphs,'Mätkurvor');
fold130(el('profile'),'Utskriftsinställningar');
function overview130(){
 el('controls').inert=!C5.control||!state||document.body.classList.contains('stale');
 const s=state||{};
 const status=globalThis.C5Display.statusOf(state,document.body.classList.contains('stale'));
 const {old,pausedJob,printing,fault,done,idle,active,mode}=status;
 const {job,run,e,measured,priced,grams,queue}=globalThis.C5Display.metrics(s,data,active,overviewUnavailable,Date.now());
 grid.dataset.mode=mode;
 card130.classList.toggle('paused130',pausedJob);
 card130.classList.toggle('empty',!active);
 const button=el('next130');
 const next=globalThis.C5Display.nextStep(status,data,queue,overviewUnavailable);
 button.hidden=next.hidden;
 button.dataset.dest=next.dest;
 button.textContent=next.text;
 let tip='';
 title130.textContent=({unknown:'Kontakt saknas',working:'Pågående utskrift',attention:'Behöver din uppmärksamhet',finished:'Avslutat jobb',idle:'Nästa utskrift',other:'Skrivarstatus'})[mode];
 if(old){
  el('name').textContent='Väntar på skrivarstatus';el('state').textContent='Okänd';el('state').classList.remove('ok');
  tip='Kontrollera anslutningen. Temperaturer och reglage kan visa äldre värden.';
 }else if(fault)tip='Kontrollera skrivarens display och jobbets status på plats.';
 else if(pausedJob)tip='Kontrollera orsaken på displayen och att filamentet löper fritt innan du återupptar.';
 else if(done)tip='Kontrollera resultatet och registrera ditt omdöme i historiken.';
 else if(idle){el('name').textContent='Inget aktivt jobb';tip=data?.cooldown?'Avsvalning pågår.':''}
 else if(printing&&!s.printLayer)tip='Sluttiden visas när utskriften har börjat.';
 if(active&&s.doorStatus==='open')tip+=' Luckan rapporteras öppen.';
 const cell=(label,v)=>'<div><small>'+label+'</small><strong>'+esc(v)+'</strong></div>';
 const m=el('metrics130');
 m.hidden=!active;
 if(active){
  if(!printing||!Number.isFinite(s.estimatedTime)||s.estimatedTime<=0){el('left').textContent='—';el('eta').textContent='—'}
  const markup=cell('Planerad vikt',Number.isFinite(grams)?fmt(grams)+' g':'—')+
   cell(measured&&e.partial?'Delmätning':'El hittills',measured?fixed(e.kWh)+' kWh':'—')+
   cell('Elkostnad',priced?fixed(run.electricity,2)+' kr':'—');
  const foot=(!measured?'Inväntar mätdata':e.partial?'Ofullständig elmätning':!priced?'Elpris saknas':'')||
   (Number.isFinite(job?.cost)?'Planerat material + el hittills ≈ '+fixed(job.cost+run.electricity,2)+' kr':'Materialpris saknas');
  const html=markup+'<small>'+esc(foot)+'</small>';
  if(m.innerHTML!==html)m.innerHTML=html;
 }
 const brief=el('brief130');
 brief.hidden=!active||pausedJob||fault;
 if(!brief.hidden)brief.textContent=[el('pct').textContent,el('left').textContent==='—'?'':el('left').textContent+' kvar',el('eta').textContent==='—'?'':'Klar ca '+el('eta').textContent].filter(v=>v&&v!=='—').join('  ·  ');
 el('tip130').textContent=tip.trim();el('guide130').hidden=!tip&&button.hidden;
}
window.addEventListener('printer',()=>queueMicrotask(overview130));
new MutationObserver(overview130).observe(document.body,{attributes:true,attributeFilter:['class']});
const syncCameras130=cameras130();
el('cameras130').insertAdjacentHTML('beforeend','<div id="brief130" hidden></div>');
overview130();

// 13.1 · A search result only navigates or opens a review. All machine actions
// remain in the existing command and confirmation handlers.
const findIcon131='<svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.8"/><path d="m16 16 5 5"/></svg>';
const words131=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const matches131=(text,q)=>words131(q).split(/\s+/).every(t=>words131(text).includes(t));
const folderNames131={queue:'Kö',later:'Sparade',removed:'Borttagna',history:'Tidigare filer'};
const lookup131=document.createElement('dialog');
lookup131.id='lookup131';lookup131.setAttribute('aria-labelledby','lookupTitle131');
lookup131.innerHTML='<div class="row"><h2 id="lookupTitle131">Hitta i appen</h2><button type="button" id="dismiss131">Stäng</button></div><label class="findField131">'+findIcon131+'<input type="search" id="query131" autocomplete="off" placeholder="Sök jobb, rulle eller funktion" aria-label="Sök jobb, rulle eller funktion"></label><div id="results131"></div>';
document.body.append(lookup131);
el('sync').insertAdjacentHTML('beforebegin','<button id="find131" title="Sök i appen (Ctrl + K)" aria-label="Sök i appen" aria-haspopup="dialog">'+findIcon131+'</button>');
function pane131(to){
 const pane=el('workspace131');
 if(!pane)return;
 pane.dataset.pane=to;
 for(const b of pane.querySelectorAll('[data-pane131]'))b.setAttribute('aria-pressed',String(b.dataset.pane131===to));
 for(const [selector,name] of [['#queue131','queue'],['#studio44','create'],['.center59','tools']]){
  const target=el('extra').querySelector(selector);
  if(target)target.hidden=to!==name;
 }
}
function go131(tabName,pane,selector){
 if(tab!==tabName||tabName==='queue'&&!el('workspace131')){
  if((el('costEdit')||el('rollform')&&!el('rollform').hidden||el('model')?.files?.length)&&!confirm('Lämna det öppna formuläret utan att spara?'))return;
  open130(tabName)
 }
 if(pane==='queue'&&folder100!=='queue'&&el('jobs')){folder100='queue';el('jobs').innerHTML=jobList()}
 if(pane)pane131(pane);
 scroller().scrollTo(0,0);
 if(!selector)return;
 const target=el('extra').querySelector(selector);
 if(!target){toast('Vyn är inte tillgänglig just nu.');return}
 if(target.tagName==='DETAILS'){target.open=true;target.scrollIntoView({block:'start'});target.querySelector('summary')?.focus({preventScroll:true})}
 else {const parent=target.closest('details');if(parent)parent.open=true;target.click()}
}
const shortcuts131=[
 ['Utskriftskö','jobb sparade kö lista','queue','queue'],
 ['Skiva en modell','fil STL 3MF importera','queue','create','#import130'],
 ['Ny byggplatta','kombinera modeller placera stöd','queue','create','#benchOpen54'],
 ['Flerfärg','färgbyte färger verktyg M1 M2 M3 M4','queue','create','#plan49'],
 ['Utskriftsbibliotek','modeller filer bilder','queue','create','#library55'],
 ['Produkter','product library produktbibliotek','queue','create','#products110'],
 ['Planera med elpris','kvart el kostnad','queue','create','#plan48'],
 ['Produktion','tillverkning','queue','create','#production109'],
 ['Materialrådgivaren','filament materialval','queue','create','#advisor104'],
 ['Smart kö','planering ordning','queue','tools','[data-go59="plan"]'],
 ['Byggplattor','PEI platta','queue','tools','[data-go59="plate"]'],
 ['Kalibreringscenter','strykning ironing flöde finish','queue','tools','[data-go59="cal"]'],
 ['Utskriftsteknik','G-kod acceleration hastighet temperatur','queue','tools','[data-go59="tech"]'],
 ['Fysiska prov','prover jämför','queue','tools','[data-go59="trials"]'],
 ['Underhåll','service','queue','tools','[data-go59="service"]'],
 ['Drift och kamerakvalitet','felsökning','queue','tools','[data-go59="drift"]'],
 ['OpenCreator','firmware kompatibilitet','queue','tools','[data-go59="compat"]'],
 ['Kalibreringsjournal','kalibrera protokoll','queue','tools','[data-go59="log"]'],
 ['Mina rullar','lager väg rulle spill saldo','rolls'],
 ['Lägg till rulle','nytt filament registrera','rolls',null,'#newroll'],
 ['Historik','kostnad bedöm tidigare utskrifter','history'],
 ['Statistik och mätkurvor','elförbrukning analys','history',null,'#stats46'],
 ['Sparade profiler','favoriter','history',null,'#manage53'],
 ['Kameror','live Kamera 2 skrivare kamera','home'],
 ['Notiser och händelser','trassel varningar Kamera 2 logg','events']
];
function results131(){
 const q=el('query131').value.trim(),out=el('results131');out.replaceChildren();
 const add=(name,meta,fn)=>{
  const b=document.createElement('button');b.type='button';
  b.innerHTML='<span>'+esc(name)+'<small>'+esc(meta)+'</small></span><span aria-hidden="true">›</span>';
  b.onclick=()=>{lookup131.close();fn()};out.append(b)
 };
 if(data&&q){
  for(const j of data.jobs.filter(j=>matches131([j.model,j.material,j.job,...(j.tools||[]).map(t=>t.name)].join(' '),q)).slice(0,12)){
   add(j.model,(folderNames131[j.folder100||'queue']||'Utskrift')+' · '+j.stage+' · '+j.time,()=>review44(j.job))
  }
  for(const r of data.history.filter(r=>matches131([r.name,r.outcome,data.printResults?.[r.id]?.note].join(' '),q)).slice(0,6)){
   add(r.name,'Historik · '+(r.start?dt(r.start)+' · ':'')+(r.outcome||'Slutstatus saknas'),()=>{
    if(el('costEdit'))return toast('Spara eller avbryt den öppna ändringen först.');
    go131('history');if(tab!=='history')return;
    if(monthly)el('report').querySelector('[data-report=jobs]').click();
    const card=[...document.querySelectorAll('#report .bill')].find(a=>a.dataset.historyId===String(r.id));
    if(!card)return toast('Posten finns inte längre.');
    const input=el('report').querySelector('.filter131 input');input.value=r.name;
    el('report').querySelector('.filter131 select').value='all';input.dispatchEvent(new Event('input'));
    if(data.printResults?.[r.id])goal132(4);
    card.tabIndex=-1;card.focus();card.scrollIntoView({block:'center'});
   })
  }
  for(const r of data.rolls.filter(r=>matches131(r.name+' '+r.type+(position(r.id)?' M'+position(r.id):''),q)).slice(0,10)){
   add(r.name,'Filament · '+fmt(r.remaining)+' g kvar',()=>careDialog54(r))
  }
 }
 if(data){
  if(matches131('Mobiltest Mobile check Safari',q))add(label134('Mobiltest','Mobile check'),'13.2',study132);
  if(matches131('Bildjämförelse Camera timeline kameror',q))add(label134('Bildjämförelse','Camera timeline'),'13.3',inspect133);
 }
 for(const [title,terms,page,pane,selector] of shortcuts131){
  if(matches131(title+' '+terms+' '+C5.translateLabel(title),q)&&(!selector||data)&&(pane!=='tools'||data?.center59))add(title,tabs[page]+(pane==='create'?' · Skapa':pane==='tools'?' · Verktyg':''),()=>go131(page,pane,selector))
 }
 if(!out.children.length)out.innerHTML='<p>Inga träffar. Prova modellnamn, färg eller funktion.</p>';
}
el('find131').onclick=()=>{
 el('query131').value='';results131();lookup131.showModal();el('query131').focus()
};
el('dismiss131').onclick=()=>lookup131.close();
el('query131').oninput=results131;
el('query131').onkeydown=e=>{if(e.key==='ArrowDown'||e.key==='Enter'){e.preventDefault();el('results131').querySelector('button')?.focus()}};
lookup131.addEventListener('keydown',e=>{
 if(e.key==='Escape'){e.preventDefault();e.stopPropagation();lookup131.close();return}
 if(!e.target.closest('#results131')||!['ArrowDown','ArrowUp'].includes(e.key))return;
 e.preventDefault();(e.key==='ArrowUp'?e.target.previousElementSibling||el('query131'):e.target.nextElementSibling)?.focus()
});
document.addEventListener('keydown',e=>{
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!document.querySelector('dialog[open],.video.expanded')){
  e.preventDefault();el('find131').click()
 }
});
el('extra').addEventListener('click',e=>{
 const pane=e.target.closest('[data-pane131]')?.dataset.pane131;
 if(pane)pane131(pane);
});
function queueShell131(){
 const x=el('extra'),jobs=el('jobs').closest('section');
 jobs.id='queue131';
 const bar=document.createElement('div');bar.id='workspace131';
 bar.innerHTML='<div class="row"><h2>Utskrifter</h2><button id="quickCreate131" class="prime">＋ Nytt jobb</button></div><div class="switch131" role="group" aria-label="Utskrifter"><button data-pane131="queue">Mina jobb</button><button data-pane131="create">Skapa</button><button data-pane131="tools">Verktyg</button></div>';
 x.prepend(bar);bar.after(jobs);
 jobs.querySelector('h2').remove();
 const importBox=el('import130');
 el('studio44').querySelector('.row').after(importBox);
 el('quickCreate131').onclick=()=>{pane131('create');importBox.open=true;importBox.querySelector('summary').focus({preventScroll:true})};
 const tools=x.querySelector('.center59');
 if(tools){
  tools.setAttribute('aria-label','Verktyg');
 }else bar.querySelector('[data-pane131="tools"]').hidden=true;
 pane131('queue');
}
function queueItem131(j,ready,details,actions){
 const t=j.tools?.length?j.tools:[{slotId:j.spool?1:null,name:data.rolls.find(x=>x.id===j.spool)?.name||j.material}];
 const color=t.map(v=>'<span>'+esc((v.slotId?'M'+v.slotId+' · ':'')+(v.name||j.material||'Filament saknas'))+'</span>').join('');
 const issue=ready&&(!j.enough||!j.placement);
 return '<article class="job131"><div class="top131">'+pic('/creator5/preview/'+j.job)+'<div><small class="tag131">'+esc(j.stage)+'</small><h3>'+esc(j.model)+'</h3><div class="jobNums131">'+esc(j.time)+' · '+fmt(j.grams)+' g · '+kr(j.cost)+'</div></div></div><div class="materials131">'+color+'</div>'+
  (j.pauseLayer?'<p class="warn43">Planerad paus vid '+fmt(j.pauseZ)+' mm</p>':'')+
  (issue?'<p class="warn43">'+[!j.placement?'Kontrollera rullplacering och diameter.':'',!j.enough?'För lite filament på vald rulle.':''].join(' ')+'</p>':'')+
  (j.contact58?.risk?'<p class="warn43">Kontrollera fästet på första lagret.</p>':'')+
  '<button class="prime review131" data-review="'+j.job+'">Granska jobb</button>'+
  '<details><summary>Inställningar och fler val</summary><small>'+esc(qualityLabel(j))+'</small>'+details+actions+'</details></article>'
}

// Keep search/filter state through the existing history refresh, including focus.
function filter131(host,items,rows,labels,prompt,key){
 const prev=host.dataset.filterKey===key?host.querySelector('.filter131'):null;
 if(prev)prev.remove();
 const box=document.createElement('div');box.className='filter131';
 box.innerHTML='<label class="findField131">'+findIcon131+'<input type="search" aria-label="'+esc(prompt)+'" placeholder="'+esc(prompt)+'"></label><select aria-label="Filtrera '+esc(key)+'">'+labels.map(([id,n])=>'<option value="'+id+'">'+esc(n)+'</option>').join('')+'</select><small aria-live="polite"></small>';
 const input=box.querySelector('input'),select=box.querySelector('select');
 const run=()=>{
  let count=0;
  items.forEach((card,i)=>{
   const [label,flags]=rows[i];
   const keep=card.contains(el('costEdit'))||((select.value==='all'||flags.includes(select.value))&&matches131(label,input.value));
   card.hidden=!keep;if(keep)count++
  });
  box.querySelector('small').textContent=count?count+' av '+items.length+' visas':'Inga träffar. Ändra sökningen eller filtret.';
 };
 input.oninput=select.onchange=run;
 items[0].before(box);host.dataset.filterKey=key;
 return {run,input,select}
}
function report131(list,old){
 if(monthly||!list.length)return;
 const report=el('report'),articles=[...report.querySelectorAll('article.bill')];
 if(articles.length!==list.length)return;
 const rows=list.map((r,i)=>{
  const outcome=data.printResults?.[r.id],grade=outcome?.grade;
  const article=articles[i];article.dataset.historyId=r.id;
  const info=document.createElement('div');info.className='historyHead131';
  const assessed=['Godkänd','Misslyckad','Delvis lyckad'].includes(grade);
  const state=!r.outcome?'active':assessed?grade==='Godkänd'?'approved':'issue':'unrated';
  info.dataset.grade=state;info.textContent=!r.outcome?'Pågår':assessed?grade:'Ej bedömd';
  article.prepend(info);
  const details=document.createElement('details');details.className='moreHistory131';details.innerHTML='<summary>Kostnader och fler val</summary>';
  const main=article.querySelector(':scope > .item');
  const buttons=document.createElement('div');buttons.className='actions';
  for(const node of article.querySelectorAll('[data-movie],[data-result64]'))buttons.append(node);
  const amount=article.querySelector(':scope > .row');
  const verdict=article.querySelector('.verdict131');
  for(const node of [...article.children]){
   if(![info,main,amount,verdict].includes(node))details.append(node)
  }
  if(buttons.children.length)article.append(buttons);
  if(r.outcome){
   details.open=old.open.has(String(r.id));details.dataset.record=r.id;
   article.append(details)
  }else article.append(...[...details.children].slice(1));
  return [[r.name,r.file,grade,r.outcome,outcome?.note,...(r.tools||[]).map(t=>t.name)].join(' '),[state,...(r.outcome&&r.outcome!=='Klar'?['interrupted']:[])]]
 });
 const {input,select,run}=filter131(report,articles,rows,[['all','Alla resultat'],['unrated','Ej bedömda'],['approved','Godkända'],['issue','Helt eller delvis misslyckade'],['interrupted','Avbrutna eller osäkra']],'Sök jobb eller anteckning','historik');
 input.value=old.query;select.value=old.choice;run();
 if(old.focus){input.focus({preventScroll:true});input.setSelectionRange(old.start,old.end)}
}
function oldReport131(){
 const q=el('report')?.querySelector('.filter131 input');
 return {query:q?.value||'',focus:q===document.activeElement,start:q?.selectionStart,end:q?.selectionEnd,choice:el('report')?.querySelector('.filter131 select')?.value||'all',
 open:new Set([...document.querySelectorAll('#report details[data-record][open]')].map(e=>e.dataset.record))}
}
function rolls131(list){
 const base=el('rollList131'),stock=el('stock42'),slots=el('heads43');
 const rows=[...base.querySelectorAll(':scope > .item')];
 const heading=base.querySelector('h2');heading.textContent='Mina rullar';
 const note=base.querySelector('p');base.append(note);
 slots.after(base);base.before(el('rollform'));
 const link=document.createElement('button');link.type='button';link.textContent='Visa alla rullar';link.onclick=()=>base.scrollIntoView({block:'start'});
 stock.querySelector('.actions').append(link);
 if(!rows.length){base.insertAdjacentHTML('beforeend','<p>Inga registrerade rullar ännu.</p>');return}
 if(rows.length!==list.length)return;
 const search=list.map((r,i)=>{
  const flags=[],n=position(r.id);
  if(n)flags.push('mounted');
  if(r.remaining<=0)flags.push('empty');else flags.push('stock');
  if(r.remaining>0&&info54(r).low)flags.push('low');
  const cell=rows[i].lastElementChild,more=document.createElement('details');
  more.innerHTML='<summary>Hantera rullen</summary>';
  const actions=cell.querySelector('.actions'),edit=cell.querySelector('[data-edit]');
  if(actions&&edit){more.append(actions,edit);cell.append(more)}
  const b=cell.querySelector('[data-care54]');
  if(b)b.className='rollInfo131';
  return [[r.name,r.type,n?'M'+n:''].join(' '),flags]
 });
 const f=filter131(base,rows,search,[['all','Alla rullar'],['mounted','Monterade'],['stock','I lager'],['low','Lågt saldo'],['empty','Slut']],'Sök färg, material eller M1–M4','filament');
 f.run()
}
function review131(box,j){
 const segment=box.querySelector(':scope > .segments'),image=el('plate44'),layers=el('layer44');
 const top=document.createElement('div');top.className='summary131';
 top.innerHTML=[['Tid',j.time],['Material',fmt(j.grams)+' g'],['Filament',kr(j.cost)]].map(([label,v])=>'<div><small>'+label+'</small><b>'+esc(v)+'</b></div>').join('');
 if(segment&&image&&layers){
  const first=box.firstElementChild;
  first.after(top,segment,image,layers);
  const step=document.createElement('div');step.className='steps131';
  const targets=new Set([1,...(j.timeline||[]).slice(1,5).map(t=>t[0]),j.layers]);
  for(const k of targets){
   if(!Number.isInteger(k)||k<1||k>j.layers)continue;
   const b=document.createElement('button');b.type='button';b.textContent=k===1?'Första':k===j.layers?'Sista':'Byte vid '+k;
   b.onclick=()=>{const range=layers.querySelector('input[type=range]');range.value=k;range.dispatchEvent(new Event('input'))};
   step.append(b);
  }
  layers.querySelector('input[type=range]').after(step);
 }
 const issues=[];
 if(data.active&&['Förberedd','Överförd'].includes(j.stage))issues.push('Skrivaren kör redan ett jobb.');
 if(!j.placement||!j.tools&&mounted(1)?.id!==j.spool)issues.push('Kontrollera rullarnas plats och diameter.');
 if(!j.enough)issues.push('Kontrollera mängden filament på valda rullar.');
 const warn=el('reviewTech120')?.previousElementSibling;
 if(warn?.classList.contains('warn43')&&issues.length){warn.textContent=issues.join(' ');top.after(warn)}
}
function overviewNav131(){
 const jump=document.createElement('button');jump.id='running131';jump.hidden=true;
 jump.onclick=()=>go131('home');el('extra').before(jump);
 const quick=document.createElement('div');quick.id='idle131';quick.hidden=true;
 quick.innerHTML='<button>Skapa nytt jobb</button><button>Visa filament</button>';el('guide130').append(quick);
 quick.children[0].onclick=()=>go131('queue','create');quick.children[1].onclick=()=>go131('rolls');
 function sync(){
  const m=grid.dataset.mode;
  quick.hidden=!data||m!=='idle';
  jump.hidden=tab==='home'||!['attention','working','unknown'].includes(m);
  if(!jump.hidden){
   jump.dataset.mode=m;
   const label=[el('state').textContent,m==='working'&&el('pct').textContent!=='—'?el('pct').textContent:'',m==='working'&&el('eta').textContent!=='—'?'Klar ca '+el('eta').textContent:''].filter(Boolean).join(' · ');
   if(jump.textContent!==label)jump.textContent=label;
  }
 }
 new MutationObserver(sync).observe(grid,{attributes:true,attributeFilter:['hidden','data-mode']});
 sync();
}
overviewNav131();
const overviewUnavailable134=()=>overviewUnavailable;
// 13.2–13.4. The workspace only reads existing dashboard data and visible images.
const label134=(sv,en)=>document.documentElement.lang.startsWith('en')?en:sv;
const slot134=n=>Number.isInteger(n)&&n>=1&&n<=4?'M'+n:'—';
function change134(j){
 const path=j.timeline||[];
 const i=path.findIndex(([l,t],k)=>k>0&&Number.isInteger(l)&&l>0&&l<=j.layers&&Number.isInteger(t)&&Number.isInteger(path[k-1][1])&&path[k-1][1]!==t);
 if(i<1)return;
 return {layer:path[i][0],slots:[path[i-1][1],path[i][1]].map(t=>slot134(j.tools?.find(x=>x.toolId===t)?.slotId))};
}
function pair134(frames,id,at,side){
 if(!Number.isSafeInteger(id)||!Number.isFinite(at)||at<=0)return null;
 const match=frames.filter(x=>x.id===id&&x.side===side&&Math.abs(at-x.at)<=15000)
  .sort((a,b)=>Math.abs(a.at-at)-Math.abs(b.at-at)||a.at-b.at)[0];
 return match?{...match,offset:match.at-at,late:Math.abs(match.at-at)>3000}:null;
}
function previous134(j,all){
 const digest=x=>/^[0-9a-f]{64}$/.test(x?.pathHash||x?.sha256)?x.pathHash||x.sha256:null;
 const matches=[];
 for(const h of all.history){
  if(!h.outcome||!h.file)continue;
  const rows=all.jobs.filter(p=>p.filename===h.file);
  const old=rows.length===1?rows[0]:null,r=all.printResults?.[h.id];
  if(!old||r?.hash&&r.hash!==digest(old))continue;
  const exact=!!digest(j)&&digest(j)===digest(old);
  const source=j.sources55?.length&&j.sources55.every(k=>/^[0-9a-f]{64}$/.test(k))&&JSON.stringify(j.sources55)===JSON.stringify(old.sources55);
  const name=j.model?.trim()&&j.model.trim().toLowerCase()===old.model?.trim().toLowerCase();
  if(!exact&&!source&&!name)continue;
  matches.push({old,h,r,rank:exact?0:source?1:2});
 }
 // Latest comparable run first, with previous failure and assessment independently retained.
 const byTime=(a,b)=>(b.h.start||0)-(a.h.start||0);
 const related=matches.sort(byTime);
 const trusted=related.filter(m=>m.rank<2);
 const pool=trusted.length?trusted:related;
 return [...new Set([pool[0],pool.find(m=>m.h.outcome!=='Klar'||m.r&&m.r.grade!=='Godkänd'),pool.find(m=>m.r),pool.find(m=>!m.rank)])].filter(Boolean);
}
function changes134(a,b){
 const map=j=>(j.tools?.length?j.tools:j.spool?[{slotId:1,spool:j.spool}]:[]).map(t=>[t.toolId??0,t.slotId,t.spool,t.fileColor,t.slotColor]).sort((x,y)=>x[0]-y[0]);
 const entries=[
 ['Lager','Layer','layer_mm',' mm'],['Munstycke','Nozzle','nozzle_C',' °C'],['Platta','Bed','bed_C',' °C'],
 ['Stöd','Support','support'],['Profil','Profile','quality'],['Yta','Finish','surface60'],['Byten','Changes','changes'],
 ['Lagerantal','Layers','layers'],['Torn','Tower','width',' mm'],['Fästkant','Brim','brim']];
 const delta=[];
 let known=0;
 for(const [sv,en,k,u=''] of entries){
  if(a[k]==null||b[k]==null||[a[k],b[k]].some(v=>typeof v==='object'))continue;
  known++;
  const fmt=v=>typeof v==='boolean'?(v?label134('Ja','Yes'):label134('Nej','No')):String(v)+u;
  if(a[k]!==b[k])delta.push(label134(sv,en)+' '+fmt(a[k])+' → '+fmt(b[k]));
 }
 if(map(a).length&&map(b).length&&JSON.stringify(map(a))!==JSON.stringify(map(b)))delta.push(label134('Ändrad rulle, färg eller verktygsplacering','Roll, color or tool mapping changed'));
 if(a.recipe&&b.recipe&&JSON.stringify(a.recipe)!==JSON.stringify(b.recipe))delta.push(label134('Ändrat recept. Jämför G-kod för detaljer.','Recipe changed. Compare G-code for details.'));
 return {delta,known};
}
function parse134(value){
 const s=value||'',m=/^\[O\] ([^\n]*)\n\[H\] ([^\n]*)\n\[A\] ([^\n]*)$/.exec(s);
 return m?m.slice(1):null;
}
function lessons134(job){
 const rows=previous134(job,data);
 const l=label134;
 const title=l('Tidigare försök','Previous attempts');
 if(!rows.length)return '<p class="empty134">'+title+' · '+l('Ingen säker koppling hittades.','No linked run found.')+'</p>';
 const names=[l('Samma banor','Same paths'),l('Samma källfiler','Same source files'),l('Endast namnträff · kontrollera modellen','Name match only · verify the model')];
 return '<div class="lessons134"><b>'+title+'</b>'+rows.map(({old,h,r,rank},i)=>{
  const {delta,known}=changes134(old,job),vals=parse134(advisor146().unpack(r?.note).text);
  const summary=names[rank]+' · '+(h.start?dt(h.start)+' · ':'')+h.outcome+' · '+(r?.grade||l('Ej bedömd','Unrated'));
  const detail=vals?vals.map((v,k)=>'<p><b>'+['Observation',l('Hypotes','Hypothesis'),l('Åtgärd','Action')][k]+'</b> '+esc(v||'—')+'</p>').join(''):r?.note?'<p>'+l('Anteckning','Note')+' · '+esc(visible146(r.note))+'</p>':'';
  return '<details '+(!i||h.outcome!=='Klar'||r&&r.grade!=='Godkänd'?'open':'')+'><summary>'+esc(summary)+'</summary>'+detail+
   '<small>'+l('Jämförda fält','Fields compared')+' · '+known+'</small>'+
   (delta.length?'<ul>'+delta.map(v=>'<li>'+esc(v)+'</li>').join('')+'</ul>':'<p>'+l('Inga synliga skillnader i tillgängliga fält.','No differences visible in available fields.')+'</p>')+'</details>';
 }).join('')+'<small>'+l('Saknade värden jämförs inte. Kontrollera fil, rullar och platta separat.','Missing values are skipped. Verify the file, spools and plate separately.')+'</small></div>';
}
// Support geometry is advisory. Never change selection, settings or launch checks.
// 13.6 · Compare only trials from the current input. No queue or start action.
// 14.9–15.0. Alternatives use full server trial results, never scale an existing estimate.
function plans149(items,mode,locked,support,fixed){
 const ids=items.map((_,i)=>i),plan=support?'support':null;
 const part=(i,turn=false)=>({...items[i],angle:(items[i].angle+(turn?90:0))%360});
 const trials=[{kind:'base',mode,plan,ids,parts:ids.map(i=>part(i))}];
 if(!fixed&&mode!=='plus')for(const q of ['premium','standard','quick']){
  if(q!==mode)trials.push({...trials[0],mode:q,kind:q});
 }
 if(!locked&&items.every(p=>p.x===null&&p.y===null)){
  trials.push({kind:'turn',mode,plan,ids,parts:ids.map(i=>part(i,true))});
  if(!support&&items.length>1)trials.push({...trials[0],kind:'pack',plan:'pack'});
 }
 if(new Set(items.map(p=>p.tool)).size>1){
  const order=[...ids].sort((a,b)=>items[a].tool-items[b].tool);
  if(order.every((i,k)=>i===k))order.reverse();
  trials.push({kind:'order',mode,plan,ids:order,parts:order.map(i=>part(i))});
 }
 if(ids.length>1)for(const i of ids)trials.push({kind:'solo',mode,plan,ids:[i],parts:[part(i)]});
 return trials;
}
function compare149(trials,n,db){
 const signatures=new Map(),rows=[],skipped=[],singles=[];
 function summarize(list,kind){
  const stock=new Map(),flags=new Set();
  const metrics=list.map(t=>t.metrics);
  for(const t of list){
   t.metrics.risk.forEach(k=>flags.add(k));
   for(const r of t.x.info.rolls){
    const v=stock.get(r.id)||{available:Infinity,grams:0};
    v.available=Math.min(v.available,r.remaining+r.grams);v.grams+=r.grams;stock.set(r.id,v);
   }
  }
  for(const v of stock.values())if(v.available-v.grams<Math.max(2,Math.ceil(v.grams*5)/100))flags.add('stock');
  const sum=vs=>vs.every(Number.isFinite)?vs.reduce((a,b)=>a+b,0):null;
  const row={kind,list,mode:list[0].mode,risk:[...flags],cost:sum(list.map(t=>t.x.info.cost))};
  for(const k of ['seconds','grams','loss','changes','actual','used','wh'])row[k]=sum(metrics.map(m=>m[k]));
  rows.push(row);
 }
 for(const t of trials){
  const m=metrics136(t.x,t.ids.length,db);
  const ok=m&&t.ids.every((id,i)=>{
   const p=t.x.parts136[i],q=t.parts[i];
   return p.tool===q.tool&&p.angle===q.angle&&(!signatures.has(id)||signatures.get(id)===p.source);
  });
  if(!ok){skipped.push(t);continue}
  t.ids.forEach((id,i)=>signatures.set(id,t.x.parts136[i].source));
  const h=m.completed;
  m.used=h?.used;m.wh=h?.energy?.last&&!h.energy.partial&&Number.isFinite(h.energy.kWh)?1000*h.energy.kWh:null;
  t.metrics=m;
  if(t.kind==='solo')singles.push(t);
  else if(t.ids.length===n)summarize([t],t.kind);
 }
 if(singles.length===n&&new Set(singles.flatMap(t=>t.ids)).size===n)summarize(singles,'split');
 return {rows,skipped};
}
function rank150(rows){
 const valid=rows.filter(v=>!v.risk.some(k=>['partial','gap','stock','support','review'].includes(k)));
 const price=v=>v.cost+v.schedule.current;
 const complete=valid.every(v=>Number.isFinite(v.cost)&&Number.isFinite(v.schedule?.current));
 const rank=fn=>[...valid].sort((a,b)=>fn(a)-fn(b)||a.seconds-b.seconds)[0];
 const fast=rank(v=>v.seconds);
 const least=rank(v=>v.grams);
 const premium=rank(v=>['plus','premium','standard','quick'].indexOf(v.mode));
 const balanced=rank(v=>v.seconds/fast.seconds+v.grams/least.grams+v.changes*.02+v.risk.length*.5);
 const safe=rank(v=>v.risk.length*1000+v.changes+(v.kind==='split'?0:5));
 return [premium,balanced,fast,complete?rank(price):null,safe];
}
function result150(host,result){
 const l=label134,{rows,skipped}=result,winners=rank150(rows);
 const label={base:l('Ditt val','Original'),standard:'Standard',quick:l('Snabb','Quick'),premium:'Premium',plus:'Premium Plus',turn:'+90°',pack:l('Packad','Packed'),order:l('Färgordning','Color order'),split:l('Separata','Separate'),solo:l('Enskild','Individual')};
 const flag={gap:l('Avstånd','Spacing'),partial:l('Underlag saknas','Incomplete'),support:l('Stödåtkomst','Support access'),past:l('Tidigare fel','Past issue'),review:l('Granskning','Review'),thin:l('Smal fot','Thin base'),span:l('Spännvidd','Span'),stock:l('Rullreserv','Spool reserve')};
 const goals=['Premium',l('Balans','Balanced'),l('Snabb','Fast'),l('Ekonomi','Economy'),l('Försiktig','Conservative')];
 const num=(v,u)=>Number.isFinite(v)?fmt(v)+u:'—';
 const name=r=>label[r.kind]+' · '+label[r.mode];
 const add=(parent,s,tag='p')=>{const el=document.createElement(tag);el.textContent=s;parent.append(el);return el};
 host.replaceChildren();
 add(host,l('Provskivningar · inga startbeslut','Slice trials · operator review required'),'h3');
 add(host,l('Premium prioriterar vald kvalitetsnivå. Balans väger relativ tid och vikt lika, +0,02 per byte och +0,5 per risktyp. Snabb väljer kortast tid. Ekonomi jämför material och el nu om alla priser finns. Försiktig prioriterar färre risktyper, sedan byten med fem poängs fördel för separata jobb.','Premium prefers higher quality settings. Balanced adds relative time and mass, 0.02 per change and 0.5 per risk type. Fast minimizes time. Economy uses material and current energy if all priced. Conservative favors fewer risk types, then fewer changes with five points off for splits.'),'small');
 for(const [i,w] of winners.entries()){
  add(host,goals[i]+' · '+(w?name(w)+' · '+fmt(w.seconds/60)+' min · '+num(w.grams,' g'):l('Saknar jämförbara data','No comparable data')),'p');
 }
 add(host,l('Granska varje alternativ. Stödproblem, ofullständigt underlag, varning för granskning, för liten reserv eller för tätt mellan delar utesluter rangordning. Kvalitet och risk är uppskattningar.','Inspect each option. Blocked supports, missing inputs, review warnings, insufficient stock or spacing exclude a trial from ranking. Quality and risks are estimates.'),'small');
 for(const r of rows){
  const d=document.createElement('details');host.append(d);
  add(d,name(r)+' · '+fmt(r.seconds/60)+' min · '+num(r.grams,' g')+' · '+l('byten ','changes ')+r.changes,'summary');
  add(d,l('Spill ','Waste ')+num(r.loss,' g')+' · '+l('material ','material ')+num(r.cost,' kr')+' · '+l('el nu ','energy now ')+num(r.schedule?.current,' kr'));
  const b=r.schedule?.best;
  if(Number.isFinite(b?.start)&&Number.isFinite(b.cost))add(d,l('Billigaste elstart ','Lowest energy cost ')+dt(b.start)+' · '+num(b.cost,' kr'));
  add(d,l('Risker','Flags')+' · '+(r.risk.map(k=>flag[k]).join(', ')||l('Inga fångade','None detected')));
  add(d,l('Senaste matchande körning per jobb · tid, bokförd vikt och mätt el','Last matching run per job · elapsed, recorded mass and metered energy')+' · '+[num(r.actual==null?null:r.actual/60,' min'),num(r.used,' g'),num(r.wh,' Wh')].join(' · '));
  if(r.actual!=null)add(d,l('Tidsavvikelse ','Time difference ')+num((r.actual-r.seconds)/60,' min'));
  for(const t of r.list){
   const x=t.x;
   for(const [i,m] of x.parts136.entries()){
    const angle=(m.angle+(x.plan81?.parts?.[i]?.turn?90:0))%360;
    add(d,'#'+(t.ids[i]+1)+' '+t.parts[i].src.name+' · M'+(m.tool+1)+' · '+angle+'° · X '+num(m.left,'')+' Y '+num(m.front,''),'small');
   }
   for(const issue of [...(x.info.serviceChecks||[]),...(x.info.issues||[])])add(d,issue);
  }
 }
 for(const t of skipped)add(host,label[t.kind]+' #'+t.ids.map(i=>i+1).join(',')+' · '+(t.reason||l('Ofullständig eller ändrad skivning','Incomplete or changed trial')),'small');
 add(host,l('Färgordning avser indata. Skivaren bestämmer verktygsföljden. Separata jobb antas följa direkt på varandra utan extra starttid. Bekräfta valen i verkstaden, skiva igen och kontrollera lagren före start.','Color order is input order. The slicer determines actual tool order. Split estimates assume continuous printing without setup. Recreate your choice in the workshop, slice again and inspect layers before starting.'),'small');
}
function metrics136(x,count,db){
 const a=x?.info,s=a?.sim85,p=x?.parts136,f=a?.foot97;
 const seconds=seconds48(x?.time),positive=n=>Number.isFinite(n)&&n>0;
 if(!positive(seconds)||!/^\s*(?:\d+\s*[dhms]\s*)+$/.test(x.time)||!Array.isArray(p)||p.length!==count||!a?.rolls?.length||
    !a.rolls.every(r=>positive(r.grams)&&Number.isFinite(r.remaining))||
    !Number.isInteger(s?.changes)||s.changes<0||!Number.isFinite(s.loss)||s.loss<0||
    p.some(m=>!m||!m.source||!Number.isInteger(m.angle)||!Number.isInteger(m.tool)||!a.rolls.some(r=>r.id===m.tool)))return null;
 const grams=a.rolls.reduce((n,r)=>n+r.grams,0);
 let gap=null,pair=null;
 const valid=p.every(m=>positive(m.w)&&positive(m.h)&&[m.left,m.front].every(t=>Number.isFinite(t)&&t>=0));
 if(valid)for(let i=0;i<p.length;i++)for(let j=i+1;j<p.length;j++){
  const u=p[i],v=p[j];
  const d=Math.hypot(Math.max(0,u.left-v.left-v.w,v.left-u.left-u.w),Math.max(0,u.front-v.front-v.h,v.front-u.front-u.h));
  if(gap==null||gap>d){gap=d;pair=[i+1,j+1]}
 }
 const hash=x.hash136,jobs=db?.jobs||[];
 const files=new Set(jobs.filter(j=>hash&&j.pathHash===hash&&j.filename&&jobs.filter(k=>k.filename===j.filename).length===1).map(j=>j.filename));
 const completed=(db?.history||[]).filter(h=>files.has(h.file)&&h.outcome==='Klar'&&!h.partial&&!h.manual&&
  positive(h.start)&&Number.isFinite(h.end)&&h.end>h.start&&(!db.printResults?.[h.id]?.hash||db.printResults[h.id].hash===hash))
  .sort((a,b)=>b.end-a.end)[0];
 const actual=completed?Math.round((completed.end-completed.start)/1000):null;
 const risk=[],access=s.access135;
 if(!valid||!positive(f?.area)||f.partial||!f.patches?.length||!access||access.issues?.length||s.warnings?.length||!a.contact||a.contact.partial)risk.push('partial');
 if(gap!=null&&gap<5.9999)risk.push('gap');
 if(access?.blocked||access?.pinched)risk.push('support');
 if(access?.best?.mm>=10)risk.push('span');
 if(f?.patches?.some(q=>Math.min(q.width,q.depth)<2))risk.push('thin');
 if(a.similar?.some(q=>q.grade==='Misslyckad'||q.grade==='Delvis lyckad'))risk.push('past');
 if(a.issues?.length||a.serviceChecks?.length||!a.level||['Hög','Förhöjd','Ofullständig'].includes(a.level))risk.push('review');
 return {completed,seconds,grams,changes:s.changes,loss:s.loss,area:positive(f?.area)?f.area:null,actual,gap,pair,risk};
}
function plate136(single,joint,db){
 const n=single.length;
 if(n<2||n>6)return null;
 const all=metrics136(joint,n,db),rows=single.map(x=>metrics136(x,1,db));
 if(!all||rows.some(r=>!r))return null;
 const keys=['source','tool','angle'];
 if(single.some((x,i)=>keys.some(k=>x.parts136[0][k]!==joint.parts136[i][k])))return null;
 const sum=k=>rows.every(r=>r[k]!=null)?rows.reduce((v,r)=>v+r[k],0):null;
 const totals=Object.fromEntries(['seconds','grams','loss','changes','area','actual'].map(k=>[k,sum(k)]));
 const risks=new Set([...all.risk,...rows.flatMap(r=>r.risk)]);
 const stock=new Map();
 for(const x of single)for(const r of x.info.rolls){
  const v=stock.get(r.id)||{available:r.remaining+r.grams,used:0};
  v.available=Math.min(v.available,r.remaining+r.grams);v.used+=r.grams;stock.set(r.id,v);
 }
 for(const v of stock.values())if(v.available-v.used<Math.max(2,Math.ceil(v.used*5)/100))risks.add('stock');
 if(joint.info.rolls.some(r=>r.remaining<Math.max(2,Math.ceil(r.grams*5)/100)))risks.add('stock');
 // Exposure is the remaining standalone work at stake, never a failure probability.
 const exposure=rows.map(r=>({grams:totals.grams-r.grams,seconds:totals.seconds-r.seconds}));
 const slower=all.seconds>totals.seconds,more=all.grams>totals.grams+.01;
 const decision=risks.size?'review':slower&&more?'split':slower||more||all.changes>totals.changes||all.loss>totals.loss+.01?'trade':'share';
 return {all,rows,totals,exposure,decision,risks:[...risks]};
}
function report136(result,names){
 const l=label134;
 if(!result)return '<p class="warn43">'+l('Ofullständiga eller olika underlag. Gör om jämförelsen.','Incomplete or different inputs. Repeat the comparison.')+'</p>';
 const {all,rows,totals,exposure,decision,risks}=result;
 const titles={review:l('Granska innan du samkör','Review before sharing'),split:l('Separat sparar tid och material','Separate plates save time and material'),trade:l('Väg tid mot material och byten','Weigh time against material and changes'),share:l('Gemensam platta är ett alternativ','Consider a shared plate')};
 const why={gap:l('Under 6 mm mellan delar','Less than 6 mm between parts'),partial:l('Ofullständig analys','Incomplete analysis'),support:l('Trångt vid stöd','Limited support access'),span:l('Minst 10 mm av ett drag saknar nära underlag','At least 10 mm of one move lacks a nearby base'),thin:l('Fot smalare än 2 mm','Footprint under 2 mm wide'),past:l('Tidigare avvikelse eller liknande namn','Earlier issue or similar name'),review:l('Kontrollpunkt i skivning eller service','Slice or service check'),stock:l('Kontrollera samlad rullmarginal','Check cumulative spool reserves')};
 const tm=t=>Math.floor(t/60)+' m '+Math.round(t%60)+' s';
 const table=[['seconds',l('Tid','Time'),tm],['grams','g'],['loss',l('Spill g','Waste g')],['changes',l('Byten','Changes')],['area',l('Fot mm²','Base mm²')],['actual',l('Utfall¹','Observed¹'),tm]].map(([k,t,f=fmt])=>{
  const a=totals[k],b=all[k],d=b-a;
  return '<tr><th>'+t+'</th><td>'+(a==null?'–':f(a))+'</td><td>'+(b==null?'–':f(b))+'</td><td>'+(a==null||b==null?'–':(d<-.00001?'−':d>.00001?'+':'')+f(Math.abs(d)))+'</td></tr>';
 }).join('');
 const reasons=ids=>ids.map(k=>why[k]).join(' · ');
 const variance=rec=>rec.actual==null?'–':(rec.actual<rec.seconds?'−':'+')+tm(Math.abs(rec.actual-rec.seconds));
 return '<section class="plan136"><h3>'+titles[decision]+'</h3><div class="scroll136"><table><thead><tr><th></th><th>'+l('Separat','Split')+'</th><th>'+l('Ihop','Shared')+'</th><th>Δ</th></tr></thead><tbody>'+table+'</tbody></table></div>'+
 (totals.actual!=null||all.actual!=null?'<p>'+l('Utfall minus prognos · separat / ihop','Observed minus estimate · split / shared')+' · '+variance(totals)+' / '+variance(all)+'</p>':'')+
 '<p>'+l('Minsta avstånd mellan modellernas omslutande rektanglar','Closest model bounding boxes')+' · '+(all.gap==null?'–':fmt(all.gap)+' mm (#'+all.pair.join(' ↔ #')+')')+'</p>'+
 '<small>'+l('Granska även stöd, fästkant, torn och huvudets frigång. Tiden gäller skivade banor utan extra uppstart eller plattbyte. ¹ Senaste registrerade tid för exakt samma banor, inklusive eventuella pauser. Streck betyder att underlag saknas.','Check support, brim, tower and head clearance too. Slice times exclude added startup and plate swaps. ¹ Latest recorded duration for identical paths, including pauses. A dash means unavailable.')+'</small>'+
 (risks.length?'<p class="warn43">'+reasons(risks)+'</p>':'')+
 '<h4>'+l('Om en del lossnar','If a part detaches')+'</h4><small>'+l('Övrigt arbete i riskzonen räknat som separata jobb. Ingen beräkning av sannolikhet.','Other work exposed, using separate estimates. No probability estimate.')+'</small>'+
 rows.map((r,i)=>'<p><b>#'+(i+1)+' '+esc(names[i])+'</b> · '+tm(r.seconds)+' · '+fmt(r.grams)+' g<br>'+reasons(r.risk)+(r.risk.length?'<br>':'')+l('Övriga','Others')+' · '+tm(exposure[i].seconds)+' · '+fmt(exposure[i].grams)+' g'+(r.actual==null?'':'<br>'+l('Utfall','Observed')+' · '+tm(r.actual))+'</p>').join('')+'</section>';
}

function layers135(r){
 const a=r.sim85?.access135;
 return [a?.best,a?.above,a?.blocked,a?.pinched].filter(Boolean).map(p=>p.layer);
}
function thin135(r){
 return (r.foot97?.patches||[]).filter(p=>Math.min(p.width,p.depth)<2&&Math.max(p.width,p.depth)>=3);
}
function show135(r){
 const l=label134,a=r.sim85?.access135;
 if(!a)return '<small>'+l('Stödanalys 13.5 saknas för den här skivningen.','Support analysis 13.5 is unavailable for this slice.')+'</small>';
 const pos=p=>' · X '+fmt(p.x)+' Y '+fmt(p.y);
 const row=(p,title)=>p?'<p>'+title+' <b>'+fmt(p.mm)+' mm</b> · '+l('lager ','layer ')+p.layer+' · Z '+fmt(p.z)+pos(p)+' · '+esc(p.type)+'</p>':'';
 const thin=thin135(r),partial=a.issues.length||r.foot97?.partial||!r.foot97||r.sim85.warnings?.length;
 return '<section class="support135"><b>'+l('Stöd och borttagning','Support and removal')+'</b>'+
 (partial?'<p class="warn43">'+l('Ofullständig analys. Granska lagren manuellt.','Partial analysis. Inspect the layers manually.')+' '+esc(a.issues.join(', '))+'</p>':'')+
 row(a.best,l('Utan nära underlag','No nearby base'))+row(a.above,l('Över stöd','Over support'))+
 (a.blocked?'<p class="warn43">'+l('Möjligen instängt stöd. Granska lager ','Possibly trapped support. Inspect layer ')+a.blocked.layer+pos(a.blocked)+'</p>':'')+
 (a.pinched?'<p>'+l('En enda rak väg från sidan vid delar av stödet på lager ','Only one straight approach to part of the support on layer ')+a.pinched.layer+'</p>':'')+
 (thin.length?'<p>'+l('Smala fotytor under 2 mm','Narrow footprints under 2 mm')+' · '+thin.length+' · '+l('intill fästkant','near brim')+' '+thin.filter(p=>p.brim).length+'. '+l('Kontrollera grepp och rundhet efter borttagning.','Check grip and roundness after removal.')+'</p>':'')+
 '<small>'+l('Längsta del av en rak bana. Rutnät 0,25 mm. Åtkomst med 2 mm bredd i fyra riktningar på samma lager. Kontrollera även ovanifrån. Detta avgör inte hållfasthet eller om stöd går att lossa.','Longest section of one straight move. 0.25 mm grid. Access assumes a 2 mm width in four directions on the same layer. Check from above too. This cannot establish strength or removability.')+'</small></section>';
}
function compare135(results){
 const l=label134;
 if(results.length<2)return '';
 return '<div class="support135"><b>'+l('Jämför stöden','Compare supports')+'</b><small>'+l('Samma ordning som alternativen. Streck betyder att mått saknas.','Same order as the options. A dash means no measurement.')+'</small>'+
 results.map((x,i)=>{
  const s=x.info.sim85,a=s?.access135;
  const title=x.assignment||title81(x.plan81.mode);
  const gap=a?.best,layer=a?.blocked?.layer||a?.pinched?.layer;
  return '<p><b>'+(i+1)+' · '+esc(title)+'</b><br>'+(a?l('Utan nära underlag ','No nearby base ')+(gap?fmt(gap.mm)+' mm':'–')+' · '+fmt(s.mass[2])+' g '+l('stöd','support')+' · '+(layer?(a.blocked?l('möjligen instängt','possibly trapped'):l('en riktning','one direction'))+' L'+layer:l('åtkomst ej bekräftad','access unconfirmed'))+(a.issues.length||s.warnings?.length?l(' · ofullständig',' · partial'):''):l('Analys saknas','No analysis'))+'</p>';
 }).join('')+'</div>';
}
function measure135(box,obs,sync){
 const l=label134,d=document.createElement('details');
 d.className='support135';
 d.innerHTML='<summary>'+l('Efter avsvalning · stöd och passform','After cooling · removal and fit')+'</summary>'+
 [ [l('Borttagning','Removal'),l('För hand','By hand'),l('Med verktyg','With tools'),l('Skadad','Damaged'),l('Fast','Stuck')],
   [l('Passform','Fit'),l('Trång','Tight'),l('Passar','Fits'),l('Glapp','Loose')]].map(([t,...opts])=>'<label>'+t+'<select><option value="">–</option>'+opts.map(x=>'<option>'+x+'</option>').join('')+'</select></label>').join('')+
 [l('Spalt','Slot'),l('Stift Ø A','Pin Ø A'),l('Stift Ø B · 90°','Pin Ø B · 90°')].map(t=>'<label>'+t+' (mm)<input type="text" inputmode="decimal" maxlength="6"></label>').join('')+
 '<input type="button" value="'+l('Lägg till i observation','Add to observation')+'"><small role="status"></small>';
 box.append(d);
 const [effort,fit]=d.querySelectorAll('select'),[slot,a,b,add]=d.querySelectorAll('input'),status=d.querySelector('small');
 function changed(){
  const pending=[slot,a,b,effort,fit].some(f=>f.value);
  status.textContent=pending?l('Lägg till innan du sparar.','Add before saving.'):'';
  slot.setCustomValidity(pending?status.textContent:'');
 }
 d.oninput=e=>{e.stopPropagation();changed()};
 add.onclick=()=>{
  const vals=[slot,a,b].map(f=>f.value.trim().replace(',','.'));
  const [gap,x,y]=vals;
  if(vals.some(v=>v&&(!/^\d{1,3}(\.\d{1,2})?$/.test(v)||+v>256))||!!x!==!!y||(x&&(!+x||!+y))){
   status.textContent=l('Ange 0–256 mm med högst två decimaler och båda diametrarna över noll.','Use 0–256 mm with up to two decimals and both diameters above zero.');return;
  }
  const text=[effort.value,fit.value,gap&&l('spalt ','slot ')+gap+' mm',x&&'Ø '+x+'/'+y+' mm (Δ '+Math.abs(+x- +y).toFixed(2)+' mm)'].filter(Boolean).join(' · ');
  if(!text)return;
  const next=[obs.value.trim(),text].filter(Boolean).join(' / ');
  if(next.length+[...box.children].filter(e=>e.tagName==='LABEL').slice(1).reduce((n,e)=>n+e.querySelector('input').value.trim().length,0)>226){
   status.textContent=l('Korta anteckningen först.','Shorten the note first.');return;
  }
  obs.value=next;
  for(const f of [a,b,effort,fit])f.value='';
  slot.value='';slot.setCustomValidity('');sync();
  status.textContent=l('Tillagt. Spara omdömet för att behålla det.','Added. Save the assessment to keep it.');
 };
}

function notes134(form){
 const note=form.elements.note;
 const prior=parse134(note.value),l=label134;
 // Keep existing free text untouched unless its author edits it.
 if(note.value&&!prior)return;
 const box=document.createElement('fieldset');
 box.className='notes134';
 box.innerHTML='<legend>'+l('Lärdom till nästa gång','For the next attempt')+'</legend>'+
 [l('Observation · vad hände?','Observation · what happened?'),l('Hypotes · möjlig orsak','Hypothesis · possible cause'),l('Åtgärd · nästa ändring','Action · next change')].map((s,i)=>'<label>'+s+'<input maxlength="226" value="'+esc(prior?.[i]||'')+'"></label>').join('')+'<small></small>';
 const host=note.closest('label');
 host.before(box);host.hidden=true;
 const fields=[...box.querySelectorAll('input')];
 function sync(){
  const v=fields.map(f=>f.value.trim());
  note.value=v.some(Boolean)?'[O] '+v[0]+'\n[H] '+v[1]+'\n[A] '+v[2]:'';
  const n=226-v.join('').length;
  fields[0].setCustomValidity(n<0?l('Korta anteckningen','Shorten the note'):'');
  box.querySelector('small').textContent=n+' '+l('tecken kvar','characters left');
 }
 box.oninput=sync;sync();measure135(box,fields[0],sync);
}
const cache133=[],samples133=[],marks133=[];
let last133;
let enabled133=false;
function purge133(){
 cache133.length=samples133.length=marks133.length=0;
}
function prune133(now){
 for(const a of [cache133,samples133,marks133])while(a.length&&(a[0].at<now-90000||a[0].at>now||a.length>100))a.shift();
}
function run133(){
 const a=data?.active;
 if(!a?.file||!Number.isSafeInteger(a.id)||overviewUnavailable134()||!data.heartbeat||Math.abs(Date.now()-data.heartbeat)>75000)return null;
 return a;
}
window.addEventListener('printer',e=>{
 last133={s:e.detail,at:Date.now()};
 if(enabled133)sample133();
});
function sample133(){
 if(!last133||Date.now()-last133.at>6000)return;
 const a=run133(),s=last133.s;
 if(!a||s.printFileName!==a.file||!['printing','paused','pause'].includes(s.status))return;
 if(last133.at<a.start)return;
 samples133.push({at:last133.at,side:'status',id:a.id,layer:s.printLayer,slot:Number(s.currentSlot)});
 prune133(Date.now());
}
function snapshot133(img,side){
 if(!enabled133||document.hidden||grid.hidden||img.hidden||!img.src.startsWith('blob:'))return;
 const a=run133(),at=Date.now();
 if(!a||state?.printFileName!==a.file||document.body.classList.contains('stale')||
    !['printing','paused','pause'].includes(state.status))return;
 prune133(at);
 if(cache133.some(f=>f.side===side&&f.id===a.id&&at-f.at<2000))return;
 try{
  const c=document.createElement('canvas');
  c.width=240;c.height=Math.max(1,Math.min(200,Math.round(c.width*img.naturalHeight/img.naturalWidth)));
  c.getContext('2d').drawImage(img,0,0,c.width,c.height);
  cache133.push({side,at,id:a.id,url:c.toDataURL('image/jpeg',.65)});
 }catch{/* Leave the image missing if decoding or canvas access fails. */}
}
function pairView133(id,at,layer,slot,archive){
 const l=label134;
 const sample=pair134(samples133,id,at,'status');
 const info=sample&&Math.abs(sample.offset)<=6000?sample:null;
 const active=layer||info?.layer,tool=slot134(slot||info?.slot);
 const item=(side,name)=>{
  const f=pair134(cache133,id,at,side);
  const missing=l('Bild saknas','No frame');
  const label=f?(f.late?l('Fördröjd','Delayed'):l('Mottagen','Received'))+' '+(f.offset>0?'+':'')+(f.offset/1000).toFixed(1)+' s':missing;
  return '<div><b>'+esc(name)+'</b>'+(f?'<img data-received133="'+f.at+'" alt="'+esc(name)+'" src="'+f.url+'">':side===1&&archive?'<img alt="'+esc(name)+'" src="/creator5/frames/'+archive+'">':'')+'<small>'+(!f&&side===1&&archive?l('Arkiv · tiden är ungefärlig','Archive · approximate time'):label)+'</small></div>';
 };
 return '<div class="pair133"><small>'+esc(new Date(at).toLocaleTimeString())+' · '+l('Lager','Layer')+' '+esc(active||'—')+' · '+tool+(info&&(!layer||!slot)?' · ≈ '+(info.offset/1000).toFixed(1)+' s':'')+'</small><div>'+item(1,l('Skrivaren','Printer'))+item(2,l('Kamera 2','Camera 2'))+'</div></div>';
}
function inspect133(){
 const l=label134;
 prune133(Date.now());
 const warnings=(data?.warnings||[]).flatMap(w=>{
  const m=/^(\d+)\/(\d+)$/.exec(w.frame);
  return m&&Number.isSafeInteger(+m[1])&&Number.isFinite(w.at)&&w.at>0?[{...w,id:+m[1],archive:w.frame}]:[];
 });
 const items=[...warnings,...marks133].sort((a,b)=>b.at-a.at).slice(0,20);
 chooser(l('Bildjämförelse','Camera timeline'),'<div id="pairs133"><p>'+l('Tiderna visar när fliken tog emot bilden. Över 3 s markeras som fördröjt. Över 15 s visas ingen träff. Kontrollera alltid motivet.','Times indicate receipt by this tab. Over 3 s is delayed. Beyond 15 s there is no match. Check the scene in person.')+'</p>'+
 (items.map(x=>'<article><b>'+esc(x.reason||x.name||l('Varning','Warning'))+'</b>'+pairView133(x.id,x.at,x.layer,x.tool,x.archive)+'</article>').join('')||'<p>'+l('Inga varningar eller egna markeringar.','No warnings or manual marks.')+'</p>')+'</div>');
 for(const img of el('pairs133').querySelectorAll('img'))img.onerror=()=>{img.nextElementSibling.textContent=l('Bild saknas','No frame');img.remove()};
}
function init133(){
 const l=label134,frame=el('frame'),second=el('image130');
 frame.addEventListener('load',()=>snapshot133(frame,el('camera-source')?.value==='camera'?1:el('camera-source')?.selectedIndex>0?2:1));
 second?.addEventListener('load',()=>snapshot133(second,2));
 const box=document.createElement('details');box.id='compare133';
 box.innerHTML='<summary>'+l('Jämför kamerabilder','Compare camera views')+'</summary><p>'+l('Valfritt under utskrift. Välj Båda för två bilder. Bara synliga kameror. Minibilder sparas i fliken i upp till 90 s. Stäng av för att rensa.','Optional during a print. Choose Both for two views. Only visible feeds are sampled. Thumbnails stay in this tab for up to 90 s. Turn off to clear.')+'</p><label><input type="checkbox"> '+l('Håll bilder i minnet','Keep frames in memory')+'</label><div class="actions"><button disabled>'+l('Markera nu','Mark now')+'</button><button>'+l('Visa händelser','View events')+'</button></div>';
 el('cameras130').append(box);
 if(!second)box.querySelector('p').textContent=l('Under utskrift kan du hålla minibilder från skrivaren i fliken i upp till 90 s. Stäng av för att rensa.','During a print, keep printer thumbnails in this tab for up to 90 s. Turn off to clear.');
 const [mark,list]=box.querySelectorAll('button');
 box.querySelector('input').onchange=e=>{
  enabled133=e.target.checked;mark.disabled=!enabled133;
  if(enabled133)sample133();
  else clear();
 };
 mark.onclick=()=>{
  const a=run133();
  if(!a||a.file!==state?.printFileName)return toast(l('Vänta på aktuell jobbstatus.','Wait for current job status.'));
  marks133.push({at:Date.now(),id:a.id,reason:l('Egen markering','Manual mark')});
  inspect133();
 };
 list.onclick=inspect133;
 const clear=()=>{last133=null;purge133();document.querySelectorAll('[data-received133]').forEach(img=>{img.nextElementSibling.textContent=l('Bild saknas','No frame');img.remove()})};
 choose43.addEventListener('close',()=>{if(!choose43.open)el('pairs133')?.remove()});
 window.addEventListener('pagehide',clear);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clear()});
 setInterval(()=>{
  if(!enabled133)return;
  prune133(Date.now());
  for(const img of document.querySelectorAll('[data-received133]')){
   if(Date.now()-Number(img.dataset.received133)>90000){
    img.nextElementSibling.textContent=l('Bild saknas','No frame');img.remove();
   }
  }
 },2000);
}

// Optional, in-memory usability exercise. Never stores queries, job names or images.
const test132={results:[],index:-1,started:0,taps:0};
function goal132(i){
 const t=test132;
 if(t.index!==i)return;
 t.results.push({i,ms:Math.round(performance.now()-t.started),taps:t.taps});
 t.index=-1;
 toast(label134('Delprov klart · se Notiser','Task complete · see Events'));
}
function study132(){
 const l=label134,t=test132;
 const tasks=[l('Öppna ett sparat jobb','Open a saved job'),l('Visa första färgbytet','Show the first color change'),l('Öppna en monterad rulle','Inspect a mounted roll'),l('Granska en kameravarning','Review a camera warning'),l('Hitta ett tidigare omdöme','Find an earlier assessment')];
 chooser(l('Mobiltest · fem uppgifter','Mobile check · five tasks'),'<div id="study132"><p>'+l('Välj en uppgift och lös den i panelen. Återvänd hit för tid och antal tryck. Notera feltryck och omvägar separat. Resultaten stannar i fliken.','Choose a task, complete it, then return here for time and taps. Note mistakes and detours separately. Results stay in this tab.')+'</p>'+
 tasks.map((s,i)=>{
  const r=t.results.findLast(x=>x.i===i);
  return '<button data-test132="'+i+'">'+s+'<small>'+(t.index===i?l('Pågår · börja om','Active · restart'):r?fmt(r.ms/1000)+' s · '+r.taps+' '+l('tryck','taps'):l('Starta delprov','Start task'))+'</small></button>';
 }).join('')+'<button id="clear132">'+l('Nollställ','Reset')+'</button></div>');
 el('study132').onclick=e=>{
  const b=e.target.closest('button');
  if(!b)return;
  if(b.id==='clear132'){t.index=-1;t.results=[];return study132()}
  t.index=Number(b.dataset.test132);t.taps=0;t.started=performance.now();choose43.close();
 };
}
document.addEventListener('click',e=>{
 if(test132.index===-1)return;
 test132.taps++;
 const b=e.target.closest('[data-result64],[data-care54],[data-jump94]');
 if(!b)return;
 if(b.dataset.care54&&position(b.dataset.care54))goal132(2);
 if(b.dataset.result64&&data?.printResults?.[b.dataset.result64])goal132(4);
 if(b.dataset.jump94)goal132(3);
},true);
function actions132(){
 const l=label134;
 const row=el('activity131').querySelector('.actions');
 for(const [id,title,fn] of [['pairsButton133',l('Bildjämförelse','Camera timeline'),inspect133],['testButton132',l('Mobiltest','Mobile check'),study132]]){
  const b=document.createElement('button');b.id=id;b.textContent=title;b.onclick=fn;row.append(b);
 }
}
function review134(box,j){
 if(j.folder100==='later')goal132(0);
 const l=label134,first=change134(j),summary=box.querySelector('.summary131');
 summary.insertAdjacentHTML('afterend',lessons134(j));
 if(!first)return;
 const b=document.createElement('button');
 b.type='button';b.id='first132';
 b.textContent=l('Första färgbyte · lager ','First color change · layer ')+first.layer+' · '+first.slots.join(' → ');
 b.onclick=()=>{
  const area=box.querySelector('#layer44'),slider=area.querySelector('input[type=range]');
  slider.value=first.layer;
  if(area.hidden)box.querySelector('[data-mode=path]').click();
  else slider.dispatchEvent(new Event('input'));
  area.scrollIntoView({block:'nearest'});goal132(1);
 };
 summary.after(b);
}
function init132(){
 const vv=window.visualViewport;
 function resize(){
  document.documentElement.style.setProperty('--visible132',Math.round(vv?.height||innerHeight)+'px');
  const field=document.activeElement;
  if(field?.matches('input:not([type=checkbox]),textarea,select')&&field.closest('dialog[open]'))requestAnimationFrame(()=>field.scrollIntoView({block:'nearest'}));
 }
 resize();vv?.addEventListener('resize',resize);
 window.addEventListener('pagehide',()=>{overviewAway=true;invalidateOverview()});
 window.addEventListener('pageshow',e=>{if(overviewAway||e.persisted){overviewAway=false;resize();refresh()}});
 window.addEventListener('offline',invalidateOverview);
 window.addEventListener('online',refresh);
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden){invalidateOverview();return}
  resize();refresh();
 });
}
function diagnostics157(){
 const l=label134,section=document.createElement('details');
 section.id='health157';
 const heading=document.createElement('summary'),body=document.createElement('div');
 heading.textContent=l('Drift och åtkomst','Health and access');
 section.append(heading,body);
 document.querySelector('main footer').prepend(section);
 function paint(){
  if(!section.open||document.hidden)return;
  const now=Date.now(),age=globalThis.C5Display.age157;
  const stamp=(at,limit)=>{
   const n=age(at,now,limit);
   return n===null?l('Saknas eller för gammal','Missing or stale'):n+' s'
  };
  const lost=document.body.classList.contains('stale');
  const frame=(id,badge)=>paused?l('Pausad','Paused'):grid.hidden?l('Vilande','Idle'):
    el(badge)?.classList.contains('ok')&&el(id)?.naturalWidth&&!el(id).hidden?l('Bild mottagen','Frame received'):l('Väntar på bild','Waiting for frame');
  const lines=[
   [l('Skrivarstatus','Printer status'),stamp(lost?null:window.lastStatus157,20000)],
   [l('Övervakning','Monitor'),stamp(overviewUnavailable?null:data?.heartbeat,75000)],
   [l('Elmätare','Meter'),stamp(overviewUnavailable?null:data?.meter?.at,60000)],
   [l('Panelbehörighet','Panel permission'),C5.control?l('Styrning konfigurerad','Control configured'):l('Endast visning','Read only')],
   [l('Anslutning','Connection'),location.protocol==='https:'?'HTTPS':l('HTTP · använd endast lokalt','HTTP · local use only')],
   [el('camera-source')?.value==='camera-secondary'?l('Kamera 2','Camera 2'):l('Skrivarkamera','Printer camera'),frame('frame','live')]
  ];
  if(el('side130')&&!el('side130').hidden)lines.push([l('Kamera 2','Camera 2'),frame('image130','status130')]);
  const text=lines.map(row=>row.join(' · ')).join('\n');
  if(body.textContent!==text)body.textContent=text
 }
 let timer;
 section.ontoggle=()=>{
  clearInterval(timer);
  if(section.open){paint();timer=setInterval(paint,2000)}
 }
}
init132();init133();diagnostics157();


setTab(location.hash.slice(1));refresh();setInterval(refresh,10000)
})();
