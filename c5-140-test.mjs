import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext, Script} from 'node:vm';
import {readPanel} from './c5-reads.mjs';
import {pages} from './c5-web.mjs';

const source = readFileSync(new URL('./c5-display.js', import.meta.url), 'utf8');
const view = runInNewContext(source + '\nC5Display');

test('14.0 both browser bundles share the same formatting code', () => {
  for (const demo of [false, true]) {
    const serve = pages({language: demo ? 'sv' : 'en'}, demo);
    let code;
    serve({url:'/app.js',method:'GET'}, {writeHead: () => ({end: bytes => {code = bytes;}})});
    assert.ok(code.startsWith(source));
    new Script(code);
  }
  const sv = view.formats('sv-SE','Europe/Stockholm');
  const en = view.formats('en-GB','UTC');
  assert.equal(sv.fmt(12.345), '12,35');
  assert.equal(en.fmt(12.345), '12.35');
  assert.equal(sv.kr(null), 'Pris saknas');
  assert.equal(sv.kr(0), '0 kr');
  assert.equal(en.esc('<&>"\''), '&#60;&#38;&#62;&#34;&#39;');
  assert.equal(en.esc(null),'');
  assert.equal(en.dt('bad-date'), 'Invalid Date');
  assert.match(en.dt(0), /00:00/);
});

test('14.0 contact loss hides navigation and faults take precedence over idle or finished', () => {
  for (const [status,mode,dest] of [
    ['completed','finished','history'],['ready','idle','queue'],['pause','attention','events'],
    ['paused','attention','events'],['pausing','attention','events'],['cancelled','attention','events']
  ]) {
    const s = view.statusOf({status,errorCode:'0'}, false);
    assert.equal(s.mode, mode);
    const step = view.nextStep(s, {}, 2, false);
    assert.equal(step.dest,dest);
    assert.equal(step.hidden,false);
    const fault = view.statusOf({status,errorCode:'E'},false);
    assert.equal(view.nextStep(fault,{},2,false).dest,'events');
    const old = view.statusOf({status},true);
    assert.equal(old.active,false);
    assert.equal(view.nextStep(old,{},2,false).hidden,true);
  }
  assert.equal(view.statusOf(null,false).mode,'unknown');
  assert.equal(view.nextStep(view.statusOf({status:'ready'},false),{},undefined,false).text,'Öppna kön');
});

test('14.0 electricity requires matching job, fresh telemetry and complete prices', () => {
  const state = {status:'resuming',printFileName:'a'};
  const now = 500000;
  const energy = {last:{at:now},kWh:0};
  const data = {jobs:[{filename:'a',grams:3},{folder100:'later'},{folder100:'queue'}],
    active:{file:'a',electricity:0,energy}, heartbeat:now-75000};
  const show = () => view.metrics(state,data,true,false,now);
  assert.equal(show().priced,true);
  assert.equal(show().grams,3);
  assert.equal(show().queue,2);
  assert.equal(view.metrics(state,data,true,true,now).priced,false);
  assert.equal(view.metrics(state,data,false,false,now).measured,false);
  energy.partial=true;
  assert.equal(show().priced,false);
  energy.partial=false;
  energy.missingPrice=true;
  assert.equal(show().priced,false);
  energy.missingPrice=false;
  energy.last.at=now-35000;
  assert.equal(show().measured,false);
  energy.last.at=now;
  data.heartbeat--;
  assert.equal(show().measured,false);
  data.heartbeat=now;
  data.active.file='b';
  assert.equal(show().measured,false);
});

async function request(url, options = {}) {
  const req = {method:'GET',headers:{'x-panel':'tailscale'},url,...options};
  const res = {writeHead: code => ({end:()=>code}),setHeader:()=>{}};
  const respond = (data,type) => ({data,type});
  const api = {
    file:name=>Buffer.from(name),overview:()=>({ready:true}),scenarios:()=>[],
    frame:(id,n)=>[id,n],video:async id=>id,finalImage:()=>null,
    catalogFile:(id,thumb)=>[id,thumb],plateQR:path=>path,qrLabel:id=>id
  };
  return readPanel(req,res,'https://example.invalid',respond,api);
}

test('14.0 reads retain panel gating and never handle control requests', async () => {
  assert.deepEqual((await request('/overview')).data,{ready:true});
  assert.deepEqual((await request('/lab89')).data,[]);
  for (const url of ['/overview','/lab89','/catalog55/'+'a'.repeat(64)+'.bin']) {
    assert.equal(await request(url,{headers:{}}),403);
    assert.equal(await request(url,{method:'POST'}),403);
  }
  for (const url of ['/launch','/control','/missing']) assert.equal(await request(url),403);
});

test('14.0 asset and media formats remain consistent', async () => {
  const stamp='1700000000000';
  assert.equal((await request('/app.js')).data.toString(),'c5-display.js\nc5-app.js');
  assert.equal((await request('/app.css')).type,'text/css');
  assert.equal((await request('/roll-qr/a')).data,'a');
  assert.equal((await request('/plate-qr/p')).type,'image/png');
  assert.equal(await request('/final55/'+stamp),404);
  assert.deepEqual((await request('/frames/'+stamp+'/4')).data,[stamp,'4']);
  assert.equal((await request('/movie/'+stamp)).type,'video/mp4');
  assert.equal((await request('/preview/'+'b'.repeat(16))).type,'image/png');
  assert.equal((await request('/catalog55/'+'a'.repeat(64)+'.png')).type,'image/png');
});
