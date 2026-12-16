"""Step-through town bicycle, +X forward, Y axle, wheel and stand contacts at Z=0."""
from geometry import *

PAINT=0xb34232
LEATHER=0x6f4030
FRAME=0x973122
REAR,FRONT,CRANK,SEAT,HEAD=[V(p) for p in [
    (-.535,0,.335),(.535,0,.335),(-.086,0,.295),(-.22,0,.79),(.332,0,.68)]]


def wheel(m,o,front):
    m.ring(o,Y,.314,.021,TYRE,32,8)
    for s in (-1,1):
        m.ring(o+s*Y*.016,Y,.305,.005,0xc79e70,32,4)
    m.ring(o,Y,.289,.011,BRIGHT,32,5)
    m.lathe(o,Y,[(-.088,.014),(-.041,.014),(-.04,.033),(.04,.033),(.041,.014),(.088,.014)],
            [DARK,BRIGHT,METAL,BRIGHT,DARK],10,BRIGHT,BRIGHT)
    for j in range(24):
        a=j*tau/24
        s=1-2*(j%2)
        b=a+s*.67
        edge=o+V((.283*cos(a),0,.283*sin(a)))
        hub=o+V((.029*cos(b),s*.036,.029*sin(b)))
        m.rod(hub,edge,.00235,METAL,4,caps=False)
        if j==2:
            m.rod(hub.lerp(edge,.54),hub.lerp(edge,.708),.008,YELLOW,5)
    # Rolled-steel fender with a narrow paint line and two stays.
    begin,end=(.33,2.473) if front else (-.165,2.885)
    for k in (-1,1):
        m.ring(o+k*Y*.022,Y,.35,.006,PAINT,19,4,end-begin,begin)
        for angle in ((.51,2.29) if front else (.185,2.3)):
            m.rod(o+Y*(.056*k),o+V((-.35*cos(angle),k*.022,.35*sin(angle))),
                  .004,METAL,4,caps=False)
    rings=[]
    for i in range(20):
        a=begin+i*(end-begin)/19
        d=V((-cos(a),0,sin(a)))
        rings.append([o+d*.344-Y*.024,o+d*.344+Y*.024,o+d*.354+Y*.024,o+d*.354-Y*.024])
    m.shell(rings,CREAM,METAL,METAL)
    if not front:
        m.box((-.881,0,.393),(.026,.05,.062),RED,.008)


def frame(m):
    # Step-through twin rails, fork lugs and a curved seat tube.
    m.rod(CRANK,SEAT,.0175,PAINT,8)
    m.path([CRANK,(.03,0,.326),(.127,0,.371),(.204,0,.453),HEAD],.021,PAINT,8)
    m.path([(-.143,0,.503),(.013,0,.485),(.142,0,.496),
            (.228,0,.537),(.309,0,.725)],.014,PAINT,8)
    m.rod((.351,0,.617),(.273,0,.846),.025,FRAME,8)
    m.rod((.278,0,.823),(.263,0,.863),.026,BRIGHT,7)
    m.rod((.351,0,.62),(.342,0,.65),.027,CREAM,7)
    m.rod((-.205,0,.732),(-.24,0,.87),.014,BRIGHT,8)
    m.rod((-.198,0,.717),(-.206,0,.761),.02,CREAM,8)
    m.rod((-.175,0,.62),(-.188,0,.669),.0184,CREAM,8)
    for s in (-1,1):
        axle=REAR+s*Y*.057
        m.rod(axle,CRANK+s*Y*.042,.011,PAINT,7)
        m.rod(axle,(-.189,s*.011,.671),.009,PAINT,7)
        m.path([FRONT+s*Y*.055,(.481,s*.052,.364),
               (.444,s*.045,.418),(.357,s*.034,.614),(.336,0,.641)],.013,PAINT,7)
        m.rod(FRONT+s*Y*.059,(.629,s*.129,.753),.005,DARK,5)
    # Leather sprung saddle with a rolled seam.
    seat=[(-.341,-.064),(-.263,-.081),(-.19,-.05),(-.103,-.026),(-.094,.022),
          (-.197,.048),(-.257,.084),(-.336,.057)]
    m.shell([[(x,y*f,z) for x,y in seat] for z,f in
             ((.859,.9),(.881,1),(.889,1.017),(.907,.95))],[LEATHER,PINE,LEATHER],DARK,LEATHER)
    for s in (-1,1):
        for z in (.833,.842,.851):
            m.ring((-.29,s*.042,z),Z,.016,.0038,METAL,7,4)
        m.rod((-.29,s*.042,.825),(-.231,0,.84),.006,DARK,5)
    # Rear luggage rack with folding spring clamp, and a deployed double stand.
    for s in (-1,1):
        m.rod(REAR+Y*s*.065,(-.714,s*.071,.742),.006,METAL,5)
        m.rod(REAR+Y*s*.065,(-.43,s*.069,.742),.006,METAL,5)
        m.rod((-.335,s*.07,.735),(-.19,0,.684),.006,METAL,5)
        m.box((-.563,s*.064,.745),(.431,.014,.017),BRIGHT)
        m.path([REAR+Y*s*.072,(-.569,s*.081,.23),(-.684,s*.141,.009),
                (-.728,s*.141,.009)],.008,DARK,7,caps=True)
        m.box((-.701,s*.141,.007),(.075,.024,.014),TYRE)
    m.rod((-.683,-.14,.014),(-.683,.14,.014),.007,DARK)
    for x in (-.766,-.671,-.578,-.475,-.355):
        m.rod((x,-.068,.744),(x,.068,.744),.007,BRIGHT,5)
    m.path([(-.659,-.049,.74),(-.657,-.047,.775),(-.412,-.041,.758),
            (-.412,.041,.758),(-.657,.047,.775),(-.659,.049,.74)],.005,DARK,5)


