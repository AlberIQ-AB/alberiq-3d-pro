// Real browser bundles, synthetic traffic only. No listener or hardware modules.
import assert from 'node:assert/strict';
import test from 'node:test';
import {chromium, webkit} from 'playwright';
import jpeg from 'jpeg-js';
import {pages, csp} from '../c5-web.mjs';
import {sample} from '../c5-demo.mjs';
import {readFileSync} from 'node:fs';

const version = JSON.parse(readFileSync(new URL('../package.json',import.meta.url))).version.split('.').slice(0,2).join('.');
const base = 'https://panel.invalid/creator5/';
const images = [0,2].map(channel => {
  const data = Buffer.alloc(40*24*4);
  for (let i=0;i<data.length;i+=4) data[i+channel]=255;
  return jpeg.encode({data,width:40,height:24},80).data.toString('base64');
});

// Exercise the real frame parsers and watchdogs. A stream can stop sending
// frames without closing. Aborting must hide that view even if the other runs.
function cameras(images) {
  const original=window.fetch;
  window.frozenFeed = '';
  window.fetch=(url,options)=>{
    if (!['/creator5/camera','/creator5/camera-secondary'].includes(url)) return original(url,options);
    const secondary=url.endsWith('secondary');
    const data=Uint8Array.from(atob(images[Number(secondary)]),c=>c.charCodeAt(0));
    const packet=new Uint8Array(4+data.length);
    new DataView(packet.buffer).setUint32(0,data.length);
    packet.set(data,4);
    return Promise.resolve(new Response(new ReadableStream({start(controller){
      function send(){
        if(window.frozenFeed===url)return;
        controller.enqueue(packet.slice(0,2));
        controller.enqueue(packet.slice(2));
      }
      send();
      const id=setInterval(send,450);
      options.signal.addEventListener('abort',()=>{clearInterval(id);controller.close()},{once:true});
    }})));
  };
}

async function fixture(browser, width, height, demo, control, run){
  const touch=width<1100;
  const context=await browser.newContext({viewport:{width,height},isMobile:touch,hasTouch:touch,serviceWorkers:'block'});
  const errors=[];
  const data=sample();
  const o=data.overview;
  o.center59={rev:0,list:[],plate:'pei1',plates:[{id:'pei1',name:'PEI'}]};
  o.meter=null;
  o.jobs=[{model:'Saved sample',job:'a'.repeat(16),filename:'Plate-'+'a'.repeat(16)+'.3mf',stage:'Sparad',folder100:'later',rev100:1,material:'PETG',grams:5,time:'12 min',spool:'demo0',cost:2}];
  if(run===navigation&&!demo){
    for(const [id,grams,time] of [['c',12,'8m'],['d',3,'2m']]){
      o.jobs.push({...o.jobs[0],job:id.repeat(16),filename:'Plate-'+id.repeat(16)+'.3mf',model:'Trial '+id,
        grams,time,placement:true,enough:true,contact58:{risk:id==='c'},stage:'Förberedd',folder100:'queue'});
    }
  }
  o.history[0].name='Hinge 141';
  for(const roll of o.rolls)roll.diameter=1.75;
  o.history[0].file=o.jobs[0].filename;o.history[0].outcome='Klar';
  o.printResults={[o.history[0].id]:{hash:'b'.repeat(64),grade:'Godkänd',note:'[Y146 520]\nPreserve me'}};
  o.jobs[0].layers=20;o.jobs[0].layer_mm=.2;o.jobs[0].pathHash='b'.repeat(64);
  let disconnected=false;
  const serve=pages({language:'sv',secondaryCamera:true,control},demo);
  await context.route('**/*',async route=>{
    const req=route.request(), url=req.url();
    // WebKit exposes same-document camera blob reads to the route handler.
    if(req.method()==='GET' && url.startsWith('blob:'+new URL(base).origin+'/'))return route.continue();
    if(req.method()==='GET'&&!demo&&url===base+'community151')return route.fulfill({json:{destination:width===390?null:'https://alberiq-3d-counts.vercel.app/v1/active',version:'15.7.0',enabled:false}});
    if(req.method()==='POST'&&url.startsWith(base)&&req.postDataJSON()?.job===o.jobs[0].job){
      const op=url.slice(base.length);
      if(op==='review77')return route.fulfill({json:{marks:{thin:4},foot97:{count:1,patches:[{x:10,y:15,width:1.5,depth:5,area:7}]},sim85:{access135:{issues:[]}}}});
      if(op==='objects72')return route.fulfill({json:[{name:'Pin',poly:[[9,12],[13,13],[12,21]]}]});
      if(op==='layer')return route.fulfill({json:[[0,1,2,23,24]]});
      if(op==='tech120')return route.fulfill({json:{sha:o.jobs[0].pathHash,settings:{top_surface_speed:'28'},motion:{}}});
    }
    if(req.method()!=='GET'||!url.startsWith(base)){
      errors.push(req.method()+' '+url);
      return route.abort();
    }
    const path='/'+url.slice(base.length);
    if(path==='/status')return route.fulfill(disconnected?{status:503,body:''}:{json:data.status});
    if(path==='/overview')return route.fulfill({json:o});
    if(o.jobs.some(job=>path==='/preview/'+job.job))return route.fulfill({contentType:'image/jpeg',body:Buffer.from(images[0],'base64')});
    let result;
    if(serve({method:'GET',url:path},{writeHead(status,headers){
      return {end(body){result={status,headers:{...headers,'Content-Security-Policy':csp},body}}};
    }}))return route.fulfill(result);
    errors.push(path);
    return route.abort();
  });
  const page=await context.newPage();
  page.setDefaultTimeout(7500);
  page.on('pageerror',e=>errors.push(e.stack||e.message));
  page.on('dialog',d=>{errors.push(d.type());void d.dismiss()});
  try {
    await page.addInitScript(cameras,images);
    await page.goto(base);
    const el=selector=>page.locator(selector);
    const press=selector=>touch?el(selector).tap():el(selector).click();
    const fits=async label=>{
      const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
      assert.ok(overflow<=1,label+' overflow '+overflow+'px');
    };
    await el('#tabs [data-tab=history]').waitFor();
    assert.ok((await page.title()).includes(version),await page.title());
    await run({page,el,press,fits,data,demo,offline:flag=>{disconnected=flag}});
    assert.deepEqual(errors,[]);
  } catch(e) {
    console.error({width,height,demo,control,errors});
    throw e;
  } finally {await context.close()}
}

