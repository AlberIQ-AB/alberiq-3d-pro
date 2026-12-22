"""Import geometry only. All printer instructions come from local presets."""
from pathlib import Path
import sys, json, zipfile, posixpath, runpy
root=Path(__file__).resolve().parent
sys.path.insert(0,str(root/'c5lib'))
import numpy as np
import trimesh as tr
from defusedxml.ElementTree import fromstring
def require(ok):
    if not ok: raise ValueError('unsupported geometry')
def load3mf(src, split=False):
    z=zipfile.ZipFile(src)
    names={n.lower():n for n in z.namelist() if n.lower().endswith('.model')}
    require(len(names)<=64 and sum(z.getinfo(n).file_size for n in names.values())<=65000000)
    docs={}
    def doc(n):
        if n not in docs:
            data=z.read(names[n])
            require(data.count(b'<')<1200000)
            docs[n]=fromstring(data,forbid_dtd=True)
        return docs[n]
    def mat(node):
        m=np.eye(4)
        if 'transform' in node.attrib:m[:,:3]=np.array(node.get('transform').split(),float).reshape(4,3)
        return m.T
    parts=[];count=0;nodes=0
    tools=[];assignments={}
    if split and 'Metadata/model_settings.config' in z.namelist():
        require(z.getinfo('Metadata/model_settings.config').file_size<8000000)
        config=fromstring(z.read('Metadata/model_settings.config'),forbid_dtd=True)
        require(len(config.findall('plate'))<=1)
        for obj in config.findall('object'):
            for part in obj.findall('part'):
                require(part.get('subtype','normal_part')=='normal_part')
                ext=part.find("metadata[@key='extruder']")
                if ext is None:ext=obj.find("metadata[@key='extruder']")
                if ext is not None:assignments[(obj.get('id'),part.get('id'))]=int(ext.get('value'))-1
    def load(n,item,t,depth,parent=None):
        nonlocal count,nodes
        nodes+=1
        require(depth<=12 and nodes<1000)
        t=t@mat(item)
        p=next((v for k,v in item.attrib.items() if k.endswith('}path')),None)
        if p:n=posixpath.normpath(posixpath.join(posixpath.dirname(n),p)).lstrip('/').lower()
        obj=next(o for o in doc(n).findall('./{*}resources/{*}object') if o.get('id')==item.get('objectid'))
        mesh=obj.find('./{*}mesh')
        if mesh is None:
            for c in obj.findall('./{*}components/{*}component'):load(n,c,t,depth+1,obj.get("id"))
        else:
            if split:
                tool=assignments.get((parent or obj.get('id'),obj.get('id')))
                if tool is None and 'pindex' in obj.attrib:tool=int(obj.get('pindex'))
                require(tool in range(split))
                tools.append(tool)
            verts=mesh.find('./{*}vertices');faces=mesh.find('./{*}triangles')
            count+=len(faces);require(count<=500000 and len(verts)<=500000)
            v=np.array([[a.get(k) for k in ('x','y','z')] for a in verts],float)
            f=np.array([[a.get(k) for k in ('v1','v2','v3')] for a in faces],int)
            require(f.min()>=0 and f.max()<len(v))
            parts.append(tr.Trimesh(v,f,process=False).apply_transform(t))
    main='3d/3dmodel.model'
    scale={'millimeter':1,'inch':25.4,'meter':1000,'centimeter':10,'micron':.001,'foot':304.8}[doc(main).get('unit','millimeter')]
    for item in doc(main).findall('./{*}build/{*}item'):
        if item.get('printable','1') not in ('false','0'):load(main,item,np.eye(4),0)
    require(parts)
    if split:
        require(set(tools)==set(range(split)))
        return [tr.util.concatenate([m for m,t in zip(parts,tools) if t==i]).apply_scale(scale) for i in range(split)]
    return tr.util.concatenate(parts).apply_scale(scale)
def oriented(mesh,mode):
    mesh.remove_unreferenced_vertices();mesh.merge_vertices()
    require(len(mesh.faces)<=500000 and np.isfinite(mesh.vertices).all() and max(mesh.extents)<600)
    require(mesh.is_watertight)
    mesh.fix_normals(multibody=True)
    require(mesh.is_volume)
    normals=mesh.face_normals;areas=mesh.area_faces
    from collections import Counter
    directions=Counter()
    for i in np.argsort(areas)[-20000:]:directions[tuple(normals[i].round(3))]+=areas[i]
    choices=[(0,0,-1)]
    if mode!='keep':choices+=list(dict(directions.most_common(10)))
    best=None
    for direction in choices:
        n=np.array(direction,dtype=float);n/=np.linalg.norm(n)
        d=mesh.vertices@n;span=d.max()-d.min()
        if span>250:continue
        bottom=d[mesh.faces].min(axis=1)>d.max()-.035
        contact=areas[bottom].sum()
        if contact<.2:continue
        dot=normals@n
        over=areas[(dot>.82)&~bottom].sum()
        score=contact if mode=='flat' else contact-.8*over-.15*span
        if best and score<=best[0]:continue
        m=mesh.copy().apply_transform(tr.geometry.align_vectors(n,[0,0,-1]))
        if max(m.extents)>250:continue
        best=(score,m,over)
    require(best)
    _,m,over=best
    m.apply_translation(-m.bounds[0])
    return m,over
if __name__=='__main__':
    src=Path(sys.argv[1]);s=json.loads((src.parent/'settings.json').read_text(encoding='utf8'))
    if s.get('tower52'):
        # Two freestanding columns on a common foot expose seams and stringing.
        foot=tr.creation.box([32,14,1]).apply_translation([0,0,.5])
        posts=[tr.creation.box([8,10,18]).apply_translation([x,0,10]) for x in [-10,10]]
        mesh=tr.util.concatenate([foot,*posts])
    else:mesh=load3mf(src) if src.suffix=='.3mf' else tr.load_mesh(src,file_type='stl',process=False)
    # Transform geometry before Orca. Positive Y points toward the back.
    scale=s.get('scale',100)
    turns=[s.get(axis,0) for axis in ('rx','ry','rz')]
    x,y=s.get('x',0),s.get('y',0)
    require(all(type(v) in (float,int) and np.isfinite(v) for v in [scale,x,y,*turns]))
    require(1<=scale<=1000 and max(abs(x),abs(y))<=125 and max(map(abs,turns))<=360)
    mesh.apply_scale(scale/100)
    m,over=oriented(mesh,s['orientation'])
    for axis,angle in zip(np.eye(3),turns):
        if angle:m.apply_transform(tr.transformations.rotation_matrix(np.deg2rad(angle),axis))
    m.apply_translation([128+x-m.bounds.mean(0)[0],128+y-m.bounds.mean(0)[1],-m.bounds[0,2]])
    bottom=m.triangles[:,:,2].max(axis=1)<.035
    over=float(m.area_faces[(m.face_normals[:,2]<-.82)&~bottom].sum())
    valid=bool(m.area_faces[bottom].sum()>=.2 and m.bounds[0,:2].min()>=2 and m.bounds[1,:2].max()<=254 and m.extents[2]<=250)
    out=src.parent/'geometry.stl'
    m.export(out)
    s.update(path=str(out),size=m.extents.round(2).tolist(),support=s['support']=='on' or s['support']=='auto' and over>4)
    if s.get('geometryOnly'):
        print(json.dumps(dict(size=s['size'],fits=valid,support=s['support'],overhang=round(over,1))))
        sys.exit(0)
    require(valid)
    runpy.run_path(str(root/'c5-slice.py'))['build'](s['temp'],s['bed'],s)
