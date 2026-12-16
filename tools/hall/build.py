"""Generate only the freestanding Hall authoring file. No main project path is opened."""
import bpy
import hashlib
import json
import re
import sys
from array import array
from pathlib import Path
from mathutils import Matrix

HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[1]
sys.path[0:0]=[str(HERE),str(HERE.parent/'props')]
from furnish import models

mode,tag=sys.argv[sys.argv.index('--')+1:]
assert bpy.app.background and re.fullmatch('[a-zA-Z0-9_-]+',tag)
work=ROOT/'blender_work'/f'Hall-{tag}.blend'
archive=ROOT/'exports'/'hall'
valid=ROOT/'validation'/'hall'
for folder in (archive,valid,work.parent):
    folder.mkdir(exist_ok=True,parents=True)
names={'Hall_Floor','Hall_Timber','Hall_Furniture','Hall_Lamps','Hall_Warm','Hall_Hour','Hall_Minute'}


def digest(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()


def construct():
    if bpy.data.filepath or work.exists() or set(bpy.data.objects.keys())!={'Camera','Cube','Light'}:
        raise RuntimeError('Only unused authoring tags and a factory background session are supported')
    old=bpy.context.scene
    main=bpy.data.scenes.new('WaitingRoom')
    bpy.context.window.scene=main
    bpy.data.scenes.remove(old)
    for obj in list(bpy.data.objects):
        bpy.data.objects.remove(obj,do_unlink=True)
    main.unit_settings.system='METRIC'
    main['assetGroup']='Hall-'+tag
    main.render.filepath='//Hall-'+tag+'-'
    for item in models():
        mesh=bpy.data.meshes.new(item.name)
        mesh.from_pydata(item.vertices,[],item.faces)
        assert not mesh.validate(verbose=True),item.name
        mesh.polygons.foreach_set('use_smooth',item.smooth)
        attr=mesh.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='CORNER')
        attr.data.foreach_set('color',array('f',(v for rgba in item.colors for v in rgba)))
        mesh.color_attributes.active_color_index=0
        mat=bpy.data.materials.new(item.name+'_Paint')
        tree=mat.node_tree
        v=tree.nodes.new('ShaderNodeVertexColor')
        v.layer_name='Color'
        v.location=(-430,310)
        shader=tree.nodes.get('Principled BSDF')
        tree.links.new(v.outputs['Color'],shader.inputs['Base Color'])
        shader.inputs['Roughness'].default_value=.46 if item.name=='Hall_Floor' else .66
        shader.inputs['Metallic'].default_value=.02
        mat.use_backface_culling=False
        mesh.materials.append(mat)
        mesh.update()
        mesh.calc_loop_triangles()
        assert len(mesh.loop_triangles)==item.tris
        obj=bpy.data.objects.new(item.name,mesh)
        main.collection.objects.link(obj)
        if item.name in ('Hall_Hour','Hall_Minute'):
            obj['pivot_in_three']=[2.205,2.2,7.656]
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                space=area.spaces.active
                space.shading.type='SOLID'
                space.shading.color_type='VERTEX'
                space.clip_start=.005
                space.overlay.show_overlays=False
                space.region_3d.view_location=(1.30,-6.30,1.91)
                space.region_3d.view_distance=5.4


def inspect():
    assert set(bpy.data.objects.keys())==names
    assert bpy.context.scene.get('assetGroup')=='Hall-'+tag
    tris=0
    bpy.context.view_layer.update()
    for obj in bpy.data.objects:
        assert obj.matrix_world==Matrix.Identity(4) and obj.type=='MESH'
        mesh=obj.data
        mesh.calc_loop_triangles()
        assert len(mesh.materials)==1 and len(mesh.color_attributes)==1
        assert all(f.area>1e-11 for f in mesh.loop_triangles),obj.name
        print('Checked',obj.name,len(mesh.loop_triangles))
        tris+=len(mesh.loop_triangles)
    print('Verified Blender meshes',tris)


def export():
    temp=archive/f'.hall-{tag}.building.glb'
    target=archive/f'hall-{tag}.glb'
    bpy.ops.export_scene.gltf(filepath=str(temp),use_active_scene=True,export_format='GLB',
        export_materials='EXPORT',export_normals=True,export_texcoords=False,
        export_vertex_color='MATERIAL',export_all_vertex_colors=False,export_apply=True,
        export_animations=False,export_yup=True,export_cameras=False,export_lights=False)
    buf=temp.read_bytes()
    obj=json.loads(buf[20:20+int.from_bytes(buf[12:16],'little')])
    assert {n['name'] for n in obj['nodes']}==names
    assert all(len(m['primitives'])==1 and 'COLOR_0' in m['primitives'][0]['attributes'] for m in obj['meshes'])
    if target.exists():
        if digest(temp)!=digest(target):
            raise RuntimeError('Protected archive differs. Use a new tag.')
        temp.unlink()
    else:
        temp.replace(target)
    print('Verified GLB',digest(target),len(buf))


if mode=='prepare':
    construct()
    inspect()
    bpy.ops.wm.save_as_mainfile(filepath=str(work),compress=True)
    backup=archive/f'Hall-{tag}-{digest(work)[:12]}.blend'
    with backup.open('xb') as stream:
        stream.write(work.read_bytes())
    print('Native backup',backup.name)
elif mode=='check':
    assert Path(bpy.data.filepath).resolve()==work
    inspect()
    export()
else:
    raise ValueError(mode)
