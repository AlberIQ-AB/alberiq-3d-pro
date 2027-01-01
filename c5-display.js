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

  return Object.freeze({formats, statusOf, metrics, nextStep});
})();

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
  add('summary',en?'14.6 · Release checks':'14.6 · Versionskontroll');
  if(build143){
    add('p',(en?'Public source tests passed':'Godkända tester av publik kod')+' · '+build143.count+' · '+build143.sha);
    add('p',(en?'GitHub Actions run ':'GitHub Actions, körning ')+build143.run);
  }else{
    add('p',en?'No test report attached. Check the revision in GitHub Actions.':'Ingen testrapport bifogad. Kontrollera versionen i GitHub Actions.');
  }
  add('p',en?'Manual approval pending. Check installation, Safari, printing, recovery and rights.':'Manuellt godkännande återstår. Kontrollera installation, Safari, utskrift, återställning och rättigheter.');
  footer.append(box);
});
