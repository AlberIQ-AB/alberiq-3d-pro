import {support135} from './c5-support135.mjs';
// Read-only Orca/Flashforge replay. Only classify deposited material, not retractions or load commands.
export function simulate85(g,full=true,access=false){
 const screen=access?support135():null;
 let feature="";let height135=0;
 const fields=k=>(new RegExp('^; '+k+'[:= ]+([\\d., ]+)','m').exec(g)?.[1]||'').split(',').map(Number);
 const density=fields('filament_density'),diam=fields('filament_diameter');
 const declared=Number(/^; total filament used \[g\] = ([\d.]+)/m.exec(g)?.[1]);
 const mass=[0,0,0,0,0],tools=[0,0,0,0],frames=[],marks={},warnings=new Set();
 let tool=0,kind=4,row=null,x,y,e=0,rel=false,abs=true,n=0,last,changes=0,prevZ=0,estimated=false;
 let towerType=false,tower=0,towerSec=0,feed=0,linear=true,toolMoves=0,purgeSec=0,invalid=false;
 const round=v=>Math.round(v*1000)/1000;
 for(const match of g.matchAll(/[^\r\n]+/g)){
  const s=match[0].trim();
  if(s===';LAYER_CHANGE'){
   if(++n>10000){warnings.add('Fler än 10 000 lager. Analysen avbröts.');break}
   height135=0;screen?.start(n);
   row={z:null,g:0,loss:0,tools:0,changes:0};frames.push(row);continue
  }
  if(s.startsWith(';Z:')&&row){
   const z=Number(s.slice(3));
   if(!Number.isFinite(z)||z<=prevZ||z>256){warnings.add('Kontrollera lagerhöjderna.');marks.höjd??=n}
   else row.z=prevZ=z;
   continue
  }
  if(screen&&s.startsWith(';HEIGHT:'))height135=Number(s.slice(8));
  if(s.startsWith(';TYPE:')){
   const t=s.slice(6).trim();feature=t;
   towerType=/^(prime|wipe) tower$/i.test(t);
   kind=/tower|flush|purge/i.test(t)?1:/support/i.test(t)?2:/brim|skirt|raft/i.test(t)?3:/wall|surface|infill|bridge|ironing|perimeter|gap fill/i.test(t)?0:4;
   if(row&&/bridge|overhang/i.test(t))marks.överhäng??=n;
   continue
  }
  if(s.startsWith(';'))continue;
  const [cmd,...args]=s.split(';',1)[0].split(/\s+/);
  if(/^T\d+$/.test(cmd)){const next=+cmd.slice(1);
   if(row&&next!==tool){
    toolMoves++;
    const rho=density[next]||density[0];
    if(rho>0)purgeSec+=.05*1000/(rho*10);else invalid=true
   }
   tool=next;continue}
  if(cmd==='M83'||cmd==='M82'){rel=cmd==='M83';continue}
  if(cmd==='G90'||cmd==='G91'){abs=cmd==='G90';continue}
  if(!/^(G[0123]|G92)$/.test(cmd))continue;
  const set=cmd==='G92',ox=x,oy=y;
  let de=0,xy=false;
  for(const a of args){
   const v=Number(a.slice(1));if(!Number.isFinite(v))continue;
   if(a[0]==='F'&&!set)feed=v;
   if(a[0]==='X'){x=abs||set?v:x+v;xy=true}
   if(a[0]==='Y'){y=abs||set?v:y+v;xy=true}
   if(a[0]==='E'){de=rel?v:v-e;e=rel&&!set?e+v:v}
  }
  if(set||!row||!xy||de<=0||(ox===x&&oy===y&&cmd!=='G2'&&cmd!=='G3'))continue;
  if(tool>3||!Number.isFinite(x+y)){screen?.fail("position");warnings.add('Okänt verktyg eller läge. Ofullständig analys.');continue}
  if(x<0||y<0||x>256||y>256){warnings.add('Extrudering med slutpunkt utanför 256 × 256 mm.');marks.gräns??=n}
  if(cmd==='G2'||cmd==='G3')marks.båge??=n;
  screen?.move(cmd,kind,feature,ox,oy,x,y,row.z,height135);
  const d=diam[tool]||diam[0],rho=density[tool]||density[0];
  if(!d||!rho)estimated=true;
  const m=de*Math.PI*((d||1.75)/2)**2*(rho||1.27)/1000;
  if(towerType){
   tower+=m;
   if(!(feed>0)||!Number.isFinite(ox+oy)||cmd!=='G1')linear=false;
   else towerSec+=60*Math.hypot(x-ox,y-oy)/feed
  }
  mass[kind]+=m;row.g+=m;row.tools|=1<<tool;
  if(kind>=1&&kind<=3){tools[tool]+=m;row.loss+=m;if(kind===2)marks.stöd??=n}
  if(last!=null&&tool!==last){row.changes++;changes++;marks.byte??=n}
  last=tool
 }
 if(!n||frames.some(r=>!r.g||r.z==null))warnings.add('Lager utan läsbar höjd eller material. Kontrollera filen.');
 if(estimated)warnings.add('Saknade materialdata. Beräknat med 1,75 mm och 1,27 g/cm³ som reservvärden.');
 const total=mass.reduce((a,b)=>a+b),loss=mass[1]+mass[2]+mass[3];
 if(!total||mass[4]>.01)warnings.add('Delar av materialet kunde inte klassas.');
 if(declared>0&&Math.abs(total-declared)>Math.max(.15,.03*declared))warnings.add('Summan av banorna avviker från skivarens total.');
 // Keep tower time distinct from acceleration, heating, travel and wiping.
 const comparable=tower>0&&changes>0&&changes===toolMoves&&!warnings.size&&!invalid;
 const tower88={grams:round(tower),toolMoves,comparable,seconds:linear&&tower>0?round(towerSec):null,
  bucket:comparable?round(.05*changes):null,purgeSeconds:comparable?round(purgeSec):null,
  net:comparable?round(tower-.05*changes):null,threshold:comparable?Number((tower/changes).toFixed(5)):null};
 return {...(screen?{access135:screen.result()}:{}),tower88,mass:mass.map(round),total:round(total),loss:round(loss),tools:tools.map(round),changes,marks,warnings:[...warnings],frames:full?frames.map(r=>[r.z,round(r.g),round(r.loss),r.tools,r.changes]):undefined}
}
