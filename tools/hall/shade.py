"""Bake subtle, local linear-colour occlusion from Hall v1 into an independent native copy."""
from array import array
from math import cos,sin,sqrt
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from pathlib import Path
from time import perf_counter
import bpy
import hashlib
import json
import re
import sys

ROOT=Path(__file__).resolve().parents[2]
sys.path[0:0]=[str(ROOT/'tools/hall'),str(ROOT/'tools/props')]
from furnish import models
from architecture import lamp_layout
BASE=ROOT/'blender_work/Hall-v1.blend'
VALID=ROOT/'validation/hall'
ARCHIVE=ROOT/'exports/hall'
RAYS=64
RADIUS=.19
OFFSET=.0018
ROLES={'Hall_Furniture','Hall_Timber'}
BLOCKERS=ROLES|{'Hall_Warm','Hall_Floor'}
X=Vector((1,0,0))
Z=Vector((0,0,1))
ARGS=sys.argv[sys.argv.index('--')+1:]
END_X=float(ARGS[1]) if len(ARGS)>1 else 1.30
assert .50<=END_X<=1.30
PENDANTS=lamp_layout(END_X)


def place_lamps():
    # Resolve the actual connected lamp parts by rebuilding the deterministic
    # source coordinates. A spatial cut alone risks moving the supporting beams.
    moved={}
    if END_X==1.30:
        return moved
    for model in models(END_X):
        mesh=bpy.data.objects[model.name].data
        assert len(mesh.vertices)==len(model.vertices)
        for v,point in zip(mesh.vertices,model.vertices):
            delta=Vector(point)-v.co
            if delta.length<1e-6:
                continue
            assert model.name in ('Hall_Timber','Hall_Lamps')
            assert (delta-Vector((END_X-1.30,0,0))).length<1e-6
            assert abs(v.co.x-1.30)<.16 and v.co.z>2.70 and v.co.z<2.91
            z=min((4.58,8.02),key=lambda pos:abs(pos+v.co.y))
            assert abs(v.co.y+z)<.16
            v.co=point
            key=f'{model.name}@{z}'
            moved[key]=moved.get(key,0)+1
        mesh.update()
    assert len(moved)==4
    for role in ('Hall_Timber','Hall_Lamps'):
        assert moved[role+'@4.58']==moved[role+'@8.02']
    return moved


def sha(file):
    return hashlib.sha256(file.read_bytes()).hexdigest()


def protect_lamp(p):
    x,z,h=p
    z=-z
    if abs(x-2.455)<.105 and abs(z-5.939)<.15 and 2.01<h<2.13:
        return True
    return any((x-a)**2+(z-b)**2<.169**2 and -.055<h-c<.155 for a,b,c in PENDANTS)


def tree_from_solids():
    # A single acceleration structure for immutable geometry in the authoring frame.
    pos,tris=[],[]
    for name in sorted(BLOCKERS):
        mesh=bpy.data.objects[name].data
        start=len(pos)
        pos.extend(v.co.copy() for v in mesh.vertices)
        mesh.calc_loop_triangles()
        tris.extend(tuple(start+i for i in tri.vertices) for tri in mesh.loop_triangles)
    return BVHTree.FromPolygons(pos,tris,all_triangles=True),len(tris)


def pattern():
    # Cosine-weighted hemisphere, deterministic across repeated preparation runs.
    for i in range(RAYS):
        v=(i+.5)/RAYS
        a=i*2.399963229728653
        yield (sqrt(v)*cos(a),sqrt(v)*sin(a),sqrt(1-v))


def smooth(t):
    v=max(0,min(1,t))
    return v*v*(3-2*v)


def occluded(tree,dirs,p,n):
    u=(X if abs(n.z)>.95 else Z).cross(n).normalized()
    v=n.cross(u)
    base=p+n*OFFSET
    score=0.
    for dx,dy,dz in dirs:
        direction=u*dx+v*dy+n*dz
        _,_,_,distance=tree.ray_cast(base,direction,RADIUS)
        if distance is None or distance<.0008:
            continue
        # Ramp in over the first 2 mm to avoid black seams next to laminated faces.
        score+=smooth((distance-.0008)/.002)*(1-smooth((distance-.007)/(RADIUS-.007)))
    return score/RAYS


