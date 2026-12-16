"""汐風電鉄 articulated 307–357 pair. Units in m, Y up, X along the track."""
from math import sin, cos, pi, atan2, hypot
from common import box, rod, ball, mesh, path

Z = -1.34
green = 0x246245
shade = 0x184835
cream = 0xffdc94
lining = (0xf1e3c4,'white')
glass = (0x9ac8db,'glass')
steel = (0xb7babc,'metal')
satin = (0x817f70,'metal')
rubber = 0x292f33
iron = (0x4a4e4c,'metal')
lamp = (0xffe7a8,'lamp')
red = (0xee3f29,'red')
D = 'detail'


def car(end):
    # Local front always +x. Mirror the winding together with the geometry.
    def pt(x,y,z):
        return (end*x,y,Z+z)
    def b(x,y,z,w,h,d,c,r=0,g='body',yaw=0):
        box(pt(x,y,z),(w,h,d),c,r,g,rot=(0,end*yaw,0))
    def tube(a,v,r,c,g='body',n=10):
        rod(pt(*a),pt(*v),r,c,g,n)
    def surface(vertices,faces,c,smooth=False):
        if end<0:
            faces = [tuple(reversed(f)) for f in faces]
        mesh([pt(*v) for v in vertices],faces,c,smooth=smooth)
    # Faceted panoramic nose, radiused corner pilasters. Centre panel is flat.
    half=[(11.8,.422),(11.697,1.018),(11.652,1.111),
          (11.58,1.184),(11.492,1.233),(11.38,1.25)]
    arc=[(x,-z) for x,z in half[::-1]] + half
    def front(y0,y1,c,cheeks=False):
        for i,((x,z),(u,v)) in enumerate(zip(arc,arc[1:])):
            if cheeks and 4<=i<=6:
                continue
            a=atan2(u-x,v-z)
            b((x+u)/2-.036*cos(a),(y0+y1)/2,(z+v)/2+.036*sin(a),
              .072,y1-y0,hypot(v-z,u-x)+.004,c,yaw=a)
    front(.89,1.92,green)
    front(1.92,1.98,cream)
    front(1.98,3.082,cream,True)
    front(3.082,3.30,cream)
    for i in (4,5,6):
        (x,z),(u,v)=arc[i:i+2]
        a=atan2(u-x,v-z)
        def panel(y,dw,c,dep,offset,zt=0,h=1.10):
            b((x+u)/2+offset*cos(a)+zt*sin(a),y,(z+v)/2-offset*sin(a)+zt*cos(a),
              dep,h,dw,c,yaw=a)
        width=hypot(v-z,u-x)
        panel(2.531,width-.07,glass,.008,-.025)
        for s in (-1,1):
            panel(2.531,.048,cream,.078,-.036,s*(width-.048)/2)
            panel(2.531,.013,rubber,.032,-.017,s*(width-.106)/2)
            panel(2.531+s*.531,width-.09,rubber,.044,-.019,h=.036)
        # Painted wiper arms on the middle and driver's windows
        if i!=5-end:
            x0,z0=(x+u)/2+.02*cos(a),(z+v)/2-.02*sin(a)
            def fore(t,y): return (x0+sin(a)*t,y,z0+cos(a)*t)
            tube(fore(-end*.16,1.973),fore(end*.096,2.49),.012,iron)
            tube(fore(end*.056,2.17),fore(end*.129,2.786),.014,rubber)
            tube(fore(-end*.16,1.973),fore(-end*.16,1.929),.03,satin)
    # Enamel route plate and individually mounted cast number plate.
    b(11.81,1.765,0,.034,.202,.808,steel,.008)
    b(11.828,1.765,0,.004,.183,.789,0x173458)
    b(11.807,1.485,0,.021,.174,.413,shade,.006)
    for s in (-1,1):
        for y,r,cap in ((1.58,.137,lamp),(1.303,.072,red)):
            c=s*.817
            tube((11.68,y,c),(11.82,y,c),r,shade,n=24)
            tube((11.82,y,c),(11.855,y,c),r*.96,steel,n=24)
            tube((11.855,y,c),(11.862,y,c),r*.8,rubber,n=24)
            ball(pt(11.863,y,c),(.036,r*.72,r*.72),cap,segments=16)
        for y in (1.12,1.785,2.51,3.07):
            path([pt(11.55,y-.08,s*1.192),pt(11.58,y-.08,s*1.24),
                  pt(11.58,y+.08,s*1.24),pt(11.55,y+.08,s*1.192)],.012,satin,D)
    # Curved sill, riveted waist and rain lip, laid along the cab profile.
    for height,radius,c in ((3.102,.012,shade),(1.943,.011,satin),(.946,.023,shade)):
        path([pt(x+.009,height,z) for x,z in arc],radius,c,D)
    for s in (-1,1):
        # Roof rain drain, windshield washer, waist handhold and two feet.
        tube((11.645,3.27,s*1.143),(11.645,2.93,s*1.143),.014,satin,D)
        tube((11.803,1.98,s*.286),(11.845,1.992,s*.286),.014,iron,D)
        path([pt(11.789,1.896,s*.48),pt(11.832,1.896,s*.48),
              pt(11.755,1.896,s*.935),pt(11.712,1.896,s*.935)],.014,steel,D)
        for z in (.487,.934):
            x=11.805-.173*(z-.422)
            tube((x-.021,1.896,s*z),(x+.009,1.896,s*z),.031,satin,D)
        # Route board fixings and removable electrical cover.
        for y in (1.697,1.837):
            tube((11.828,y,s*.381),(11.838,y,s*.381),.009,steel,D)
        for y in (1.02,1.195):
            tube((11.78,y,.519*s),(11.805,y,.519*s),.014,satin,D)
        b(11.811,1.156,s*.212,.024,.197,.395,shade,.006,D)
        b(11.824,1.156,s*.212,.008,.173,.365,green,0,D)
        b(11.835,1.202,s*.219,.019,.023,.103,satin,0,D)
        # Coupler hand lever and two flexible air lines, each with a brass ferrule.
        path([pt(11.737,.802,s*.716),pt(11.938,.862,s*.713),
              pt(11.942,.862,s*.131),pt(11.93,.731,s*.107)],.014,satin,D)
        path([pt(11.65,.767,.425*s),pt(11.862,.702,.404*s),
              pt(11.947,.551,.453*s),pt(11.921,.411,.519*s),
              pt(11.806,.368,.555*s),pt(11.721,.476,.596*s)],.025,rubber,D)
        tube((11.861,.702,.404*s),(11.89,.653,.421*s),.037,(0xab8959,'metal'),D)
        b(11.85,.731,s*.403,.039,.108,.032,red if s>0 else cream,0,D)
    # Chassis, floor and cab toe board
    b(5.80,.968,0,11.20,.184,2.43,iron)
    b(11.535,.975,0,.33,.17,2.01,iron)
    b(11.20,1.08,0,.91,.04,1.91,rubber)
    b(11.59,.781,0,.20,.185,1.62,iron,.025)
    b(11.77,.685,0,.47,.116,.153,rubber,.02)
    b(11.985,.685,0,.13,.24,.32,iron,.016)
    for s in (-1,1):
        tube((11.72,.68,.6*s),(11.72,.393,.45*s),.03,rubber)
        b(11.727,.395,.45*s,.07,.074,.132,satin,.009)
    # Side sheets with separately painted inner reveal.
    for s in (-1,1):
        def wall(x,w,y0,y1,c):
            b(x,(y0+y1)/2,s*1.216,w,y1-y0,.068,c)
            b(x,(y0+y1)/2,s*1.176,w,y1-y0,.012,lining)
        def window(x,w,lo,hi,split=False,g='body'):
            h=hi-lo
            m=(lo+hi)/2
            b(x,m,s*1.211,w-.029,h-.029,.007,glass,g=g)
            for side in (-1,1):
                p=x+side*(w-.032)/2
                b(p,m,s*1.21,.032,h,.084,satin,g=g)
                b(p-side*.021,m,s*1.213,.011,h-.05,.044,rubber,g=g)
                b(x,m+side*(h-.017)/2,s*1.21,w-.064,.017,.078,satin,g=g)
                b(x,m+side*(h-.044)/2,s*1.213,w-.064,.012,.048,rubber,g=g)
                if split:
                    # Dark quarter-round inset around the small fixed ventilator.
                    corners=[(p-side*.017,hi-.019)]
                    for j in range(7):
                        t=j*pi/12
                        corners.append((p-side*(.017+.089*(1-cos(t))),hi-.019-.089*(1-sin(t))))
                    verts=[(u,v,s*1.223) for u,v in corners]
                    verts.extend((u,v,s*1.191) for u,v in corners)
                    faces=[(0,i,i+1) for i in range(1,7)]
                    faces.extend((8,9+i,8+i) for i in range(1,7))
                    if side*s>0: faces=[f[::-1] for f in faces]
                    surface(verts,faces,rubber)
            if split:
                b(x,hi-.285,s*1.21,w-.06,.046,.08,satin)
                b(x,hi-.276,s*1.254,w-.07,.013,.009,steel)
                b(x,lo+.05,s*1.189,w-.06,.037,.05,steel)
                for q in (-1,1):
                    b(x+q*.25,lo+.086,s*1.151,.098,.019,.036,satin,0,D)
                    b(x+q*.25,lo+.072,s*1.166,.04,.04,.023,rubber,0,D)
        # Regular seating bays and short end window.
        for center,width in ((5.50,6.78),(.595,.79)):
            wall(center,width,.89,1.92,green)
            wall(center,width,1.92,1.99,cream)
            wall(center,width,3.025,3.11,cream)
            b(center,1.968,1.159*s,width,.041,.065,steel)
            b(center,1.916,1.254*s,width,.009,.01,shade)
        window(.6,.56,1.99,3.025)
        wall(.26,.12,1.99,3.025,cream)
        wall(.935,.11,1.99,3.025,cream)
        for i in range(6):
            window(2.675+i*1.13,1.02,1.99,3.025,True)
        for i in range(7):
            w=.055 if i in (0,6) else .11
            wall(2.11+i*1.13+(.0275 if not i else -.0275 if i==6 else 0),w,1.99,3.025,cream)
        wall(5.79,11.18,3.11,3.30,cream)
        # Passenger leaves and service door
        for x,w in ((1.55,1.12),(9.45,1.12),(10.965,.68)):
            crew=x>10
            g='body' if crew or s<0 else ('doorPlus' if (x<2)==(end>0) else 'doorMinus')
            if crew:
                for xc,wc in ((10.3175,.615),(11.3425,.075)):
                    wall(xc,wc,.89,1.92,green)
                    wall(xc,wc,1.92,3.11,cream)
            b(x,.995,1.21*s,w,.21,.08,green)
            b(x,1.104,s*1.20,w,.008,.125,steel)
            b(x,1.513,1.215*s,w-.008,.814,.067,green,g=g)
            b(x,1.513,1.177*s,w-.008,.814,.009,lining,g=g)
            b(x,1.961,1.21*s,w-.008,.082,.078,cream,g=g)
            b(x,3.008,1.21*s,w-.008,.204,.078,cream,g=g)
            for q in (-1,1):
                b(x+q*(w-.122)/2,2.454,1.21*s,.114,.904,.078,cream,g=g)
                b(x+q*(w-.009)/2,2.104,1.21*s,.009,2.008,.08,rubber,g=g)
            window(x,w-.236,2.002,2.906,g=g)
            b(x,3.102,1.21*s,w,.016,.08,rubber,g=g)
            b(x,1.126,1.166*s,w-.014,.05,.01,satin,g=g)
            b(x,3.165,1.255*s,.092,.044,.023,red,.008)
            if crew:
                b(x-.23,1.788,s*1.266,.033,.165,.025,steel)
                for y in (.79,.565):
                    b(x,y,s*1.149,.46,.03,.17,satin)
                for q in (-1,1):
                    b(x+q*.22,.704,s*1.212,.023,.411,.022,iron)
        b(5.799,3.316,s*1.247,11.22,.032,.031,shade)
        # Stock trim stops at the pocket doors. Do not obstruct the open step.
        for x,w in ((.596,.757),(5.498,6.747),(10.32,.557)):
            b(x,1.947,s*1.253,w,.019,.012,satin,0,D)
            b(x,1.92,s*1.254,w,.013,.011,shade,0,D)
            b(x,1.064,s*1.255,w,.053,.016,shade,0,D)
            b(x,1.088,s*1.266,w,.012,.016,satin,0,D)
        for i in range(7):
            x=2.141+i*1.119
            b(x,1.489,s*1.252,.014,.80,.009,shade,0,D)
            for y in (1.132,1.845):
                tube((x,y,s*1.25),(x,y,s*1.264),.014,satin,D,6)
        for x in (2.675,3.805,4.935,6.065,7.195,8.325):
            b(x,3.065,s*1.265,1.082,.025,.055,satin,0,D)
            b(x,1.991,s*1.263,1.069,.017,.035,steel,0,D)
        for x in (1.552,9.448):
            b(x,3.237,s*1.268,1.22,.042,.066,shade,0,D)
            b(x,3.259,s*1.279,1.237,.011,.076,satin,0,D)
    # End bulkhead and rubber concertina.
    for s in (-1,1):
        b(.245,2.09,.913*s,.09,2.41,.666,green)
        b(.294,2.20,.888*s,.008,2.20,.613,lining)
        b(.304,2.158,.588*s,.023,2.116,.03,satin)
        b(.115,2.15,.63*s,.23,2.1,.08,rubber)
        for i in range(4):
            b(.024+i*.049,2.15,.654*s,.028,2.1,.198,iron,.008)
    b(.245,3.23,0,.09,.14,1.16,cream)
    b(.11,3.185,0,.22,.05,1.3,rubber)
    # Swept green roof cap, with a gently domed front. Top normals are shared
    # across rings, while the bottom liner is a separate flat cream surface.
    edge=[(.20,-1.25)]+arc+[(.20,1.25)]
    N=len(edge)
    crown=[]
    for x,z in edge:
        u=max(0,(x-10.9)/.90)
        crown.append((x-.78*u,3.648,z*.68))
    vs=[]
    for i in range(10):
        a=i*pi/18
        for (x,z),(u,y,v) in zip(edge,crown):
            vs.append((u+(x-u)*cos(a),3.30+(y-3.30)*sin(a),v+(z-v)*cos(a)))
    fs=[]
    for ring in range(9):
        for j in range(N):
            i=ring*N+j
            k=ring*N+(j+1)%N
            fs.append((i,i+N,k+N,k))
    fs.append(tuple(reversed(range(9*N,10*N))))
    surface(vs,fs,green,True)
    surface([(x,3.30,z) for x,z in edge],[tuple(range(N))],lining)
    # Rooftop HVAC units, slotted intake grilles, circular exhaust fans.
    for x in (3.72,6.23):
        b(x,3.678,0,2.22,.108,1.58,iron,.036)
        b(x,3.834,0,2.16,.305,1.55,0x97998e,.06)
        for s in (-1,1):
            b(x,3.83,s*.779,1.87,.188,.012,rubber)
            for i in range(25):
                b(x-.9+i*.075,3.83,s*.792,.027,.19,.023,satin,0,D)
            for dx in (-.56,.56):
                b(x+dx,3.82,s*.804,.065,.232,.027,0x939489)
        for dx in (-.505,.505):
            tube((x+dx,3.982,0),(x+dx,4.003,0),.392,iron,n=24)
            for i in range(-6,7):
                f=i*.057
                size=(.389**2-f*f)**.5
                tube((x+dx+f,4.014,-size),(x+dx+f,4.014,size),.01,satin,D,6)
            tube((x+dx,4.024,-.39),(x+dx,4.024,.39),.012,satin,D,6)
    for s in (-1,1):
        # Equipment chests and cabling are different on the two halves.
        for i in range(4 if end>0 else 3):
            x=3.01+i*(1.375 if end>0 else 1.87)
            w=1.27 if end>0 else 1.77
            b(x,.671,s*.762,w,.386,.535,iron,.027)
            b(x,.671,s*1.034,w-.099,.304,.018,0x626966,.005)
            if (i+end+s)%2==0:
                for j in range(6):
                    b(x,.553+j*.044,s*1.05,w-.22,.012,.02,rubber,0,D)
            else:
                for q in (-1,1):
                    b(x+q*.41,.678,s*1.051,.067,.126,.025,satin,0,D)
        tube((1.75,.77,.33*s),(8.1,.77,.33*s),.106,rubber)
        tube((.78,3.686,s*.826),(10.94,3.686,s*.826),.024,iron)
        for x in (1.04,3.4,5.6,8.56,10.52):
            b(x,3.65,s*.824,.046,.092,.103,satin,0,D)
        for x in (8.49,10.32):
            tube((x,3.648,s*.46),(x,3.774,s*.46),.081,lining)
            for h in (3.681,3.727):
                tube((x,h,s*.46),(x,h+.013,s*.46),.099,satin,D)
            b(x,3.788,0,.09,.065,1.25,iron)
        for direction in (-1,1):
            x0=9.40-direction*.81
            elbow=9.40+direction*.318
            tube((x0,3.804,s*.454),(elbow,4.134,s*.454),.027,iron)
            tube((elbow,4.134,s*.454),(9.40-direction*.189,4.482,s*.40),.02,rubber)
            tube((elbow,4.134,s*.459),(elbow,4.134,s*.49),.048,satin)
        b(9.4,4.469,s*.4,.53,.063,.06,iron)
    for x in (9.21,9.59):
        b(x,4.518,0,.063,.044,1.41,rubber)
        for s in (-1,1):
            tube((x,4.518,.69*s),(x,4.417,.924*s),.021,iron)
    # Front rain gutter over the three cab panes.
    path([pt(x+.011,3.291,z) for x,z in arc],.017,shade)