async function navigation({page,el,press,fits,demo}){
  for(const [lang,label] of [['sv','Historik'],['en','History']]){
    if(lang==='en')await Promise.all([page.waitForEvent('load'),press('#lang5')]);
    await page.getByRole('button',{name:label,exact:true}).first().waitFor();
    assert.equal(await el('html').getAttribute('lang'),lang);
    assert.equal(await el('#controls').isVisible(),false);
    if(!demo){
      await press('#health157 summary');
      await el('#health157').getByText(lang==='en'?/Read only/:/Endast visning/).waitFor();
      await press('#health157 summary');
    }
    await press('#community151 summary');
    if(!demo&&page.viewportSize().width!==390){
      await el('#community151').getByText(/Allow and send version|Godkänn och skicka version/).waitFor();
      assert.equal(await el('#community151 a').count(),3);
    }else assert.equal(await el('#community151 a').count(),2);
    assert.equal(await el('#insights151').count(),0);
    if(!demo&&page.viewportSize().width===390)await el('#community151').getByText(/No collector|Ingen mottagare/).waitFor();
    await fits('privacy '+lang);
    await press('#community151 summary');
    const release=el('#release143');
    await press('#release143 summary');
    assert.match(await release.innerText(),lang==='en'?/Manual approval pending/:/Manuellt godkännande återstår/);
    await fits('release '+lang);
    await press('#release143 summary');
    await fits('home '+lang);
    for(const button of await el('#tabs button, #lang5').all()){
      const box=await button.boundingBox();
      assert.ok(box && box.width>=44 && box.height>=44,(await button.innerText())+' '+JSON.stringify(box));
    }
    await press('[data-tab=history]');
    await el('#extra').getByText('Hinge 141',{exact:false}).first().waitFor();
    await fits('history '+lang);
    if(!demo){
      await press('[data-result64]');
      assert.equal(await el('[data-score146]').first().inputValue(),'5');
      assert.equal(await el('textarea[name=note]').inputValue(),'Preserve me');
      await page.keyboard.press('Escape');
      await el('#result64').waitFor({state:'hidden'});
    }
    if(!demo) {
      await press('[data-tab=queue]');
      await el('#order154').selectOption('time');
      assert.deepEqual(await el('.job131 h3').allTextContents(),['Trial d','Trial c']);
      assert.equal(await el('[data-first]').count(),0);
      await el('#order154').selectOption('review');
      assert.deepEqual(await el('.job131 h3').allTextContents(),['Trial c']);
      await press('#jobs .budget156 summary');
      assert.match(await el('#jobs .budget156').innerText(),/15 g/);
      await fits('queue review '+lang);
      await el('#order154').selectOption('normal');
      assert.deepEqual(await el('.job131 h3').allTextContents(),['Trial c','Trial d']);
      await press('[data-folder100=later]');
      await el('#extra').getByText('Saved sample',{exact:false}).first().waitFor();
      await fits('saved '+lang);
      await press('.review131');
      await press('#preflight155 summary');
      await el('#preflight155').getByText(/2 mm/).waitFor();
      await press('#preflight155 summary');
      await press('#guide146 > summary');
      await el('#advice146').getByText(/20 mm/).first().waitFor();
      await el('#goal146').selectOption('touch');
      await press('#map146 summary');
      await el('#map146').getByText(/Pin/).first().waitFor();
      assert.match(await el('#advice146').innerText(),lang==='en'?/Fine top/:/Fin ovansida/);
      await press('#study148 summary');
      await el('#study148').getByText(/9\/49/).first().waitFor();
      assert.ok(await el('#guide146').evaluate(node=>node.scrollWidth<=node.clientWidth+1));
      await page.keyboard.press('Escape');
      await el('#guide146').waitFor({state:'hidden'});
    }
    await press('[data-tab=home]');
    await el('#jobcard').waitFor();
  }
}

