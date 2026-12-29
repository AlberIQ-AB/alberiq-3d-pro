"""Arrange separate, solid models. Coordinates are relative to the centred assembly."""
import numpy as np
import trimesh as tr

def arrange(wd,layout,load,plan=None):
    if plan:
        import runpy
        from pathlib import Path
        fit=runpy.run_path(str(Path(__file__).with_name('fit82.py')))
        scans={}
        ops=runpy.run_path(str(Path(__file__).with_name('pose81.py')))
    cache={}
    models=[]
    total=0
    for item in layout:
        key=item['file']
        if key not in cache:
            path=wd/('part'+str(key)+'.'+item['ext'])
            m=load(path) if path.suffix=='.3mf' else tr.load_mesh(path,file_type='stl',process=False)
            m.remove_unreferenced_vertices()
            if not len(m.faces) or not np.isfinite(m.vertices).all() or abs(m.vertices).max()>1e5:
                raise ValueError('coordinates')
            m.merge_vertices()
            if not m.is_watertight:raise ValueError('open')
            m.fix_normals(multibody=True)
            if not m.is_volume:raise ValueError('volume')
            cache[key]=m
        total+=len(cache[key].faces)
        if total>240000:raise ValueError('large')
        m=cache[key].copy()
        if plan:
            config=item.get('fit82',{})
            if key not in scans:scans[key]=fit['bores'](m)
            pick=int(plan['mode'][4:]) if plan['mode'].startswith('face') else None
            if pick is not None:
                if len(layout)!=1 or item['x'] is not None or item['angle']:raise ValueError('locked')
                if len(m.split(only_watertight=False))!=1:raise ValueError('assembly100')
                if config.get('guide') and pick!=0:
                    if not plan.get('trial'):raise ValueError('locked')
                    plan['study100']=True
            allow=pick is not None or (plan['mode']=='auto' and item['x'] is None and not item['angle'] and not config.get('guide'))
            report=ops['orient'](m,allow,config.get('force',''),plan['mode']=='auto',scans[key]['holes'],pick)
            report['fit82']=fit['assess'](scans[key],config,report['face'])
            plan['parts'].append(report)
        m.apply_transform(tr.transformations.rotation_matrix(np.radians(item['angle']),[0,0,1]))
        models.append(m)
    # Reserve room for the prime tower at the left of the centred assembly.
    width=(228 if all(r["x"] is not None for r in layout) else 136) if len(set(i['index'] for i in layout))>1 else 244
    if plan and plan['mode'] in ('auto','pack'):
        gap=10 if plan['mode']=='auto' else 6
        solution=ops['place'](models,layout,width,gap)
        for i,(x,y,turn) in solution.items():
            layout[i].update(x=x,y=y)
            plan['parts'][i]['turn']=turn
            if turn:models[i].apply_transform(tr.transformations.rotation_matrix(np.pi/2,[0,0,1]))
    placed=[]
    positions=[None]*len(layout)
    for k in sorted(range(len(models)),key=lambda i:(layout[i]['x'] is None,-models[i].extents[1])):
        m=models[k]
        w,h,z=m.extents
        def free(x,y):
            return all(x+w+6<=a or a+c+6<=x or y+h+6<=b or b+d+6<=y for a,b,c,d in placed)
        if layout[k]['x'] is None:
            options=[(x,y) for y in [0]+[b+d+6.001 for a,b,c,d in placed] for x in [0]+[a+c+6.001 for a,b,c,d in placed] if x+w<=width+.001 and y+h<=244.001 and free(x,y)]
            if not options:raise ValueError('fit')
            x,y=min(options,key=lambda pair:(pair[1],pair[0]))
        else:
            x,y=layout[k]['x'],layout[k]['y']
            if not free(x,y) or x+w>width+.001 or y+h>244.001:raise ValueError('collision')
        placed.append((x,y,w,h))
        m.apply_translation([x,y,0]-m.bounds[0])
        positions[k]=dict(x=x,y=y,w=w,h=h,left=round(x,4),front=round(y,4))
    return [(i,tr.util.concatenate([m for m,row in zip(models,layout) if row['index']==i])) for i in sorted(set(r['index'] for r in layout))],positions
