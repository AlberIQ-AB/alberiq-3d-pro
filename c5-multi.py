"""Offline multi-tool geometry export and PETG estimates. Never writes to jobs."""
import sys,json,runpy,zipfile,subprocess,re,math
from pathlib import Path
root=Path(__file__).resolve().parent
load=runpy.run_path(str(root/'c5-model.py'))['load3mf']
import trimesh as tr
import numpy as np
from PIL import Image,ImageDraw
wd=Path(sys.argv[1]).resolve()
settings=json.loads((wd/'request.json').read_text())
parts=settings['parts']
ids=settings.get('ids',list(range(len(parts))))
layout=settings.get('layout')
plan=dict(mode=settings['plan81'],parts=[]) if layout and settings.get('plan81') else None
meshes=[]
if layout:
    if plan:plan['trial']=settings.get('simOnly100',False)
    meshes,positions=runpy.run_path(str(root/'layout54.py'))['arrange'](wd,layout,load,plan)
    if plan:
        plan.pop('trial',None)
        plan['requested']=plan['mode']=='support' or ((plan['mode']=='auto' or plan['mode'].startswith('face')) and any(r['over']>=.5 for r in plan['parts']))

project=load(wd/'source.3mf',split=len(parts)) if settings.get('project') else None
for i,p in enumerate(parts):
    if layout or p['ext']=='support':continue
    if project is not None:m=project[i]
    elif p['ext']=='demo':
        dims={'flow':[22,22,1.2],'temp':[16,16,3],'speed':[46,8,2]}.get(settings.get('probe'),[18,18,4])
        m=tr.creation.box(dims)
        m.apply_translation([i*18,0,2])
    else:
        src=wd/(str(i)+'.'+p['ext'])
        m=load(src) if p['ext']=='3mf' else tr.load_mesh(src,file_type='stl',process=False)
    m.remove_unreferenced_vertices()
    if not np.isfinite(m.vertices).all() or abs(m.vertices).max()>1e5:raise ValueError('coordinates')
    m.merge_vertices()
    if not m.is_watertight:raise ValueError('open')
    m.fix_normals(multibody=True)
    if not m.is_volume:raise ValueError('volume')
    meshes.append((i,m))
if sum(len(m.faces) for i,m in meshes)>240000:raise ValueError('large')
if settings['mode']=='apart':
    offset=0
    for i,m in meshes:
        m.apply_translation([offset-m.bounds[0,0],-m.bounds.mean(0)[1],-m.bounds[0,2]])
        offset+=m.extents[0]+8
if 'order' in settings and not layout:
    source=dict(meshes)
    meshes=[(i,source[k]) for i,k in enumerate(settings['order']) if k in source]
if settings.get('finish59',{}).get('surface')=='texture':
    if settings.get('blueBack'):
        # The server verifies the exact double-sided 08 project before enabling this.
        if len(meshes)!=4 or not project:raise ValueError('project')
        pieces=[meshes[0][1]]
        front=[]
        for i,mesh in meshes[1:]:
            low,high=sorted(mesh.split(),key=lambda m:m.bounds[0,2])
            if low.bounds[1,2]>.61 or high.bounds[0,2]<2.39:raise ValueError('faces')
            pieces.append(low)
            front.append((i,high))
        meshes=[(0,tr.util.concatenate(pieces))]+front
    for _,m in meshes:m.apply_transform(np.diag([-1.,1.,-1.,1.]))
    if layout:
        for pos in positions:pos['x']=-pos['x']-pos['w']
bounds=np.array([m.bounds for _,m in meshes])
lo=bounds[:,0].min(0)
size=bounds[:,1].max(0)-lo
if max(size[:2])>246 or size[2]>250:raise ValueError('fit')
shift=np.array([128,128,0])-lo-size*[.5,.5,0]
for i,m in meshes:
    m.apply_translation(shift)
    m.export(wd/(str(i)+'.stl'))
