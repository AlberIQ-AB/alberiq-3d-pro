"""Validate the output of the local Orca process only."""
import re, json, zipfile, hashlib, sys, io
from pathlib import Path
import xml.etree.ElementTree as ET
def check(ok,why):
    if not ok: raise ValueError(why)
def digest(b): return hashlib.sha256(b).hexdigest()
raw=Path(sys.argv[1]).read_bytes()
sha=digest(raw)
check(sha==sys.argv[2] and len(raw)<64*1024**2,'reviewed archive required')
tools=json.loads(Path(sys.argv[3]).read_text())
n=len(tools)
check(2<=n<=4 and len({t['spool'] for t in tools})==n,'unique spools')
with zipfile.ZipFile(io.BytesIO(raw)) as z:
    names=z.namelist()
    check(len(set(n.lower() for n in names))==len(names) and not any('..' in n or '\\' in n or ':' in n or n.startswith('/') for n in names),'archive paths')
    check(sum(i.file_size for i in z.infolist())<96*1024**2 and [n for n in names if n.lower().endswith('.gcode')]==['Metadata/plate_1.gcode'],'one plate')
    code=z.read('Metadata/plate_1.gcode')
    png=z.read('Metadata/plate_1.png')
    plate=json.loads(z.read('Metadata/plate_1.json'))
    xml=ET.fromstring(z.read('Metadata/slice_info.config'))
    check(len(xml.findall('plate'))==1,'one slice')
    info={m.get('key'):m.get('value') for m in xml.findall('plate/metadata')}
    fil=sorted(xml.findall('plate/filament'),key=lambda f:int(f.get('id')))
check(plate['bed_type']=='textured_plate' and info['outside']=='false' and plate['filament_ids']==list(range(n)) and len(fil)==n,'plate')
for i,(f,t) in enumerate(zip(fil,tools)):
    check(int(f.get('id'))==i+1 and f.get('type')=='PETG' and float(f.get('nozzle_diameter'))==0.4,'filament')
    color=f.get('color')
    check(color.lower()==plate['filament_colors'][i].lower()==t['color'].lower() and re.fullmatch('#[0-9a-fA-F]{6}',color),'file color')
    t.update(fileColor=color,slotId=i+1,toolId=i,grams=float(f.get('used_g')))
    check(0<t['grams']<=10000,'usage')
g=code.decode()
check('; printer_settings_id = Flashforge Creator 5 Pro 0.4 nozzle\n' in g and '; filament_type = '+';'.join(['PETG']*n)+'\n' in g,'profile')
check([float(x) for x in re.search(r'^; filament used \[g\] = (.+)$',g,re.M)[1].split(',')]==[t['grams'] for t in tools],'weights')
seen=set()
bed=set()
heat=set()
limits={'X':(0,256),'Y':(0,256),'Z':(0,256),'E':(-10,12),'F':(1,36000),'I':(-256,256),'J':(-256,256),'P':(0,1)}
for line in g.splitlines():
    c=line.partition(';')[0].strip()
    if not c: continue
    op,*args=c.split()
    if op.startswith('T'):check(op in {f'T{i}' for i in range(n)},c)
    if op in ('M109','M104') and len(args)==2 and args[0]!='S0':check(args[1] in {f'T{i}' for i in range(n)},c)
    seen.add(op)
    if op in ('G1','G2','G3'):
        for arg in args:
            check(re.fullmatch(r'[XYZEFIJP]-?\d*\.?\d+',arg),c)
            low,high=limits[arg[0]]
            check(low<=float(arg[1:])<=high,c)
    elif op in ('M109','M104','M140'):
        check(re.fullmatch(r'M(?:109|104|140) S\d+(?: T[0-3])?',c),c)
        v=int(args[0][1:])
        if op=='M140':
            check(70<=v<=80 or v==0,c)
            if v: bed.add(v)
        elif op=='M109':
            check(235<=v<=245 and len(args)==2,c)
            heat.add(v)
        else: check(0<=v<=245,c)
    else:
        check(re.fullmatch(r'G17|G21|G90|M83|M400|G92 E0|T[0-3]|M220 S100|M106 (?:P(?:[0-3]|101) )?S\d{1,3}|SET_VELOCITY_LIMIT ACCEL=\d+',c),c)
        if op=='SET_VELOCITY_LIMIT': check(int(c.split('=')[1])<=20000,c)
        if op=='M106': check(int(args[-1][1:])<=255,c)
check({f'T{i}' for i in range(n)}|{'M83','G90','G1'}<=seen and heat and bed,'incomplete')
seconds=int(info['prediction'])
job=sha[:16]
meta=dict(job=job,filename='Plate-'+job+'.3mf',sha256=sha,pathHash=digest(code),model=sys.argv[4],tools=tools,material=f'PETG · M1–M{n}',grams=round(sum(t['grams'] for t in tools),2),time=f'{seconds//60}m {seconds%60}s',layers=g.count(';LAYER_CHANGE'),layer_mm=float(re.search(r'^; layer_height = (.+)$',g,re.M)[1]),support=info['support_used']=='true',nozzle_C='–'.join(map(str,sorted(heat))),bed_C='–'.join(map(str,sorted(bed))))
print(json.dumps(meta,allow_nan=False))
