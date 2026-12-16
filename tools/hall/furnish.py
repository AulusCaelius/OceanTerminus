"""Waiting benches, personal effects, a caged fan, wall clock and ticketing desk."""
from architecture import *


def benches(m):
    # A four-place slatted bench, cast brackets and brass fasteners.
    for i in range(5):
        x=-.782+i*.11
        m.b(x,1.246,6.225,.103,.046,2.54,(OAK,CEDAR,0xb36a40,CEDAR,OAK)[i],.01,PINE if i==1 else CEDAR)
    for i in range(3):
        h=1.351+i*.111
        m.b(-.795-.013*i,h,6.225,.045,.102,2.54,0xab673b,.009,0xd99353)
    m.b(-.575,1.058,6.225,.063,.073,2.423,IRON)
    for i,z in enumerate((5.01,5.816,6.633,7.44)):
        for x in (-.758,-.383):
            m.b(x,.841,z,.109,.042,.085,IRON,.013)
            m.b(x,1.025,z,.051,.344,.048,IRON)
            m.b(x,1.193,z,.076,.038,.054,GREEN)
            m.beam((x+.023,.87,z),(x+.031,.87,z),.009,BRASS,7)
        m.b(-.564,1.209,z,.59,.039,.056,GREEN)
        m.b(-.564,1.032,z,.399,.046,.047,GREEN)
        m.beam((-.821,1.189,z),(-.863,1.639,z),.019,GREEN,6)
        for j in (0,1,2):
            x=-.772-j*.013
            m.beam((x,1.351+j*.111,z),(x+.006,1.351+j*.111,z),.009,BRASS,7)
        if i in (0,3):
            m.strip([(-.746,1.248,z),(-.746,1.413,z),(-.692,1.468,z),
                     (-.401,1.468,z),(-.361,1.413,z),(-.361,1.248,z)],.018,GREEN,6)
            m.b(-.548,1.486,z,.395,.046,.064,WALNUT,.021,CEDAR)


def luggage(m):
    def case(x,z,h,w,d,t,body,leather):
        m.b(x,h+t*.5,z,w,t,d,body,.029)
        m.b(x,h+t*.74,z,w+.006,.013,d+.008,leather,.029)
        for s in (-1,1):
            a=z+s*d*.345
            m.b(x,h+t*.5,a,w+.012,t+.004,.038,leather,.005)
            m.b(x+w*.5+.011,h+t*.762,a,.012,.061,.049,BRASS,.003)
            m.b(x+w*.5+.019,h+t*.77,a,.006,.033,.027,leather)
            for side in (-1,1):
                m.b(x+side*(w*.5-.025),h+.024,z+s*(d*.5-.025),.06,.042,.062,
                    leather,.016)
        face=x+w*.5
        m.b(face+.004,h+t*.57,z,.014,.104,.198,leather)
        m.strip([(face,h+t*.56,z-.079),(face+.037,h+t*.48,z-.071),
                 (face+.041,h+t*.43,z-.057),(face+.041,h+t*.43,z+.057),
                 (face+.037,h+t*.48,z+.071),(face,h+t*.56,z+.079)],.009,BRASS)
        m.b(face+.013,h+t*.54,z+.218,.008,.062,.089,IVORY)
        for i in range(3):
            m.b(face+.019,h+t*.62-.019*i,z+.216,.004,.0035,.058-i*.011,INK)
    case(-.48,7.974,.82,.452,.764,.307,0x984937,0x5b3230)
    case(-.493,7.946,1.13,.394,.682,.229,0x617067,0x4d4132)
    # Umbrellas in a tall enamel pot.
    x,z=.007,7.944
    m.turns((x,.82,z),(0,1,0),[(0,.103),(.021,.109),(.388,.127),(.409,.134),(.409,.111),(.345,.109)],
            [BRASS,GREEN,BRASS,PALE,TEAL],14,IRON,IRON)
    for i,s in enumerate((-1,1)):
        q=z+s*.042
        m.beam((x,1.159,q),(x,1.652,q+.047*s),.033,0x3c5c7f if i else 0x823a35,8)
        m.beam((x,1.521,q+.029*s),(x,1.551,q+.036*s),.037,BRASS,8)
        q+=.047*s
        m.strip([(x,1.638,q),(x,1.709,q),(x+.013,1.742,q),(x+.045,1.751,q),
                 (x+.072,1.742,q),(x+.083,1.714,q),(x+.083,1.694,q)],.011,WOOD_BROWN)


WOOD_BROWN=0x96613d


