"""Increase clearance where the top utility span crosses the steep shopping lane."""
from collections import Counter
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from carriage import mesh_parts, components
import bpy

RISE = 1.85


def raise_hill_span():
    data, bm = mesh_parts('Enoshima_Town_PolesWires')
    changes = Counter()
    parts = list(components(bm))
    # Stage 10 drew the two wire ends at ±.264 m but the insulators at ±.54 m.
    # Align each pair of outer porcelain pins to the actual endpoints.
    anchors = [((x0+x1)/2, (y0+y1)/2) for _,(x0,x1,y0,y1,z0,z1) in parts
               if z1-z0>5 and x1-x0 < .30]
    pins = 0
    for part, (x0,x1,y0,y1,z0,z1) in parts:
        if abs(z1-z0-.14) < .001 and x1-x0<.10:
            cx = (x0+x1)/2
            cy = (y0+y1)/2
            for x,y in anchors:
                if abs(y-cy)<.01 and abs(abs(cx-x)-.54)<.01:
                    dx = x + (.264 if cx>x else -.264) - cx
                    for v in part:
                        v.co.x += dx
                    pins += 1
                    break
        if y0 > -51.30:
            continue
        if y1 < -51.30:
            # Last two poles and their full crossing. Leave the two footings seated.
            shaft = z1-z0 > 5 and x1-x0 < .30
            for v in part:
                if not shaft or v.co.z > z1-.1:
                    v.co.z += RISE
            changes['shaft' if shaft else 'crossing' if x1-x0>10 else 'fixtures'] += 1
        else:
            # Keep the next lower poles where they were. Raise incoming wires
            # proportionally along the old chord, preserving the original sag.
            near,far = (-37.5,-51.5) if x0 > 0 else (-41.,-54.)
            for v in part:
                t = (v.co.y-near)/(far-near)
                v.co.z += RISE * (0 if t < .01 else 1 if t > .99 else t)
            changes['feeder'] += 1
    if pins != 28 or len(anchors) != 14:
        raise RuntimeError(f'Incorrect utility support count: {pins}/{len(anchors)}')
    bm.normal_update()
    bm.to_mesh(data)
    bm.free()
    if changes != Counter(shaft=2, crossing=2, fixtures=12, feeder=4):
        raise RuntimeError(f'Unexpected utility layout {changes}')
    bpy.context.view_layer.update()


def measure_clearance():
    """Downward ray sample at 5 cm or closer along the two upper cables."""
    graph = bpy.context.evaluated_depsgraph_get()
    floor = BVHTree.FromObject(bpy.data.objects['Enoshima_Nakamise_Street'],graph)
    _, bm = mesh_parts('Enoshima_Town_PolesWires')
    smallest = 1000.
    n = 0
    at = None
    for edge in bm.edges:
        a, b = (v.co for v in edge.verts)
        if a.y > -51.30 or b.y > -51.30 or abs(a.x-b.x) < 1.5:
            continue
        steps = 1 + int((a-b).length/.05)
        for i in range(steps+1):
            sample = a.lerp(b, i/steps)
            hit,_,idx,dist = floor.ray_cast(sample,Vector((0,0,-1)))
            if hit is None:
                continue
            n += 1
            if dist < smallest:
                smallest = dist
                at = [round(c,4) for c in (sample.x,sample.z,-sample.y)]
    bm.free()
    if n == 0:
        raise ValueError('No hill street samples')
    return dict(samples=n, minGap=round(smallest,4), atXYZ=at)


def repair_triangulation():
    """Keep the roof caps and the end-stop stripes, remove only collapsed corners."""
    import bmesh
    for name in ('Station_Roof_Main','Track_BufferStop'):
        data, bm = mesh_parts(name)
        affected = {t.polygon_index for t in data.loop_triangles if not t.area}
        if not affected:
            bm.free()
            continue
        bm.faces.ensure_lookup_table()
        if name == 'Station_Roof_Main':
            # Three planar caps have a collinear triplet in Blender's default tessellation.
            bmesh.ops.triangulate(bm, faces=[bm.faces[i] for i in sorted(affected)],
                                  ngon_method='BEAUTY')
        else:
            # Two clipped end-corners contain coincident vertices.
            coincident = [e for e in bm.edges if e.calc_length() < 1e-7]
            bmesh.ops.dissolve_degenerate(bm, edges=coincident, dist=1e-7)
        bm.normal_update()
        bm.to_mesh(data)
        bm.free()
        if any(not t.area for t in data.loop_triangles):
            raise RuntimeError(f'Collapsed triangles remained on {name}')
    bpy.context.view_layer.update()
