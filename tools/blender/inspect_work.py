"""Re-openable native-scene checks. Does not run or import the source generator."""
from mathutils import Vector
import bpy
from carriage import DOORS, SLIDE, OFFSET, STEP_TRAVEL, LEVELS, STEP_TOP, PITCH
from utility import measure_clearance


def bounds(obj):
    world = [obj.matrix_world @ Vector(p) for p in obj.bound_box]
    return [(min(v), max(v)) for v in zip(*world)]


def inspect_work():
    scene = bpy.context.scene
    scene.frame_set(1)
    bpy.context.view_layer.update()
    objects = scene.objects
    checks = {}
    def check(name, condition, detail):
        if not condition:
            raise ValueError(f'{name}: {detail}')
        checks[name] = detail
    def z0(name): return bounds(objects[name])[2][0]
    def z1(name): return bounds(objects[name])[2][1]
    roots = {c.name:len(c.all_objects) for c in scene.collection.children}
    check('collections', set(roots) == {'Camera','Environment','Train','Track_Sea','Station'} and
          len(scene.collection.objects)==0 and all(roots.values()), roots)
    check('metric', scene.unit_settings.scale_length == 1, scene.unit_settings.scale_length)
    signs = [ob for ob in objects if 'lettering' in ob]
    check('outlinedSigns', len(signs) == 24 and all(o.type == 'MESH' and len(o.data.polygons)>0 for o in signs)
          and not any(f.filepath not in ('','<builtin>') for f in bpy.data.fonts),
          {o.name:o['lettering'] for o in signs})
    treads = [ob for ob in objects if ob.name.startswith('Train_Wheel_Tread_')]
    rail = [z1('Track_Rail_'+n) for n in ('Inner','Outer')]
    error = max(abs(z0(ob.name) - rail[int(ob.name.endswith('_Out'))]) for ob in treads)
    check('railContact', len(treads)==16 and error < .005 and all(abs(v-.35)<.005 for v in rail),
          dict(wheels=len(treads),height=round(rail[0],4),maxError=round(error,7)))
    gap = min(bounds(ob)[1][0] for ob in bpy.data.collections['Train'].all_objects if ob.type=='MESH')
    check('platformGap', gap > .04, round(gap,5))
    check('stationPlaque', z0('Station_Plaque_Board') > 3.45, round(z0('Station_Plaque_Board'),4))
    sign_clearance = z0('Station_Cafe_Awning')-z1('Station_PlatformSign_Frame')
    check('awningClearance', sign_clearance >= .2, round(sign_clearance,4))
    contact = [z1('Train_Pantograph_Collector_'+i)-z0('Catenary_ContactWire') for i in ('1','2')]
    check('pantographContact', all(0 <= h <= .005 for h in contact), [round(h,4) for h in contact])
    check('horizon', scene.camera.data.clip_end>=1200 and bounds(objects['Sea_Water'])[0][0] <= -300,
          dict(clipEnd=scene.camera.data.clip_end,seaMinX=bounds(objects['Sea_Water'])[0][0]))
    leaves = [o for o in objects if o.name.startswith('Train_Door_')]
    check('leaves', len(leaves) == 8 and all(len(o.material_slots)==6 for o in leaves),
          {o.name:[m.name for m in o.material_slots] for o in leaves})
    hill = measure_clearance()
    has_steps = 'Train_Step_0' in objects
    check('hillWireClearance', hill['minGap'] > 2.5 if has_steps else hill['samples'] > 0, hill)
    tests = {}
    for frame,opened in ((1,False),(95,True),(205,False)):
        scene.frame_set(frame)
        bpy.context.view_layer.update()
        graph = bpy.context.evaluated_depsgraph_get()
        if has_steps:
            tests[f'steps{frame}'] = step_clearance(objects, opened)
        rays = 0
        for car in DOORS:
            for i, centre in enumerate(DOORS[car],start=1):
                for side,letter in ((-1,'L'),(1,'R')):
                    name = f'Train_Door_C{car}_D{i}_{letter}'
                    leaf = objects[name]
                    expected = Vector((SLIDE*side, -OFFSET, 0)) if opened else Vector((0,0,0))
                    if (leaf.location-expected).length > .0001:
                        raise ValueError(f'{name} at {frame}: unexpected position')
                    for dx in (.2, .38):
                        for z in (1.35,2.36,2.55):
                            pos = Vector((centre + side*dx,-.32,z))
                            hit,_,_,_,obj,_ = scene.ray_cast(graph,pos,Vector((0,1,0)),distance=1.20)
                            if (opened and hit) or (not opened and (not hit or obj.name!=name)):
                                raise ValueError(f'frame {frame} ray {pos}: expected {name if not opened else "clear"} got {obj}')
                            rays+=1
        tests[str(frame)] = dict(opened=opened,passedRays=rays)
    scene.frame_set(1)
    bpy.context.view_layer.update()
    checks['doorClearance']=tests
    return checks


def step_clearance(objects, opened):
    z_ranges = []
    previous = None
    for stage in range(LEVELS):
        obj = objects[f'Train_Step_{stage}']
        expected = -STEP_TRAVEL*stage/(LEVELS-1) if opened else 0.
        span = bounds(obj)
        if abs(obj.location.y-expected) > .0001 or span[1][1] > .16:
            raise ValueError(f'Unexpected step projection {obj.name}: {span}')
        if span[2][0] < .8 or span[2][1] > .8801:
            raise ValueError(f'Tread outside housing: {obj.name}')
        if previous:
            if previous[1][0] > span[1][1] or previous[2][0] <= span[2][1]:
                raise ValueError(f'Unseated step: {obj.name}')
        previous = span
        z_ranges.append([round(-v,4) for v in reversed(span[1])])
    if opened:
        # Interlock: four contiguous treads must reach the platform simultaneously.
        graph = bpy.context.evaluated_depsgraph_get()
        for centres in DOORS.values():
            for x in centres:
                for stage in range(LEVELS):
                    y = .11 - STEP_TRAVEL*stage/(LEVELS-1)
                    hit, point, _, _, ob, _ = bpy.context.scene.ray_cast(
                        graph,Vector((x,y,.879)),Vector((0,0,-1)),distance=.08)
                    if not hit or ob.name!=f'Train_Step_{stage}' or abs(point.z-(STEP_TOP-stage*PITCH)) > .002:
                        raise ValueError(f'Tread ray {x} {stage}: {ob}')
    return dict(opened=opened, stepProjectionZ=z_ranges, passedRays=16 if opened else 0)