def fan(m):
    # Wall-mounted pressed metal fan. Curved blade silhouettes behind wire hoops.
    x,y,z=-.371,2.211,8.223
    m.b(x,y-.114,8.399,.152,.452,.075,TEAL,.029)
    m.b(x,y-.224,8.353,.076,.047,.043,IVORY)
    m.beam((x,y-.246,8.34),(x,y,8.319),.029,STEEL)
    m.turns((x,y,8.395),(0,0,-1),[(0,.04),(.049,.084),(.153,.084),(.169,.063)],
             [STEEL,GREEN,TEAL],14,TEAL,GREEN)
    for j in range(4):
        a=j*pi/2
        def blade(r,angle):
            return p(x+r*cos(a+angle),y+r*sin(a+angle),z-.023)
        m.panel([blade(.02,.0),blade(.165,.12),blade(.187,.28),blade(.176,.642),
                 blade(.143,.773),blade(.081,.63),blade(.02,.31)],
                (0x407574,0x57988b,0x90c3ab,0x93d5bd,0x8ec4b4,0x67aca1,0x4b8879))
    for r,h in ((.207,0),(.206,.039),(.151,.064),(.092,.079),(.049,.083)):
        m.ring(p(x,y,z-h),Y,r,.0043,0x3f6865,24,4)
    for i in range(16):
        a=tau*i/16
        def point(r,t):
            return x+r*cos(a),y+r*sin(a),z-t
        m.strip([point(.084,-.05),point(.207,0),point(.206,.039),
                 point(.151,.064),point(.045,.083)],.0028,IRON,4)
    m.beam((x,y,z-.051),(x,y,z-.094),.047,GREEN,14)
    m.beam((x,y,z-.093),(x,y,z-.102),.023,GOLD,12)
    m.beam((x-.043,y-.218,8.373),(x-.043,y-.514,8.363),.0027,HEMP_TONE,4)
    m.beam((x-.043,y-.514,8.363),(x-.043,y-.551,8.363),.008,TEAL,6)


HEMP_TONE=0xd0aa77


def clock(m):
    cx,h,z=2.337,2.20,7.656
    m.turns((cx,h,z),(-1,0,0),[(0,.238),(.064,.244),(.098,.257),(.114,.246),
            (.116,.228),(.112,.218)],[WALNUT,GREEN,TEAL,BRASS,IRON],32,WALNUT,IVORY)
    m.ring(p(2.221,h,z),X,.213,.0032,GOLD,36,4)
    for i in range(60):
        a=i*tau/60
        ra=.181 if not i%5 else .199
        m.beam((2.222,h+ra*cos(a),z+ra*sin(a)),
               (2.222,h+.207*cos(a),z+.207*sin(a)),
               .005 if not i%5 else .002,INK,4,False)
    for i in (12,3,6,9):
        a=i*tau/12
        m.digits(str(i),p(2.219,h+.149*cos(a),z+.149*sin(a)),-Y,Z,.025,INK)
    m.beam((2.225,h,z),(2.193,h,z),.017,BRASS,12)
    # Both hands start at noon. Their root transforms intentionally remain identity.
    hands=[]
    for name,x,length,r,paint in (('Hour',2.212,.108,.0135,INK),('Minute',2.204,.167,.009,0xa94132)):
        hand=Part(name)
        hand.panel([p(x,h-.028,z-r*.5),p(x,h-.028,z+r*.5),p(x,h+.027,z+r),
                    p(x,h+length,z+.002),p(x,h+length,z-.002),p(x,h+.027,z-r)],paint)
        hands.append(hand)
    return hands


