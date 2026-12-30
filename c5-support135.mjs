// Advisory geometry only. No machine connection or effect on the choice of slice.
// Four samples/mm. Store centre lines at their local heights and a lateral
// silhouette for this one. The tool is a 2 mm wide strip in XY, with no Z model.
export function support135(){
 const N=1025, size=N*N, radius=4;
 const modelZ=new Uint32Array(size),supportZ=new Uint32Array(size),cur=new Uint8Array(size);
 const touched=[];
 let level=0;
 const xmin=new Int16Array(N),xmax=new Int16Array(N),ymin=new Int16Array(N),ymax=new Int16Array(N);
 const support=[],issues=new Set();
 let layer=0,budget=12000000,paths=0,best=null,above=null,blocked=null,pinched=null,stopped=false;
 function fail(reason){issues.add(reason)}
 function record(a,b,x,y,z,len){
  const n=+len.toFixed(2);
  return n>(a?.mm||0)?{layer,z,mm:n,x:+x.toFixed(2),y:+y.toFixed(2),type:b}:a;
 }
 function finish(){
  for(const k of touched){
   if(cur[k]&1)modelZ[k]=level;
   if(cur[k]&2)supportZ[k]=level;
   cur[k]=0;
  }
  touched.length=0;
  if(!support.length)return;
  // Dilate the row/column extrema for the selected strip. A blocked sample
  // is a reason to inspect, even if a different slice has an open exit.
  let shut=0,narrow=0,point;
  for(const k of support){
   const x=k%N,y=Math.floor(k/N);
   let left=true,right=true,front=true,back=true;
   for(let j=-radius;j<=radius;j++){
    if(xmin[y+j]<x)left=false;
    if(xmax[y+j]>x)right=false;
    if(ymin[x+j]<y)front=false;
    if(ymax[x+j]>y)back=false;
   }
   const open=+left + +right + +front + +back;
   if(!open){shut++;point??={x:x/4,y:y/4}}
   if(open===1)narrow++;
  }
  if(shut>(blocked?.cells||0))blocked={layer,cells:shut,...point};
  if(narrow>(pinched?.cells||0))pinched={layer,cells:narrow};
 }
 function start(n){
  if(stopped)return;
  if((budget-=8000)<0){fail('limit');stopped=true;return}
  finish();support.length=0;layer=n;

  xmin.fill(N);xmax.fill(-1);ymin.fill(N);ymax.fill(-1);
 }
 function near(grid,k){
  return Math.max(grid[k],grid[k-1],grid[k+1],grid[k-N],grid[k+N],
   grid[k-N-1],grid[k-N+1],grid[k+N-1],grid[k+N+1]);
 }
 function move(cmd,kind,feature,x,y,u,v,z,height){
  if(stopped||kind===1||kind===3)return;
  if(kind===4){fail('type');return}
  if(cmd==='G2'||cmd==='G3'){fail('arc');return}
  if(!(Math.min(x,y,u,v)>=0&&Math.max(x,y,u,v)<=256&&z>0)){fail('position');return}
  level=Math.round(z*1000);
  if(!(height>0&&height<=1)){fail('height');height=.2}
  const bottom=level-Math.round(height*1000);
  const dx=u-x,dy=v-y,len=Math.hypot(dx,dy),n=Math.ceil(len*4);
  if(!n)return;
  if((budget-=n)<0){fail('limit');stopped=true;return}
  const check=layer>1&&!kind&&/wall|perimeter|bridge|bottom surface/i.test(feature)&&!/^internal/i.test(feature);
  paths++;
  let run=0,over=0;
  for(let i=0;i<n;i++){
   const t=(i+.5)/n,a=x+t*dx,b=y+t*dy,X=Math.round(4*a),Y=Math.round(4*b),k=Y*N+X;
   if(!cur[k])touched.push(k);
   if(kind===2){
    if(!(cur[k]&2))support.push(k);
    cur[k]|=2;continue;
   }
   cur[k]|=1;
   xmin[Y]=Math.min(X,xmin[Y]);xmax[Y]=Math.max(X,xmax[Y]);
   ymin[X]=Math.min(Y,ymin[X]);ymax[X]=Math.max(Y,ymax[X]);
   if(!check)continue;
   if(!X||!Y||X===N-1||Y===N-1){fail('edge');continue}
   // Do not treat interleaved layers of another part as a void.
   const mz=near(modelZ,k),sz=near(supportZ,k);
   const below=mz>0&&mz>=bottom-10,gap=sz>0&&sz>=bottom-350;
   if(!below&&!gap){
    run++;
    if(run*len/n>(best?.mm||0))best=record(best,feature,a,b,z,run*len/n);
   }else run=0;
   if(!below&&gap){
    over++;
    if(over*len/n>(above?.mm||0))above=record(above,feature,a,b,z,over*len/n);
   }else over=0;
  }
 }
 function result(){
  if(!stopped)finish();
  if(!paths||layer<2)fail('layers');
  return {best,above,blocked,pinched,layers:layer,issues:[...issues]};
 }
 return {start,move,result,fail};
}
