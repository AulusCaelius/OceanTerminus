"""Fish auction boxes, floats and coiled line."""
from geometry import *


def catch(m,x,y,z,length=.40,width=.071,flip=1):
    # Blue-backed silver fish with a forked gold tail.
    o=V((x,y,z))
    def p(a,b,c):
        return o+V((a*length*flip,b*width*flip,c*width))
    loops=[]
    for d,r in [(-.32,.18),(-.17,.62),(.14,1),(.31,.83),(.45,.21)]:
        loops.append([p(d,.49*r*cos(i*pi/3),.48*r*sin(i*pi/3)) for i in range(6)])
    m.shell(loops,0xb4d5d3,0x76aabd,0x90aabb)
    # Paint a dark dorsal stripe on the upper facet of each ring.
    for k in range(4):
        start=len(m.colors)-6-(4-k)*24+4
        m.colors[start:start+4]=[linear(0x3d7a8e)]*4
    for side in (-1,1):
        m.panel([p(-.315,0,.06),p(-.51,.54*side,.08),p(-.46,0,.12)],0xe6a94b)
        m.panel([p(.17,0,.5),p(-.08,side*.68,.48),p(.05,0,.4)],0x4b879e)
    eye=p(.31,.14,.35)
    m.rod(eye,eye+Z*.004,.009,SEAL,6,caps=True)


def fish_box(m,x,y,z,w=.55,d=.43,h=.285,variant=0,full=False,detail=True):
    body,edge,recess=[(0x2e78bc,0x6eb1dc,0x215083),(0x208da5,0x64c7ce,0x1b617b),
                      (0x315ca2,0x6d96d5,0x244271)][variant%3]
    loops=[rect(x,y,z+e,w-f,d-f,.015) for e,f in
           ((0,.044),(.81*h,.022),(.81*h,0),(h,0),(h,.041),(.10*h,.067))]
    m.shell(loops,[body,body,body,edge,recess],recess,recess)
    for s in (-1,1):
        m.box((x+s*(.5*w-.008),y,z+h*.69),(.006,d*.38,h*.13),recess)
        m.box((x,y+s*(.5*d-.008),z+h*.69),(w*.42,.006,h*.13),recess)
        if detail:
            for u in (-.38,-.23,.23,.38):
                m.box((x+w*u,y+s*(.5*d-.012),z+h*.46),(.014,.014,h*.69),edge)
    if full:
        m.box((x,y,z+h-.065),(w-.058,d-.058,.028),0xc3e4ea)
        for i in range(3):
            catch(m,x,y+(i-1)*d*.229,z+h-.025,w*.82,d*.16,1-2*(i%2))


def float_buoy(m,x,y,z,r,c):
    m.lathe((x,y,z),Z,[(h*r,w*r) for h,w in
        ((-.98,.25),(-.62,.78),(-.3,.96),(.32,.96),(.75,.66),(.90,.18))],
        [c,c,CREAM,c,c],8,c,c)
    m.rod((x,y,z+.86*r),(x,y,z+1.18*r),.19*r,INK,6)


def gear():
    m=Model('Harbour_Gear')
    # Two vented wooden boxes, stacked out of register, each 21 cm tall.
    for i in (0,1):
        x,y,z=.026*i,-.026*i,.212*i
        m.box((x,y,z+.012),(.735,.44,.024),WOOD)
        for s in (-1,1):
            for t in (-1,1):
                m.box((x+s*.33,y+t*.18,z+.115),(.049,.042,.19),WOOD)
            for j in range(3):
                h=z+.056+.061*j
                paint=[0xd59a61,0xe8b97c,0xe0aa68][(i+j)%3]
                m.box((x,y+s*.209,h),(.74,.021,.053),paint)
                m.box((x+s*.359,y,h),(.021,.395,.053),paint)
            m.box((x,y+s*.21,z+.199),(.742,.028,.023),PINE)
            m.box((x+s*.355,y,z+.199),(.029,.394,.023),PINE)
            for u in (-.32,.32):
                m.box((x+u,y+s*.222,z+.11),(.026,.008,.19),DARK)
            m.box((x-.035,y+s*.224,z+.122),(.175,.006,.085),CREAM)
            m.digits('28' if i else '17',(x-.035,y+s*.229,z+.122),-X*s,Z,.035,INK)
    m.box((.026,-.026,.367),(.65,.334,.028),0xb3dfe9)
    for j in range(4):
        catch(m,.01+.035*(j%2),-.166+.091*j,.398,.524-j*.013,.084,1-2*(j%2))
    for j in range(13):
        m.box((.33-.532*(j%2),-.17+(j//2)*.047,.387),(.039,.034,.024+(j%3)*.008),BRIGHT)
    # The coil is one continuous rope, including the loose end.
    path=[]
    for i in range(64):
        a=i*tau/13
        r=.158-.032*(i%39//13)
        path.append((.594+r*cos(a),-.06+r*sin(a),.017+.034*(i//39)))
    m.path(path,.016,HEMP,5,caps=True)
    m.path([(-.34,.20,.19),(-.33,.246,.14),(-.24,.283,.026),(.05,.281,.025),
            (.19,.299,.025),(.48,.217,.02),(.70,.123,.018),(.75,-.06,.02)],.011,HEMP,5)
    for j in range(4):
        float_buoy(m,-.20+.186*j,.30,.084,.085,(ORANGE,0x24a898,YELLOW,ORANGE)[j])
    # Centre the whole cluster on its footprint.
    m.vertices=[(x-.19,y-.07,z) for x,y,z in m.vertices]
    return m
