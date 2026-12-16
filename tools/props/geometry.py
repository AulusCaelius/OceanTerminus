"""Small metre-scale hard-surface tools. Colour literals are sRGB paint samples."""
from math import cos, sin, tau, pi, radians
from mathutils import Vector as V
from functools import lru_cache

WHITE, CREAM, SHADE = 0xf8f6e9, 0xfff6d7, 0xb6cbd2
INK, TYRE, SEAL = 0x21374b, 0x263043, 0x1c2938
METAL, BRIGHT, DARK = 0x92a9b5, 0xdbedef, 0x566d79
ORANGE, RED, YELLOW = 0xfb603a, 0xb43832, 0xffb325
HEMP, WOOD, PINE = 0xc9a36f, 0xad703f, 0xe4a966
X,Y,Z=V((1,0,0)),V((0,1,0)),V((0,0,1))


@lru_cache(None)
def linear(c):
    vals=[((c>>j)&255)/255 for j in (16,8,0)]
    return tuple(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in vals)+(1.,)


def basis(n):
    n=V(n).normalized()
    a=(Z if abs(n.z)<.9 else Y).cross(n).normalized()
    return a,n.cross(a)


def rect(x,y,z,dx,dy,cut=0):
    a,b=dx/2,dy/2
    points=[(-a,-b),(a,-b),(a,b),(-a,b)] if not cut else [
        (-a+cut,-b),(a-cut,-b),(a,-b+cut),(a,b-cut),
        (a-cut,b),(-a+cut,b),(-a,b-cut),(-a,-b+cut)]
    return [V((x+u,y+v,z)) for u,v in points]


class Model:
    def __init__(self,name):
        self.name=name
        self.vertices=[]
        self.faces=[]
        self.colors=[]
        self.smooth=[]
        self.pose()
        self.tris=0

    def pose(self,x=0,y=0,z=0,yaw=0):
        self.origin=V((x,y,z))
        th=radians(yaw)
        self.dx=V((cos(th),sin(th),0))
        self.dy=V((-sin(th),cos(th),0))

    def point(self,p):
        return self.origin+self.dx*p[0]+self.dy*p[1]+Z*p[2]

    def local(self,p):
        d=V(p)-self.origin
        return V((d.dot(self.dx),d.dot(self.dy),d.z))

    def verts(self,path):
        base=len(self.vertices)
        self.vertices.extend(tuple(self.point(p)) for p in path)
        return list(range(base,len(self.vertices)))

    def face(self,ids,color,smooth=False):
        self.faces.append(tuple(ids))
        if isinstance(color,int):
            self.colors.extend([linear(color)]*len(ids))
        else:
            assert len(ids)==len(color)
            self.colors.extend(linear(c) for c in color)
        self.smooth.append(smooth)
        self.tris+=len(ids)-2

    def panel(self,path,color):
        self.face(self.verts(path),color)

    def shell(self,loops,colors,cap_start=None,cap_end=None,smooth=False,closed=False):
        rings=[self.verts(loop) for loop in loops]
        if cap_start is not None:
            self.face(rings[0][::-1],cap_start)
        if closed:
            rings.append(rings[0])
        for k,(a,b) in enumerate(zip(rings,rings[1:])):
            c=colors if isinstance(colors,int) else colors[k]
            assert len(a)==len(b)>2
            for i in range(len(a)):
                j=(i+1)%len(a)
                self.face((a[i],a[j],b[j],b[i]),c,smooth)
        if cap_end is not None:
            self.face(rings[-1],cap_end)

    def box(self,center,size,c,cut=0,top=None):
        x,y,z=center
        dx,dy,dz=size
        assert min(dx,dy)>2*cut
        self.shell([rect(x,y,z+s*dz/2,dx,dy,cut) for s in (-1,1)],c,c,top or c)

    def lathe(self,origin,axis,profile,colors,n=12,first=None,last=None,smooth=True):
        origin,axis=V(origin),V(axis).normalized()
        u,v=basis(axis)
        dirs=[u*cos(i*tau/n)+v*sin(i*tau/n) for i in range(n)]
        self.shell([[origin+axis*d+q*r for q in dirs] for d,r in profile],
                   colors,first,last,smooth)

    def rod(self,a,b,r,c,n=6,end=None,caps=True):
        d=V(b)-V(a)
        assert d.length>1e-5
        self.lathe(a,d,[(0,r),(d.length,end or r)],c,n,
                   c if caps else None,c if caps else None,n>=6)

    def path(self,path,r,c,n=5,closed=False,caps=False):
        p=list(map(V,path))
        loops=[]
        for i,curr in enumerate(p):
            prev=p[i-1] if i or closed else curr
            nxt=p[(i+1)%len(p)] if i<len(p)-1 or closed else curr
            t=((curr-prev).normalized()+(nxt-curr).normalized()).normalized()
            if not i:
                u,v=basis(t)
            else:
                u=(u-t.dot(u)*t).normalized()
                v=t.cross(u)
            loops.append([curr+u*(r*cos(j*tau/n))+v*(r*sin(j*tau/n)) for j in range(n)])
        self.shell(loops,c,c if caps else None,c if caps else None,n>=5,closed)

    def ring(self,o,axis,r,t,c,segments=14,n=5,arc=tau,start=0):
        u,v=basis(axis)
        closed=arc==tau
        path=[]
        for k in range(segments+(not closed)):
            ang=start+arc*k/segments
            path.append(V(o)+r*(u*cos(ang)+v*sin(ang)))
        self.path(path,t,c,n,closed=closed)

    def window(self,a,b,c,d,margin=.045,shine=True):
        # Corners in positive order as seen from outside, starting at lower left.
        a,b,c,d=map(V,(a,b,c,d))
        normal=(b-a).cross(d-a).normalized()
        def point(u,v,h=0):
            return a.lerp(b,u).lerp(d.lerp(c,u),v)+h*normal
        def quad(x,y,x2,y2,h,col):
            self.panel([point(x,y,h),point(x2,y,h),point(x2,y2,h),point(x,y2,h)],col)
        self.panel([a,b,c,d],SEAL)
        m=margin
        quad(m,m,1-m,1-m,.002,(0x6293a5,0x57859a,0x243e56,0x26435a))
        quad(m,m,1-m,m+.025,.003,0x92c7ce)
        if shine:
            for u,w in ((.12,.115),(.28,.034)):
                self.panel([point(u,.13,.004),point(u+w,.13,.004),point(u+w+.39,.89,.004),
                            point(u+.39,.89,.004)],(0x679bab,0x76a9b6,0x498099,0x457890))

    def digits(self,value,o,u,v,w,c):
        # Seven-segment enamel numerals, on a local plane.
        table=['abcdef','bc','abged','abgcd','fgbc','afgcd','afgcde','abc','abcdefg','abcdfg']
        boxes=[(.45,1.68,.63,.145),(.79,1.30,.14,.64),(.79,.49,.14,.64),
               (.45,.1,.63,.145),(.11,.49,.14,.64),(.11,1.3,.14,.64),(.45,.895,.63,.145)]
        u,v=V(u)*w,V(v)*w
        base=V(o)-.5*len(value)*u-.9*v
        for i,d in enumerate(value):
            for k in table[int(d)]:
                x,y,dx,dy=boxes[ord(k)-97]
                self.panel([base+u*(x+i+sx*dx/2)+v*(y+sy*dy/2)
                           for sx,sy in ((-1,-1),(1,-1),(1,1),(-1,1))],c)
