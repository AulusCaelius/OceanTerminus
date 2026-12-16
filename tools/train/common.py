"""Shiokaze Railway geometry. Authoring frame is Y-up; convert once on commit."""
from collections import defaultdict
from math import sin,cos,pi
from mathutils import Vector, Euler
import bpy
parts=defaultdict(lambda: [[],[],[],[]])

def mesh(verts,faces,color,group='body',smooth=False):
    c,kind=color if isinstance(color,(tuple,list)) else (color,'paint')
    v,f,rgb,sh=parts[group,kind]
    start=len(v)
    v.extend((x,-z,y) for x,y,z in verts)
    f.extend(tuple(start+i for i in face) for face in faces)
    rgb.extend([tuple(((c>>i)&255)/255 for i in (16,8,0))+(1,)]*(len(v)-start))
    sh.extend([smooth]*(len(f)-len(sh)))

def box(center,size,color,bevel=0,group='body',rot=(0,0,0)):
    mid=Vector(center)
    half=Vector(size)*.5
    m=Euler(rot,'ZYX').to_matrix()
    r=min(bevel,min(half)*.94)
    vs,fs=[],[]
    # Six flat faces with continuous edge and corner normals via shared vertices.
    ids={}
    def add(pt):
        if r>0:
            inner=Vector([max(r-h,min(h-r,x)) for x,h in zip(pt,half)])
            pt=inner+(pt-inner).normalized()*r
        key=tuple(round(x,7) for x in pt)
        if key not in ids:
            ids[key]=len(vs)
            vs.append(mid+m@pt)
        return ids[key]
    for axis in range(3):
        a,b=(axis+1)%3,(axis+2)%3
        def line(i):
            h=half[i]
            return [-h,-h+r,h-r,h] if r>0 else [-h,h]
        for side in (-1,1):
            grid=[]
            for u in line(a):
                row=[]
                for w in line(b):
                    pt=Vector()
                    pt[axis]=half[axis]*side
                    pt[a],pt[b]=u,w
                    row.append(add(pt))
                grid.append(row)
            for i in range(len(grid)-1):
                for j in range(len(grid)-1):
                    fs.append((grid[i][j],grid[i+1][j],grid[i+1][j+1],grid[i][j+1])[::side])
    mesh(vs,fs,color,group,r>0)

def rod(a,b,r,color,group='body',segments=10):
    n=segments
    d=Vector(b)-Vector(a)
    if d.length<1e-7:return
    u=d.orthogonal().normalized()
    v=d.cross(u).normalized()
    circle=[r*(u*cos(i*2*pi/n)+v*sin(i*2*pi/n)) for i in range(n)]
    vs=[Vector(p)+off for p in (a,b) for off in circle]
    mesh(vs,[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)],color,group,True)
    mesh(vs,[tuple(reversed(range(n))),tuple(range(n,2*n))],color,group)

def ball(center,radii,color,group='body',segments=12):
    rx,ry,rz=(radii,)*3 if isinstance(radii,(float,int)) else radii
    n=segments
    rings=max(3,n//2)
    vs=[Vector(center)+Vector((0,-ry,0))]
    fs=[]
    for j in range(1,rings):
        a=pi*j/rings
        for i in range(n):
            b=i*2*pi/n
            vs.append(Vector(center)+Vector((rx*cos(b)*sin(a),-ry*cos(a),rz*sin(b)*sin(a))))
            k=(j-1)*n+1
            l,h=k+i,k+(i+1)%n
            if j==1:fs.append((0,l,h))
            else:fs.append((l-n,l,h,h-n))
            if j==rings-1:fs.append((l,1+(rings-1)*n,h))
    vs.append(Vector(center)+Vector((0,ry,0)))
    mesh(vs,fs,color,group,True)
def path(points,r,color,group='body',segments=8):
    for a,b in zip(points,points[1:]):rod(a,b,r,color,group,segments)
    for p in points[1:-1]:ball(p,r,color,group,segments)

def commit():
    mats={}
    for (group,kind),(v,f,rgb,smooth) in parts.items():
        name=group+'__'+kind
        geo=bpy.data.meshes.new(name)
        geo.from_pydata(v,[],f)
        geo.polygons.foreach_set('use_smooth',smooth)
        geo.update()
        attr=geo.color_attributes.new(name='Paint',type='BYTE_COLOR',domain='POINT')
        attr.data.foreach_set('color_srgb',[c for row in rgb for c in row])
        geo.color_attributes.active_color=attr
        obj=bpy.data.objects.new(name,geo)
        bpy.context.collection.objects.link(obj)
        if kind not in mats:
            mat=mats[kind]=bpy.data.materials.new(kind)
            mat.use_nodes=True
            tree=mat.node_tree
            shader=next(n for n in tree.nodes if n.type=='BSDF_PRINCIPLED')
            shader.inputs['Roughness'].default_value={'chrome':.16,'alloy':.38,'glass':.1,'metal':.33,'cloth':.92}.get(kind,.56)
            shader.inputs['Metallic'].default_value={'chrome':.88,'alloy':.62,'metal':.55}.get(kind,0)
            paint=tree.nodes.new('ShaderNodeVertexColor')
            paint.layer_name='Paint'
            tree.links.new(paint.outputs[0],shader.inputs['Base Color'])
            if kind=='glass':shader.inputs['Alpha'].default_value=.12
        geo.materials.append(mats[kind])
        print(name,len(v),len(f))