# Standard 3MF colors and an assembly. No copied source metadata, settings or machine commands.
with zipfile.ZipFile(wd/'colors.3mf','w',zipfile.ZIP_DEFLATED) as z:
    z.writestr('[Content_Types].xml','<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>')
    z.writestr('_rels/.rels','<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="r1" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>')
    with z.open('3D/3dmodel.model','w') as stream:
        def emit(s):stream.write(s.encode())
        emit('<model unit="millimeter" xml:lang="sv-SE" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"><resources><basematerials id="10">')
        for i,p in enumerate(parts):
            emit(f'<base name="M{i+1} {p["type"]}" displaycolor="{p["color"]}"/>')
        emit('</basematerials>')
        for i,m in meshes:
            emit(f'<object type="model" id="{i+1}" name="M{i+1}" pid="10" pindex="{i}"><mesh><vertices>')
            emit(''.join(f'<vertex x="{x:.6f}" y="{y:.6f}" z="{z:.6f}"/>' for x,y,z in m.vertices))
            emit('</vertices><triangles>')
            emit(''.join(f'<triangle v1="{a}" v2="{b}" v3="{c}"/>' for a,b,c in m.faces))
            emit('</triangles></mesh></object>')
        emit('<object type="model" id="20"><components>'+''.join(f'<component objectid="{i+1}"/>' for i,m in meshes)+'</components></object></resources><build><item objectid="20"/></build></model>')
# Orthographic preview in assigned colors, including unverified material combinations.
image=Image.new('RGB',(800,480),'#10222e')
draw=ImageDraw.Draw(image)
triangles=[]
for i,m in meshes:
    v=m.vertices-[128,128,size[2]/2]
    proj=v @ np.array([[.8,.36,.48],[.6,-.48,-.64],[0,-.8,.6]])
    for idx,normal in zip(m.faces,m.face_normals):
        if normal@[.48,-.64,.6]<0:continue
        color=tuple(round(int(parts[i]['color'][j:j+2],16)*(.62+.38*abs(normal[2]))) for j in (1,3,5))
        triangles.append((proj[idx,2].mean(),proj[idx,:2],color))
pts=np.concatenate([t[1] for t in triangles])
factor=min([736,424]/np.maximum(.01,np.ptp(pts,axis=0)))
for _,points,c in sorted(triangles,key=lambda x:x[0]):
    draw.polygon([tuple(pt) for pt in points*factor+[400,240]],fill=c)
image.save(wd/'view.png')
result=dict(size=size.round(2).tolist(),volumes=[round(m.volume/1000,3) for _,m in meshes])
if layout:
    result['positions']=positions
    if plan:result['plan81']=plan
    for pos in positions:
        pos['x']+=shift[0];pos['y']+=shift[1]
