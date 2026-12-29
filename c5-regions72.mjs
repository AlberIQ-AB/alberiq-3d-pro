// Coarse connected components of the first deposited layer, never exclusion ids.
export function regions72(code){
 const layer=code.split(';LAYER_CHANGE',2)[1];
 if(!layer)return [];
 const cells=new Set();let x,y,kind='';
 for(const line of layer.split('\n')){
  if(line.startsWith(';TYPE:'))kind=line.slice(6).trim();
  if(!/^G[0123] /.test(line))continue;
  const a=Object.fromEntries([...line.split(';')[0].matchAll(/\b([XYE])(-?[\d.]+)/g)].map(m=>[m[1],+m[2]]));
  const ox=x,oy=y;x=a.X??x;y=a.Y??y;
  if(!kind||/tower|custom|brim|skirt|flush/i.test(kind)||!(a.E>0)||!line.startsWith('G1 ')||
     ![x,y,ox,oy].every(n=>n>=0&&n<=256))continue;
  const n=Math.ceil(Math.hypot(x-ox,y-oy));
  for(let i=0;i<=n&&n>0;i++)cells.add(300*Math.round(oy+(y-oy)*i/n)+Math.round(ox+(x-ox)*i/n));
 }
 const parts=[];
 for(const id of cells){
  let a=256,b=256,c=0,d=0,count=0;
  const stack=[id];cells.delete(id);
  while(stack.length){
   const k=stack.pop(),u=k%300,v=Math.floor(k/300);
   count++;a=Math.min(a,u);b=Math.min(b,v);c=Math.max(c,u);d=Math.max(d,v);
   for(let dx=-3;dx<=3;dx++)for(let dy=-3;dy<=3;dy++){
    const t=k+dx+300*dy;if(cells.delete(t))stack.push(t)
   }
  }
  if(count>=8)parts.push({name:'Kontaktyta '+(parts.length+1),info:'Uppskattat område på lager 1. Delar kan slås ihop eller delas. Bågar saknas.',poly:[[a,b],[c,b],[c,d],[a,d]]});
 }
 return parts.length<=100?parts:[];
}
