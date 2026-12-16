import { BoxGeometry, CylinderGeometry, Group, MathUtils, Mesh, MeshStandardMaterial, SphereGeometry } from 'three'

export const cycleLength=77
export const duration=25
const length=148, run=23, turn=6
// Arrival at t=0. Velocity and acceleration both zero at the stops.
function emerge(p:number) { return p*p*p*(10+p*(-15+6*p)) }
export function service(time:number) {
  const t=MathUtils.euclideanModulo(time,cycleLength)
  const inbound=t>=duration+run+turn
  const out=t>=duration && t<duration+run
  const p=out ? (t-duration)/run : inbound ? 1-(t-duration-run-turn)/run : t<duration?0:1
  const x=-length*emerge(p)
  const speed=-length/run*30*p*p*(1-p)*(1-p)*(inbound?-1:1)
  const door=Math.min(MathUtils.smoothstep(t,1,2.7),1-MathUtils.smoothstep(t,21.2,23.1))
  const next=Math.ceil((t<duration?duration:cycleLength)-t)
  const state=t<1?'停靠':t<2.7?'开门':t<21.2?'可上车':t<23.1?'关门':t<25?'即将发车':out?'离站':inbound?'进站':'折返'
  return { t,x,speed,door,state,next,inbound,out }
}
export type Service=ReturnType<typeof service>

export function createRail() {
  const root=new Group(),left=new Group(),right=new Group(),steps=Array.from({length:4},()=> new Group())
  root.name='Coastal line • 305 / 355'
  left.name='Sliding leaves west'
  right.name='Sliding leaves east'
  root.add(left,right,...steps)
  const signal=new Group()
  const steel=new MeshStandardMaterial({color:0x394456,roughness:.48,metalness:.6})
  const black=new MeshStandardMaterial({color:0x1e232b,roughness:.7})
  const red=new MeshStandardMaterial({color:0x571318,emissive:0xff311b})
  const green=new MeshStandardMaterial({color:0x135844,emissive:0x00ff8e})
  const pole=new Mesh(new CylinderGeometry(.046,.074,3.27,12),steel)
  pole.position.y=1.635
  const casing=new Mesh(new BoxGeometry(.21,.7,.33),black)
  casing.position.y=3.06
  signal.add(pole,casing)
  for(const [i,mat] of [green,red].entries()) {
    const lens=new Mesh(new SphereGeometry(.095,14,10),mat)
    lens.scale.x=.55
    lens.position.set(.11,3.198-.285*i,0)
    const hood=new Mesh(new CylinderGeometry(.115,.115,.20,16,1,true,0,Math.PI),steel)
    hood.rotation.set(0,0,-Math.PI/2)
    hood.position.set(.19,lens.position.y,0)
    signal.add(lens,hood)
  }
  const base=new Mesh(new BoxGeometry(.38,.85,.38),new MeshStandardMaterial({color:0xaaa9a2}))
  base.position.y=.19
  signal.add(base)
  signal.traverse(o=>{o.castShadow=true;o.receiveShadow=true})
  signal.position.set(-16.88,0,.34)
  const wheels=new Map<string,Group>()
  function parent(name:string) {
    if(name.startsWith('Train_Step_')) return steps[Number(name.slice(-1))]
    if(name.startsWith('Train_Door_')) return name.endsWith('_L')?left:right
    const axle=name.match(/^Train_Wheel_(?:Flange|Tread)_B([1-4])_A([12])_/)
    if(axle) {
      const id=axle[1]+axle[2]
      if(!wheels.has(id)) {
        const wheel=new Group()
        wheel.name='Axle '+id
        wheels.set(id,wheel)
        root.add(wheel)
      }
      return wheels.get(id)!
    }
    return root
  }
  function update(s:Service) {
    root.position.x=s.x
    steps.forEach((step,i)=>{step.position.z=.29*i/3*MathUtils.smoothstep(s.door,0,.62)})
    left.position.z=right.position.z=.082*MathUtils.smoothstep(s.door,0,.25)
    right.position.x=.5*MathUtils.smoothstep(s.door,.18,1)
    left.position.x=-right.position.x
    const go=s.t>23.4 && s.t<32
    red.emissiveIntensity=go?.025:2.1
    green.emissiveIntensity=go?2.2:.025
    for (const wheel of wheels.values()) wheel.rotation.z=-s.x/.32
  }
  return {root,signal,parent,update,wheels}
}
