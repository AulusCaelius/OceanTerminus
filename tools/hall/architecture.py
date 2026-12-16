"""Timber waiting room. Layout dimensions use Three's X,Y(up),Z(market) in metres."""
from geometry import Model, V, X, Y, Z, rect, pi, tau, cos, sin
from random import Random

BEAM, WALNUT, OAK, CEDAR, PINE = 0x4f3030, 0x69402f, 0x99593b, 0xbd7546, 0xe29d5d
BRASS, GOLD, PALE = 0xc78c41, 0xf0bc6a, 0xffedc7
IVORY, PAPER, GLASS, INK = 0xfff1cc, 0xfff7dc, 0x9cd3c1, 0x242e3a
IRON, STEEL, GREEN, TEAL = 0x324344, 0x788480, 0x155147, 0x207676
PLASTER, AMBER, HONEY, BULB = 0xffd79c, 0xffb15c, 0xffce7a, 0xffe9ac


def p(x,h,z):
    return V((x,-z,h))


class Part(Model):
    def __init__(self,name):
        super().__init__('Hall_'+name)

    def b(self,x,h,z,w,t,d,c,cut=0,top=None):
        self.box(p(x,h,z),(w,d,t),c,cut,top)

    def beam(self,a,b,r,c,n=6,caps=True):
        self.rod(p(*a),p(*b),r,c,n,caps=caps)

    def turns(self,o,axis,profile,c,n=12,first=None,last=None):
        self.lathe(p(*o),p(*axis),profile,c,n,first,last)

    def strip(self,points,r,c,n=5):
        self.path([p(*q) for q in points],r,c,n,caps=True)


def floor():
    m=Part('Floor')
    # Seams reveal the dark board bed, 2 mm below the polished surface.
    m.b(1.30,.800,6.30,4.522,.036,4.327,BEAM)
    random=Random(317)
    palette=[0xb67243,0xbf7c4a,0xb37341,0xc68451,0xb37847]
    for i in range(28):
        w=4.48/28
        x=-.94+(i+.5)*w
        joints=[4.19,4.814+(i%4)*.437,6.82+(i%4)*.433,8.41]
        for j,(a,b) in enumerate(zip(joints,joints[1:])):
            z=(a+b)/2
            paint=random.choice(palette)
            m.b(x,.818,z,w-.0022,.004,b-a-.0022,OAK,top=paint)
            # Thin variations follow the grain. Keep the route flat.
            for _ in range(2):
                u=x+random.uniform(-.071,.071)
                v=random.uniform(a+.01,b-.01)
                stretch=random.uniform(.12,.64)
                m.panel([p(u,.82045,v),p(u-.001,.82045,min(v+.04,b)),
                         p(u+.0014,.82045,min(b-.002,v+stretch))],0xa86941)
        if 5<i<20:
            for h in joints[1:-1]:
                for dx in (-.048,.048):
                    m.b(x+dx,.8202,h-.021,.005,.0008,.005,WALNUT)
    for z in (4.161,8.439):
        m.b(1.3,.816,z,4.518,.008,.055,OAK,top=CEDAR)
        m.b(1.30,.8206,z,.96,.0015,.011,BRASS)
    return m


def walls(m,warm):
    # Native wall planes are X=-.96,3.56 and Z=4.14,8.46. Keep the five fixed windows clear.
    for x,sign,a,b in ((-.954,1,4.565,8.453),(3.554,-1,4.147,7.736)):
        m.b(x,1.19,6.30,.017,.741,4.323,WALNUT)
        for i in range(30):
            m.b(x+.013*sign,1.166,4.212+.144*i,.018,.656,.141,
                [0x955232,0xa45c36,0xa9673c,0x945131][i%4])
        for y,h,c in ((.867,.088,BEAM),(1.48,.042,WALNUT),(1.527,.053,CEDAR)):
            m.b(x+.023*sign,y,6.30,.033,h,4.314,c)
        warm.b(x,2.291,(a+b)/2,.018,1.50,b-a,PLASTER)
        warm.b(x,2.798,4.34 if sign==1 else 8.10,.018,.496,.48 if sign==1 else .72,PLASTER)
        for z in (a+.035,6.472,b-.044):
            m.b(x+.036*sign,2.283,z,.065,1.51,.069,BEAM)
        m.b(x+.031*sign,2.779,6.30,.053,.079,4.303,WALNUT)
        m.b(x+.022*sign,2.927,6.30,.076,.095,4.315,BEAM)
    # Lining both ends. Preserve the widths of the front four-panel door and rear portal.
    for z,sign in ((4.151,1),(8.449,-1)):
        front=sign==1
        warm.b(1.3,2.87,z,4.493,.287,.028,PLASTER)
        for x0,x1 in ([(-.955,.354),(2.231,3.556)] if front else [(-.955,.214),(2.386,3.556)]):
            m.b((x0+x1)/2,1.159,z,x1-x0,.676,.033,OAK)
            m.b((x0+x1)/2,.867,z+.013*sign,x1-x0,.088,.034,BEAM)
            m.b((x0+x1)/2,1.504,z+.013*sign,x1-x0,.052,.034,CEDAR)
            if not front and x0<0:
                warm.b((x0+x1)/2,2.128,z,x1-x0,1.198,.027,PLASTER)
            else:
                lo,hi=((-.86,.12) if x0<0 else (2.48,3.46)) if front else (2.56,3.44)
                for x in (lo-.033,hi+.033):
                    m.b(x,2.048,z+.012*sign,.062,1.043,.046,BEAM)
                m.b((lo+hi)/2,2.555,z+.012*sign,hi-lo+.119,.087,.056,WALNUT)
                warm.b((lo+hi)/2,2.663,z,hi-lo+.113,.129,.022,PLASTER)
        for x in ((.345,2.238) if front else (.172,2.426)):
            m.b(x,1.922,z+.008*sign,.097,2.208,.063,BEAM)
            m.b(x,.883,z+.016*sign,.103,.119,.069,IRON)
        m.b(1.30,2.731,z+.013*sign,2.384,.084,.055,BEAM)
        m.b(1.30,2.935,z+.019*sign,4.50,.111,.072,WALNUT)
        # Direction sign paint plane is centered at Z=4.229 / 8.371.
        face=4.229 if front else 8.371
        m.b(1.30,2.82,face-sign*.033,1.099,.215,.064,WALNUT,.009)
        m.b(1.30,2.82,face-sign*.006,1.047,.187,.012,GREEN)
        for y in (2.736,2.904):
            m.b(1.30,y,face+sign*.001,1.035,.006,.004,BRASS)
        for x in (.798,1.802):
            m.b(x,2.82,face+sign*.001,.009,.153,.004,BRASS)


