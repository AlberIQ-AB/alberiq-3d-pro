import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=file=>readFileSync(new URL(file,import.meta.url),'utf8');
const app=source('c5-app.js'),hub=source('c5-hub.mjs');
const groups=runInNewContext(app.slice(app.indexOf('const monthKey='),app.indexOf('function breakdown('))+'\nmonthGroups');
const [jan,dec]=groups([
 {end:Date.parse('2026-12-31T23:01Z'),cost:0,electricity:0},
 {end:Date.parse('2026-12-31T22:59Z'),cost:0.32,electricity:0.185,used:1.84},
 {end:Date.parse('2026-12-01T10:00Z'),cost:3.32,electricity:null,used:19.31}
]);
assert.equal(jan[0],'2027-01');assert.equal(jan[1].noPower,0);
assert.equal(dec[0],'2026-12');assert.equal(dec[1].noPower,1);
const money=runInNewContext(app.match(/const fixed=.*;/)[0]+'\n'+app.match(/const money=.*;/)[0]+'\nmoney');
assert.equal(money(dec[1].power+dec[1].material),'3,83 kr');
assert.equal(dec[1].grams.toFixed(2),'21.15');
let rows=[{id:1,cost:5,used:12}];
const save=runInNewContext(hub.slice(hub.indexOf('function saveMaterial('),hub.indexOf('function overview('))+'\nsaveMaterial',{
 atomic:fn=>fn(),get:k=>{assert.equal(k,'history');return structuredClone(rows)},
 put:(k,v)=>{assert.equal(k,'history');rows=v}
});
const args={id:1,revision:0,grams:15,cost:7.25,name:'Test'};
for(const invalid of [{id:2},{grams:-5},{name:' '},{cost:Infinity},{cost:-1}])assert.throws(()=>save({...args,...invalid}));
save(args);assert.equal(rows[0].manual.cost,7.25);assert.equal(rows[0].cost,5);
assert.throws(()=>save(args));
save({...args,reset:true,revision:1});assert.equal(rows[0].manual,undefined);assert.equal(rows[0].used,12);
console.log('Monthly costs, missing values, manual corrections and restore OK');