async function mobileRecovery({page,el,fits,data}){
  await el('#commands [data-act=Pause]').waitFor();
  await el('#live.ok').waitFor();
  const status=await page.evaluate(()=>window.currentPrinter);
  // A response already being decoded can outlive an abort during app switching.
  await page.evaluate(()=>{
    const request=window.fetch;
    window.pendingStatus=[];
    window.fetch=(url,options)=>{
      if(url!=='/creator5/status')return request(url,options);
      return new Promise(resolve=>window.pendingStatus.push(value=>resolve(new Response(JSON.stringify(value)))));
    };
    document.getElementById('sync').click();
  });
  await page.waitForFunction(()=>window.pendingStatus.length===1);
  await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})));
  await el('body.stale').waitFor({timeout:2000});
  assert.ok(await el('#controls').evaluate(n=>n.inert));
  await el('#frame').waitFor({state:'hidden'});
  const size=page.viewportSize();
  await page.setViewportSize({width:size.height,height:size.width});
  await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
  await page.waitForFunction(()=>window.pendingStatus.length===2);
  assert.ok(await el('#controls').evaluate(n=>n.inert));
  await page.evaluate(s=>window.pendingStatus[1]({...s,status:'paused'}),status);
  await el('body:not(.stale) #commands [data-act=Resume]').waitFor();
  await page.evaluate(s=>window.pendingStatus[0](s),status);
  await fits('landscape after restore');
  assert.equal(await page.evaluate(()=>window.currentPrinter.status),'paused');
  await page.evaluate(()=>window.dispatchEvent(new Event('offline')));
  await el('body.stale').waitFor({timeout:2000});
  assert.ok(await el('#controls').evaluate(n=>n.inert));
  await page.setViewportSize(size);
  await page.evaluate(()=>window.dispatchEvent(new Event('online')));
  await page.waitForFunction(()=>window.pendingStatus.length>=3);
  assert.ok(await el('#controls').evaluate(n=>n.inert));
  await page.evaluate(s=>window.pendingStatus.at(-1)(s),status);
  await el('body:not(.stale) #commands [data-act=Pause]').waitFor();
  await fits('portrait after reconnect');
  assert.equal(await el('#controls').evaluate(n=>n.inert),false);

  await page.evaluate(()=>{window.dispatchEvent(new Event('offline'));window.dispatchEvent(new Event('online'))});
  await page.evaluate(()=>window.pendingStatus.at(-1)({status:'printing'}));
  await el('body.stale').waitFor();
  assert.ok(await el('#controls').evaluate(n=>n.inert));

  // Switching apps can change visibility without putting the page in history.
  await page.evaluate(()=>{
    const request=window.fetch;
    window.pendingOverview=[];
    window.fetch=(url,options)=>url==='/creator5/overview'
      ? new Promise(resolve=>window.pendingOverview.push(value=>resolve(new Response(JSON.stringify(value)))))
      : request(url,options);
    window.setHidden=hidden=>{
      Object.defineProperty(document,'hidden',{value:hidden,configurable:true});
      document.dispatchEvent(new Event('visibilitychange'));
    };
    window.dispatchEvent(new Event('online'));
  });
  await page.waitForFunction(()=>window.pendingOverview.length===1);
  await page.evaluate(()=>window.setHidden(true));
  await el('body.stale').waitFor();
  assert.ok(await el('#controls').evaluate(n=>n.inert));
  const pending=await page.evaluate(()=>window.pendingStatus.length);
  await page.evaluate(()=>window.setHidden(false));
  await page.waitForFunction(n=>window.pendingStatus.length>n&&window.pendingOverview.length>=2,pending);
  await page.evaluate(({overview,status})=>{
    window.pendingOverview.at(-1)(overview);
    window.pendingStatus.at(-1)({...status,printFileName:overview.jobs[0].filename});
  },{overview:data.overview,status});
  await el('#metrics130').getByText('5 g',{exact:true}).waitFor();
  await page.evaluate(o=>{
    o.jobs[0].grams=99;
    window.pendingOverview[0](o);
  },data.overview);
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  assert.equal(await el('#metrics130').getByText('5 g',{exact:true}).count(),1);
  assert.equal(await el('#controls').evaluate(n=>n.inert),false);
}