def tint(obj,tree,dirs):
    mesh=obj.data
    attr=mesh.color_attributes['Color']
    old=array('f',[0.0])*(len(mesh.loops)*4)
    attr.data.foreach_get('color',old)
    # Use the same shade for corners sharing a vertex and normal, so glTF's
    # colour-dependent vertex splitting and order remain unchanged.
    buckets={}
    for face in mesh.polygons:
        centroid=face.center
        extent=2*max((mesh.vertices[i].co-centroid).length for i in face.vertices)
        for i in face.loop_indices:
            vi=mesh.loops[i].vertex_index
            n=mesh.corner_normals[i].vector
            key=vi,tuple(round(v,6) for v in n)
            sample=buckets.setdefault(key,[n.copy(),[],0])
            sample[1].append(i)
            sample[2]=max(sample[2],extent)
    samples,kept,losses=0,0,[]
    for (vi,normal),(n,indices,span) in buckets.items():
        p=mesh.vertices[vi].co
        if protect_lamp(p):
            kept+=1
            continue
        # Long faces cannot resolve small contact shadows without additional tessellation.
        # Preserve their broad tone while letting short shelf edges and joints carry detail.
        strength=.215-.169*smooth((span-.20)/.84)
        if obj.name=='Hall_Timber' and p.z>2.89:
            strength=min(.153,strength+.039)
        dark=occluded(tree,dirs,p,n.normalized())*strength
        factor=1.-dark
        samples+=1
        losses.append(dark)
        for i in indices:
            for channel in range(3):
                old[4*i+channel]*=factor
    attr.data.foreach_set('color',old)
    mesh.update()
    losses.sort()
    return {'samples':samples,'lampCornersKept':kept,
            'meanDarkening':round(sum(losses)/samples,6),'maximumDarkening':round(max(losses),6),
            'p50':round(losses[samples//2],6),'p90':round(losses[int(samples*.9)],6)}


def main():
    tag=ARGS[0]
    assert re.fullmatch('[A-Za-z0-9_-]+',tag)
    assert bpy.app.background and Path(bpy.data.filepath).resolve()==BASE
    assert sha(BASE)==json.loads((VALID/'verified-v1.json').read_text())['blendSHA256']
    target=BASE.with_name('Hall-'+tag+'.blend')
    report=VALID/('ao-'+tag+'.json')
    if target.exists() or report.exists():
        raise RuntimeError('Use a fresh tag for independently baked colours')
    moved=place_lamps()
    start=perf_counter()
    bpy.context.view_layer.update()
    tree,count=tree_from_solids()
    dirs=tuple(pattern())
    parts={}
    for name in sorted(ROLES):
        parts[name]=tint(bpy.data.objects[name],tree,dirs)
        print(name,parts[name],flush=True)
    data={'tag':tag,'source':'v1','sourceSHA256':sha(BASE),'rays':RAYS,'radius':RADIUS,
          'normalOffset':OFFSET,'blockers':sorted(BLOCKERS),'blockerTriangles':count,'parts':parts,
          'totalRays':RAYS*sum(s['samples'] for s in parts.values()),
          'bakeSeconds':round(perf_counter()-start,3)}
    if moved:
        data.update(endX=END_X,movedVertices=moved)
    scene=bpy.context.scene
    scene['assetGroup']='Hall-'+tag
    scene.render.filepath='//Hall-'+tag+'-'
    bpy.ops.wm.save_as_mainfile(filepath=str(target),compress=True)
    data['blendSHA256']=sha(target)
    backup=ARCHIVE/f"Hall-{tag}-{data['blendSHA256'][:12]}.blend"
    with backup.open('xb') as stream:
        stream.write(target.read_bytes())
    report.write_text(json.dumps(data,indent=2)+'\n')
    print('Baked',data['totalRays'],'rays in',data['bakeSeconds'],'seconds')


if __name__=='__main__':
    main()
