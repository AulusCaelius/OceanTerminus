"""Four inshore fishing vessels in the Stage 10 berths."""
from geometry import *
from gear import fish_box, float_buoy

BERTHS=[
    (20.4,-5.2,78,0x275a9c,0x7fc7ce,'08',18.8,22.5),
    (39.4,-5.6,108,0xc94335,0x9bc8bc,'12',38.5,43),
    (-20.8,-7.,-14,0x235280,0x88c7c9,'31',-23.5,-18.5),
    (-26.8,-7.2,8,0xb93638,0x91bbba,'52',-29,-23.5),
]


def hull(m,trim,deck,num):
    # Sheer rises towards the bow. Hard chines, enamel boot stripe, rubbing
    # strake, caprail, inside face and recessed fishing deck are distinct rings.
    keel=[(-2.60,-.71,.018),(-2.46,-.823,.014),(-1.44,-.876,.012),
          (.46,-.92,.027),(1.28,-.876,.049),(1.97,-.715,.085),(2.63,-.39,.139)]
    outline=keel+[(3.1,0,.182)]+[(x,-y,z) for x,y,z in reversed(keel)]
    curve=[]
    for sx,sy,h,sh in [
        (.83,.41,-.26,0),(.88,.72,-.08,.02),(.94,.84,.095,.17),
        (.96,.90,.154,.3),(.994,.99,.393,.89),(1.,1.,.456,1),
        (1.002,1.017,.46,1),(1.002,1.017,.511,1),
        (1.,1.,.53,1),(.966,.887,.53,1),(.958,.87,.387,.05)]:
        curve.append([((x+.25)*sx-.25,y*sy,h+z*sh) for x,y,z in outline])
    m.shell(curve,[0x863f43,0xa9493d,trim,WHITE,trim,INK,INK,WHITE,CREAM,SHADE],
            0x682e3a,deck)
    # Bow rail and bases follow the gunwale on both sides.
    for side in (-1,1):
        rail=[]
        for x,y,z in ((.69,.86,.56),(1.53,.76,.591),(2.22,.54,.638),
                      (2.68,.27,.68),(2.975,0,.704)):
            p=V((x,side*y,z))
            q=p+V((.014,0,.305))
            rail.append(q)
            if x<2.9 or side==1:
                m.rod(p-Z*.02,q,.014,BRIGHT,5,caps=False)
                m.rod(p-Z*.02,p+Z*.016,.032,DARK,6)
        m.path(rail,.018,BRIGHT,6)
        # Two hanging tyre fenders per side. Keep the upper bands visible.
        for x in (-1.68,.60):
            y=.93 if x<0 else .977
            m.ring((x,side*y,.266),Y,.144,.044,TYRE,14,6)
            m.ring((x,side*(y+.036),.266),Y,.152,.009,DARK,14,3)
            for dx in (-.085,.085):
                m.path([(x+dx,side*(y-.125),.525),(x+dx,side*(y-.016),.537),
                        (x+dx*.5,side*(y+.013),.389)],.013,HEMP,4)
        # Number on flat aft side of wheelhouse, facing the corresponding quay.
        m.digits(num,(-.4,side*.554,.697),-X*side,Z,.099,trim)
    # Forward winch drum, foredeck hatch and anchor roller.
    m.box((1.44,0,.429),(1.14,.85,.077),0x608c94,.035)
    m.box((1.44,0,.485),(1.16,.87,.059),CREAM,.038)
    for x in (1.02,1.28,1.53,1.79):
        m.box((x,0,.519),(.015,.77,.009),SHADE)
    for y in (-.32,.32):
        m.box((1.51,y,.537),(.175,.034,.036),DARK)
    m.box((2.32,0,.484),(.33,.43,.18),trim,.026)
    m.lathe((2.32,0,.686),Y,[(-.176,.132),(-.144,.132),(-.143,.096),(.143,.096),
             (.144,.132),(.176,.132)],[DARK,BRIGHT,HEMP,BRIGHT,DARK],10,BRIGHT,BRIGHT)
    m.path([(2.32,0,.77),(2.47,0,.72),(2.73,0,.65),(2.92,0,.71),(3.083,0,.72)],.016,HEMP)
    m.box((2.985,0,.716),(.193,.106,.061),DARK)
    # Low reinforced transom.
    m.box((-2.491,0,.51),(.113,1.36,.062),WHITE)
    m.box((-2.604,0,.32),(.019,.48,.162),trim)
    m.digits(num,(-2.617,0,.32),-Y,Z,.073,CREAM)


