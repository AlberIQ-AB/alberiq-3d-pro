import assert from 'node:assert/strict';
import {update,costs,value} from './c5-energy.mjs';
const m=(at,kWh,price=2)=>({at,kWh,price});
const r={cost:3.32};update(r,m(890000,10));update(r,m(910000,10.01,4));
assert(Math.abs(costs(r).total-3.35)<1e-8);
const saved=JSON.parse(JSON.stringify(r));update(saved,m(910000,10.01,4));update(saved,m(930000,10.015,-1));
assert(Math.abs(costs(saved).total-3.37)<1e-8);
update(saved,m(940000,0));assert.equal(costs(saved).total,null);
assert.equal(costs({cost:3.32}).total,null);
for(const sample of [m(940000,10.012,null),m(3000000,10.012),m(950000,20)]){
 const t={cost:1};update(t,m(920000,10,sample.price));update(t,sample);assert.equal(costs(t).total,null)
}
assert.equal(value({state:'184',attributes:{unit_of_measurement:'Wh'}},1),.184);
assert.equal(value({state:'unavailable',attributes:{unit_of_measurement:'W'}},0),null);
const n={cost:4};update(n,m(900000,1,-1));update(n,m(912000,1.05,-1));assert(Math.abs(costs(n).total-3.95)<1e-8);
console.log('OK: quarter split, totals, negative prices, persistence, duplicate, unavailable, reset, units, gaps, legacy')
const {quarter}=await import('./c5-energy.mjs');
const feed={at:0,rows:[{from:0,until:500000,price:0},{from:500000,until:1500000,price:-0.1}]};
assert.equal(quarter(feed,0),0);
assert.equal(quarter(feed,500000),-0.1);
assert.equal(quarter(feed,900001),null);
console.log('OK: price transition and freshness');
