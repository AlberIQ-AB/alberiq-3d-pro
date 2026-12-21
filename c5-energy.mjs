import fs from 'node:fs';
import {get,put} from './c5-store.mjs';
import {pathToFileURL} from 'node:url';
const Q=900000;
export function value(raw,i){
 const n=Number(raw.state),u=raw.attributes?.unit_of_measurement;
 if(typeof raw.state!=='string'||!raw.state.trim()||!Number.isFinite(n)||(!i&&n<0)||i===1&&n<0)return null;
 if(i===0&&u==='W'||i===1&&u==='kWh'||i===2&&u==='SEK/kWh')return n;
 if(i===1&&u==='Wh')return n/1000;
 return null;
}
export function live(now=Date.now()){
 const m=get('meter');
 if(!m||now-m.at>35000)return {at:null,watts:null,kWh:null,price:null};
 return m;
}
export function update(r,m){
 const e=r.energy??={kWh:0,sek:0,partial:!!r.partial,missingPrice:false};
 const last=e.last;
 if(m.kWh==null){if(!last)e.partial=true;return}
 if(last&&m.at<=last.at)return;
 if(last){
  const diff=m.kWh-last.kWh,dt=m.at-last.at;
  if(diff<0||diff>dt/3600000*3.1+0.06){e.partial=true}
  else{
   e.kWh+=diff;
   const boundary=(Math.floor(last.at/Q)+1)*Q;
   const share=Math.min(1,(boundary-last.at)/dt);
   if(diff>0){
    if(m.at>boundary+Q||last.price==null||share<1&&m.price==null)e.missingPrice=true;
    else e.sek+=diff*(share*last.price+(1-share)*(m.price??0));
   }
  }
 }
 e.last=m;
}
export function costs(r){
 const e=r.energy;
 const complete=e?.last&&!e.partial&&!e.missingPrice;
 const el=complete?e.sek:null;
 return {...r,electricity:el,total:el!=null&&r.cost!=null?r.cost+el:null};
}
export function quarter(feed,now){
 if(!feed||now<feed.at||now-feed.at>900000)return null;
 const row=feed.rows.find(i=>i.from<=now&&now<i.until);
 return Number.isFinite(row?.price)?row.price:null;
}
async function tick(){
 const config=JSON.parse(fs.readFileSync(new URL('./private.json',import.meta.url),'utf8'));
 const m=await (await import('./c5-shelly.mjs')).readPrinterMeter(config);
 let rate=null;
 try{rate=quarter(JSON.parse(fs.readFileSync(new URL('./run/tibber.json',import.meta.url))),m.at)}catch{}
 if(rate!=null){m.price=rate;m.source='Prisfil'}
 else if(Number.isFinite(config.price)){m.price=config.price;m.source='Fast pris'}
 put('meter',m);
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 async function loop(){try{await tick()}catch{console.error('Mätning saknas')}setTimeout(loop,9000)}
 loop()
}