def cabin(m,trim,num,variant):
    x=-.39
    # Slanted front windscreen, three side windows and dark sliding aft door.
    m.shell([rect(x,0,.386,1.67,1.10,.054),rect(x,0,.963,1.67,1.10,.054),
             rect(x-.067,0,1.58,1.536,1.06,.054)],[WHITE,CREAM],SHADE,WHITE)
    m.box((x,0,.442),(1.718,1.157,.097),trim,.055)
    m.box((x,0,.926),(1.701,1.132,.049),trim,.05)
    for side in (-1,1):
        for k in range(3):
            cx=-.913+k*.453
            a,b=cx+.211*side,cx-.211*side
            m.window((a,side*.551,.989),(b,side*.551,.989),
                     (b,side*.534,1.519),(a,side*.534,1.519),.051,k==1)
        # Deck handrail, scuppers and a life ring against the aft panel.
        m.path([(-1.108,side*.547,.534),(-1.108,side*.635,.586),(-1.108,side*.635,1.24),
                (-1.108,side*.526,1.262)],.015,BRIGHT,5)
        m.box((-.45,side*.581,1.535),(1.52,.057,.044),WHITE)
        if (side==1 and variant in (0,3)) or (side==-1 and variant in (1,2)):
            bands=[CREAM if j%5==0 else ORANGE for j in range(20)]
            m.ring((-.797,side*.626,.783),Y,.206,.049,bands,20,6)
            m.ring((-.797,side*.622,.783),Y,.27,.009,HEMP,16,4)
            for k in (-1,1):
                m.rod((-.797+k*.162,side*.56,1.018),(-.797+k*.162,side*.63,.978),.011,HEMP,4)
        for y in (side*.414,):
            m.rod((.517,y,.4),(.517,y,.876),.022,METAL)
            m.rod((.517,y,.876),(.441,y,.937),.022,METAL)
    # The front glass follows the 12-degree cab rake.
    for i in range(3):
        y=-.306+i*.306
        m.window((.444,y-.142,.986),(.444,y+.142,.986),
                 (.326,y+.142,1.519),(.326,y-.142,1.519),.055,i==1)
    m.box((-1.24,0,.967),(.039,.644,1.118),DARK)
    m.box((-1.267,0,.959),(.025,.597,1.077),CREAM)
    m.window((-1.284,.245,1.003),(-1.284,-.245,1.003),
             (-1.284,-.245,1.432),(-1.284,.245,1.432))
    m.box((-1.294,.213,.856),(.03,.034,.151),DARK)
    for y in (-.406,.406):
        for j in range(4):
            m.box((-1.232,y,.66+.049*j),(.022,.157,.02),METAL)
    m.shell([rect(x,0,1.568,1.914,1.297,.077),rect(x,0,1.61,1.976,1.328,.083),
             rect(x,0,1.697,1.976,1.328,.083),rect(x,0,1.73,1.907,1.271,.094)],
            [SHADE,trim,trim],DARK,trim)
    m.box((-.437,0,1.75),(.851,.579,.054),CREAM,.039)
    for s in (-1,1):
        m.box((.26,s*.51,1.773),(.26,.177,.094),WHITE,.034)
        m.box((.293,s*.528,1.835),(.142,.116,.073),RED if s>0 else 0x20ac87,.03)


