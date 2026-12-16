"""Extract real door leaves and reserve clearance through the carriage entrances.

Coordinates and part envelopes follow scripts/mod_train.py::_build_side_doors_and_windows.
Geometry is in world-space metres inside the original train meshes.
"""
import bmesh
import bpy
from collections import Counter
from mathutils import Matrix

DOORS = {1: (-5.16, -0.8), 2: (-11.3, -6.94)}
SLIDE = .5
OFFSET = .082
DOOR_PARTS = ('Green', 'Gold', 'Cream', 'Glass', 'Frames', 'Rubber')
SEAT_BARS = {1: ((-5.64, -.44), (-4.54, -1.40)), 2: ((-11.66, -6.41), (-10.70, -7.56))}


def mesh_parts(name):
    obj = bpy.data.objects[name]
    assert obj.type == 'MESH' and obj.matrix_world == Matrix.Identity(4), name
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    return obj.data, bm


def components(bm):
    """Yield complete loose parts. Never cut a triangle that straddles a test plane."""
    seen = set()
    for v in bm.verts:
        if v in seen:
            continue
        part = []
        todo = [v]
        while todo:
            cur = todo.pop()
            if cur in seen:
                continue
            seen.add(cur)
            part.append(cur)
            for edge in cur.link_edges:
                other = edge.other_vert(cur)
                if other not in seen:
                    todo.append(other)
        x, y, z = zip(*(p.co[:] for p in part))
        yield part, (min(x), max(x), min(y), max(y), min(z), max(z))


class Leaf:
    """One mesh per leaf with original material slots and an independent transform."""
    def __init__(self, name, centre, side):
        self.name = name
        self.centre = centre
        self.side = side
        self.bm = bmesh.new()
        self.materials = []
        self.parts = Counter()

    def include(self, body, part, kind):
        self.parts[kind] += 1
        lookup = {}
        for v in part:
            co = v.co.copy()
            # Split the single centre seal into two independent 11.9 mm rubber bumpers.
            if kind == 'Seal':
                if (co.x - self.centre) * self.side < 0:
                    co.x = self.centre + .0001 * self.side
                co.z = max(.9554, co.z)
            else:
                # Avoid the original 4 mm overlap with the outer pocket gasket.
                if abs(co.x - self.centre) > .5015:
                    co.x = self.centre + .5015 * self.side
            co.z = max(.9554, min(2.7595, co.z))
            lookup[v] = self.bm.verts.new(co)
        for face in sorted({f for v in part for f in v.link_faces}, key=lambda f: f.index):
            mat = body.materials[face.material_index]
            if mat not in self.materials:
                self.materials.append(mat)
            new = self.bm.faces.new([lookup[v] for v in face.verts])
            new.material_index = self.materials.index(mat)
            new.smooth = face.smooth

    def link(self):
        expected = Counter(Green=1, Gold=3, Cream=1, Glass=1, Frames=1, Rubber=1, Seal=1)
        if self.parts != expected:
            raise RuntimeError(f'{self.name}: incomplete or ambiguous takeover {self.parts!r}')
        mesh = bpy.data.meshes.new(self.name)
        for mat in self.materials:
            mesh.materials.append(mat)
        self.bm.normal_update()
        self.bm.to_mesh(mesh)
        self.bm.free()
        obj = bpy.data.objects.new(self.name, mesh)
        bpy.data.collections['Train'].objects.link(obj)
        obj['centreX'] = self.centre
        obj['slideX'] = SLIDE * self.side
        obj['travelZ'] = OFFSET  # Three.js +Z points towards the platform.
        # Native EEVEE playback included for inspection, web animations use the same distances.
        for frame, release, opening in ((1,0,0), (37,0,0), (44,1,0), (68,1,1),
                                        (152,1,1), (176,1,0), (183,0,0), (240,0,0)):
            obj.location = (opening * SLIDE * self.side, -release * OFFSET, 0)
            obj.keyframe_insert(data_path='location', frame=frame)
        return obj


def separate_doors(car):
    paired = {}
    for i, centre in enumerate(DOORS[car], start=1):
        paired[centre] = {side: Leaf(f'Train_Door_C{car}_D{i}_{letter}', centre, side)
                          for side, letter in ((-1,'L'), (1,'R'))}
    for kind in DOOR_PARTS:
        data, bm = mesh_parts(f'Train_Car{car}_Side_{kind}')
        moved = []
        for part, (x0,x1,y0,y1,z0,z1) in components(bm):
            if y0 < .0899 or y1 > .1241 or z0 < .9519 or z1 > 2.7601:
                continue
            for centre, leaves in paired.items():
                if abs(x0 - centre + .012) < 1e-5 and abs(x1 - centre - .012) < 1e-5:
                    assert kind == 'Rubber'
                    for leaf in leaves.values():
                        leaf.include(data, part, 'Seal')
                elif x0 >= centre - .5061 and x1 <= centre - .0119:
                    leaves[-1].include(data, part, kind)
                elif x0 >= centre + .0119 and x1 <= centre + .5061:
                    leaves[+1].include(data, part, kind)
                else:
                    continue
                moved.extend(part)
                break
        bmesh.ops.delete(bm, geom=moved, context='VERTS')
        bm.to_mesh(data)
        bm.free()
    return [leaf.link() for pair in paired.values() for leaf in pair.values()]


