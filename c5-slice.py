"""Creator 5 Pro job builder. Generic input must first pass c5-model.py."""
import hashlib, json, os, re, subprocess, sys, tempfile, zipfile
from pathlib import Path
ROOT=Path(__file__).resolve().parent
JOBS=ROOT/'jobs'

ORCA=ROOT/'orca-linux'
def check(ok, label):
    if not ok: raise ValueError(label)
def read(name):
    return json.loads((ROOT/('c5-'+name+'.json')).read_text(encoding='utf8'))
HEIGHTS={'fast':0.24,'standard':0.2,'fine':0.16,'premium':0.1}
def validate(raw,temp,bed,custom=False,support=False,quality='standard',speed=7,tower=False):
    height=HEIGHTS[quality]
    text=raw.decode('utf8')
    for item in ('printer_model = Flashforge Creator 5 Pro','filament_type = PETG','curr_bed_type = Textured PEI Plate',f'layer_height = {height}','initial_layer_print_height = 0.25','enable_support = '+str(int(support)),f'filament_max_volumetric_speed = {speed:g}'):
        check('; '+item+'\n' in text,item)
    if tower:
        layers=text.split(';LAYER_CHANGE')
        check(len(layers)==96,'tower height')
        levels=[(i,line.split(';')[0].strip()) for i,chunk in enumerate(layers) for line in chunk.splitlines() if line.startswith(('M104 ','M109 '))]
        check(levels==[(0,'M104 S240'),(0,'M109 S240 T0'),(36,'M109 S238 T0'),(66,'M109 S235 T0')],'tower steps')
    seen=set()
    for line in text.splitlines():
        c=line.partition(';')[0].strip()
        if not c: continue
        op=c.split()[0]
        check(op in 'SET_VELOCITY_LIMIT T0 G1 G21 M109 G3 G2 M104 M106 G17 M140 M83 G90'.split(),'unexpected command '+op)
        if op in ('M104','M109','M140'):
            check((tower and c in ('M109 S238 T0','M109 S235 T0')) or c in (f'M104 S{temp}',f'M109 S{temp} T0',f'M140 S{bed}'),'temperature')
        if op in ('G1','G2','G3'):
            for axis,num in re.findall(r'([XYZ])([-+.\d]+)',c):
                check(0<=float(num)<=256,'outside build volume')
        seen.add(op)
    check({'T0','M104','M109','M140','M83','G90'}<=seen,'incomplete job')
    def field(name):
        return re.findall('^; '+re.escape(name)+r' = (.+)$',text,re.M)[-1]
    grams=float(field('total filament used [g]'))
    check(0<grams<=10000 and 1<=text.count(';LAYER_CHANGE')<=int(256/height),'unexpected size')

    return dict(grams=grams,length_mm=float(field('filament used [mm]')),time=field('estimated printing time (normal mode)'),layers=text.count(';LAYER_CHANGE'))
