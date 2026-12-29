import {shift63} from './c5-shift63.mjs';
// A fixed oblique camera cannot see through the toolhead. Track persistent
// changes at the rear edge of each projected column while the bed is high.
export function sight58(m,{data,width,height},zones,head,frame){
 const columns=new Map();
 for(const [x,y] of zones)columns.set(x,Math.min(y,columns.get(x)??Infinity));
 m.columns??=new Map();
 const results=[];
 for(const [x,y] of columns){
  if(head&&x>=2*head.left-18&&x<=2*head.right+18)continue;
  const buf=new Uint8Array(24*52);
  let bright=0,n=0;
  for(let j=y-32;j<y+20;j++)for(let i=x-12;i<x+12;i++){
   const k=4*(Math.floor(j*height/480)*width+Math.floor(i*width/640));
   const r=data[k],g=data[k+1],b=data[k+2];
   if(r+g+b>510)bright++;
   buf[n++]=Number((b>112&&b-r>72&&b-g>26)||(r>115&&r-b>40)||(g>145&&g-r>65));
  }
  if(bright>150)continue;
  const prev=m.columns.get(x)||[];
  if(prev.length>=8&&prev.at(-1).frame===frame-1&&prev.at(-2).frame===frame-2){
   const rows=new Uint8Array(52);
   let high=0,lost=0,edges=0,total=0;
   for(let i=0;i<n;i++){
    const a=buf[i];
    if(a!==prev.at(-1).buf[i]||a!==prev.at(-2).buf[i])continue;
    let seen=0;
    for(let k=0;k<prev.length-2;k++)seen+=prev[k].buf[i];
    if(a&&seen<=1){
     total++;rows[Math.floor(i/24)]++;
     if(i<24*28){high++;if(!buf[i+2]||!buf[i-2]||!buf[i+48]||!buf[i-48])edges++}
    }
    if(!a&&seen>=prev.length-3&&i>=24*20)lost++;
   }
   // A flat outline or a lighting change can produce several separated
   // short bands. Require vertical continuity or extension toward the base.
   let run=0,span=0,base=0;
   for(let j=0;j<rows.length;j++){
    run=rows[j]>=2?run+1:0;
    if(j>=28&&j<38)base+=rows[j];
    if(j<32)span=Math.max(span,run);
   }
   results.push({x,y,high,lost,edges,total,span,base});
  }
  m.columns.set(x,[...prev,{frame,buf}].slice(-14));
 }
 return results;
}
export function incident58(results,layer=0){
 const neighbours=(a,b)=>Math.abs(a.x-b.x)===20&&Math.abs(a.y-b.y)<=32;
 const adjacent=xs=>xs.some(a=>xs.some(b=>neighbours(a,b)));
 const loose=results.filter(v=>v.edges>=38&&v.high>=50&&v.total<500);
 if(loose.some(a=>loose.some(b=>neighbours(a,b)&&
   (layer<1||layer>3||a.span>=12||a.span>=6&&a.base>=20||a.high+b.high>=220))))return 'loose';
 if(adjacent(results.filter(v=>v.lost>=100)))return 'absent';
 return '';
}
export function check58(m,raw,zones,head,frame,at,layer,v){
 const prior=projected58(m,raw,zones,head,frame,at,layer,v);
 return shift63(m,raw,frame,at,prior,head);
}
function projected58(m,raw,zones,head,frame,at,layer,v){
 if(!zones?.length||layer>30||!layer||v.hidden||['dark','bright'].includes(v.kind)){
  m.columns=null;return v
 }
 if(m.time58==null||at-m.time58>85000||frame!==m.frame58+1)m.columns=null;
 m.time58=at;m.frame58=frame;
 const kind=incident58(sight58(m,raw,zones,head,frame),layer);
 v.projected=true;
 if(!kind)return v;
 const confirmed=!m.notice58||frame-m.notice58>18;
 if(confirmed)m.notice58=frame;
 return {...v,kind,confirmed:v.confirmed||confirmed,streak:3,before:Math.max(0,frame-3),
  reason:kind==='loose'?'Möjligt trassel ovanför modellen':'En del kan ha lossnat eller flyttats'};
}
