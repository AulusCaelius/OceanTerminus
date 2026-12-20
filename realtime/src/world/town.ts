import { MathUtils, Mesh, type Object3D, type Scene } from 'three'
import { trailMarkers } from './trail'
import { stalls } from './stalls'
import { cases } from './display'
import { houses } from './houses'
import { joinery, origin } from './kit'
import { curtains, market } from './shops'
import { isEnterableShop } from './enterableSpec'
import { buildFramedSign, type PosterId } from './posterLibrary'
import type { createExplorer } from '../explore'

type Visitor=ReturnType<typeof createExplorer>
const pi=Math.PI
const row=[20.2,25.8,31.4,37.2,43.2,49.2,55.4,61.6]
const part=(z:number)=>MathUtils.clamp((z-12.8)/55.2,0,1)
export function centre(z:number){
  const t=part(z)
  return 1.3-3.2*Math.sin(pi*t)-5.5*t**1.35
}
const slope=(z:number)=>.6+13*part(z)**1.25
const tangent=(z:number)=>Math.atan2(centre(z-1)-centre(z+1),2)

// Match actual foundation top corners instead of filling vacant lots from the generator plan.
function plinth(model:Object3D) {
  const mesh=model.getObjectByName('Enoshima_Town_Foundations')
  if(!(mesh instanceof Mesh))throw Error('缺少町屋地基。')
  const p=mesh.geometry.getAttribute('position')
  return (x:number,z:number,w:number,d:number,yaw:number)=>{
    const [cx,,cz]=origin(x,0,z,yaw)(w*.5+.16,0,d*.5+.16)
    let top=-Infinity
    for(let i=0;i<p.count;i++)if(Math.abs(cx-p.getX(i))<.006&&Math.abs(cz-p.getZ(i))<.006) top=Math.max(top,p.getY(i))
    return top-.1
  }
}

