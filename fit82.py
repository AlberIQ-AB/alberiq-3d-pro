"""Recognise closed axis-aligned internal cylinders and regular hexagonal recesses."""
import numpy as np
from collections import defaultdict

def bores(m):
    result=[]
    limited=False
    for axis in range(3):
        ii=[i for i in range(3) if i!=axis]
        tri=m.triangles
        ids=np.where((np.abs(m.face_normals[:,axis])<1e-5)&(np.ptp(tri[:,:,axis],axis=1)>.01))[0]
        if len(ids)>60000:
            limited=True
            continue
        edges=defaultdict(list)
        for k in ids:
            t=tri[k]
            # Each rectangular patch projects to one segment, even when triangulated.
            keys=sorted(set(map(tuple,t[:,ii].round(4))))
            if len(keys)!=2:continue
            edges[tuple(keys)].append((m.face_normals[k,ii],float(t[:,axis].min()),float(t[:,axis].max())))
        graph=defaultdict(set)
        for a,b in edges:
            graph[a].add(b);graph[b].add(a)
        seen=set()
        for start in graph:
            if start in seen:continue
            points=[start];seen.add(start)
            for a in points:
                for b in sorted(graph[a]):
                    if b not in seen:
                        seen.add(b);points.append(b)
            n=len(points)
            if (n!=6 and n<12) or any(len(graph[p])!=2 for p in points):continue
            pairs=[(a,b) for a in points for b in graph[a] if a<b]
            p=np.array(points);center=p.mean(axis=0)
            radii=np.linalg.norm(p-center,axis=1)
            r=float(radii.mean())
            if not .25<=r<=75 or np.ptp(radii)>.005:continue
            lengths=np.linalg.norm(np.array([a for a,b in pairs])-np.array([b for a,b in pairs]),axis=1)
            if np.max(abs(lengths-2*r*np.sin(np.pi/n)))>.002:continue
            if any(np.dot(normal,center-a)<=0 for a,b in pairs for normal,_,_ in edges[a,b]):continue
            # Repeated coaxial openings share one projected profile.
            if len(result)>=24:
                limited=True
                break
            result.append(dict(axis='XYZ'[axis],shape='hex' if n==6 else 'round',
                size=round(2*r*(np.cos(np.pi/n) if n==6 else 1),3),
                minimum=round(2*r*np.cos(np.pi/n),3),center=center.round(2).tolist()))
    return dict(holes=result,limited=limited)

def assess(scan,config,face):
    axis=face[-1]
    force=config.get('force','')
    target=config.get('diameter')
    holes=[]
    for h in scan['holes']:
        a=dict(h,vertical=h['axis']==axis)
        if target is not None and h['shape']=='round':
            gap=round(h['minimum']-target,3)
            a.update(gap=gap,within=bool(config['low']<=gap<=config['high']))
        holes.append(a)
    return dict(scan,holes=holes,force=force,across=bool(force and force==axis),target=target,
                low=config.get('low'),high=config.get('high'),guide=config.get('guide',False))
