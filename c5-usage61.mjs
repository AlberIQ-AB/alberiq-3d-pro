import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
const round=n=>Math.round(n*100)/100;
export const reserve=g=>Math.max(2,Math.ceil(g*5)/100);
export const enough=(left,g)=>Number.isFinite(left)&&g>0&&left>=round(g+reserve(g));

// Treat the last observed layer as fully printed. The controller does not report line position.
export function estimate61(text,record){
 const tools=record.tools??[{toolId:0,spool:record.spool,grams:record.grams}];
 if(!Number.isInteger(record.layer)||record.layer<1||record.layer>record.layers||!tools.length)throw Error('layer');
 const by=new Map(tools.map(t=>[t.toolId,{all:0,used:0}]));
 const mm=/^; filament used \[mm\] = (.+)$/m.exec(text)?.[1].split(',').map(Number);
 if(!mm||by.size!==tools.length||new Set(tools.map(t=>t.spool)).size!==tools.length)throw Error('mapping');
 let layer=0,tool=0,relative=false;
 for(const raw of text.split('\n')){
  if(raw.startsWith(';LAYER_CHANGE')){layer++;continue}
  const l=raw.split(';',1)[0].trim();
  if(/^M82\b/.test(l))throw Error('absolute');
  if(/^M83\b/.test(l))relative=true;
  if(/^T\d+\b/.test(l))tool=parseInt(l.slice(1),10);
  if(!/^G[0123] /.test(l)||!l.includes(' E')||! / [XY][-+.\d]/.test(l))continue;
  const e=Number(/ E(\S+)/.exec(l)?.[1]);
  if(!(e>0))continue;
  if(!relative||!by.has(tool))throw Error('tool');
  const a=by.get(tool);a.all+=e;if(layer<=record.layer)a.used+=e;
 }
 if(layer!==record.layers)throw Error('count');
 return tools.map(t=>{
  const a=by.get(t.toolId);
  if(!(t.grams>0&&a.all>0&&Math.abs(mm[t.toolId]-a.all)<Math.max(.5,a.all*.002)))throw Error('length M'+(t.toolId+1)+' '+a.all+' / '+mm[t.toolId]);
  return {...t,used:round(t.grams*a.used/a.all)};
 });
}
export function debit61(root,r,stock,meta){
 if(r.manual||r.used!=null||r.debit61||r.outcome==='Klar')return false;
 const j=meta(r.file);
 if(!j||!Number.isInteger(r.layers)||r.layers!==j.layers||!/^[a-f0-9]{16}$/.test(j.job))throw Error('job');
 const raw=fs.readFileSync(join(root,'jobs',j.job+'.gcode'));
 if(createHash('sha256').update(raw).digest('hex')!==(j.pathHash||j.sha256))throw Error('hash');
 const tools=estimate61(raw.toString(),r);
 const rows=tools.map(t=>{
  const s=stock.find(x=>x.id===t.spool);
  if(!s||!(s.grams>0)||!Number.isFinite(s.remaining))throw Error('spool');
  t.cost=s.price==null?null:t.used*s.price/s.grams;
  return {s,t};
 });
 for(const {s,t} of rows)s.remaining=Math.max(0,round(s.remaining-t.used));
 if(r.tools)r.tools=tools;
 r.used=round(tools.reduce((n,t)=>n+t.used,0));
 r.cost=tools.every(t=>t.cost!=null)?round(tools.reduce((n,t)=>n+t.cost,0)):null;
 r.debit61={layer:r.layer,at:Date.now(),method:'layer-end'};
 delete r.review61;
 return true;
}
