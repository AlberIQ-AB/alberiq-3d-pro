"""Axis-aligned orientation and conservative rectangular packing for the workbench."""
import numpy as np
import trimesh as tr

faces=[('−Z',0,0),('+Z',0,180),('−Y',0,90),('+Y',0,-90),('−X',1,-90),('+X',1,90)]

def balance98(pts,center):
    # Signed minimum distance to an edge of the convex support polygon.
    def cross(a,b,c):
        return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
    def chain(p):
        h=[]
        for q in p:
            while len(h)>1 and cross(h[-2],h[-1],q)<=0:h.pop()
            h.append(q)
        return h[:-1]
    points=sorted(set(map(tuple,pts)))
    poly=chain(points)+chain(reversed(points))
    if len(poly)<3:return -1.
    return float(min(cross(a,b,center)/np.hypot(a[0]-b[0],a[1]-b[1]) for a,b in zip(poly,poly[1:]+poly[:1])))

def orient(m,allow,force='',compare=False,holes=(),wanted=None):
    v=m.vertices
    normals=m.face_normals
    areas=m.area_faces
    triangles=m.triangles
    center=m.center_mass
    candidates=[]
    for label,axis,angle in faces if (allow or compare) and len(m.split(only_watertight=False))==1 else faces[:1]:
        matrix=tr.transformations.rotation_matrix(np.radians(angle),np.eye(3)[axis])
        up=matrix[2,:3]
        z=v@up
        height=float(np.ptp(z))
        if height>250.001:continue
        down=-(normals@up)
        base=((triangles@up).max(axis=1)-z.min()<.01)&(down>.999)
        foot=float(areas[base].sum())
        if not base.any():continue
        plane=matrix[:2,:3].T
        pts=triangles[base].reshape(-1,3)@plane
        margin=balance98(pts,center@plane)
        stable=margin>0
        width=float(np.ptp(pts,axis=0).min())
        sideholes=sum(1 for h in holes if h['shape']=='round' and h['axis']!=label[-1])
        top=float(areas[(normals@up)>.999].sum())
        steep=(down>np.cos(np.pi/4)+.0001)&~base
        shadow=float(np.sum(areas[steep]*down[steep]))
        # Lower is preferable. Penalise elevated faces and a narrow base.
        score=(not stable,bool(force and force==label[-1]),sideholes,shadow/(foot+1)+height/(foot+1)**.5+.25*height/max(1,float(np.ptp(pts,axis=0).min())))
        candidates.append((score,matrix,dict(face=label,margin=round(margin,2),width=round(width,2),sideholes=sideholes,across=force==label[-1],top=round(top,1),foot=round(foot,2),over=round(shadow,2),height=round(height,2),stable=bool(stable))))
    if not candidates:raise ValueError('fit')
    options=sorted(candidates,key=lambda x:x[0])
    if not allow and candidates[0][2]['face']!='−Z':raise ValueError('fit')
    _,matrix,chosen=options[0] if allow else candidates[0]
    if wanted is not None:
        match=next((x for x in options if x[2]['face']==faces[wanted][0]),None)
        if not allow or match is None:raise ValueError('locked')
        _,matrix,chosen=match
    report=dict(chosen)
    if compare:
        report['comparison98']=[r for _,_,r in options]
        report['locked98']=not allow
    m.apply_transform(matrix)
    report['tested']=len(candidates)
    return report

def place(models,layout,width,spacing):
    # Fixed XY coordinates, including their rotations, take precedence.
    def attempt(order,compact):
        placed=[]
        out={}
        for i in order:
            row=layout[i]
            w,h,z=models[i].extents
            fixed=row['x'] is not None
            opts=[]
            for rot in ([0,90] if not fixed and not row['angle'] else [0]):
                a,b=(w,h) if not rot else (h,w)
                xs=[row['x']] if fixed else [0]+[x+u+spacing+.001 for x,y,u,v in placed]
                ys=[row['y']] if fixed else [0]+[y+v+spacing+.001 for x,y,u,v in placed]
                for x in xs:
                    for y in ys:
                        if x+a>width+.001 or y+b>244.001:continue
                        if any(not (x+a+spacing<=l or l+u+spacing<=x or y+b+spacing<=f or f+v+spacing<=y) for l,f,u,v in placed):continue
                        W=max([x+a]+[l+u for l,f,u,v in placed])
                        H=max([y+b]+[f+v for l,f,u,v in placed])
                        opts.append(((W*H if compact else max(W/width,H/244),W+H,y,x,rot),x,y,a,b,rot))
            if not opts:return
            _,x,y,a,b,rot=min(opts)
            placed.append((x,y,a,b))
            out[i]=(x,y,rot)
        W=max(x+a for x,y,a,b in placed)
        H=max(y+b for x,y,a,b in placed)
        return (W*H,W+H),out
    plans=[]
    for dim in [lambda e:e[0]*e[1],lambda e:max(e[:2]),lambda e:e[1]]:
        order=sorted(range(len(models)),key=lambda i:(layout[i]['x'] is None,-dim(models[i].extents)))
        for compact in [True,False]:
            plan=attempt(order,compact)
            if plan:plans.append(plan)
    if not plans:raise ValueError('fit')
    return min(plans,key=lambda p:p[0])[1]
