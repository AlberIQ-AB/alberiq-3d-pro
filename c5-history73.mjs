// Advisory only. Each neighbour represents a different previous print.
export function features73(f){
 if(f.tiles.length<8)return null;
 const vector=[];
 for(const key of ['e','t','f']){
  const a=f.tiles.map(t=>t[key]).sort((a,b)=>a-b);
  for(const p of [.5,.9,.98])vector.push(+a[Math.floor(p*a.length)].toFixed(4));
 }
 return vector;
}
export function predict73(row,history){
 if(!row.vector73)return null;
 const peers=new Map(),id=row.frame.split('/')[0];
 for(const x of history){
  const job=x.frame.split('/')[0];
  if(job===id||!x.vector73||!['Normal','Fel'].includes(x.label))continue;
  const d=row.vector73.reduce((sum,v,i)=>sum+Math.abs(v-x.vector73[i])*[4,10,1][Math.floor(i/3)],0);
  if(d<(peers.get(job)?.d??Infinity))peers.set(job,{d,label:x.label});
 }
 const a=[...peers.values()].sort((a,b)=>a.d-b.d);
 if(a.length<4||new Set(a.map(x=>x.label)).size<2||a[2].d>1.5)return null;
 const errors=a.slice(0,3).filter(x=>x.label==='Fel').length;
 return {errors,label:errors>=2?'Fel':'Normal'};
}
export function metrics73(rows){
 let tested=0,correct=0;
 const alerts=rows.map(x=>{
  const vote=predict73(x,rows);
  if(vote&&x.label){tested++;correct+=Number(vote.label===x.label)}
  return {...x,vote};
 });
 return {alerts,tested,correct};
}
