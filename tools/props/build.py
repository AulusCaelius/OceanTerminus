"""Only the factory background process may construct the three isolated authoring scenes."""
from pathlib import Path
import bpy
import sys
import re
import json
import hashlib
from array import array
from mathutils import Matrix

HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[1]
sys.path.insert(0,str(HERE))
from boat import boats
from truck import truck
from bicycle import bicycle
from gear import gear

mode,tag=sys.argv[sys.argv.index('--')+1:]
assert bpy.app.background and re.fullmatch('[a-zA-Z0-9_-]+',tag)
work=ROOT/'blender_work'/f'Harbour-{tag}.blend'
archive=ROOT/'exports'/'props'
valid=ROOT/'validation'/'props'
for p in (work.parent,archive,valid):
    p.mkdir(exist_ok=True,parents=True)
names={'Harbour_Boat','Harbour_Truck','Harbour_Bicycle','Harbour_Gear'}


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def material():
    mat=bpy.data.materials.new('Harbour_Enamel')
    tree=mat.node_tree
    v=tree.nodes.new('ShaderNodeVertexColor')
    v.layer_name='Color'
    v.location=(-440,300)
    shader=tree.nodes.get('Principled BSDF')
    tree.links.new(v.outputs['Color'],shader.inputs['Base Color'])
    shader.inputs['Roughness'].default_value=.62
    shader.inputs['Metallic'].default_value=.055
    mat.use_backface_culling=False
    return mat


def construct():
    if bpy.data.filepath or work.exists() or set(bpy.data.objects.keys())!={'Camera','Cube','Light'}:
        raise RuntimeError('Expected an unused tag and the factory background session')
    factory=bpy.context.scene
    main=bpy.data.scenes.new('Harbour')
    bpy.context.window.scene=main
    bpy.data.scenes.remove(factory)
    for ob in list(bpy.data.objects):
        bpy.data.objects.remove(ob,do_unlink=True)
    mat=material()
    for build in (boats,truck,bicycle,gear):
        model=build()
        scene=main if build in (boats,truck) else bpy.data.scenes.new(model.name)
        scene.unit_settings.system='METRIC'
        scene['assetGroup']='Harbour-'+tag
        scene.render.filepath='//Harbour-'+tag+'-'
        mesh=bpy.data.meshes.new(model.name)
        mesh.from_pydata(model.vertices,[],model.faces)
        assert not mesh.validate(verbose=True)
        mesh.polygons.foreach_set('use_smooth',model.smooth)
        col=mesh.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='CORNER')
        col.data.foreach_set('color',array('f',(v for rgba in model.colors for v in rgba)))
        mesh.color_attributes.active_color_index=0
        mesh.materials.append(mat)
        mesh.update()
        mesh.calc_loop_triangles()
        assert model.tris==len(mesh.loop_triangles)
        ob=bpy.data.objects.new(model.name,mesh)
        scene.collection.objects.link(ob)
        print('Built',model.name,model.tris,'triangles')
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                space=area.spaces.active
                space.shading.type='SOLID'
                space.shading.color_type='VERTEX'
                space.clip_start=.005
                space.overlay.show_overlays=False
                space.region_3d.view_location=(21.,-7.9,1.1)
                space.region_3d.view_distance=10.
    bpy.context.window.scene=main


def inspect():
    assert set(bpy.data.objects.keys())==names
    assert all(s.get('assetGroup')=='Harbour-'+tag for s in bpy.data.scenes)
    tris=0
    for ob in bpy.data.objects:
        assert ob.matrix_world==Matrix.Identity(4) and ob.type=='MESH'
        mesh=ob.data
        mesh.calc_loop_triangles()
        assert len(mesh.materials)==1 and len(mesh.color_attributes)==1
        assert all(f.area>1e-11 for f in mesh.loop_triangles),ob.name
        tris+=len(mesh.loop_triangles)
    assert tris<40000
    print('Verified Blender meshes',tris)


def export():
    # Material is shared. A short-lived scene gathers the local parts at identity
    # for glTF without packing overlapping props in the saved native project.
    scene=bpy.data.scenes.new('HarbourExport')
    for name in sorted(names):
        scene.collection.objects.link(bpy.data.objects[name])
    bpy.context.window.scene=scene
    temp=archive/f'.harbour-{tag}.building.glb'
    target=archive/f'harbour-{tag}.glb'
    bpy.ops.export_scene.gltf(filepath=str(temp),use_active_scene=True,export_format='GLB',
         export_materials='EXPORT',export_normals=True,export_texcoords=False,
         export_vertex_color='MATERIAL',export_all_vertex_colors=False,
         export_animations=False,export_apply=True,export_yup=True,export_cameras=False,export_lights=False)
    buf=temp.read_bytes()
    obj=json.loads(buf[20:20+int.from_bytes(buf[12:16],'little')])
    assert {n['name'] for n in obj['nodes']}==names
    assert all(len(m['primitives'])==1 and 'COLOR_0' in m['primitives'][0]['attributes'] for m in obj['meshes'])
    if target.exists():
        if sha(target)!=sha(temp):
            raise RuntimeError('Protected archive differs. Use a new tag.')
        temp.unlink()
    else:
        temp.replace(target)
    print('Verified GLB',sha(target),len(buf))


if mode in ('prepare','probe'):
    construct()
    inspect()
    if mode=='prepare':
        bpy.ops.wm.save_as_mainfile(filepath=str(work),compress=True)
        backup=archive/f'Harbour-{tag}-{sha(work)[:12]}.blend'
        with backup.open('xb') as stream:
            stream.write(work.read_bytes())
        print('Native backup',backup.name)
    else:
        export()
elif mode=='check':
    assert Path(bpy.data.filepath).resolve()==work
    inspect()
    export()
else:
    raise RuntimeError(mode)
