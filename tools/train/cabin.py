"""Passenger furniture for the two linked Shiokaze cars, in Y-up metres."""
from math import sin, cos, pi, hypot, atan2
from common import box, rod, mesh

Z = -1.34
TRIM = 'detail'
ALLOY = (0xb4bdc1, 'alloy')
CHROME = (0xe2e6e5, 'chrome')
STEEL = (0x72777a, 'metal')
BLACK = (0x353432, 'dark')
IVORY = (0xf1e3c4, 'white')
LINER = (0xe6d5b8, 'white')
WEB = (0x5f5146, 'cloth')
GRIP = (0xffefcc, 'white')
FABRIC = (0x146245, 'cloth')
PIPING = (0x0e4a34, 'cloth')
LIGHT = (0xfff5df, 'lamp')
PANE = (0xc9e7f1, 'glass')


def deck(s):
    """Stagger plank ends, keeping the access hatches flush and the sill free."""
    grains = (0xa07652, 0xac815d, 0x9c7251, 0x946846, 0xb0845d, 0xa27454, 0xa77b54)
    box((s*5.995, 1.075, Z), (11.61, .03, 2.36), 0x462f27)
    pitch = 2.34 / 17
    for i in range(17):
        z = Z+(i-8)*pitch
        cuts = [.19, 2.17+(i*7 % 11)*.19, 6.65+(i*5 % 11)*.19, 11.71]
        for j, (x1, x2) in enumerate(zip(cuts, cuts[1:])):
            hue = grains[(i*3+j*5) % len(grains)]
            box((s*(x1+x2)*.5, 1.093, z), (x2-x1-.003, .014, pitch-.0025), (hue, 'wood'))
    for at in (1.55, 9.45):
        for d in (-1, 1):
            box((s*at, 1.101, Z+d*1.14), (1.125, .018, .084), ALLOY)
            for u in (-.018, 0, .018):
                box((s*at, 1.111, Z+d*1.14+u), (1.09, .002, .005), STEEL, group=TRIM)
    for at, length in ((.99, .72), (3.66, 1.04), (7.19, 1.04), (9.95, .78)):
        x = s*at
        # Independent timber inserts with a recessed border and pull rings.
        box((x,1.1006,Z),(length+.031,.001,.87),BLACK,group=TRIM)
        for i in range(8):
            box((x,1.1016,Z+(i-3.5)*.102),(length-.028,.001,.1),(grains[(i+3)%7],'wood'),group=TRIM)
        for d in (-1, 1):
            for side in (-1,1):
                px=x+d*(length*.5-.042)
                pz=Z+side*.378
                rod((px,1.102,pz),(px,1.105,pz),.008,STEEL,TRIM,8)
                box((px,1.105,pz),(.011,.001,.002),BLACK,group=TRIM)
            box((x+d*length*.5, 1.101, Z), (.021, .005, .86), ALLOY)
            box((x, 1.101, Z+d*.42), (length, .005, .021), ALLOY)
            # Flush pull, dark recess with a small steel tongue.
            z = Z+d*.296
            box((x, 1.102, z), (.10, .005, .04), STEEL, group=TRIM)
            box((x, 1.105, z), (.078, .002, .026), BLACK, group=TRIM)
            for side in (-1,1):
                box((x+.03*side,1.108,z),(.006,.005,.019),CHROME,group=TRIM)
            box((x, 1.109, z+.008), (.061, .005, .006), CHROME, group=TRIM)
        box((x, 1.102, Z), (length, .006, .02), ALLOY)
    for at in (2.32, 8.95):
        rod((at*s, 1.094, Z), (at*s, 1.103, Z), .086, STEEL, segments=24)
        rod((at*s, 1.103, Z), (at*s, 1.105, Z), .076, ALLOY, segments=24)


