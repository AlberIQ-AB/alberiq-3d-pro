// First-layer raster, millimetres. Keep model, brim and supports separate.
// Connectivity is a toolpath estimate, not a physical bond or an object id.
export function foot97(g){
 const layer=g.split(';LAYER_CHANGE',2)[1]
 if(!layer)return null
 const stride=1040,grid=new Uint8Array(stride*stride)
 let type='',x,y,width=.5,partial=false,budget=18000000
 for(const l of layer.split('\n')){
  if(l.startsWith(';TYPE:'))type=l.slice(6).trim()
  if(l.startsWith(';WIDTH:'))width=Number(l.slice(7))
  if(!/^G[0123] /.test(l))continue
  const p=Object.fromEntries([...l.split(';')[0].matchAll(/\b([XYE])(-?[\d.]+)/g)].map(m=>[m[1],+m[2]]))
  const a=x,b=y;x=p.X??x;y=p.Y??y
  if(!(p.E>0)||a===x&&b===y||!type||/tower|skirt|custom|flush/i.test(type))continue
  if(/^G[23]/.test(l)||!(width>0&&width<=2)||![a,b,x,y].every(t=>t>=0&&t<=256)){partial=true;continue}
  const role=/brim/i.test(type)?2:/support/i.test(type)?4:1
  const count=Math.ceil(Math.hypot(x-a,y-b)*8),radius=width*2
  for(let i=0;i<=count;i++){
   const u=6+4*(a+(x-a)*i/count),v=6+4*(b+(y-b)*i/count)
   for(let j=Math.ceil(v-radius);j<=v+radius;j++)for(let k=Math.ceil(u-radius);k<=u+radius;k++){
    if(--budget<0)return null
    if((j-v)**2+(k-u)**2<=radius**2)grid[j*stride+k]|=role
   }
  }
 }
 const patches=[],steps=[-1,1,stride,-stride,stride+1,stride-1,1-stride,-1-stride]
 let support=0,brim=0,model=0
 for(let n=0;n<grid.length;n++){
  if(grid[n]&4)support++
  if(grid[n]&2)brim++
  if(!(grid[n]&1))continue
  let left=stride,right=0,front=stride,back=0,near=0
  const q=[n];grid[n]&=6
  for(const a of q){
   const u=a%stride,v=Math.floor(a/stride)
   left=Math.min(left,u);right=Math.max(right,u);front=Math.min(front,v);back=Math.max(back,v)
   let edge=!!(grid[a]&2)
   for(const d of steps){
    if(grid[a+d]&2)edge=true
    if(grid[a+d]&1){q.push(a+d);grid[a+d]&=6}
   }
   if(edge)near++
  }
  model+=q.length
  if(q.length<16)continue
  const width=(right-left+1)/4,depth=(back-front+1)/4
  patches.push({area:q.length/16,width,depth,brim:near>=4,x:(left-6)/4,y:(front-6)/4})
 }
 if(!model)return null
 return {area:model/16,brim:brim/16,support:support/16,partial:partial||patches.length>100,count:patches.length,patches:patches.sort((a,b)=>b.area-a.area).slice(0,100)}
}
export function risk97(f,height){
 if(!f)return ['Ingen säker analys av modellens första lager.']
 const lines=['9.7 · Modell '+Math.round(f.area)+' mm² · stöd '+Math.round(f.support)+' mm² · fästkant '+Math.round(f.brim)+' mm².']
 if(f.partial)lines.push('Ofullständig kontaktkarta. Kontrollera bågar och små områden i lagervyn.')
 const slim=f.patches.filter(p=>Math.min(p.width,p.depth)<5||p.area<48||height>4*Math.min(p.width,p.depth))
 if(slim.length)lines.push('Kontrollera '+slim.length+' smala eller små fotytor. Hela jobbets höjd används som övre gräns.')
 if(f.brim&&f.patches.some(p=>!p.brim))lines.push('Fästkanten når inte alla fotytor i analysen. Granska varje del separat.')
 return lines
}