def drive(m):
    m.rod(CRANK-Y*.093,CRANK+Y*.093,.022,DARK,9)
    m.ring(CRANK-Y*.062,Y,.088,.008,METAL,16,5)
    m.rod(CRANK-Y*.066,CRANK-Y*.061,.077,BRIGHT,14)
    m.rod(REAR-Y*.055,REAR-Y*.064,.046,DARK,12)
    for s in (-1,1):
        m.rod(REAR-Y*.062+Z*.048*s,CRANK-Y*.062+Z*.089*s,.005,INK,5)
        p=CRANK+Y*.091*s
        q=p+V((.089*s,0,.124*s))
        m.rod(p,q,.011,METAL,6)
        m.rod(q,q+Y*.094*s,.008,DARK,6)
        m.box(q+Y*.061*s,(.076,.104,.018),TYRE,.009)
        for x in (-.031,.031):
            m.box(q+V((x,.06*s,0)),(.019,.084,.021),METAL)
        m.box(q+Y*.117*s,(.041,.005,.011),YELLOW)
    # Pressed chain guard.
    outline=[(-.569,.36),(-.547,.407),(-.125,.41),(-.052,.388),(.011,.362),
             (.027,.315),(-.027,.308),(-.079,.348),(-.539,.335)]
    m.shell([[(x,y,z) for x,z in outline] for y in (-.079,-.054)],PAINT,CREAM,SHADE)
    m.rod((-.488,-.081,.377),(-.142,-.081,.386),.005,PAINT,5)


def bars(m):
    m.path([(.26,0,.85),(.232,0,.941),(.236,0,.969),(.267,0,.991)],.014,BRIGHT,8)
    for s in (-1,1):
        m.path([(.267,0,.991),(.256,s*.128,.99),(.198,s*.189,1.027),
                (.072,s*.248,1.048)],.011,BRIGHT,7)
        m.rod((.147,s*.213,1.036),(.061,s*.254,1.05),.018,LEATHER,8)
        m.rod((.065,s*.254,1.05),(.057,s*.257,1.051),.019,CREAM,7)
        m.path([(.16,s*.214,1.035),(.149,s*.23,.995),(.087,s*.251,1.006)],.006,METAL,5)
        m.path([(.15,s*.213,1.013),(.277,s*.219,.922),(.314,s*.15,.794),
                (.34,s*.053,.679),(.415,s*.039,.537)],.003,TYRE,4)
    m.lathe((.193,.183,1.026),Z,[(.001,.026),(.034,.029),(.047,.012)],[DARK,BRIGHT],9,DARK,BRIGHT)
    m.rod((.412,0,.697),(.466,0,.712),.043,DARK,10,end=.054)
    m.rod((.464,0,.712),(.478,0,.716),.05,CREAM,10,end=.044)
    m.rod((.341,0,.662),(.432,0,.689),.012,BRIGHT)
    # A tapered wire basket. Open rails and wire spacing stay readable up close.
    m.box((.526,0,.76),(.269,.319,.014),DARK,.022)
    for t in (0,.42,.83,1):
        ring=rect(.526,0,.766+.233*t,.265+.065*t,.315+.07*t,.028)
        m.path(ring,.005 if t in (0,1) else .003,DARK,5,True)
    for s in (-1,1):
        for j in range(-4,5):
            m.rod((.526+.132*s,.029*j,.766),(.526+.165*s,.036*j,.999),.00245,DARK,4,caps=False)
        for j in range(-3,4):
            m.rod((.526+.031*j,.157*s,.766),(.526+.04*j,.192*s,.999),.00245,DARK,4,caps=False)
        m.rod((.288,s*.021,.836),(.409,s*.028,.806),.009,METAL)
    m.box((.687,0,.937),(.009,.079,.041),METAL)
    m.box((.693,0,.937),(.006,.065,.028),PAINT)


def bicycle():
    m=Model('Harbour_Bicycle')
    wheel(m,FRONT,True)
    wheel(m,REAR,False)
    frame(m)
    drive(m)
    bars(m)
    return m