def handrail(x, d):
    # Quarter elbow between a floor post and a wall-mounted return.
    z = Z+d*.618
    rod((x, 1.10, z), (x, 1.13, z), .045, ALLOY)
    rod((x, 1.13, z), (x, 1.76, z), .016, CHROME)
    for i in range(7):
        a, b = i*pi/14, (i+1)*pi/14
        def pt(t):
            return (x, 1.76+.105*sin(t), z+d*.105*(1-cos(t)))
        rod(pt(a-.014), pt(b+.014), .016, CHROME, segments=12)
    rod((x, 1.865, z+d*.105), (x, 1.865, Z+d*1.164), .016, CHROME)
    rod((x, 1.865, Z+d*1.145), (x, 1.865, Z+d*1.175), .036, ALLOY)


def bench(s, d):
    x = 5.5*s
    def part(y, a, dims, c, bevel=0, group='body'):
        box((x, y, Z+d*a), dims, c, bevel, group)
    # Inset heater housing, shadow reveal and louvres.
    part(1.247, .963, (6.57, .29, .38), BLACK)
    part(1.133, .781, (6.57, .052, .043), STEEL)
    for n in range(7):
        part(1.176+n*.024, .766, (6.52, .009, .02), (0x534b44, 'metal'), group=TRIM)
    for i in range(15):
        box((s*(2.23+i*.467), 1.25, Z+d*.754), (.016, .25, .012), STEEL, group=TRIM)
    part(1.393, .915, (6.61, .037, .484), (0x776455, 'metal'))
    part(1.465, .915, (6.635, .15, .507), FABRIC, .051)
    part(1.465, .662, (6.54, .004, .003), PIPING, group=TRIM)
    box((x, 1.729, Z+d*1.092), (6.628, .47, .128), FABRIC, .048, rot=(d*.095, 0, 0))
    part(1.535, 1.003, (6.55, .011, .018), PIPING, .004, TRIM)
    for i in range(1,14):
        if i%3==0 or i==7:
            part_x=s*(2.18+6.64*i/14)
            box((part_x,1.54,Z+d*.891),(.005,.002,.345),PIPING,group=TRIM)
            box((part_x,1.73,Z+d*1.028),(.005,.354,.003),PIPING,group=TRIM,rot=(d*.095,0,0))
    for a in (2.157, 8.843):
        handrail(s*a, d)


def strap(x, z):
    # One joined rounded triangle. Sample three circular arcs tangent to
    # the straight parts of the grip. Each section is a tube in the YZ plane.
    samples = []
    for y, off, start, stop in ((2.733, 0, 30, 150),
                                 (2.654, -.049, 150, 270),
                                 (2.654, .049, 270, 390)):
        for i in range(6):
            t = (start+(stop-start)*i/5)*pi/180
            samples.append((y+.022*sin(t), z+off+.022*cos(t), cos(t), -sin(t)))
    vertices, faces = [], []
    count = 7
    for i, (y, a, ty, tz) in enumerate(samples):
        for j in range(count):
            angle = 2*pi*j/count
            dx = .012*cos(angle)
            dr = .012*sin(angle)
            vertices.append((x+dx, y+tz*dr, a-ty*dr))
            nxt = (i+1) % len(samples)
            q = (j+1) % count
            faces.append((i*count+j, i*count+q, nxt*count+q, nxt*count+j))
    mesh(vertices, faces, GRIP, 'straps', smooth=True)
    box((x, 2.878, z), (.035, .255, .010), WEB, group='straps')
    box((x, 2.766, z), (.042, .034, .019), ALLOY, group='straps')
    box((x, 2.996, z), (.046, .042, .042), STEEL, group='straps')


def rack(s, d):
    def point(x, y, a):
        return (s*x, y, Z+d*a)
    def rail(a, b, radius=.011, material=ALLOY):
        rod(point(*a), point(*b), radius, material, segments=8)
    rail((2.07, 3.004, .625), (8.93, 3.004, .625), .017, CHROME)
    for i in range(8):
        a = .70+i*.057
        rail((2.13, 2.954, a), (8.87, 2.954, a), .016 if i==0 else .009, CHROME)
    for i in range(7):
        x = 2.11+1.13*i
        rail((x, 2.927, .686), (x, 2.927, 1.171), .016)
        rail((x, 2.927, .686), (x, 3.004, .625), .016)
        rail((x, 3.004, .625), (x, 3.293, .74), .016)
        rail((x, 2.927, .80), (x, 2.767, 1.17), .012)
        box(point(x, 2.844, 1.15), (.046, .23, .027), STEEL, group=TRIM)
    for i in range(14):
        strap(s*(2.35+i*.4846), Z+d*.625)