async function connection({el,press,offline,data,page,fits}){
  await el('#commands [data-act=Pause]').waitFor();
  await el('#metrics130').getByText('Inväntar mätdata').waitFor();
  assert.ok(!(await el('#metrics130').innerText()).includes('kWh'));
  await press('[data-view130=both]');
  await el('#live.ok').waitFor();
  await el('#status130.ok').waitFor();
  await page.waitForFunction(()=>['frame','image130'].every(id=>document.getElementById(id).naturalWidth===40));
  await fits('two cameras');
  await page.evaluate(()=>{window.frozenFeed='/creator5/camera-secondary'});
  offline(true);
  await press('#sync');
  await el('body.stale').waitFor();
  await el('#jobcard .eyebrow').getByText('Kontakt saknas').waitFor();
  assert.ok(await el('#controls').evaluate(node=>node.inert || node.hidden));
  assert.equal(await el('#commands [data-act=Pause]').evaluate(b=>{
    b.focus();
    return b===document.activeElement;
  }),false);
  data.status.status='paused';
  offline(false);
  await press('#sync');
  await el('body:not(.stale) #commands [data-act=Resume]').waitFor();
  assert.equal(await el('#controls').evaluate(node=>node.inert),false);
  assert.equal(await el('#commands [data-act=Pause]').count(),0);
  await el('#image130').waitFor({state:'hidden',timeout:16000});
  assert.equal(await el('#status130.ok').count(),0);
  assert.ok(await el('#frame').isVisible());
  await el('#side130 .recover153').waitFor();
  assert.ok(await el('#video .recover153').isHidden());
  await page.evaluate(()=>{window.frozenFeed=''});
  await press('#side130 .recover153');
  await el('#status130.ok').waitFor();
  await press('#pause');
  await el('#frame').waitFor({state:'hidden'});
  await el('#image130').waitFor({state:'hidden'});
  await page.evaluate(()=>{window.dispatchEvent(new Event('offline'));window.dispatchEvent(new Event('online'))});
  assert.equal(await el('.recover153:visible').count(),0);
  assert.equal(await el('#frame').getAttribute('src'),null);
  await press('#pause');
  await el('#live.ok').waitFor();
  await el('#status130.ok').waitFor();
}

if(process.env.UI_ENGINE)assert.ok(['chromium','webkit'].includes(process.env.UI_ENGINE));
for(const engine of [chromium,webkit]){
  if(process.env.UI_ENGINE && process.env.UI_ENGINE!==engine.name())continue;
  test(engine.name()+' UI',async t=>{
    const browser=await engine.launch();
    try{
      for(const [w,h,demo] of [[390,844,false],[768,1024,false],[1366,800,false],[390,844,true]]){
        await t.test(w+'x'+h+(demo?' simulator':' read only'),()=>fixture(browser,w,h,demo,false,navigation));
      }
      for(const [w,h] of [[390,844],[768,1024]]){
        await t.test(w+'x'+h+' mobile recovery',()=>fixture(browser,w,h,false,true,mobileRecovery));
      }
      await t.test('camera stall, lost status and recovery',()=>fixture(browser,1024,768,false,true,connection));
    }finally{await browser.close()}
  });
}