def clear_doors(car):
    """Move the platform-side hanging grips above the seat row. Preserve ring dimensions."""
    (a,b),(u,v) = SEAT_BARS[car]
    changed = Counter()
    def map_x(x):
        return u + (x-a)*(v-u)/(b-a)
    for kind in ('Poles','Straps','Cab'):
        data, bm = mesh_parts(f'Train_Car{car}_Interior_{kind}')
        for part, (x0,x1,y0,y1,z0,z1) in components(bm):
            if abs((y0+y1)/2 - .56) > .0001 or (y1-y0) > .0321 or z0 < 2.14:
                continue
            cx = (x0+x1)/2
            if x1-x0 > 4 and abs(z0 - 2.587) < .002:
                for vert in part:
                    vert.co.x = map_x(vert.co.x)
                changed['rod'] += 1
                continue
            if kind == 'Straps' and abs(x1-x0-.12) < .001:
                tag = 'ring'
            elif kind == 'Cab' and abs(x1-x0-.022) < .001:
                tag = 'belt'
            elif kind == 'Poles' and abs(z0 - 2.582) < .001:
                tag = 'clip'
            elif kind == 'Poles' and abs(z0 - 2.60) < .001 and abs(z1 - 2.86) < .001:
                tag = 'stalk'
            else:
                continue
            dx = map_x(cx) - cx
            for vert in part:
                vert.co.x += dx
            changed[tag] += 1
        bm.to_mesh(data)
        bm.free()
    if changed != Counter(rod=1, stalk=5, clip=14, ring=14, belt=14):
        raise RuntimeError(f'Unexpected pole layout in C{car}: {changed}')
    return dict(changed)


def adapt_train():
    for car in DOORS:
        print('Independent animated door leafs:', [o.name for o in separate_doors(car)])
        print('Relocated platform-side grips on car', car, clear_doors(car))
    bpy.context.scene.frame_set(1)
    bpy.context.view_layer.update()


STEP_TRAVEL = .29
LEVELS = 4
STEP_TOP = .869
PITCH = .014


def build_steps():
    """Short nested tread plates clear the wheels and the 161 mm bogie envelope."""
    for stage in range(LEVELS):
        bm = bmesh.new()
        def bar(x0, x1, y0, y1, z0, z1, material):
            verts = bmesh.ops.create_cube(bm, size=1)['verts']
            for vert in verts:
                v = vert.co
                v.x = (v.x+.5)*(x1-x0) + x0
                v.y = (v.y+.5)*(y1-y0) + y0
                v.z = (v.z+.5)*(z1-z0) + z0
            for face in set(f for v in verts for f in v.link_faces):
                face.material_index = material
        for car in DOORS:
            for centre in DOORS[car]:
                half = .476 - stage*.003
                top = STEP_TOP - stage*PITCH
                # Plate, raised contrast lip, non-slip longitudinal strips.
                bar(centre-half,centre+half,.068,.159,top-.011,top-.0018,0)
                bar(centre-half,centre+half,.055,.068,top-.011,top,1 if stage==3 else 0)
                for y in (.078,.093,.108,.123,.138):
                    bar(centre-half+.02,centre+half-.02,y,y+.008,top-.0018,top,2)
                if stage == 0:
                    for sign in (-1,+1):
                        x = centre + sign*.38
                        bar(x-.035,x+.035,.081,.148,top,.88,2)
        name = f'Train_Step_{stage}'
        mesh = bpy.data.meshes.new(name)
        for material in ('Train_Mat_SilverTrim','Train_Mat_CreamGoldTrim','Train_Mat_CharcoalRubber'):
            mesh.materials.append(bpy.data.materials[material])
        bm.normal_update()
        bm.to_mesh(mesh)
        bm.free()
        obj = bpy.data.objects.new(name,mesh)
        bpy.data.collections['Train'].objects.link(obj)
        travel = STEP_TRAVEL*stage/(LEVELS-1)
        obj['extensionZ'] = travel
        if stage:
            for frame, opened in ((1,0),(37,0),(58,1),(162,1),(183,0),(240,0)):
                obj.location = (0,-travel*opened,0)
                obj.keyframe_insert(data_path='location', frame=frame)
    bpy.context.scene.frame_set(1)
    bpy.context.view_layer.update()
