"""Conservative projected support intersections, not a clearance guarantee."""
import re
def check(g,scan):
    hits=set()
    holes=scan['holes']
    x=y=z=0.
    support=False
    partial=scan['limited']
    for line in g.splitlines():
        if line.startswith(';Z:'):z=float(line[3:])
        if line.startswith(';TYPE:'):support=line.startswith(';TYPE:Support')
        if not line.startswith(('G0 ','G1 ','G2 ','G3 ')):continue
        row=dict((k,float(v)) for k,v in re.findall(r'([XYE])(-?[\d.]+)',line.split(';')[0]))
        u,v=row.get('X',x),row.get('Y',y)
        if support and row.get('E',0)>0 and (x!=u or y!=v):
            if line.startswith(('G2 ','G3 ')):partial=True
            for i,h in enumerate(holes):
                if i in hits:continue
                a,b=h['center']
                first,last={'Z':((x,y),(u,v)),'Y':((x,z),(u,z)),'X':((y,z),(v,z))}[h['axis']]
                dx,dy=last[0]-first[0],last[1]-first[1]
                ax,ay=a-first[0],b-first[1]
                t=min(1,max(0,(ax*dx+ay*dy)/max(1e-12,dx*dx+dy*dy)))
                if (ax-t*dx)**2+(ay-t*dy)**2<=(h['size']*(.58 if h['shape']=='hex' else .5)+.25)**2:hits.add(i)
        x,y=u,v
    return dict(hits=[holes[i] for i in sorted(hits)],partial=partial)