def front_ledge(m):
    m.b(-.367,1.483,4.316,1.061,.071,.402,CEDAR,.017,PINE)
    for x in (-.818,.084):
        m.b(x,1.145,4.433,.05,.656,.053,WALNUT)
    # A porcelain vase of little spring branches on the front windowsill.
    m.turns((-.688,1.519,4.321),(0,1,0),[(0,.056),(.048,.083),(.109,.082),
            (.145,.044),(.175,.041),(.181,.046)],[GREEN,TEAL,GLASS,TEAL,BRASS],10,GREEN,DARK_GREEN)
    for i in range(5):
        x=-.688+.067*(i-2)
        z=4.325+.069*sin(i*1.89)
        h=1.940+(.07 if i%2 else 0)-.036*abs(i-2)
        m.beam((-.688,1.664,4.321),(x,h,z),.0048,DARK_GREEN,5)
        m.panel([p(x-.015,h-.063,z),p(x-.073,h-.049,z+.009),
                 p(x-.096,h-.012,z),p(x-.043,h-.029,z-.019)],0x6c9555)
        for j in range(5):
            a=j*tau/5
            dx,dy=.028*cos(a),.028*sin(a)
            m.panel([p(x,h,z),p(x+dx*.74+dy*.53,h+dy*.74-dx*.53,z+.014),
                     p(x+dx*1.59,h+dy*1.59,z+.008),p(x+dx*.74-dy*.53,h+dy*.74+dx*.53,z+.014)],
                    (0xffe1ce,0xf59684,0xffd3d0,0xffeee1)[i%4])
        m.beam((x,h,z-.011),(x,h,z+.017),.012,GOLD,6)
    # Local maps, stacked in a wooden brochure holder.
    m.b(-.174,1.545,4.346,.446,.055,.278,OAK,.014)
    m.b(-.173,1.634,4.257,.448,.176,.032,WALNUT)
    for i in range(3):
        x=-.315+.138*i
        for j in range(3):
            m.b(x,1.687-.023*j,4.282+.031*j,.119,.235,.026,PAPER)
        m.b(x,1.692,4.36,.112,.114,.007,[TEAL,0xd96949,0x567ba3][i])
        for j in range(3):
            m.b(x,1.721-.017*j,4.366,.081-.013*j,.006,.004,IVORY)
    m.b(-.174,1.589,4.395,.447,.063,.022,CEDAR)


DARK_GREEN=0x42684b


def booth(m,warm):
    # The attended passenger counter faces -X. Keep the original platform/town windows.
    m.b(2.378,1.228,6.30,.142,.816,4.236,WALNUT)
    for i in range(23):
        m.b(2.302,1.247,4.298+.182*i,.021,.69,.176,(OAK,CEDAR,0xad6339)[i%3])
    for y,h,paint in ((.865,.089,BEAM),(.972,.036,OAK),(1.53,.056,BEAM),(1.578,.036,CEDAR)):
        m.b(2.285,y,6.30,.065,h,4.21,paint)
    m.b(2.464,1.636,6.30,.574,.082,4.203,OAK,.016,CEDAR)
    m.b(2.472,1.686,6.30,.588,.023,4.212,WALNUT,.014,PINE)
    m.b(2.184,1.664,6.30,.008,.008,4.176,BRASS)
    for z in (4.225,5.502,7.097,8.373):
        m.b(2.364,2.303,z,.148,1.209,.115,BEAM,.009)
        m.b(2.364,1.751,z,.152,.111,.12,IRON,.009)
        m.b(2.364,2.45,z,.152,.034,.12,BRASS,.009)
    # Glass-paper shoji panels flank the actual ticket aperture.
    for z in (4.864,7.735):
        warm.b(2.369,2.103,z,.04,.809,1.237,HONEY)
        for i in range(8):
            m.b(2.32,2.103,z-.497+.142*i,.048,.823,.022,OAK)
        for y in (1.744,1.942,2.142,2.342):
            m.b(2.323,y,z,.039,.028,1.235,WALNUT)
    m.b(2.35,2.506,6.3,.155,.071,4.188,WALNUT)
    m.b(2.349,2.822,6.3,.152,.067,4.188,WALNUT)
    warm.b(2.366,2.662,6.30,.051,.252,4.195,AMBER)
    for i in range(24):
        m.b(2.301,2.654,4.278+.176*i,.051,.261,.024,OAK)
    # Narrow horizontal pockets hold pasteboard tickets. Their pale ends face the hall.
    m.b(3.472,2.044,6.407,.158,1.104,1.699,WALNUT)
    for i in range(7):
        m.b(3.376,1.676+i*.144,6.407,.121,.021,1.605,CEDAR)
    for j in range(9):
        z=5.633+.1935*j
        m.b(3.376,2.111,z,.126,.891,.017,BEAM)
        if j==8:
            continue
        for i in range(6):
            h=1.733+.144*i
            paint=(IVORY,0xa2cac0,0xf6cd98,0xf5dfae,0xf6b199)[(i*3+j)%5]
            m.b(3.383+.016*((i+j)%3),h,z+.099,.114,.081,.131,paint)
            m.b(3.306,h-.039,z+.099,.018,.045,.178,OAK)
            m.b(3.293,h-.039,z+.099,.012,.022,.069,PALE)
    # Counters visible through platform and street windows, with a ticket sorting rack between.
    for z in (4.361,8.227):
        m.b(2.97,1.177,z,1.16,.713,.376,OAK)
        m.b(2.97,1.506,z,1.172,.078,.468,CEDAR,.013,PINE)
        for i in range(3):
            x=2.626+i*.203
            y=1.599+.011*(i%2)
            m.b(x,y,z,.18,.113,.209,(OAK,GREEN,0x864139)[i],.01)
            m.b(x,y+.026,z,.165,.061,.216,PALE)
            m.b(x,y+.041,z,.171,.014,.222,WALNUT)
    warm.b(2.983,2.182,5.347,1.138,1.435,.044,0xffc071)
    warm.b(2.983,2.182,7.414,1.138,1.435,.044,0xffc071)
    for z,step in ((5.219,-1),(7.542,1)):
        m.b(2.97,1.641,z,1.144,.142,.292,WALNUT)
        for i in range(3):
            y=1.78+.227*i
            m.b(2.987,y,z,1.03,.033,.224,OAK)
            for j in range(5):
                x=2.60+j*.19
                if (i+j)%3==0:
                    m.b(x,y+.081,z,.15,.122,.159,PAPER)
                    m.b(x,y+.081,z,.043,.124,.161,HEMP_TONE)
                elif (i+j)%3==1:
                    m.b(x,y+.056,z,.153,.082,.179,GREEN)
                    m.b(x,y+.056,z+.093*step,.082,.042,.015,IVORY)
        for x in (2.484,3.492):
            m.b(x,2.043,z,.031,.617,.202,WALNUT)


