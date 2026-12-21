import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {readPrinterMeter} from './c5-shelly.mjs';

// Keep the direct reader in the deployed worker even without an HA token.
const worker=readFileSync(new URL('./c5-energy.mjs',import.meta.url),'utf8');
assert.match(worker,/import\(['"]\.\/c5-shelly\.mjs['"]\).*readPrinterMeter\(/);
const config={meterIp:['10','0','0','2'].join('.'),meterMac:'02'+'0'.repeat(10)};
const sample={sys:{mac:config.meterMac},'switch:0':{id:0,apower:8.8,aenergy:{total:67.36}}};
const meter=await readPrinterMeter(config,async (url,options)=>{
  assert.equal(new URL(url).pathname,'/rpc/Shelly.GetStatus');
  assert.equal(options.method,'GET');
  assert.equal(options.redirect,'error');
  return Response.json(sample);
});
assert.equal(meter.watts,8.8);
assert.ok(Math.abs(meter.kWh-0.06736)<1e-10);
for(const bad of [{...sample,sys:{mac:'OTHER'}},{...sample,'switch:0':{...sample['switch:0'],id:1}},{}]){
  const m=await readPrinterMeter(config,async()=>Response.json(bad));
  assert.equal(m.watts,null);
  assert.equal(m.kWh,null);
}
console.log('OK: direct Shelly reader, identity, channel, Wh to kWh and missing data');
