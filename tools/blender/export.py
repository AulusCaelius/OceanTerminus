"""Reproducible authoring and export of the Ocean Terminus work copy (Blender 5.2)."""
import bpy
import hashlib
import json
from pathlib import Path
import shutil
import struct
import sys
import re
from mathutils import Vector

sys.path.insert(0,str(Path(__file__).resolve().parent))
from carriage import adapt_train, build_steps
from utility import raise_hill_span, repair_triangulation
from inspect_work import inspect_work

ROOT = Path(__file__).resolve().parents[2]
WORK = ROOT / 'blender_work'
EXPORT = ROOT / 'exports'
VALID = ROOT / 'validation/blender'
WEB = ROOT / 'realtime/public/assets/ocean.glb'
SOURCE = WORK / 'Source_Stage10.blend'
IGNORE = {'Sea_Water', 'Sea_Bed', 'Sea_Foam', 'Sky_Seagulls', 'Sakura_Petals'}
ALPHA = {
    'Train_Mat_SkyGlass_Cab': .33, 'Train_Mat_SkyGlass_Side': .34,
    'Train_Mat_HeadsignGlass': .09, 'Train_Mat_SleeperAO': .22,
    'Train_Mat_ContactAO': .30, 'Station_Mat_Glass': .58,
    'Station_Mat_ClockGlass': .12, 'Station_Mat_TimetableGlass': .14,
    'Mat_Sea_FoamCollar': .58, 'Mat_Eno_ShoreFoam': .56, 'Mat_Sailboat_Wake': .65,
}
def digest(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()


def require_source():
    if not bpy.app.background or Path(bpy.data.filepath).resolve() != SOURCE:
        raise RuntimeError('Run Blender in background against blender_work/Source_Stage10.blend only.')
    source_hash = (ROOT / 'progress/ORIGINALS.sha256').read_text().split()[0]
    if digest(SOURCE) != source_hash or len(bpy.context.scene.objects) != 295:
        raise RuntimeError('Expected a byte-for-byte copy of Stage 10')
    for d in (EXPORT / 'versions', WORK / 'versions', WEB.parent, VALID):
        d.mkdir(parents=True, exist_ok=True)


def convert_lettering():
    """Resolve relative macOS font paths in memory and retain only tessellated sign faces."""
    fonts = {}
    for f in list(bpy.data.fonts):
        if f.filepath in ('', '<builtin>'):
            continue
        src = Path('/System/Library/Fonts') / Path(f.filepath).name
        if not src.is_file():
            raise RuntimeError('Missing system font: ' + src.name)
        fonts[f.name] = bpy.data.fonts.load(str(src), check_existing=False)
    objects = [ob for ob in bpy.context.scene.objects if ob.type == 'FONT']
    for ob in objects:
        if ob.data.font.name in fonts:
            ob.data.font = fonts[ob.data.font.name]
        ob['lettering'] = ob.data.body
        # Printed signs have no visible back. Keep only their front at the same depth.
        # The sculpted gable lettering retains the source extrusion and bevel.
        if not ob.name.startswith('Station_Plaque_'):
            extrusion = ob.data.extrude + ob.data.bevel_depth
            ob.location += ob.matrix_world.to_3x3() @ Vector((0,0,extrusion))
            ob.data.extrude = 0
            ob.data.bevel_depth = 0
        ob.data.resolution_u = 4
        ob.data.bevel_resolution = 0
    bpy.context.view_layer.update()
    bpy.ops.object.select_all(action='DESELECT')
    for ob in objects:
        ob.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.object.convert(target='MESH')
    for ob in objects:
        if ob.type != 'MESH' or len(ob.data.polygons) < 1:
            raise RuntimeError(f'Font conversion failed on {ob.name}')
    print('Converted signs', [(ob.name, len(ob.data.polygons)) for ob in objects])
    for crv in list(bpy.data.curves):
        if not crv.users and isinstance(crv, bpy.types.TextCurve):
            bpy.data.curves.remove(crv)
    assert not any(ob.type == 'FONT' for ob in bpy.data.objects)
    for f in list(bpy.data.fonts):
        if f.filepath not in ('', '<builtin>'):
            bpy.data.fonts.remove(f, do_unlink=True)
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.view_layer.objects.active = None


def export_material(m):
    """Keep Blender's own light-space nodes on disk, export linear diffuse colours to PBR."""
    color = tuple(m.diffuse_color[:3]) + (1.0,)
    metal = .60 if any(x in m.name for x in ('Steel','Chrome','Copper','Silver','RailHead')) else .04
    rough = .28 if metal > .5 or 'Glass' in m.name or m.name in ('Train_Mat_UpperCream','Train_Mat_EnodenGreen') else .75
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    shader = nt.nodes.new('ShaderNodeBsdfPrincipled')
    nt.links.new(shader.outputs[0], out.inputs['Surface'])
    shader.inputs['Base Color'].default_value = color
    shader.inputs['Roughness'].default_value = rough
    shader.inputs['Metallic'].default_value = metal
    shader.inputs['Alpha'].default_value = ALPHA.get(m.name, 1.)
    m.use_backface_culling = False


def make_glb(version):
    bpy.ops.object.select_all(action='DESELECT')
    wanted = set()
    for ob in bpy.context.scene.objects:
        if ob.type != 'MESH' or ob.name in IGNORE or ob.name.startswith('Sky_Clouds'):
            continue
        ob.select_set(True)
        wanted.add(ob.name)
    for m in bpy.data.materials:
        if m.users and m.node_tree:
            export_material(m)
    tmp = EXPORT / ('ocean-' + version + '.temp.glb')
    bpy.ops.export_scene.gltf(filepath=str(tmp),use_selection=True,export_format='GLB',
                               export_materials='EXPORT',export_normals=True,export_texcoords=True,
                               export_animations=False,export_apply=True,export_yup=True,
                               export_cameras=False,export_lights=False)
    raw = tmp.read_bytes()
    magic,v,size,n,kind = struct.unpack_from('<4sIII4s', raw)
    assert magic == b'glTF' and v == 2 and size == len(raw) and kind == b'JSON'
    doc = json.loads(raw[20:20+n])
    exported = {node['name'] for node in doc['nodes'] if 'mesh' in node}
    if wanted != exported:
        raise RuntimeError(f'Unexpected mesh list: {wanted ^ exported}')
    prims = [prim for mesh in doc['meshes'] for prim in mesh['primitives']]
    assert all('material' in p and 'NORMAL' in p['attributes'] for p in prims)
    stats = dict(blender=bpy.app.version_string, stage=version,
        sourceSHA256=digest(SOURCE), glbSHA256=digest(tmp), fileBytes=size,
        meshNodes=len(exported), primitives=len(prims), materials=len(doc['materials']),
        triangles=sum(doc['accessors'][p['indices']]['count']//3 for p in prims),
        excluded=sorted(set(ob.name for ob in bpy.context.scene.objects if ob.type=='MESH')-wanted))
    print(json.dumps(stats, indent=2),flush=True)
    target = EXPORT/'versions'/('ocean-' + version + '.glb')
    if target.exists():
        if digest(target) != digest(tmp):
            raise RuntimeError(f'{target.name} is protected. Use a new revision tag.')
        tmp.unlink()
    else:
        tmp.replace(target)
    (VALID / ('export-' + version + '.json')).write_text(json.dumps(stats, indent=2)+'\n')


def prepare(work, version):
    require_source()
    if work.exists():
        raise FileExistsError(f'{work.name} is protected. Use a new revision tag.')
    convert_lettering()
    adapt_train()
    if version != 'v2':
        build_steps()
        raise_hill_span()
    if version not in ('v2','v3'):
        repair_triangulation()
    scene = bpy.context.scene
    scene.render.filepath = '//OceanTerminus-preview-'
    scene.render.resolution_x = 1920
    scene.render.resolution_y = 810
    scene.render.resolution_percentage = 100
    scene.frame_end = 240
    scene['sourceSHA256'] = digest(SOURCE)
    scene['workflow'] = 'Ocean Terminus / authoring copy'
    scene['revision'] = version
    for frame, name in ((37,'Doors release'),(68,'Platform open'),(152,'Close'),(183,'Ready')):
        scene.timeline_markers.new(name, frame=frame)
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == 'VIEW_3D':
                space = area.spaces.active
                space.clip_start, space.clip_end = .04, 2000
                space.overlay.show_overlays = False
                space.region_3d.view_perspective = 'CAMERA'
                space.shading.type = 'SOLID'
                space.shading.color_type = 'MATERIAL'
    inspect_work()
    bpy.ops.wm.save_as_mainfile(filepath=str(work), compress=True, relative_remap=False)
    backup = WORK / 'versions' / f'OceanTerminus-{version}-{digest(work)[:12]}.blend'
    if not backup.exists():
        shutil.copyfile(work, backup)
    print('Saved native copy', work, backup)


def main():
    mode, version = sys.argv[sys.argv.index('--')+1:]
    if not bpy.app.background or not re.fullmatch('[A-Za-z0-9_-]+', version):
        raise RuntimeError('Use tools/blender/export.sh with a simple revision tag')
    work = WORK / f'OceanTerminus-{version}.blend'
    if mode == 'prepare':
        prepare(work, version)
        return
    if Path(bpy.data.filepath).resolve() != work or bpy.context.scene.get('workflow') != 'Ocean Terminus / authoring copy':
        raise RuntimeError('Export requires the prepared Blender work file.')
    for d in (EXPORT/'versions', VALID, WEB.parent):
        d.mkdir(parents=True, exist_ok=True)
    checks_file = VALID / f'checks-{version}.json'
    if checks_file.exists() and json.loads(checks_file.read_text())['sha256'] != digest(work):
        raise RuntimeError('Work file differs from the verified revision. Save as a new revision tag.')
    checks = inspect_work()
    result = dict(file=str(work.relative_to(ROOT)), sha256=digest(work),
                  blender=bpy.app.version_string, checks=checks)
    checks_file.write_text(json.dumps(result, ensure_ascii=False,indent=2)+'\n')
    if mode in ('render','details','geometry'):
        from render import inspect_shots
        inspect_shots(VALID / version, mode=mode)
    elif mode == 'check':
        make_glb(version)
    else:
        raise ValueError(mode)


if __name__ == '__main__':
    main()
