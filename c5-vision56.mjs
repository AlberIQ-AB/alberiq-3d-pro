// Local, per-job nearest-neighbour anomaly detection for the fixed C5P camera.
// Features use a 320x240 reference grid. No command interface is exposed.

export function describe({data,width:w,height:h}){
 if(w<80||h<60||data.length!==4*w*h)throw Error('camera dimensions');
 const v=new Uint8Array(320*240),ink=new Uint8Array(v.length);
 let light=0;
 for(let y=0;y<240;y++)for(let x=0;x<320;x++){
  const i=(Math.floor(y*h/240)*w+Math.floor(x*w/320))*4;
  const r=data[i],g=data[i+1],b=data[i+2],k=y*320+x;
  light+=v[k]=Math.round((r+2*g+b)/4);
  ink[k]=Number(r-g>29||g-b>22||b-r>95&&b>158||v[k]>175);
 }
 // The front of the carriage extends into the top gantry. Find its bright
 // vertical panel above the bed, never infer a head from the part alone.
 let start=-1,best=0,head=null;
 for(let x=0;x<=320;x++){
  let bright=0;
  if(x<320)for(let y=20;y<58;y+=2)bright+=Number(v[y*320+x]>153);
  if(bright>=12){if(start<0)start=x;continue}
  if(start>=0){
   const width=x-start;
   if(width>=16&&width<=94&&width>best){
    let bottom=57;
    for(let y=55;y<=100;y++){
     let n=0;
     for(let j=start;j<x;j++)n+=Number(v[y*320+j]>142);
     if(n<width*.31)break;
     bottom=y;
    }
    best=width;head={left:start-10,right:x+Math.max(52,width*1.1),bottom,cx:x};
   }
   start=-1;
  }
 }
 const tiles=[];
 let nozzle=0,nozzleN=0,covered=0;
 // Approximate silhouette of the bed. The bright front lip is excluded.
 for(let y=70;y<146;y+=10)for(let x=20;x<300;x+=14){
  if(y>70+.42*x||y>222-.45*x||y<63+.054*x)continue;
  if(head&&x+14>=head.left&&x<=head.right&&y<head.bottom+11){covered++;continue}
  let l=0,e=0,f=0,t=0;
  for(let j=y;j<y+10;j++)for(let i=x;i<x+14;i++){
   const k=j*320+i,a=v[k];l+=a;f+=ink[k];
   e+=Number(Math.max(Math.abs(a-v[k+1]),Math.abs(a-v[k+320]))>40);
   t+=Number((a-v[k+2]>44&&a-v[k-2]>44)||(a-v[k+640]>44&&a-v[k-640]>44));
  }
  tiles.push({id:y*320+x,l:l/140,e:e/140,f:f/140,t:t/140});
 }
 if(head)for(let y=head.bottom+2;y<head.bottom+13;y++)for(let x=head.cx-11;x<=head.cx+11&&x<320;x++){
  const k=y*320+x;
  if(v[k]>178&&Math.abs(v[k]-v[k+1])>42)nozzle++;
  nozzleN++;
 }
 return {raw:{data,width:w,height:h},light:light/v.length,tiles,head,covered,nozzle:nozzle/Math.max(nozzleN,1)};
}
const reasons={dark:'För mörkt för bildanalys',bright:'Kamerabilden är överexponerad',shift:'En del kan ha flyttat sig',strings:'Nya täta trådmönster på plattan',tip:'Möjlig plastansamling vid munstycket'};
const distance=(a,b)=>Math.abs(a.l-b.l)/60+Math.abs(a.e-b.e)*6+Math.abs(a.f-b.f)*1.5+Math.abs(a.t-b.t)*8;
// A low, broad band of red PETG (e.g. the first purge frame)
 // has many bright edges. Only discount it when the whole cluster
 // fits in the band and the space immediately above it is clear.