def ticket_tools(m,lamps):
    # Brass service bell on an ebonite base.
    m.turns((2.331,1.697,5.762),(0,1,0),[(0,.068),(.022,.069),(.028,.052),(.035,.061),
            (.064,.053),(.080,.035),(.086,.009),(.109,.009),(.114,.018)],
            [IRON,IRON,BRASS,GOLD,BRASS,BRASS,IRON,GOLD],14,IRON,BRASS)
    # Enamel coin tray and a small pair of clipped paper tickets.
    m.b(2.332,1.704,6.296,.183,.015,.26,GREEN,.028)
    m.b(2.332,1.712,6.296,.151,.004,.223,0x609073,.024)
    for i in (0,1):
        x=2.303+i*.059
        m.b(x,1.716,6.286,.046,.004,.123,(IVORY,0xe2ad85)[i])
        for j in range(3):
            m.b(x,1.719,6.247+.021*j,.029-.003*j,.002,.005,INK)
    # Bound timetables with covers and a rubber date stamp.
    for i in range(3):
        x=2.604-.011*i
        y=1.717+.042*i
        m.b(x,y,6.871,.231,.039,.32,(GREEN,0x784231,0x5a7286)[i],.004)
        m.b(x-.01,y,6.871,.22,.031,.314,IVORY)
    m.b(2.585,1.823,6.871,.098,.005,.21,0xffe6b4)
    m.b(2.512,1.72,6.562,.142,.043,.115,0x7c2c28,.014)
    m.b(2.512,1.75,6.562,.081,.019,.06,IRON)
    m.turns((2.512,1.758,6.562),(0,1,0),[(0,.022),(.028,.012),(.07,.026),(.077,.022)],
            [OAK,WALNUT,CEDAR],8,WALNUT,BRASS)
    # Articulated green banker lamp.
    m.turns((2.572,1.698,5.939),(0,1,0),[(0,.075),(.019,.077),(.039,.051),(.053,.024)],
             [IRON,GREEN,BRASS],12,IRON,BRASS)
    m.strip([(2.572,1.737,5.939),(2.621,1.991,5.939),(2.555,2.081,5.939),
             (2.455,2.081,5.939)],.011,BRASS,7)
    m.b(2.455,2.062,5.939,.143,.079,.251,GREEN,.039)
    m.b(2.455,2.031,5.939,.169,.022,.268,TEAL,.031)
    lamps.b(2.453,2.015,5.939,.108,.016,.206,BULB,.018)
    # Wooden sign-in clipboard and one sheet under the opening.
    m.b(2.462,1.704,4.913,.27,.013,.346,WALNUT,.009)
    m.b(2.462,1.712,4.913,.241,.004,.321,PAPER)
    for j in range(7):
        m.b(2.452,1.715,4.798+.037*j,.204,.0014,.0025,STEEL)
    for j in range(4):
        m.b(2.383+.05*j,1.716,4.911,.0025,.0014,.24,STEEL)
    m.b(2.44,1.722,4.77,.131,.021,.028,BRASS)


def models(end_x=1.30):
    m=Part('Furniture')
    wood=Part('Timber')
    warm=Part('Warm')
    lights=Part('Lamps')
    room(wood,warm,lights,end_x)
    booth(wood,warm)
    ticket_tools(m,lights)
    benches(m)
    luggage(m)
    fan(m)
    front_ledge(m)
    hands=clock(m)
    return [floor(),wood,m,warm,lights,*hands]