export function dressTown(scene:Scene,model:Object3D,explorer:Visitor) {
  const print=market(),cloth=curtains(),trim=joinery(), base=plinth(model)
  const half=pi/2, timber=0x684431,dark=0x442f27,metal=0x394654,tile=0x35475a,beige=0xf0e5cd
  const goods=stalls(trim,explorer)
  const enamelSigns:ReturnType<typeof buildFramedSign>[]=[]
  const enamelIds:PosterId[]=['enamel-ramune','enamel-local-miso','enamel-tackle','enamel-railway-pass']
  const copper=0x8f5b3a,tin=0x6b7478,rust=0x7c4a36,bamboo=0xb89c62,leafCol=0x456e3f,potCol=0x9e5940
  let homes=0
  for(let i=0;i<16;i++){
    const j=i>>1, side=i%2?1:-1
    const z=row[j],a=tangent(z),yaw=a+side*half
    const w=4.6+.5*((j+i%2)%2),d=4.8+.6*Number(j%3===0)
    const tall=(j+i%2)%3!==0
    const off=3.21+d/2+(i===1?.45:0)
    const x=centre(z)+side*off*Math.cos(a),sz=z-side*off*Math.sin(a)
    const y=base(x,sz,w,d,yaw)
    if(!Number.isFinite(y) || Math.abs(y-slope(z)-.12)>.002)throw Error('商店定位异常 '+i)
    const p=origin(x,y,sz,yaw), face=yaw+pi,D=d*.5
    const enterable=isEnterableShop(i)
    const box=(u:number,v:number,depth:number,W:number,H:number,L:number,col:number)=>trim.box(p(u,v,D+depth),W,H,L,yaw,col)
    goods.installShop(i,p,D,w,yaw)
    // Shop door windows, real transoms and timber grids stand proud of the painted displays.
    if(!enterable)print.display[cases[i]](...p(0,1.151,D+.066),.799*w,1.91,face)
    for(let k=-4;k<=4;k++){
      const lu=k*.10*w
      if(enterable && Math.abs(lu)<.85)continue
      box(lu,1.14,.096,.042,1.95,.058,dark)
      box(lu,.46,.101,.069,.62,.06,timber)
    }
    if(!enterable){
      for(const h of [.225,.81,1.61,2.084]) box(0,h,.096,.82*w,.054,.07,timber)
    }else{
      // Keep top transom beam & flanking rails, clear central doorway |u| < 0.85m
      box(0,2.084,.096,.82*w,.054,.07,timber)
      for(const s of [-1,1]){
        const sw=.41*w-.85
        if(sw>.08){
          const cx=s*(.85+sw*.5)
          for(const h of [.225,.81,1.61])box(cx,h,.096,sw,.054,.07,timber)
        }
      }
    }
    for(let k=-8;k<=8;k++)box(k*.05*w,1.879,.103,.016,.46,.035,dark)
    for(let k=0;k<4;k++){
      const pu=(k-1.5)*.20*w
      if(enterable && Math.abs(pu)<.85)continue
      box(pu,.52,.081,.19*w,.48,.026,i%2?0x81523d:0x936849)
    }
    if(!enterable)for(const u of [-.025,.025]) box(u*w,1.08,.145,.024,.29,.036,0xc8a45b)
    for(let k=-2;k<=2;k++)cloth.hang(i,k,p(k*.145*w,1.88,D+.287),.128*w,face)
    print.signs[i](...p(.43*w,tall?2.38:1.88,D+.269),.297,1.164,face)
    // A-frame panel is tucked to the far left for enterable shops.
    print.menus[i](...p((enterable?-.42:-.36)*w,.54,D+.58),.427,.681,face+.18)
    // Showa lived-in exterior trim: rainwater downspout, electric meter, rolled sudare blind, plants/milk box
    const pipeU=side*(.49*w)
    trim.rod(p(pipeU,.05,D+.09),p(pipeU,tall?4.4:2.55,D+.09),.032,i%2?copper:metal)
    for(const sv of [.6,1.8,tall?3.2:2.3])box(pipeU,sv,.09,.09,.04,.09,metal)
    box(-pipeU*.92,1.62,.085,.22,.28,.11,0xc9ccc4) // round vintage electric meter box
    trim.rod(p(-pipeU*.92,1.65,D+.145),p(-pipeU*.92,1.65,D+.165),.075,0x344248)
    if(i%3===1 && !enterable)box(0,2.24,.18,.68*w,.12,.11,bamboo) // rolled sudare blind
    if(tall && i%2===0){
      // 2nd-floor laundry pole & hung towels
      trim.rod(p(-.38*w,3.55,D+.28),p(.38*w,3.55,D+.28),.018,0xc4c8c4)
      for(let t=-1;t<=1;t+=2)box(t*.18*w,3.26,.28,.34,.54,.025,t<0?0xe8ecf0:0xcadce6)
    }
    if(!enterable && i%4===2){
      // Wooden milk box & stacked beverage crates tucked beside plinth
      box(-.43*w,.22,.22,.34,.42,.26,0x9e3b2e)
      box(-.43*w,.58,.14,.22,.26,.16,0xd8d2c4)
    }
    if(!enterable && i%3===0){
      // Potted coastal plant stand near edge
      trim.rod(p(.43*w,.02,D+.26),p(.43*w,.28,D+.26),.13,potCol)
      trim.rod(p(.43*w,.28,D+.26),p(.43*w,.52,D+.26),.18,leafCol)
    }
    if(i%4===1){
      // Vintage parked bicycle tucked off the walking lane
      const bu=-side*.44*w,bd=.42
      for(const wx of [-.28,.28])trim.rod(p(bu+wx,.24,D+bd),p(bu+wx,.24,D+bd+.04),.22,0x22262a)
      trim.rod(p(bu-.28,.24,D+bd),p(bu+.22,.56,D+bd),.018,0x35697a)
      trim.rod(p(bu+.28,.24,D+bd),p(bu+.22,.72,D+bd),.018,0xc2c8cc)
    }
    for(const edge of [-1,1]){
      box(edge*(.5*w-.055),1.34,.024,.097,2.63,.119,timber)
      box(edge*(.41*w+.047),1.23,.045,.104,2.31,.127,dark)
      box(edge*(.48*w-.07),1.22,.126,.043,2.37,.048,metal)
    }
    // Small ridge tiles, projecting signs and a short tie to the timber facade.
    box(0,2.38,.059,w,.14,.122,timber)
    if(tall) {
      box(0,2.62,.895,w+.55,.103,.088,tile)
      for(const k of [-.30,-.15,0,.15,.30])box(k*w,3.8,.01-.04*d-.1,.046,1.14,.16,timber)
      for(const h of [3.27,4.12,4.37])box(0,h,.01-.04*d-.1,.64*w,.041,.152,timber)
    }
    if(i%3!==0||i===0){
      const u=side*(.5*w+.006)
      const wall=origin(...p(u,0,0),yaw-side*half)
      const signYaw=yaw+side*half
      print.adverts[i%4](...wall(.39,1.52,.028),.936,1.414,signYaw)
      trim.box(wall(.39,1.52,.008),1.008,1.48,.032,yaw-side*half,timber)
      trim.box(wall(.39,2.28,.065),1.17,.063,.212,yaw-side*half,tile)
      // Retro Showa enamel billboard mounted on weathered side wall
      const en=buildFramedSign({id:enamelIds[i%enamelIds.length],style:'enamel',width:.58})
      en.group.position.set(...wall(-0.92,1.62,.04))
      en.group.rotation.y=signYaw
      scene.add(en.group)
      enamelSigns.push(en)
      for(let r=0;r<6;r++)trim.box(wall(1.12+.12*r,1.36,.021),.045,2.47,.055,yaw-side*half,timber)
    }
    // Brackets extend in front of the facade, high enough to clear the lane.
    if(i%3!==2){
      const s=side*.31*w
      box(s,2.39,.79,.048,.056,1.39,metal)
      for(const l of [.72,1.28])box(s,2.22,l,.028,.34,.034,metal)
      box(s,1.74,1.0,.103,.86,.652,dark)
      for(const f of [-1,1])print.menus[i](...p(s+f*.057,1.74,D+1.0),.605,.82,yaw+f*half)
      const [cx,,cz]=p(s,0,D+1.0)
      explorer.addBox(cx-.12,cx+.12,cz-.29,cz+.29)
    }
  }
  for(const [z,side,i] of [[23,1,0],[34.2,-1,1],[46.2,1,0]]){
    const a=tangent(z),yaw=a+side*.38*pi
    const p=origin(centre(z)+side*2.97*Math.cos(a),slope(z),z-side*2.97*Math.sin(a),yaw)
    print.machines[i](...p(0,1.31,.422),.88,.89,yaw+pi)
    trim.box(p(-.29,.68,.412),.29,.21,.046,yaw,dark)
    trim.box(p(-.29,.74,.44),.20,.046,.016,yaw,0x7fbdd1)
    trim.box(p(-.31,.63,.44),.16,.023,.015,yaw,0xd1cec2)
    print.adverts[i+1](...p(.21,.657,.402),.295,.389,yaw+pi)
    for(const f of [-1,1])print.adverts[(i+1)%4](...p(f*.526,1.04,0),.605,.98,yaw+f*half)
  }
  for(const [x,z,h,angle,y] of [[centre(14.2),14.2,5.4,tangent(14.2),slope(14.2)],[-4.2,68.4,5.5,.05,13.6]]){
    const p=origin(x,y,z,angle)
    print.plate(...p(0,.89*h,.201),.466,.747,angle+pi)
    let start=p(-2.01,h*.724,0)
    for(let i=1;i<=20;i++){
      const t=i/20
      const end=p(4.02*(t-.5),h*.724-Math.sin(pi*t)*.40,0)
      trim.rod(start,end,.028,0xc0914e)
      if(i%3===1) {
        trim.rod(end,[end[0]+.03,end[1]-.219,end[2]],.038,beige)
        trim.rod([end[0]+.03,end[1]-.219,end[2]],[end[0]-.035,end[1]-.365,end[2]-.02],.032,beige)
      }
      start=end
    }
  }

  for(let i=0;i<44;i++){
    const za=12.8+55.4*i/44,zb=za+55.4/44,zm=(za+zb)*.5
    const xm=(centre(za)+centre(zb))*.5
    const a=Math.atan2(centre(za)-centre(zb),zb-za),p=origin(xm,slope(zm),zm,a)
    for(const f of [-1,1]){
      // Each grate rests on its own tread, without bridging a change in elevation.
      print.grate(...p(2.37*f,.044,.013),.185,.88,a,-half)
      if(i%6===4){
        const x=2.67*f
        trim.box(p(x,3,.0),.405,.085,.405,a,dark)
        trim.box(p(x,3.493,.0),.529,.078,.529,a,metal)
        trim.box(p(x,3.57,.0),.36,.091,.36,a,metal)
        trim.box(p(x,3.64,.0),.16,.085,.16,a,0x8c6c3a)
        for(const u of [-1,1])for(const v of [-1,1])trim.box(p(x+.167*u,3.249,.166*v),.03,.49,.03,a,dark)
      }
    }
  }
  for(const [x,z,w,d,floors,angle] of houses) {
    const a=angle*pi/180,ground=base(x,z,w,d,a)
    if(!Number.isFinite(ground))continue
    const p=origin(x,ground,z,a),D=d*.5
    homes++
    const cedar=[timber,dark,0x704c34,0x835d42][homes%4]
    const box=(u:number,v:number,depth:number,W:number,H:number,L:number,col:number)=>trim.box(p(u,v,D+depth),W,H,L,a,col)
    for(const f of [-1,1]){
      const x=f*w*.21
      for(const r of [-1,0,1])box(x+r*.154*w,1.39,.065,.043,1.11,.062,cedar)
      for(const h of [.855,1.67,1.91])box(x,h,.062,w*.323,.044,.064,cedar)
      box(f*(w*.5-.067),1.31,.04,.128,2.5,.104,cedar)
      if(floors===2)box(f*w*.485,2.55,.056,.073,5.05,.065,metal)
      // Side-wall shutters, with deep reveals to break up the original featureless return wall.
      const wall=origin(...p(f*w*.5,0,0),a-f*half)
      const u=f*D*.4
      trim.box(wall(u,1.72,.021),1.54,.86,.063,a-f*half,0x4e707a)
      for(const r of [-1,0,1])trim.box(wall(u+r*.741,1.72,.051),.05,.882,.054,a-f*half,cedar)
      for(const r of [-1,1])trim.box(wall(u,1.72+r*.43,.063),1.64,.065,.089,a-f*half,cedar)
      trim.box(wall(u,2.25,.169),1.84,.081,.38,a-f*half,tile)
    }
    if(floors===2){
      for(const k of [-2,-1,0,1,2])box(k*w*.156,3.67,-d*.04-.045,.046,1.117,.059,cedar)
    }
    const acX=.48*w+.18
    print.fan(...p(acX+.201,.62,.20*d),.403,.403,a+half)
    trim.rod(p(acX,.67,.15*d-.228),p(acX,1.39,.15*d-.228),.031,beige)
    trim.rod(p(acX,1.39,.15*d-.228),p(w*.5,1.39,.15*d-.228),.031,beige)
    if(floors===2) print.fan(...p(.36*w-.36,2.88,.46*d+.467),.371,.371,a+pi)
    box(0,1.1,.021,.69,2,.094,cedar)
    box(0,1.57,.085,.556,.63,.046,0x3e5357)
    for(const i of [-2,-1,0,1,2])box(.12*i,1.57,.115,.024,.65,.04,timber)
    box(.249,1.04,.126,.03,.226,.064,0xd5b76c)
    box(0,2.19,.204,1.15,.09,.475,tile)
    if(homes%4===2) {
      box(.477,1.31,.093,.206,.255,.168,0xb33530)
      box(.477,1.353,.18,.159,.029,.017,0x312d29)
    }
    // Showa lived-in house trim: rainwater downspout, electric meter, rust-patinated tin awning, plants
    trim.rod(p(-w*.49,.05,D+.08),p(-w*.49,floors===2?4.8:2.45,D+.08),.028,homes%2?copper:metal)
    box(w*.38,1.52,.07,.20,.26,.10,0xc6cac2)
    if(homes%3===0)box(-w*.18,2.14,.26,1.35,.06,.48,homes%2?rust:tin) // tin side awning
    if(homes%3===1){
      trim.rod(p(-.42*w,.02,D+.22),p(-.42*w,.24,D+.22),.12,potCol)
      trim.rod(p(-.42*w,.24,D+.22),p(-.42*w,.46,D+.22),.17,leafCol)
    }
    if(x===14.5)print.paint(...p(-2.71,1.64,D+.077),.626,.43,a+pi)
  }
  trailMarkers(print.draw,trim,explorer)
  const lanterns=goods.build(scene)
  const cedar=trim.build(scene,'Machiya • sashes, eaves, shop boards and lanterns')
  const atlas=print.install(scene,'Nakamise • shopfronts')
  const panels=cloth.install(scene)
  return {homes,faces:cedar.geometry.index!.count/3,
    update(seconds:number,day:number) {
      atlas.material.emissiveIntensity=.113+.56*(1-day)
      lanterns(day);panels.update(seconds,day)
    },
    dispose(){atlas.map.dispose();panels.dispose();for(const s of enamelSigns)s.dispose()}
  }
}
