// Estimate contact from extruding first-layer paths. 0.5 mm cells.
// Excludes purge, skirt and brim. Arcs are flagged rather than treated as chords.
export function contact58(code){
 const start=code.indexOf(';LAYER_CHANGE');
 if(start<0)return null;
 const stop=code.indexOf(';LAYER_CHANGE',start+14);
 const cells=new Set(),zones=new Map();
 let x,y,type='',brim=false,partial=false;
 for(const line of code.slice(start,stop<0?undefined:stop).split('\n')){
  if(line.startsWith(';TYPE:'))type=line.slice(6).trim();
  if(!/^G[0123] /.test(line))continue;
  const a=Object.fromEntries([...line.split(';')[0].matchAll(/\b([XYE])(-?[\d.]+)/g)].map(m=>[m[1],+m[2]]));
  const ox=x,oy=y;x=a.X??x;y=a.Y??y;
  if(!(a.E>0)||ox==null||oy==null||!type||/tower|skirt|custom|flush/i.test(type)||ox===x&&oy===y)continue;
  if(/brim/i.test(type)){brim=true;continue}
  const n=Math.ceil(Math.hypot(x-ox,y-oy)*4);
  if(/^G[23]/.test(line)||n>1500){partial=true;continue}
  for(let i=0;i<=n;i++){
   const X=ox+(x-ox)*i/n,Y=oy+(y-oy)*i/n;
   if(!(X>=0&&X<=256&&Y>=0&&Y<=256))continue;
   cells.add(Math.round(Y*2)*520+Math.round(X*2));
  }
 }
 if(!cells.size)return null;
 const patches=[];
 for(const id of cells){
  const stack=[id];cells.delete(id);
  let count=0,left=520,right=0,front=520,back=0;
  while(stack.length){
   const k=stack.pop(),u=k%520,v=Math.floor(k/520);count++;
   left=Math.min(u,left);right=Math.max(u,right);front=Math.min(v,front);back=Math.max(v,back);
   for(const step of [1,-1,520,-520,519,-519,521,-521])if(cells.delete(k+step))stack.push(k+step);
   // Approximate projection for the fixed, oblique Creator 5 camera at low Z.
   const X=u/2,Y=v/2,w=1-.000178*X-.001345*Y;
   const px=Math.round((.841*X-1.374*Y+359.45)/w/20)*20,py=Math.round((211.74-.177*X-.431*Y)/w/8)*8;
   if(px>=20&&px<=620&&py>=80&&py<=300)zones.set(px*512+py,[px,py]);
  }
  if(count>=8)patches.push({area:count/4,width:(right-left+1)/2,height:(back-front+1)/2});
 }
 if(!patches.length)return null;
 const risk=patches.some(p=>p.area<48||Math.min(p.width,p.height)<5||p.area/(p.width*p.height)<.4);
 return {risk,brim,partial,patches:patches.length,area:Math.round(patches.reduce((n,p)=>n+p.area,0)),zones:[...zones.values()]};
}