def ceiling(m):
    m.b(1.30,3.066,6.30,4.606,.032,4.405,BEAM)
    for i in range(22):
        m.b(-.903+i*.2098,3.044,6.30,.206,.016,4.358,
            (0x885139,0x9b6342,0x915739,0x925736,0xa26443)[i%5])
    for i in range(12):
        x=-.931+i*.406
        m.b(x,3.012,6.30,.034,.055,4.322,WALNUT)
        m.b(x,2.982,6.30,.023,.006,4.318,0xae723f)
    for i in range(11):
        z=4.22+i*.416
        m.b(1.30,3.020,z,4.514,.037,.039,BEAM)
    for z in (4.58,6.3,8.02):
        m.b(1.30,2.953,z,4.539,.076,.114,BEAM)
        m.b(1.30,2.909,z,4.521,.016,.127,CEDAR)
        for x in (-.862,2.36,3.47):
            m.b(x,2.925,z,.096,.081,.122,IRON)
            m.b(x,2.889,z,.103,.022,.128,BRASS)


def pendant(m,lights,x,z,bulb):
    # Suspension cord, brass chain link, enamel reflector, frosted drop globe.
    m.beam((x,2.90,z),(x,bulb+.113,z),.0062,IRON,7)
    m.turns((x,2.875,z),(0,1,0),[(0,.032),(.026,.071),(.032,.068)],
            [BRASS,IRON],12,IRON,BRASS)
    m.turns((x,bulb,z),(0,1,0),[(.024,.158),(.042,.158),(.097,.081),
            (.105,.039),(.14,.033),(.144,.028)],[BRASS,TEAL,GREEN,IRON,BRASS],18,PALE,IRON)
    lights.turns((x,bulb,z),(0,1,0),[(-.049,.016),(-.034,.042),(-.014,.054),
            (.014,.056),(.027,.046)],BULB,12,BULB,BULB)
    lights.turns((x,bulb,z),(0,1,0),[(.020,.141),(.023,.141)],HONEY,16,PALE,HONEY)


def signs(m):
    # Front of the printed papers is X=-.847. The browser adds the supplied poster art.
    for z,width,paint in ((5.24,.606,PAPER),(6.08,.606,IVORY),(7.31,1.116,0xfff0cd)):
        m.b(-.906,2.18,z,.076,.958,width+.135,WALNUT)
        m.b(-.864,2.18,z,.029,.894,width+.073,BRASS)
        m.b(-.853,2.18,z,.012,.836,width+.014,paint)
        for s in (-1,1):
            m.b(-.848,2.18+s*.451,z,.032,.046,width+.122,OAK)
            m.b(-.848,2.18,z+s*(width/2+.041),.032,.90,.039,OAK)
            for dz in (-1,1):
                pz=z+dz*(width/2+.041)
                m.beam((-.834,2.18+s*.428,pz),(-.825,2.18+s*.428,pz),.007,BRASS,7)
    m.b(2.246,2.655,6.30,.064,.260,1.145,WALNUT)
    m.b(2.221,2.655,6.30,.02,.227,1.091,GREEN)
    for y in (2.551,2.759):
        m.b(2.211,y,6.30,.005,.008,1.084,BRASS)
    for z in (5.762,6.838):
        m.b(2.211,2.655,z,.005,.215,.009,BRASS)


def lamp_layout(end_x=1.30):
    """(Web X, Web Z, bulb Y) drives geometry and the AO exclusion mask together."""
    return ((end_x,4.58,2.751),(1.30,6.30,2.751),(end_x,8.02,2.751),
            (-.36,4.58,2.525),(2.96,4.58,2.525),(2.96,8.02,2.525))


def room(m,warm,lights,end_x=1.30):
    walls(m,warm)
    ceiling(m)
    signs(m)
    for x,z,h in lamp_layout(end_x):
        pendant(m,lights,x,z,h)