def ceiling(s):
    x = s*5.96
    box((x, 3.28, Z), (11.50, .039, 1.63), IVORY)
    for d in (-1, 1):
        # Rounded shoulders run just inside the painted shell.
        for i in range(4):
            a = .806+i*.093
            y = 3.265-.14*(i/4)**2
            slope = -.14*(2*i+1)/16
            box((x, y+slope*.5, Z+d*(a+.0465)),
                (11.52, .022, hypot(.093, slope)+.005), IVORY, rot=(d*atan2(-slope, .093), 0, 0))
        for t in (1.72, 4.17, 6.62, 9.07):
            z = Z+d*.447
            box((t*s, 3.247, z), (2.24, .033, .126), LINER, .011)
            box((t*s, 3.212, z), (2.156, .054, .084), LIGHT, .023)
            for side in (-1, 1):
                box((t*s+side*1.077, 3.219, z), (.024, .064, .095), ALLOY, group=TRIM)
        for t in (1.55, 9.45):
            box((s*t, 3.158, Z+d*1.142), (1.014, .132, .03), ALLOY)
            # Door jambs, fixed grips and rubber seals, outside the sliding leaf path.
            for side in (-1,1):
                px=s*(t+side*.574)
                box((px,2.09,Z+d*1.157),(.027,1.96,.034),ALLOY)
                box((px+side*s*.018,2.09,Z+d*1.152),(.008,1.96,.019),BLACK)
                if (t<2 and side<0) or (t>2 and side>0):
                    xh=px+side*s*.044
                    rod((xh,1.82,Z+d*1.073),(xh,2.58,Z+d*1.073),.015,CHROME)
                    for h in (1.82,2.58):
                        rod((xh,h,Z+d*1.073),(xh,h,Z+d*1.176),.018,CHROME)
            if d==1:
                box((s*t,3.067,Z+d*1.145),(.171,.028,.033),(0xff6929,'warning'))
        # Emergency call unit on the inner vestibule wall.
        for h,w,col in [(1.71,.138,ALLOY),(1.79,.11,BLACK)]:
            box((s*.67,h,Z+d*1.134),(w,.245 if h<1.77 else .051,.045 if h<1.77 else .051),col)
        rod((s*.67,1.667,Z+d*1.112),(s*.67,1.667,Z+d*1.096),.034,(0xc73b25,'red'),TRIM)
        for j in range(4):
            box((s*.67,1.772+.011*j,Z+d*1.106),(.089,.004,.006),STEEL,group=TRIM)
    for t in (1.02, 3.56, 5.93, 8.11, 10.07):
        x = t*s
        box((x, 3.254, Z), (.017, .02, 1.602), LINER, group=TRIM)
        box((x, 3.233, Z), (.79, .048, .346), LINER, .018)
        box((x, 3.207, Z), (.74, .01, .302), BLACK)
        for i in range(20):
            box((x-.35+i*.037, 3.200, Z), (.011, .017, .292), STEEL, group=TRIM)
        for i in (-1, 1):
            box((x, 3.192, Z+i*.076), (.74, .012, .008), ALLOY, group=TRIM)
    for at in (3.43, 8.33):
        x = at*s
        # Lightweight suspended ad, both sides are decorated by the live renderer.
        box((x, 3.00, Z), (.005, .305, .96), IVORY)
        rod((x, 3.154, Z-.494), (x, 3.154, Z+.494), .011, ALLOY)
        for d in (-1, 1):
            z = Z+d*.378
            rod((x, 3.153, z), (x, 3.27, z), .006, STEEL)
            box((x, 3.15, z), (.029, .025, .048), CHROME, group=TRIM)