def running_gear():
    for j,m in enumerate((-9.60,0.,9.60)):
        box((m,.748,Z),(2.33,.193,1.54),rubber,.037)
        for q in (-1,1):
            x=m+.792*q
            g='wheel'+str(2*j+int(q>0))
            rod((x,.62,Z-.88),(x,.62,Z+.88),.105,iron,g)
            for s in (-1,1):
                def disc(a,d,r,c):
                    rod((x,.62,Z+s*a),(x,.62,Z+s*d),r,c,g,24)
                disc(.444,.475,.344,rubber)
                disc(.475,.608,.32,satin)
                disc(.608,.622,.276,iron)
                disc(.622,.63,.211,rubber)
                disc(.63,.688,.131,iron)
                box((x,.62,Z+s*.792),(.292,.24,.254),iron,.039)
                rod((x,.62,Z+s*.911),(x,.62,Z+s*.954),.089,satin)
        for s in (-1,1):
            z=Z+.816*s
            box((m,.787,z),(2.08,.121,.18),iron,.025)
            box((m,.52,z),(1.16,.08,.13),iron,.016)
            for q in (-1,1):
                x=m+q*.348
                for i in range(5):
                    y=.565+i*.034
                    rod((x,y,z),(x,y+.024,z),.097,satin,D)
                rod((m+q*.55,.515,z),(m+q*.72,.63,z),.043,iron)
            rod((m,.622,z),(m,.622,z+.124*s),.142,iron)
            rod((m,.622,z+.124*s),(m,.622,z+.145*s),.076,satin)


def build():
    for end in (1,-1):
        car(end)
    running_gear()