export function flatBand(raw,ids){
 if(!raw||ids.length<3)return false;
 const {data,width,height}=raw;
 const xs=ids.map(i=>2*(i%320)),ys=ids.map(i=>2*Math.floor(i/320));
 const x0=Math.min(...xs),x1=Math.max(...xs)+28,y0=Math.min(...ys),y1=Math.max(...ys)+20;
 if(y1-y0!==40||x1-x0>112||x1-x0<56)return false;
 let broad=0,top=Infinity,bottom=-1;
 for(let y=y0-6;y<y1+4;y++){
  let red=0;
  for(let x=x0;x<x1;x++){
   const k=4*(Math.floor(y*height/480)*width+Math.floor(x*width/640));
   if(data[k]>115&&data[k]-data[k+1]>45)red++;
  }
  if(red>=3){top=Math.min(top,y);bottom=y}
  if(red>=(x1-x0)*.55)broad++;
 }
 if(broad<5||bottom-top>21||top<y0+6||bottom>=y1+2)return false;
 let peaks=0;
 for(let y=Math.max(top-12,y0);y<top-2;y++)for(let x=x0;x<x1;x++){
  const k=4*(Math.floor(y*height/480)*width+Math.floor(x*width/640));
  if(data[k]>155||data[k+1]>155||data[k+2]>185)peaks++;
 }
 return peaks<12;
}
export function inspect56(model,f,frame,at,layer){
 const gap=model.at!=null&&(at-model.at>85000||model.num+1!==frame);
 if(gap||!model.samples)Object.assign(model,{age:new Map(),samples:new Map(),streak:0,clear:0,points:[],reason:'',tip:[]});
 model.at=at;model.num=frame;
 let learned=0,loss=[],gain=[],tangle=[],distanceMax=0;
 const neighbours=ids=>ids.filter(i=>ids.some(j=>j!==i&&Math.abs(Math.floor(j/320)-Math.floor(i/320))<=10&&Math.abs(j%320-i%320)<=14));
 const usable=f.light>=16&&f.light<=242;
 if(usable)for(const a of f.tiles){
  const mem=model.samples.get(a.id)||[];
  let outlier=false;
  if(mem.length>=5){
   learned++;
   const near=mem.map(b=>distance(a,b)).sort((a,b)=>a-b);
   const score=(near[0]+near[1]+near[2])/3;
   distanceMax=Math.max(distanceMax,score);
   const recent=mem.slice(-5);
   const mean=k=>recent.reduce((n,b)=>n+b[k],0)/recent.length;
   if(score>1.15){
    if(a.f-mean('f')>.52){gain.push(a.id);outlier=true}
    if(mean('f')-a.f>.52){loss.push(a.id);outlier=true}
    if(a.t>.095&&a.e>.22&&a.t>mean('t')+.075&&a.e>mean('e')+.13){tangle.push(a.id);outlier=true}
   }
  }
  if(!outlier||model.streak>=3){model.samples.set(a.id,[...mem,a].slice(-16));model.age.delete(a.id)}
  else if(!model.streak){

   const age=model.age.get(a.id);
   if(age!=null&&frame-age>=4){model.samples.set(a.id,[...mem,a].slice(-16));model.age.delete(a.id)}
   else if(age==null)model.age.set(a.id,frame)
  }
 }
 const masked=f.covered>0,hidden=f.tiles.length<18;
 const moved=neighbours(loss),added=neighbours(gain),strings=neighbours(tangle);
 if(f.head&&f.nozzle>.14)model.tip=[...model.tip,f.head.cx].slice(-4);else model.tip=[];
 const tip=model.tip.length>=2&&Math.max(...model.tip)-Math.min(...model.tip)>24;
 const area=strings.some(i=>strings.some(j=>Math.abs(Math.floor(i/320)-Math.floor(j/320))===10&&Math.abs(i%320-j%320)===14));
 let kind=f.light<16?'dark':f.light>242?'bright':hidden?'':strings.length>=3&&area?'strings':moved.length>=4&&added.length>=4?'shift':tip?'tip':'';
 if(kind==='strings'&&layer>=1&&layer<=3&&flatBand(f.raw,strings))kind=tip?'tip':'';
 const points=kind==='strings'?strings:kind==='shift'?moved:[];
 const adjacent=points.some(i=>model.points.some(j=>Math.abs(Math.floor(i/320)-Math.floor(j/320))<=10&&Math.abs(i%320-j%320)<=14));
 const same=kind&&kind===model.reason&&(!points.length||adjacent);
 model.streak=kind?(same?model.streak+1:1):0;
 if(!same)model.before=Math.max(0,frame-1);
 model.points=points;model.reason=kind;
 model.clear=kind?0:model.clear+1;
 if(model.clear>=4)model.incident=false;
 const confirmed=model.streak>=3&&!model.incident;
 if(confirmed)model.incident=true;
 return {version:56,layer,kind,reason:reasons[kind]||'',streak:model.streak,confirmed,masked,hidden,
  before:model.before,learning:usable&&learned<15,visible:f.tiles.length,covered:f.covered,
  score:+distanceMax.toFixed(2),first:layer===1};
}
