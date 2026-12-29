"""Read-only Orca/Creator 5 motion audit. Absolute XY, relative filament, I/J arcs, 1.75 mm."""
import sys,math,re,json,collections,hashlib
from pathlib import Path
from math import hypot,atan2,pi
def length(x,y,u,v,p,cmd):
    if cmd not in ('G2','G3'):return hypot(u-x,v-y)
    if 'R' in p or not ('I' in p or 'J' in p):raise ValueError('unsupported arc')
    i,j=p.get('I',0),p.get('J',0)
    angle=(atan2(v-y-j,u-x-i)-atan2(-j,-i))*(1 if cmd=='G3' else -1)
    return (angle%(2*pi) or 2*pi)*hypot(i,j)
def audit(lines):
    motion=collections.defaultdict(lambda:collections.defaultdict(collections.Counter))
    cfg={};tools=[];changes=[];fan=0;acc=0;speed=0;layer=0;x=y=None;relative=False;kind='Custom'
    marks={};switches=[];waiting=None;pending=None;tower_end=None
    temps=collections.defaultdict(set);fil=collections.Counter();pa=0
    for raw in lines:
        if raw.startswith(';'):
            if raw.startswith(';TYPE:'):kind=raw[6:].strip()
            elif raw.startswith(';LAYER_CHANGE'):layer+=1
            elif raw.startswith('; ') and ' = ' in raw:
                key,value=raw[2:].rstrip('\r\n').split(' = ',1)
                if re.fullmatch(r'[a-z0-9_]+',key) and len(value)<100:cfg[key]=value
            continue
        a=raw.partition(';')[0].split()
        if not a:continue
        c=a[0]
        if c=='G91':raise ValueError('relative XY')
        if c=='M83':relative=True
        if c=='M82':raise ValueError('absolute E')
        if c in ('SET_PRESSURE_ADVANCE','M900'):pa+=1
        if c=='SET_VELOCITY_LIMIT':
            for t in a[1:]:
                if t.startswith('ACCEL='):acc=float(t[6:])
        if c.startswith('T') and c[1:].isdigit():
            if not tools or tools[-1]!=c:
                if tools and layer:
                    changes.append(layer)
                    pending=dict(layer=layer,old=tools[-1],new=c)
                    tower_end=None
                    if len(switches)<100:switches.append(pending)
                tools.append(c)
        if c not in ('G0','G1','G2','G3','G92','M106','M107','M104','M109','M204'):continue
        p={t[0]:float(t[1:]) for t in a[1:] if t[0] in 'XYZIJEFRPST' and len(t)>1}
        if c=='M109' and pending is not None and 'S' in p:pending['heat']=p['S']
        if c=='M204':acc=p.get('S',p.get('P',acc))
        if c in ('M106','M107') and not p.get('P'):fan=round(p.get('S',255)*100/255,1) if c=='M106' else 0
        if c in ('M104','M109') and p.get('S',0)>0:temps[c].add(p['S'])
        if c.startswith('M'):continue
        u,v=p.get('X',x),p.get('Y',y)
        if 'F' in p:speed=p['F']/60
        if layer and c!='G92' and None not in (x,y,u,v):
            d=length(x,y,u,v,p,c)
            if d>.0001:
                if not relative:raise ValueError('requires M83')
                e=max(0,p.get('E',0))
                role=kind if e else 'Travel'
                if e:
                    marks.setdefault(kind,layer)
                    if pending is not None:
                        if kind=='Prime tower':tower_end=(u,v)
                        elif kind!='Custom':
                            pending.update(role=role,at=layer)
                            if tower_end:pending['gap']=round(hypot(tower_end[0]-x,tower_end[1]-y),1)
                            pending=None
                fil[role]+=e
                for bucket in ([role,'L1 '+role] if layer==1 else [role]):
                    m=motion[bucket]
                    for k,val in [('v',speed),('a',acc),('fan',fan),('q',e*pi*.875**2*speed/d)]:
                        m[k][round(val,2)]+=d
        x,y=u,v
    def stats(h):
        target=.95*sum(h.values());s=0
        for v in sorted(h):
            s+=h[v]
            if s>=target:return [h.most_common(1)[0][0],v,max(h)]
    return dict(switches=switches,marks=marks,layers=layer,changes=changes,tools=tools,temps={k:sorted(v) for k,v in temps.items()},pa=pa,
        tower_pct=round(100*fil['Prime tower']/sum(fil.values()),2) if sum(fil.values()) else None,
        motion={role:{k:stats(h) for k,h in m.items()} for role,m in motion.items()},settings=cfg)
if __name__=='__main__':
    for filename in sys.argv[1:]:
        f=Path(filename)
        with f.open(encoding='utf8') as stream:r=audit(stream)
        print(json.dumps(dict(id=f.stem,sha=hashlib.sha256(f.read_bytes()).hexdigest(),**r)),flush=True)
