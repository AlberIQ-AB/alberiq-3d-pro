"""Numbered PETG calibration coupons. Only local geometry and presets enter Orca."""
import sys,json,re,subprocess,zipfile,os,math
from pathlib import Path
import xml.etree.ElementTree as ET
root=Path(__file__).resolve().parent
sys.path.insert(0,str(root/'c5lib'))
import trimesh as tr
import numpy as np
wd=Path(sys.argv[1]).resolve()
q=json.loads((wd/'request.json').read_text())
kind=q['kind']
slot=q['toolId']
rows=q['rows']
def coupon(n,z,x,y):
    # 3x5 positive numerals connected to the lower edge of each square.
    glyph=['75557','26227','71747','71717','55711','74717','74757','71111','75757','75717']
    cells={(i,j) for i in range(20) for j in range(20)}
    for k,d in enumerate(str(n)):
        for j,r in enumerate(glyph[int(d)]):
            for i in range(3):
                if int(r)&(4>>i):cells.add((6+5*k+i,-j-1))
        for i in range(3):cells.add((6+5*k+i,0))
    faces=[]
    for i,j in sorted(cells):
        a,b,c,d=[(i+u+x,j+v+y,0) for u,v in [(0,0),(1,0),(1,1),(0,1)]]
        e,f,g,h=[(p[0],p[1],z) for p in (a,b,c,d)]
        faces.extend([[a,c,b],[a,d,c],[e,f,g],[e,g,h]])
        for key,(A,B,C,D) in zip([(i,j-1),(i+1,j),(i,j+1),(i-1,j)],[(a,b,f,e),(b,c,g,f),(c,d,h,g),(d,a,e,h)]):
            if key not in cells:faces.extend([[A,B,C],[A,C,D]])
    mesh=tr.Trimesh(np.array(faces).reshape(-1,3),np.arange(len(faces)*3).reshape(-1,3))
    assert mesh.is_volume
    return mesh
def save(k,v):
    p=wd/(k+'.json')
    if v.get('post_process'):raise ValueError('script')
    p.write_text(json.dumps(v))
    return str(p)
def read(k):return json.loads((root/('c5-'+k+'.json')).read_text())
def run(args):
    with (wd/'orca.log').open('ab') as log:
        subprocess.run([str(root/'orca-linux'),'--datadir',str(wd/'data'),'--arrange','0','--orient','0','--outputdir',str(wd),*args],cwd=wd,stdout=log,stderr=log,check=True,timeout=85)
m,p=read('machine'),read('process')
m.update(curr_bed_type='Textured PEI Plate',default_bed_type='Textured PEI Plate',exclude_object='1',gcode_label_objects='1')
p.update(layer_height='0.2',initial_layer_print_height='0.2',enable_arc_fitting='disabled',enable_prime_tower='0',enable_support='0',wall_loops='2',top_shell_layers='5',bottom_shell_layers='3',initial_layer_speed='20',initial_layer_infill_speed='20',top_surface_speed='30',outer_wall_speed='40',inner_wall_speed='55',exclude_object='1',gcode_label_objects='1',brim_type='no_brim',ironing_type='no ironing')
fs=[]
for i in range(slot+1):
    f=read('filament')
    f.update(name='PETG M'+str(i+1),filament_vendor=['Generic'],filament_settings_id=['PETG M'+str(i+1)],enable_pressure_advance=['0'],filament_colour=[q['color']],filament_max_volumetric_speed=['7'],nozzle_temperature=['235'],nozzle_temperature_initial_layer=['240'],textured_plate_temp=['75'],textured_plate_temp_initial_layer=['75'],filament_flow_ratio=['0.98'],fan_max_speed=['70'])
    fs.append(save('tool'+str(i),f))
(wd/'data').mkdir(exist_ok=True)
files=[]
cols=4 if kind=='iron' else 5
for i,row in enumerate(rows):
    path=wd/f'Part{i+1:02}.stl'
    coupon(i+1,.2 if kind=='first' else 1.2,118+(i%cols-(cols-1)/2)*29,120+((len(rows)//cols-1)/2-i//cols)*34).export(path)
    files.append(str(path))
run(['--load-settings',save('m',m)+';'+save('p',p),'--load-filaments',';'.join(fs),'--load-filament-ids',','.join([str(slot+1)]*len(rows)),'--export-3mf','base.3mf',*files])
with zipfile.ZipFile(wd/'base.3mf') as src,zipfile.ZipFile(wd/'custom.3mf','w',zipfile.ZIP_DEFLATED) as dst:
    for name in src.namelist():
        b=src.read(name)
        if name=='Metadata/model_settings.config':
            xml=ET.fromstring(b)
            for obj in xml.findall('object'):
                num=int(obj.find("metadata[@key='name']").get('value')[4:6])
                row=rows[num-1]
                overrides={'print_flow_ratio':row[0]/100} if kind=='first' else {'top_solid_infill_flow_ratio':row[0]/100} if kind=='top' else {'ironing_type':'top','ironing_flow':str(row[1])+'%','ironing_speed':row[0],'ironing_spacing':0.15,'ironing_pattern':'rectilinear'}
                for k,v in overrides.items():obj.insert(2,ET.Element('metadata',key=k,value=str(v)))
            b=ET.tostring(xml)
        dst.writestr(name,b)
run(['--slice','0','--export-3mf','check.3mf',str(wd/'custom.3mf')])
with zipfile.ZipFile(wd/'check.3mf') as z:
    g=z.read('Metadata/plate_1.gcode')
    (wd/'plate.gcode').write_bytes(g)
    (wd/'plate.png').write_bytes(z.read('Metadata/plate_1.png'))



# Independently verify speeds and extrusion per mm in the actual final toolpath.
import statistics
code=g.decode()
layers=code.split(';LAYER_CHANGE')[1:]
assert len(layers)==(1 if kind=='first' else 6)
role={'first':'Bottom surface','top':'Top surface','iron':'Ironing'}[kind]
samples=[[] for row in rows]
x=y=v=0
i=None
t=''
centers={}
for l in code.splitlines():
    match=re.match(r'EXCLUDE_OBJECT_DEFINE NAME=Part(\d+)\S+ CENTER=([\d.]+),([\d.]+)',l)
    if match:centers[int(match[1])]=(float(match[2]),float(match[3]))
for l in layers[-1].splitlines():
    if l.startswith(';TYPE:'):t=l[6:]
    if l.startswith('EXCLUDE_OBJECT_START'):i=int(l.split('Part')[1][:2])-1
    if l.startswith('EXCLUDE_OBJECT_END'):i=None
    if l.startswith('G1 '):
        a={k:float(n) for k,n in re.findall(r'([XYEF])(-?[\d.]+)',l)}
        X,Y,v=a.get('X',x),a.get('Y',y),a.get('F',v)
        dist=math.hypot(x-X,y-Y);x,y=X,Y
        if t==role and dist>=10 and a.get('E',0)>0 and i is not None:
            if kind=='iron':assert abs(v/60-rows[i][0])<.01
            samples[i].append(a['E']/dist)
rates=[statistics.median(r) for r in samples]
for i,r in enumerate(rows):
    assert len(samples[i])>=5 and abs((rates[i]/rates[0])/(r[-1]/rows[0][-1])-1)<.01
    u,w=centers[i+1]
    assert abs(u-(128+(i%cols-(cols-1)/2)*29))<3 and abs(w-(128+((len(rows)//cols-1)/2-i//cols)*34))<4
assert set(re.findall(r'^T([0-3])\b',code,re.M))=={str(slot)}
print(json.dumps(dict(rates=rates,cols=cols)))
