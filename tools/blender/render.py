"""Native Eevee confirmation shots, in the prepared background process only."""
import bpy
import json
from mathutils import Vector


def inspect_shots(directory, mode='render'):
    scene = bpy.context.scene
    camera = scene.camera
    if not bpy.app.background or camera.name != 'MainCamera':
        raise RuntimeError('Missing prepared camera')
    directory.mkdir(exist_ok=True, parents=True)
    index = 1
    while (directory / f'pass-{index:02d}').exists():
        index += 1
    target = directory / f'pass-{index:02d}'
    target.mkdir()
    scene.render.resolution_percentage = 100
    shots = [
        # Same frame, aspect and optics as source preview_main_v10.png.
        ('platform', 1, None, None, 36.5, 1920, 810, 24),
        ('signage', 1, (4.40, -.70, 2.30), (3.17, -3.95, 2.78), 22., 1440, 900, 12),
        ('closed', 1, (-1.64, -2.64, 2.01), (-.8,.11,1.93), 22., 1280, 720, 12),
        ('open', 95, (-1.64, -2.64, 2.01), (-.8,.11,1.93), 22., 1280, 720, 12),
    ]
    extra = [
        ('step-closed', 1, (-1.39,-1.50,1.49),(-.80,-.07,.95),30.,1200,760,12),
        ('step-open', 95, (-1.39,-1.50,1.49),(-.80,-.07,.95),30.,1200,760,12),
        ('street', 1, (-4.80,-48,9.76),(-4.91,-54.6,11.8),20.,1280,810,12),
    ]
    geometry = [
        ('buffer', 1, (10.60,4.45,2.05),(17.20,-.35,.95),36.,1280,720,12),
        ('roof', 1, (7.35,-5.2,5.2),(4.53,-6.75,3.31),38.,1280,720,12),
    ]
    shots = {'details': extra, 'geometry': geometry, 'render': shots+extra+geometry}[mode]
    for name, frame, eye, aim, lens, width, height, samples in shots:
        scene.frame_set(frame)
        if eye:
            camera.location = Vector(eye)
            camera.rotation_mode = 'QUATERNION'
            camera.rotation_quaternion = (Vector(aim)-camera.location).to_track_quat('-Z','Y')
        camera.data.lens = lens
        scene.render.resolution_x = width
        scene.render.resolution_y = height
        scene.eevee.taa_render_samples = samples
        scene.render.filepath = str(target / f'{name}.png')
        print(f'Native Eevee: {name} ({width}x{height}, {samples} spp)', flush=True)
        bpy.ops.render.render(write_still=True)
    (target/'shots.json').write_text(json.dumps(shots,ensure_ascii=False,indent=2)+'\n')
