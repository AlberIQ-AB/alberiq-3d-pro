export function options103(settings,o){
 if(o===undefined)return
 const {recipe:r,finish59:f}=settings
 if(!o||!r||!f||!settings.layout)throw Error('Välj en platta med profil.')
 const valid=(x,values)=>{if(!values.includes(x))throw Error('Ogiltigt val för yta eller fyllning.');return x}
 const range=(x,min,max)=>{if(!Number.isInteger(x)||x<min||x>max)throw Error('Kontrollera heltal för väggar, fyllning och skal.');return x}
 const top=valid(o.top,['monotonicline','monotonic','concentric','rectilinear'])
 const seam=valid(o.seam,['aligned','back','nearest','random','scarf'])
 const pattern=valid(o.pattern,['gyroid','cubic','adaptivecubic','rectilinear','grid','honeycomb','lightning','concentric'])
 const zone=valid(o.zone,['off','cap','half'])
 if(zone!=='off'&&(r.mode!=='standard'||settings.layout.length!==1))throw Error('Variabel höjd kräver Standard och en enda solid.')
 const p=r.process
 if(o.walls!==0)p.walls=range(o.walls,2,8)
 if(o.fill!==null)p.fill=range(o.fill,0,100)
 if(o.shell!==0)p.shell=range(o.shell,3,14)
 if(p.fill===100&&pattern!=='rectilinear')throw Error('Välj rätlinjig fyllning för 100 %.')
 const extra=r.extra={...r.extra,sparse_infill_pattern:pattern,top_surface_pattern:top,seam_position:seam==='scarf'?'aligned':seam,seam_slope_type:seam==='scarf'?'external':'none'}
 if(o.bottom!==0)extra.bottom_shell_layers=range(o.bottom,3,14)
 if(f.values?.iron)extra.ironing_spacing=f.surface==='iron'?valid(o.spacing,[.1,.15,.2]):.15
 r.options103={top,seam,pattern,zone,bottom:extra.bottom_shell_layers??5,spacing:extra.ironing_spacing??null}
}
