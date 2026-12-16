"""Run with Blender -b --factory-startup --python-exit-code 1 -P tools/train/build.py -- revision"""
import bpy,sys
from pathlib import Path
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here))
assert bpy.app.background and not bpy.data.filepath
tag=sys.argv[sys.argv.index('--')+1]
assert tag.isalnum()
folder=here.parents[1]/'exports'/'versions'
folder.mkdir(exist_ok=True,parents=True)
file=folder/('shiokaze-'+tag)
assert not file.with_suffix('.blend').exists()
bpy.ops.wm.read_factory_settings(use_empty=True)
import shell,cabin,common
shell.build()
cabin.build()
common.commit()
bpy.ops.wm.save_as_mainfile(filepath=str(file.with_suffix('.blend')))
bpy.ops.export_scene.gltf(filepath=str(file.with_suffix('.glb')),export_format='GLB',export_yup=True,export_texcoords=False,export_normals=True,export_colors=True) if bpy.app.version<(4,2,0) else bpy.ops.export_scene.gltf(filepath=str(file.with_suffix('.glb')),export_format='GLB',export_yup=True,export_texcoords=False,export_normals=True,export_vertex_color='ACTIVE')