def build(temp,bed,custom):
    check(temp in range(235,246) and bed in range(70,81),'temperature range')
    model=Path(custom['path'])

    m,p,f=map(read,('machine','process','filament'))
    m.update(curr_bed_type='Textured PEI Plate',default_bed_type='Textured PEI Plate')
    p.update(enable_support='0',initial_layer_speed='25',initial_layer_infill_speed='35',outer_wall_speed='60',inner_wall_speed='85')
    import math
    quality=custom.get('quality','standard')
    height=HEIGHTS[quality]
    p.update(layer_height=str(height),bottom_shell_layers=str(1+math.ceil(.4/height)),top_shell_layers=str(math.ceil(1/height)))
    name='PETG'
    strength=(custom or {}).get('strength','normal')
    density,walls={'light':(10,2),'normal':(15,2),'strong':(30,4)}[strength]
    if custom:p.update(sparse_infill_density=str(density)+'%',wall_loops=str(walls))
    support=bool(custom and custom['support'])
    if support:p.update(enable_support='1',support_threshold_angle='35',support_type='normal(auto)')
    f.update(name=name,filament_vendor=['Generic'],filament_settings_id=[name],filament_colour=['#8C8C89'],filament_max_volumetric_speed=['7'],enable_pressure_advance=['0'],nozzle_temperature_range_high=['250'])
    tuning=custom.get('tuning') if custom else None
    if tuning:
        check(.9<=tuning['flow']<=1.05 and 1<=tuning['speed']<=7 and 40<=tuning['fan']<=90,'profile range')
        f.update(filament_flow_ratio=[str(tuning['flow'])],filament_max_volumetric_speed=[str(tuning['speed'])],fan_max_speed=[str(tuning['fan'])])
    for suffix in ('','_initial_layer'):
        f['nozzle_temperature'+suffix]=[str(temp)]
        f['textured_plate_temp'+suffix]=[str(bed)]
    if custom:
        import uuid
        m['machine_start_gcode']='; C5 job '+uuid.uuid4().hex+'\n'+m['machine_start_gcode']
        f.update(filament_vendor=['Generic'],filament_settings_id=['PETG C5 Pro'],filament_colour=[custom['roll']['color']])
        name=custom['roll']['name']
    tower=bool(custom and custom.get('tower52'))
    if tower:
        check(temp==240 and quality=='standard' and not support,'tower recipe')
        m['layer_change_gcode']=';AFTER_LAYER_CHANGE\n;[layer_z]\n{if layer_num == 35}M109 S238 T0{endif}\n{if layer_num == 65}M109 S235 T0{endif}'
    estimating=bool(custom and custom.get('estimate') is True)
    work=model.parent if estimating else JOBS
    if not estimating:JOBS.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(dir=work) as tmp:
        wd=Path(tmp)
        for k,d in [('machine',m),('process',p),('filament',f)]:
            check(not d.get('post_process'),'external script disabled')
            (wd/(k+'.json')).write_text(json.dumps(d),encoding='utf8')
        (wd/'data').mkdir()
        res=subprocess.run([ORCA,'--datadir',wd/'data','--load-settings',f'{wd}/machine.json;{wd}/process.json','--load-filaments',wd/'filament.json','--arrange','0' if custom else '1','--orient','0','--slice','0','--outputdir',wd,'--export-3mf','stand.3mf',model],cwd=wd,timeout=80,capture_output=True,creationflags=0)
        check(res.returncode==0,'slicer failed')
        raw=(wd/'plate_1.gcode').read_bytes()
        meta=validate(raw,temp,bed,bool(custom),support,quality,tuning['speed'] if tuning else 7,tower)
        if tuning:
            meta['tuning']=tuning
        if tower:meta.update(tower52=True,levels=[240,238,235])
        if estimating:
            print(json.dumps(dict(meta,quality=quality,layer_mm=height)))
            return
        with zipfile.ZipFile(wd/'stand.3mf') as z:
            info=json.loads(z.read('Metadata/plate_1.json'))
            check(info['bed_type']=='textured_plate' and info['filament_ids']==[0] and info['first_extruder']==0 and abs(info['nozzle_diameter']-.4)<.001,'plate settings')
            check(min(info['bbox_all'])>=1 and max(info['bbox_all'])<=255 and len(info['bbox_objects'])==1,'placement')
            check(z.read('Metadata/plate_1.gcode')==raw,'embedded G-code mismatch')
            preview=z.read('Metadata/plate_1.png')
        digest=hashlib.sha256(raw).hexdigest()
        job=digest[:16]
        meta.update(job=job,sha256=digest,model=custom['name'],material=name,slot=1,nozzle_C=temp,bed_C=bed,quality=quality,layer_mm=height,support=False,filename='Stand-'+job+'.gcode')
        if custom:meta.update(strength=strength,offset=[custom.get('x',0),custom.get('y',0)],scale=custom.get('scale',100),rotation=[custom.get(a,0) for a in ('rx','ry','rz')])
        if custom:meta.update(model=custom['name'],support=support,spool=custom['roll']['id'],size=custom['size'],orientation=custom['orientation'],color=custom['roll']['color'])
        for ext,data in [('gcode',raw),('3mf',(wd/'stand.3mf').read_bytes()),('png',preview),('json',json.dumps(meta).encode())]:
            t=wd/('result.'+ext)
            t.write_bytes(data)
            os.replace(t,JOBS/(job+'.'+ext))
        print(json.dumps(meta))