def cabin_end(s):
    """Partition, inset pocket door, two guard rails per pane and driver's desk."""
    def at(x, y, a):
        return (s*x, y, Z+s*a)
    def part(x, y, a, size, c, r=0, group='body'):
        box(at(x, y, a), size, c, r, group)
    part(10.42, 3.089, 0, (.068, .402, 2.36), IVORY)
    part(10.42, 1.527, 0, (.068, .854, 2.36), IVORY)
    part(10.378, 1.139, 0, (.018, .072, 2.35), ALLOY)
    part(10.378, 1.94, 0, (.018, .037, 2.35), ALLOY)
    for d in (-1, 1):
        part(10.42, 2.408, d*1.104, (.067, 1.02, .15), IVORY)
        part(10.42, 2.408, d*.339, (.067, 1.02, .139), IVORY)
        part(10.377, 1.994, d*.34, (.02, 1.79, .015), STEEL)
        part(10.371, 1.994, d*.316, (.021, 1.79, .027), ALLOY)
    part(10.372, 1.526, 0, (.035, .818, .608), LINER, .016)
    part(10.35, 1.877, .246, (.025, .115, .052), STEEL, .01)
    part(10.332, 1.877, .246, (.017, .082, .022), BLACK, .008)
    for a, w in ((-.72, .645), (0, .564), (.72, .645)):
        part(10.421, 2.417, a, (.005, .933, w), PANE)
        for d in (-1, 1):
            part(10.399, 2.419, a+d*(w/2-.012), (.044, .95, .024), ALLOY)
            part(10.396, 2.419, a+d*(w/2-.028), (.034, .95, .009), BLACK)
            part(10.39, 2.419+d*.463, a, (.035, .024, w), ALLOY)
        for y in (2.214, 2.412):
            rod(at(10.32,y,a-w/2),at(10.32,y,a+w/2),.012,CHROME)
            for d in (-1,1):
                rod(at(10.32,y,a+d*w/2),at(10.397,y,a+d*w/2),.016,ALLOY)
    # Three instrument pedestals and a wood-rim seat visible through the screen.
    for a in (-.43, 0, .43):
        part(11.29, 1.455, a, (.409, .704, .40), (0x738580,'paint'), .023)
        part(11.27, 1.832, a, (.444, .065, .402), STEEL, .019)
        if a:
            rod(at(11.21,1.847,a),at(11.21,1.92,a),.069,BLACK)
            rod(at(11.21,1.92,a),at(11.21,2.03,a),.027,CHROME)
            rod(at(11.21,2.03,a),at(11.21,2.03,a-.145),.024,BLACK)
        else:
            part(11.238, 1.91, 0, (.26, .207, .393), (0x485250,'paint'), .023)
            for d in (-1,1):
                for x, r, c in ((11.098,.081,BLACK),(11.091,.073,ALLOY),(11.086,.067,IVORY)):
                    rod(at(x+.01,1.92,d*.092),at(x,1.92,d*.092),r,c,segments=20)
                rod(at(11.071,1.92,d*.092),at(11.086,1.92,d*.092),.008,BLACK)
            for d in (-1,1):
                for i in range(4):
                    part(11.072,1.853,d*(.048+i*.039),(.016,.016,.024),(0x83db94 if i<2 else 0xf9bd4d,'lamp'),group=TRIM)
                    part(11.17,1.88,d*(.234+i*.047),(.057,.036,.031),BLACK,group=TRIM)
                    part(11.17,1.905,d*(.234+i*.047),(.036,.017,.024),0xc95436 if i==0 else 0xc5c8af,group=TRIM)
    rod(at(10.77,1.108,0),at(10.77,1.658,0),.059,STEEL)
    part(10.77,1.643,0,(.395,.107,.39),BLACK,.036)
    part(10.566,1.841,0,(.078,.448,.373),BLACK,.03)


def build():
    for s in (-1,1):
        deck(s)
        cabin_end(s)
        ceiling(s)
        for d in (-1,1):
            bench(s,d)
            rack(s,d)
    # Low spun metal disc covers the shared articulated truck.
    for y, r, color in ((1.102,.576,STEEL),(1.108,.559,ALLOY),(1.111,.488,(0xa7a7a1,'metal'))):
        rod((0,1.061,Z),(0,y,Z),r,color,segments=56)
    for i in range(20):
        a=i*pi/10
        x,z=.527*sin(a),Z+.527*cos(a)
        rod((x,1.106,z),(x,1.112,z),.008,STEEL,TRIM,6)