def rig(m,k,trim):
    # Mast, spreader, radar, aerial and a folded fishing pennant.
    mast=.1
    m.lathe((mast,0,0),Z,[(1.7,.071),(1.84,.071),(1.85,.041),(2.93,.026)],
            [DARK,BRIGHT,CREAM],8,DARK,CREAM)
    m.rod((mast,-.57,2.44),(mast,.57,2.44),.031,BRIGHT,6)
    m.rod((mast,0,2.90),(mast,0,3.05),.051,ORANGE,7)
    for s in (-1,1):
        m.rod((mast,s*.047,2.202),(mast,s*.341,2.44),.021,WHITE,5)
        m.rod((mast,s*.515,2.44),(mast,s*.515,2.535),.036,INK,6)
        m.rod((mast,s*.515,2.535),(mast,s*.515,2.609),.043,CREAM,6)
        m.rod((mast,s*.012,2.862),(-1.17,s*.531,1.714),.008,DARK,4,caps=False)
        m.rod((mast,s*.515,2.45),(.54,s*.56,1.697),.007,INK,4,caps=False)
    if k%2:
        m.rod((-.738,0,1.776),(-.738,0,1.953),.041,INK)
        m.lathe((-.738,0,0),Z,[(1.908,.159),(1.948,.235),(2.062,.215),(2.087,.167)],
                [METAL,CREAM,WHITE],10,METAL,WHITE)
    else:
        for s in (-1,1):
            m.rod((-.89,.347*s,1.712),(-1.1,.402*s,2.416),.009,INK,5,end=.007)
            m.rod((-.89,.347*s,1.712),(-.932,.358*s,1.855),.026,BRIGHT,6)
    flag=(ORANGE,0x3886bc,YELLOW,0x42bbab)[k]
    p=[(.093,0,2.893),(-.103,.021,2.867),(-.258,-.052,2.863),(-.486,-.03,2.758)]
    q=[(.093,0,2.656),(-.103,.021,2.629),(-.258,-.052,2.66)]
    m.panel([p[0],p[1],q[1],q[0]],flag)
    m.panel([p[1],p[2],q[2],q[1]],CREAM)
    m.panel([p[2],p[3],q[2]],flag)


def moor(m,k,b1,b2):
    points=[(-2.40,.705),(-2.40,-.705)] if k<2 else [(-2.36,-.729),(2.19,-.553)]
    for (x,y),bollard in zip(points,(b1,b2)):
        # The original quay curb reaches 0.87 m. Lead the lines over it.
        h=.543 if x<0 else .665
        m.rod((x,y,h-.067),(x,y,h+.108),.037,DARK,6)
        m.rod((x-.088,y,h+.087),(x+.088,y,h+.087),.024,METAL,6)
        a=V((x,y,h+.063))
        b=m.local((bollard,-8.95,.919))
        curb=m.local((bollard,-8.45,.935))
        m.path([a.lerp(curb,t/5)-Z*(.25*t/5*(1-t/5)) for t in range(6)]+[b],.0155,HEMP,5)


def boats():
    m=Model('Harbour_Boat')
    for k,(x,y,yaw,trim,deck,num,b1,b2) in enumerate(BERTHS):
        m.pose(x,y,0,yaw)
        hull(m,trim,deck,num)
        cabin(m,trim,num,k)
        rig(m,k,trim)
        moor(m,k,b1,b2)
        fish_box(m,-1.833,.251,.393,.671,.473,.302,k,False,False)
        if k%2==0:
            for i in range(3):
                float_buoy(m,-2.094+i*.237,-.323,.522,.134,(YELLOW,ORANGE,ORANGE)[i])
        else:
            fish_box(m,-1.833,-.297,.393,.671,.479,.263,k+1,False,False)
        for s in (-1,1):
            m.rod((-2.249,s*.625,.386),(-2.326,s*.723,.94),.033,DARK)
            m.rod((-2.32,s*.716,.872),(-2.345,s*.755,1.066),.038,BRIGHT)
            if k!=3:
                m.rod((-2.34,s*.75,1.033),(-2.602,s*.997,2.235-.17*s),.013,INK,5,.005)
    return m