def estimate():
    def read(k):return json.loads((root/('c5-'+k+'.json')).read_text())
    m,p=read('machine'),read('process')
    m.update(curr_bed_type='Textured PEI Plate',default_bed_type='Textured PEI Plate')
    p.update(layer_height='0.2',initial_layer_print_height='0.25',sparse_infill_density='15%',wall_loops='2',enable_support='0',initial_layer_speed='25',initial_layer_infill_speed='35',outer_wall_speed='60',inner_wall_speed='85')
    if settings.get('slowTop'):p['top_surface_speed']=['40']*4 if isinstance(p.get('top_surface_speed'),list) else '40'
    if parts[-1]['ext']=='support':
        p.update(enable_support='1',support_threshold_angle='35',support_type='normal(auto)',support_filament=str(len(parts)),support_interface_filament=str(len(parts)))
    recipe=settings.get('recipe')
    if recipe:
        for k,v in recipe.get('motion120',{}).items():
            m[k]=[str(v)]*4
        a=recipe['process']
        p.update(layer_height={'quick':'0.24','standard':'0.20','premium':'0.10'}[recipe['mode']],initial_layer_print_height='0.20',
          outer_wall_speed=str(a['outer']),top_surface_speed=str(a['top']),small_perimeter_speed=str(a['small']),small_perimeter_threshold=str(a['radius']),
          outer_wall_acceleration=str(a['wallAccel']),top_surface_acceleration=str(a['topAccel']),
          wall_loops=str(a['walls']),top_shell_layers=str(a['shell']),sparse_infill_density=str(a['fill'])+'%',
          prime_tower_width='55',enable_prime_tower='1',ironing_type='no ironing')
    if recipe and recipe.get('extra'):
        for k,v in recipe['extra'].items():p[k]=str(v)
    if settings.get('probe')=='speed':
        p.update(outer_wall_speed='125',inner_wall_speed='125',top_surface_speed='125',internal_solid_infill_speed='125')
    if settings.get('linear08'):p['enable_arc_fitting']='disabled'
    if layout:p.update(enable_arc_fitting='disabled',enable_prime_tower='1' if len(ids)>1 else '0',bottom_shell_layers=str((recipe or {}).get('extra',{}).get('bottom_shell_layers',5)),sparse_infill_pattern=(recipe or {}).get('extra',{}).get('sparse_infill_pattern','gyroid'))
    if plan and plan['requested']:
        p.update(enable_support='1',support_threshold_angle='45',support_type='normal(auto)',support_filament='0',support_interface_filament='0',support_on_build_plate_only='0')
    if settings.get('compact'):p['prime_tower_width']='36'
    finish=settings.get('finish59',{}).get('values',{})
    if settings.get('finish59',{}).get('surface'):p['ironing_type']='no ironing'
    if finish.get('first'):p['first_layer_flow_ratio']=str(finish['first']/100)
    if finish.get('top'):p['top_solid_infill_flow_ratio']=[str(finish['top']/100)]
    if finish.get('iron'):
        speed,flow=finish['iron']
        p.update(ironing_type='topmost' if (recipe or {}).get('ironHighest') else 'top',ironing_flow=str(flow)+'%',ironing_speed=str(speed),ironing_spacing=str((recipe or {}).get('extra',{}).get('ironing_spacing',.15)),ironing_pattern='rectilinear')
    def write(k,v):
        dest=wd/(k+'.json')
        if v.get('post_process'):raise ValueError('script')
        dest.write_text(json.dumps(v))
        return str(dest)
    fs=[]
    for i in range(ids[-1]+1):
        part=parts[ids.index(i) if i in ids else 0]
        f=read('filament')
        f.update(name='PETG M'+str(i+1),filament_vendor=['Generic'],filament_settings_id=['PETG M'+str(i+1)],enable_pressure_advance=['0'],filament_colour=[part['color']],filament_max_volumetric_speed=['7'],nozzle_temperature=['240'],nozzle_temperature_initial_layer=['240'],textured_plate_temp=['75'],textured_plate_temp_initial_layer=['75'])
        if recipe:
            r=recipe['rolls'][ids.index(i) if i in ids else 0]
            for k,prop in [('overhang_fan_speed','bridgeFan'),('close_fan_the_first_x_layers','fanOff')]:
                if prop in r:f[k]=[str(r[prop])]
            for k,v in dict(nozzle_temperature=r['temp'],nozzle_temperature_initial_layer=r['first'],filament_flow_ratio=r['flow'],
              filament_max_volumetric_speed=r['speed'],fan_max_speed=r['fan'],textured_plate_temp=a['bed'],textured_plate_temp_initial_layer=a['bed']).items():
                f[k]=[str(v)]
        if settings.get('probe')=='speed':f['slow_down_for_layer_cooling']=['0']
        fs.append(write('tool'+str(i),f))
    if layout or (settings['mode']=='apart' and not settings.get('probe')):
        separate=[]
        for i,mesh in meshes:
            for solid in mesh.split(only_watertight=False):
                if abs(solid.bounds[0,2])>.01 or not solid.is_volume:raise ValueError('volume')
                if len(separate)>=64:raise ValueError('object count')
                file=wd/f'Part{len(separate)+1:02}.stl'
                solid.export(file)
                separate.append((i,file))
        if len(separate)>1:
            p.update(exclude_object='1',gcode_label_objects='1')
            m.update(exclude_object='1',gcode_label_objects='1')
    else:separate=[]

    inputs=separate or [(i,wd/(str(i)+'.stl')) for i,mesh in meshes]
    (wd/'data').mkdir()
    args=[str(root/'orca-linux'),'--datadir',str(wd/'data'),'--load-settings',write('m',m)+';'+write('p',p),'--load-filaments',';'.join(fs),'--load-filament-ids',','.join(str(ids[i]+1) for i,file in inputs)]
    if not separate and len(meshes)>1:args+=['--assemble']
    args+=['--arrange','0','--orient','0','--slice','0','--outputdir',str(wd),'--export-3mf','check.3mf']+[str(file) for i,file in inputs]
    zone=(recipe or {}).get('options103',{}).get('zone','off')
    if zone!='off':
        h=float(size[2])
        if len(inputs)!=1 or h<3:raise ValueError('variable')
        base=args[:args.index('--slice')]+['--outputdir',str(wd),'--export-3mf','variable.3mf',str(inputs[0][1])]
        subprocess.run(base,cwd=wd,timeout=35,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,check=True)
        end=h*(.5 if zone=='half' else .75)
        begin=end-min(1.,h*.15)
        with zipfile.ZipFile(wd/'variable.3mf','a') as z:z.writestr('Metadata/layer_heights_profile.txt',f'object_id=1|0;0.2;{begin:.5f};0.2;{end:.5f};0.1;{h:.6f};0.1\n')
        args=[str(root/'orca-linux'),'--datadir',str(wd/'data'),'--arrange','0','--orient','0','--outputdir',str(wd),'--slice','0','--export-3mf','check.3mf',str(wd/'variable.3mf')]
    subprocess.run(args,cwd=wd,timeout=85,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,check=True)
    with zipfile.ZipFile(wd/'check.3mf') as z:
        info=json.loads(z.read('Metadata/plate_1.json'))
        count=len(separate) if len(separate)>1 else 0
        if count:
            names=[o['name'] for o in info['bbox_objects'] if o['name']!='wipe_tower']
            if sorted(names)!=sorted(file.name for i,file in separate):raise ValueError('object count')
        if layout and len(ids)>1:
            tower=[b['bbox'] for b in info['bbox_objects'] if b['name']=='wipe_tower']
            if len(tower)!=1:raise ValueError('tower')
            a,b,c,d=tower[0]
            for obj in info['bbox_objects']:
                if obj['name']=='wipe_tower':continue
                l,f,r,t=obj['bbox']
                if not (c+3<=l or r+3<=a or d+3<=f or t+3<=b):raise ValueError('tower clearance')
        if info['filament_ids']!=ids or min(info['bbox_all'])<1 or max(info['bbox_all'])>255:raise ValueError('mapping')
        if [c.lower() for c in info['filament_colors']]!=[p['color'].lower() for p in parts]:raise ValueError('colors')
        g=z.read('Metadata/plate_1.gcode').decode()
        if 1<=len(parts)<=4:
            (wd/'plate.gcode').write_bytes(g.encode())
            (wd/'plate.png').write_bytes(z.read('Metadata/plate_1.png'))
    if zone!='off':
        heights=[float(x) for x in re.findall(r'^;HEIGHT: *([.0-9]+)',g,re.M)]
        if len(heights)<2 or abs(heights[0]-.2)>.001 or abs(heights[-1]-.1)>.01 or not any(.105<x<.195 for x in heights):raise ValueError('variable')
    if plan:
        plan['generated']=bool(re.search(r'^;TYPE:Support',g,re.M))
        if not plan['requested'] and plan['generated']:raise ValueError('support')
        if plan['generated'] and len(layout)==1:
            scan=runpy.run_path(str(root/'fit82.py'))['bores'](meshes[0][1])
            plan['support100']=runpy.run_path(str(root/'support100.py'))['check'](g,scan)
    def field(name):return re.findall('^; '+re.escape(name)+r' = (.+)$',g,re.M)[-1]
    if recipe:
        def matches(key,values):
            actual=[float(v) for v in field(key).split(',')]
            if actual!=values and not (len(set(values))==1 and len(actual) in (1,4) and set(actual)==set(values)):raise ValueError(key)
        for key in ['layer_height','top_surface_speed','small_perimeter_threshold','outer_wall_speed','small_perimeter_speed','outer_wall_acceleration','top_surface_acceleration']:
            matches(key,[float(p[key])]*len(parts))
        for key,param in [('nozzle_temperature','temp'),('nozzle_temperature_initial_layer','first'),('filament_flow_ratio','flow'),('filament_max_volumetric_speed','speed'),('fan_max_speed','fan')]:
            matches(key,[recipe['rolls'][ids.index(i) if i in ids else 0][param] for i in range(ids[-1]+1)])
    if recipe:
        for k,value in recipe.get('motion120',{}).items():matches(k,[value]*4)
        for k,prop in [('overhang_fan_speed','bridgeFan'),('close_fan_the_first_x_layers','fanOff')]:
            values=[float(v) for v in field(k).split(',')] if any(prop in roll for roll in recipe['rolls']) else []
            for slot,roll in zip(ids,recipe['rolls']):
                if prop in roll and values[slot if len(values)>1 else 0]!=roll[prop]:raise ValueError(k)
        if layout and len(ids)>1 and int(field('prime_tower_width'))!=(36 if settings.get('compact') else 55):raise ValueError('tower width')
    if recipe and recipe.get('extra'):
        if recipe.get('options103'):
            for key in ['wall_loops','top_shell_layers','sparse_infill_density','bottom_shell_layers']:
                if field(key)!=p[key]:raise ValueError(key)
        for key,v in recipe['extra'].items():
            if isinstance(v,str):
                if field(key)!=v:raise ValueError(key)
            elif any(float(value)!=v for value in field(key).split(',')):raise ValueError(key)
    for key,param in [('first_layer_flow_ratio','first'),('top_solid_infill_flow_ratio','top')]:
        if finish.get(param) and float(field(key).split(',')[0])!=finish[param]/100:raise ValueError(key)
    if settings.get('finish59',{}).get('surface') and not finish.get('iron') and field('ironing_type')!='no ironing':raise ValueError('ironing')
    if (recipe or {}).get('ironHighest') and field('ironing_type')!='topmost':raise ValueError('topmost')
    if finish.get('iron') and (';TYPE:Ironing' not in g or float(field('ironing_speed'))!=speed or float(field('ironing_flow').strip('%'))!=flow):raise ValueError('iron')
    grams=list(map(float,field('filament used [g]').split(',')))
    if len(grams)!=ids[-1]+1 or any(g for i,g in enumerate(grams) if i not in ids):raise ValueError('unused')
    grams=[grams[i] for i in ids]
    if len(grams)!=len(parts) or min(grams)<=0:raise ValueError('weight')
    tools=[];tower=False;mm=0;layer=0;timeline=[]
    peak=[0.0]*len(parts);x=y=None;feed=0
    for line in g.splitlines():
        if line.startswith(';LAYER_CHANGE'):layer+=1
        if line.startswith(';TYPE:'):tower=line.startswith(';TYPE:Prime tower')
        if re.match(r'^T[0-3]\b',line) and (not tools or tools[-1]!=line[1]):tools.append(line[1]);timeline.append([max(1,layer),int(line[1])])
        if settings.get('probe')=='speed' and line.startswith('G1 '):
            v={k:float(num) for k,num in re.findall(r'([XYEF])(-?\d+\.?\d*)',line.split(';')[0])}
            nx,ny,feed=v.get('X',x),v.get('Y',y),v.get('F',feed)
            if x!=None and y!=None and tools and not tower and v.get('E',0)>0 and layer>1:
                length=math.hypot(nx-x,ny-y)
                if length>20:
                    i=int(tools[-1]);peak[i]=max(peak[i],round(v['E']*math.pi*.875**2*feed/60/length,2))
            x,y=nx,ny
        if tower and re.match(r'^G[123] ',line) and (' X' in line or ' Y' in line):
            e=re.search(r' E([.\d]+)',line)
            if e:mm+=float(e[1])
    if set(tools)!=set(map(str,ids)):raise ValueError('tools')
    return dict(objects57=count,width=int(field('prime_tower_width')),peak=peak if settings.get('probe')=='speed' else None,timeline=timeline if len(timeline)<=10000 else [],grams=grams,time=field('estimated printing time (normal mode)'),changes=len(tools)-1,tower=round(mm*math.pi*.875**2*1.27/1000,2))
if not settings.get('preview') and all(p['type']=='PETG' for p in parts):
    try:result.update(estimate())
    except Exception:result['unverified']=True
print(json.dumps(result))
