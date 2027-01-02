// Shared by the simulator and the panel. Inputs are snapshots, never controls.
globalThis.C5Display = (() => {
  function formats(locale, timeZone) {
    const number = new Intl.NumberFormat(locale, {maximumFractionDigits: 2});
    const timestamp = new Intl.DateTimeFormat(locale, {
      timeZone, month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
    });
    const fmt = n => number.format(Number(n));
    const kr = n => n == null ? 'Pris saknas' : fmt(n) + ' kr';
    const dt = value => {
      const date = new Date(value);
      return Number.isNaN(date.getTime()) ? 'Invalid Date' : timestamp.format(date);
    };
    const esc = value => String(value ?? '').replace(/[<>&"']/g, ch => '&#' + ch.charCodeAt(0) + ';');
    return {fmt, kr, dt, esc};
  }

  function statusOf(state, stale) {
    const s = state || {};
    const old = stale || !state;
    const pausedJob = ['pause', 'paused', 'pausing'].includes(s.status);
    const printing = ['printing', 'resuming'].includes(s.status);
    const fault = (!!s.errorCode && s.errorCode != '0') ||
      ['error', 'failed', 'cancelled', 'canceled', 'cancel'].includes(s.status);
    const done = ['completed', 'done', 'finished', 'complete', 'finish'].includes(s.status);
    const idle = ['ready', 'idle'].includes(s.status);
    const active = !old && (printing || pausedJob);
    let mode = 'other';
    if (old) mode = 'unknown';
    else if (fault || pausedJob) mode = 'attention';
    else if (printing) mode = 'working';
    else if (done) mode = 'finished';
    else if (idle) mode = 'idle';
    return {old, pausedJob, printing, fault, done, idle, active, mode};
  }

  function metrics(state, data, active, unavailable, now) {
    const file = state?.printFileName;
    const job = active && file && !unavailable ? data?.jobs?.find(j => j.filename === file) : null;
    const fresh = !unavailable && data?.heartbeat && now - data.heartbeat <= 75000;
    const run = active && file && fresh && data?.active?.file === file ? data.active : null;
    const e = run?.energy;
    const measured = !!e?.last && now - e.last.at < 35000 && Number.isFinite(e.kWh);
    const priced = measured && !e.partial && !e.missingPrice && Number.isFinite(run.electricity);
    const grams = job?.grams ?? state?.job?.grams;
    const queue = data?.jobs?.filter(j => !j.folder100 || j.folder100 === 'queue').length;
    return {job, run, e, measured, priced, grams, queue};
  }

  function nextStep(status, data, queue, unavailable) {
    const hidden = !data || !['idle', 'finished', 'attention'].includes(status.mode);
    if (status.fault || status.pausedJob) return {hidden, dest: 'events', text: 'Visa händelser'};
    if (status.idle) {
      const count = !unavailable && Number.isInteger(queue) ? ' · ' + queue : '';
      return {hidden, dest: 'queue', text: 'Öppna kön' + count};
    }
    if (status.done) return {hidden, dest: 'history', text: 'Till historiken'};
    return {hidden, dest: 'events', text: 'Visa händelser'};
  }

  // Estimates for a single queue snapshot. Never reorder the server queue.
  function minutes157(text) {
    if (!/^(?:\s*\d+\s*[dhms])+\s*$/.test(text)) return null;
    const seconds = [...text.matchAll(/(\d+)\s*([dhms])/g)].reduce((sum,m)=>
      sum+Number(m[1])*({d:86400,h:3600,m:60,s:1}[m[2]]),0);
    return Number.isSafeInteger(seconds) && seconds>0 ? seconds/60 : null;
  }

  function queue154(jobs,mode) {
    const flags=j=>!j.enough||!j.placement||j.contact58?.risk||j.pauseLayer;
    if(mode==='review')return jobs.filter(flags);
    const metric=j=>mode==='time'?minutes157(j.time):Number.isFinite(j.grams)&&j.grams>0?j.grams:null;
    return ['time','mass'].includes(mode)
      ? [...jobs].sort((a,b)=>(metric(a)??Infinity)-(metric(b)??Infinity))
      : [...jobs];
  }

  function quality155(job, report, failedBefore) {
    const flags=[];
    if(job.placement!==true)flags.push('placement');
    if(job.enough!==true)flags.push('stock');
    if(job.contact58?.risk)flags.push('adhesion');
    if(failedBefore)flags.push('previous');
    if(job.pauseLayer)flags.push('pause');
    if(!report)return [...flags,'unknown'];
    const f=report.foot97, travel=report.sim85?.access135;
    if(!Array.isArray(f?.patches)||f.partial||!f.patches.length||!Array.isArray(travel?.issues)||
        travel.issues.length||report.sim85?.warnings?.length)flags.push('partial');
    if(Array.isArray(f?.patches)&&f.patches.some(p=>Number.isFinite(p?.width)&&Number.isFinite(p.depth)&&
      Math.min(p.width,p.depth)>0&&Math.min(p.width,p.depth)<2&&Math.max(p.width,p.depth)>=3))flags.push('pin');
    if(travel?.best?.mm>=10)flags.push('span');
    if(report.checks?.length||report.issues?.length||report.serviceChecks?.length)flags.push('checks');
    return flags;
  }

  // The reserve must still be present at each start, but is not consumed.
  function budget156(jobs,rolls) {
    const rows=new Map();
    let incomplete=0;
    for(const job of jobs){
      const parts=job.tools?.length?job.tools:[job];
      if(parts.some(t=>!t.spool||!Number.isFinite(t.grams)||t.grams<=0)){
        incomplete++;
        continue;
      }
      parts.forEach((t,index)=>{
        const id=t.spool,roll=rolls.find(r=>r.id===id);
        const row=rows.get(id)||{id,name:roll?.name||t.name||job.material,grams:0,needed:0,cost:null,left:null,margin:null};
        const reserve=job.reserve61?.[index];
        row.grams+=t.grams;
        row.needed=Math.max(row.needed,row.grams+(Number.isFinite(reserve)&&reserve>=0?reserve:Math.max(2,Math.ceil(t.grams*5)/100)));
        if(Number.isFinite(roll?.remaining)){
          row.left=roll.remaining-row.grams;
          row.margin=roll.remaining-row.needed;
        }
        if(Number.isFinite(roll?.price)&&roll.price>=0&&Number.isFinite(roll.grams)&&roll.grams>0)
          row.cost=row.grams*roll.price/roll.grams;
        rows.set(id,row);
      });
    }
    const items=[...rows.values()];
    const cost=items.length&&!incomplete&&items.every(r=>r.cost!=null)?items.reduce((s,r)=>s+r.cost,0):null;
    return {items,incomplete,cost};
  }

  function age157(at,now,limit){
    if(!Number.isFinite(at)||at<=0||at>now||now-at>limit)return null;
    return Math.floor((now-at)/1000);
  }

  return Object.freeze({formats, statusOf, metrics, nextStep, queue154, minutes157, quality155, budget156, age157});
})();

function participation151(footer,en,admin){
 const tr=(sv,english)=>en?english:sv;
 function node(host,tag,text){
  const n=document.createElement(tag);n.textContent=text;host.append(n);return n;
 }
 const pane=node(footer,'details','');pane.id='community151';pane.style.cssText='text-align:left;overflow-wrap:anywhere;margin:12px 0';
 node(pane,'summary',tr('Feedback och integritet','Feedback and privacy'));
 node(pane,'p',tr('Feedback på GitHub är offentlig. Utelämna personuppgifter, adresser, loggar, bilder och koder. Du väljer själv om du vill publicera.','GitHub feedback is public. Omit personal data, addresses, logs, images and codes. You decide whether to post.'));
 for(const [name,file] of [[tr('Föreslå en förbättring','Suggest an improvement'),'idea'],[tr('Rapportera ett fel','Report a bug'),'bug']]){
  const a=node(pane,'a',name+' ↗');a.target='_blank';a.rel='noopener noreferrer';
  a.style.cssText='display:inline-block;padding:12px 8px;color:inherit;text-decoration:underline';
  a.href='https://github.com/AlberIQ-AB/alberiq-3d-pro/issues/new?template='+file+'.md';
 }
 footer.append(pane);
 if(admin||globalThis.C5?.demo){
  node(pane,'p',tr('Inga versionsrapporter skickas från denna panel.','This panel sends no version reports.'));return;
 }
 const state=node(pane,'section','');state.setAttribute('aria-live','polite');
 let busy=false;
 async function load(change){
  if(busy)return;
  busy=true;
  const headers={'X-Panel':'tailscale'};
  const opts={headers,cache:'no-store'};
  if(change){opts.method='POST';headers['Content-Type']='application/json';opts.body=JSON.stringify(change)}
  state.textContent=tr('Läser inställningen…','Checking preference…');
  try{
   const res=await fetch('/creator5/community151',opts);
   if(!res.ok)throw Error();
   const v=await res.json();
   state.replaceChildren();
   node(state,'h3',tr('Frivillig versionsstatistik','Optional version counts'));
   if(!v.destination){
    node(state,'p',tr('Av. Ingen mottagare har konfigurerats.','Off. No collector configured.'));return;
   }
   node(state,'b',v.enabled?tr('På för denna installation','On for this installation'):tr('Av för denna installation','Off for this installation'));
   node(state,'p',tr('Vid aktivering och därefter när panelen öppnas skickas bara appversionen, högst en gång per UTC-dygn. Ingen enhetskod, skrivardata eller bild skickas. Mottagaren ser anslutningens IP-adress.','On activation and later panel visits, only the app version is sent, at most once per UTC day. No device ID, printer data or images. The receiver sees the connection IP address.'));
   node(state,'code',JSON.stringify({version:v.version}));node(state,'p',v.destination);
   if(v.destination==='https://alberiq-3d-counts.vercel.app/v1/active'){
    node(state,'p',tr('AlberIQ AB sparar dagssummor per version i 90 dagar. Vercel hanterar anslutningsdata för drift och anropsgränser.','AlberIQ AB keeps daily totals per version for 90 days. Vercel processes connection data for operations and rate limits.'));
    const policy=node(state,'a',tr('Så behandlas uppgifterna ↗','Read the privacy notice ↗'));
    policy.href='https://alberiq-3d-counts.vercel.app/';policy.target='_blank';policy.rel='noopener noreferrer';
   }
   node(state,'small',tr('Du kan när som helst stoppa kommande försök. Tidigare summeringar ligger kvar.','Turn off future attempts at any time. Prior totals remain.'));
   if(v.last==='failed')node(state,'p',tr('Senaste rapporten kunde inte bekräftas.','Latest report was not confirmed.'));
   const button=node(state,'button',v.enabled?tr('Stäng av rapportering','Turn reporting off'):tr('Godkänn och skicka version','Allow and send version'));
   button.type='button';button.onclick=()=>load({enabled:!v.enabled,target:v.destination});
  }catch{state.textContent=tr('Inställningen kunde inte verifieras. Öppna igen.','Could not verify preference. Reopen to check.')}
  finally{busy=false}
 }
 pane.ontoggle=()=>{if(pane.open)void load()};
}

// Keep release information outside the live refresh loop.
if(typeof document!=='undefined') document.addEventListener('DOMContentLoaded',()=>{
  const footer=document.querySelector('main footer');
  if(!footer || document.getElementById('release143'))return;
  const en=globalThis.C5?.locale==='en-GB';
  const build143 = null;
  const box=document.createElement('details');
  box.id='release143';
  function add(tag,text){
    const node=document.createElement(tag);
    node.textContent=text;
    box.append(node);
    return node;
  }
  add('summary',en?'15.7 · Release checks':'15.7 · Versionskontroll');
  if(build143){
    add('p',(en?'Public source tests passed':'Godkända tester av publik kod')+' · '+build143.count+' · '+build143.sha);
    add('p',(en?'GitHub Actions run ':'GitHub Actions, körning ')+build143.run);
  }else{
    add('p',en?'No test report attached. Check the revision in GitHub Actions.':'Ingen testrapport bifogad. Kontrollera versionen i GitHub Actions.');
  }
  add('p',en?'Manual approval pending. Check installation, Safari, printing, recovery and rights.':'Manuellt godkännande återstår. Kontrollera installation, Safari, utskrift, återställning och rättigheter.');
  footer.append(box);
  participation151(footer,en,false);
});
