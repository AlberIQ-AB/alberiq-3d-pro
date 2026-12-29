// 320 x 240 detector coordinates. No printer commands.
export function tiles78(f){
 return f.tiles.map(t=>[t.id,Math.round(t.t*140),Math.round(t.e*140),Math.round(t.f*140)])
}
export function camera78(m,tiles,i,at,v,signature){
 const contiguous=!!m.rows78&&m.frame78===i-1&&at>m.time78&&at-m.time78<=85000;
 m.frame78=i;m.time78=at;
 if(!contiguous||v.hidden||['dark','bright'].includes(v.kind)){
  m.rows78=[];m.same78=0;m.hash78=null
  if(v.hidden||['dark','bright'].includes(v.kind))return v
 }
 m.same78=signature&&signature===m.hash78?m.same78+1:1;
 m.hash78=signature;
 if(m.same78>=3){
  m.rows78=[];
  return {...v,kind:'frozen',reason:'Kameran upprepar exakt samma bild. Kontrollera skrivaren på plats',confirmed:m.same78===3,streak:m.same78,before:Math.max(0,i-m.same78)}
 }
 const rows=m.rows78,grid=new Map(tiles.map(([k,t,e])=>[k,t>=7&&e>=20?t:0]));
 const scores=new Map();
 for(const k of grid.keys()){
  const x=k%320;
  if(x>285)continue;
  const cells=[k,k+14,k+3200,k+3214].map(p=>grid.get(p));
  if(!cells.includes(undefined))scores.set(k,cells.reduce((a,b)=>a+b,0))
 }
 rows.push(scores);if(rows.length>11)rows.shift();
 if(rows.length<9)return v;
 let best=0,zone=null;
 for(const [k,s] of scores){
  if(s<76)continue;
  const persistent=Math.min(s,rows.at(-2).get(k)||0,rows.at(-3).get(k)||0);
  if(persistent<76||persistent<=best)continue;
  const baseline=rows.slice(0,-3).map(a=>a.get(k)).filter(Number.isFinite).sort((a,b)=>a-b);
  if(baseline.length<5||persistent-baseline[Math.floor(baseline.length/2)]<36)continue;
  best=persistent;zone={x:k%320,y:Math.floor(k/320),w:28,h:20}
 }
 if(!zone||v.confirmed)return v;
 return {...v,zone,kind:'mesh',reason:'Nytt tätt trådmönster i samma område. Kontrollera trassel',streak:3,before:i-3,confirmed:true}
}
export function decision78(v,alerts,id,now){
 if(!v.confirmed)return 'none';
 const group=k=>['bright','dark','frozen'].includes(k)?'camera':k==='tip'?'tip':'print';
 const prior=alerts.find(x=>x.action!=='log'&&x.frame.startsWith(id+'/')&&group(x.kind)===group(v.kind));
 if(!prior||now-prior.at>=600000)return 'push';
 if(prior.kind===v.kind||alerts.some(x=>x.frame.startsWith(id+'/')&&x.kind===v.kind&&now-x.at<600000))return 'none';
 // A separate physical displacement after an earlier visual anomaly warrants attention.
 if(now-prior.at>=180000&&(v.kind==='shift'||v.kind==='absent'))return 'push';
 return 'log'
}
