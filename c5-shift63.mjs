// Detect a new, persistent patch of coloured plastic on previously empty bed.
// The reference is local to this job. Never issue printer commands.
export function steady99(heads,head){
 // Reject surfaces revealed when the carriage sweeps to another region.
 return !!head&&heads.slice(-6).filter(h=>h&&Math.abs(h.cx-head.cx)<=40&&Math.abs(h.bottom-head.bottom)<=12).length>=4
}
export function fresh99(history,head){
 if(history.length<14)return null
 const mask=history[13],fresh=new Uint8Array(3200)
 for(let i=560;i<2480;i++){
  const x=i%80,y=Math.floor(i/80)
  if(x<6||x>73||y>11+Math.min(x,80-x)*.55||mask[i]!==1||history[12][i]!==1)continue
  let clear=0
  for(let k=0;k<11;k++)if(history[k][i]===0)clear++
  if(clear>=9)fresh[i]=1
 }
 let best=null
 for(let i=0;i<fresh.length;i++){
  if(!fresh[i])continue
  const q=[i];fresh[i]=0
  for(const p of q)for(const d of [-80,80,-1,1])if(fresh[p+d]){fresh[p+d]=0;q.push(p+d)}
  if(q.length<6||q.length<=(best?.n||0))continue
  const xs=q.map(p=>p%80),ys=q.map(p=>Math.floor(p/80))
  const x=Math.min(...xs)*4,y=64+Math.min(...ys)*4,w=(Math.max(...xs)+1)*4-x,h=64+(Math.max(...ys)+1)*4-y
  best={n:q.length,x,y,w,h,near:!!(head&&x+w>=head.left&&x<=head.right&&y<head.bottom+16)}
 }
 return best
}
export function shift63(m,{data,width,height},frame,at,v,head){
 const w=80,h=40,mask=new Uint8Array(w*h);
 if(!m.history63||frame!==m.frame63+1||at-m.at63>85000||at<=m.at63)m.history63=[];
 const prior=m.score63||0;
 m.frame63=frame;m.at63=at;m.score63=0;m.zone78=null;
 if(v.hidden||['dark','bright'].includes(v.kind)){m.history63=[];return v}
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  let n=0,dark=0;
  for(let dy=0;dy<8;dy+=2)for(let dx=0;dx<8;dx+=2){
   const i=4*(Math.floor((128+y*8+dy)*height/480)*width+Math.floor((x*8+dx)*width/640));
   const r=data[i],g=data[i+1],b=data[i+2];
   if(r+2*g+b<330)dark++;
   if((g>112&&g-r>74)||(r>130&&r-b>55)||(b>150&&b-g>90&&b-r>125))n++;
  }
  mask[y*w+x]=n>=7?1:dark>=12?0:2;
 }
 const history=m.history63;
 m.heads99=history.length?[...(m.heads99||[]).slice(-5),head]:[head]
 history.push(mask);if(history.length>14)history.shift();
 if(history.length<14)return v;
 // Allow bed descent and small registration differences around existing parts.
 // Require a coherent new patch below the carriage against a stable dark background.
 const early=fresh99(history,head)
 if(early&&steady99(m.heads99,head)&&frame-(m.notice63??-100)>=20&&!v.confirmed&&early.near&&early.n>=14&&early.w>=12&&early.h>=20&&early.w<=early.h*1.5&&early.y+early.h>=head.bottom+18){
  const {x,y,w,h}=early
  m.notice63=frame
  return {...v,kind:'shift',zone:{x,y,w,h},reason:'Ny färgad yta intill huvudet i två bilder. Kontrollera om delen har flyttats',confirmed:true,before:frame-2,streak:2}
 }
 const fresh=new Uint8Array(w*h);
 for(let i=2*w+2;i<w*(h-2)-2;i++){
  if(mask[i]!==1||history[12][i]!==1||history[11][i]!==1)continue;
  const x=i%w,y=Math.floor(i/w);
  if(x<6||x>73||y<7||y>11+Math.min(x,80-x)*.55)continue;
  let seen=0;
  for(let k=0;k<10;k++){
   let occupied=0;
   for(let j=i-w;j<=i+w;j+=w)occupied|=Number(history[k][j-1]===1||history[k][j]===1||history[k][j+1]===1);
   seen+=Number(occupied>0||history[k][i]===2);
  }
  if(seen<=2)fresh[i]=1;
 }
 for(let i=0;i<fresh.length;i++){
  if(!fresh[i])continue;
  const q=[i];fresh[i]=0;
  for(const p of q)for(const d of [-w,w,-1,1])if(fresh[p+d]){fresh[p+d]=0;q.push(p+d)}
  if(q.length>55||q.length<9)continue;
  if(q.length>m.score63){
   const xs=q.map(p=>p%w),ys=q.map(p=>Math.floor(p/w));
   m.zone78={x:Math.min(...xs)*4,y:64+Math.min(...ys)*4,w:(1+Math.max(...xs)-Math.min(...xs))*4,h:(1+Math.max(...ys)-Math.min(...ys))*4};
   m.score63=q.length;
  }
 }
 if(frame-(m.notice63??-100)<20)return v;
 // Only accelerate large displacements in the foreground, clear of the carriage.
 const z=m.zone78;
 const shadow=head&&z&&z.x+z.w>=head.left&&z.x<=head.right&&z.y<head.bottom+32;
 const large=m.score63>=32&&z.y>=108&&!shadow;
 if(m.score63<9||prior<9&&!large)return v;
 m.notice63=frame;
 return {...v,kind:'shift',zone:m.zone78,reason:'Ny färgad yta på tidigare tom plats. En del kan ha flyttats',confirmed:true,before:frame-4,streak:3};
}
