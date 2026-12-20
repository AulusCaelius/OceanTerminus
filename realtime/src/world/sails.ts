import {
  AdditiveBlending, BoxGeometry, BufferGeometry, CylinderGeometry, DoubleSide, Float32BufferAttribute,
  Group, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, ShaderMaterial,
  SphereGeometry, type Scene,
} from 'three'
import type { Point } from '../cameras'
import { joinery } from './kit'

const neutral=new Matrix4()
function sloop(scene:Scene,accent:number) {
  const deck=joinery()
  const sail=0xfffae9,slate=0x28536a,bright=0xfdf8ed
  const curves=new Map<number,number[]>()
  function triangle(a:Point,b:Point,c:Point,color:number) {
    if(!curves.has(color))curves.set(color,[])
    curves.get(color)!.push(...a,...b,...c)
  }
  function quad(a:Point,b:Point,c:Point,d:Point,color:number){
    triangle(a,b,c,color);triangle(a,c,d,color)
  }
  const ribs=[[-2.77,.55],[-1.3,.89],[.2,.91],[1.39,.68],[2.29,.327],[2.88,.026]]
  function edge(i:number,s:number,v:number):Point{
    const [x,z]=ribs[i]
    return [x*(.82+.18*v),-.26+v*(.78+.11*(x/2.9)**2),s*z*(.51+.49*v)]
  }
  for(let i=1;i<ribs.length;i++) {
    for(const sign of [1,-1])for(const [a,b,col] of [[0,.42,slate],[.42,.73,bright],[.73,.86,accent],[.86,1,bright]]){
      quad(edge(i-1,sign,a),edge(i,sign,a),edge(i,sign,b),edge(i-1,sign,b),col)
    }
    quad(edge(i-1,1,1),edge(i,1,1),edge(i,-1,1),edge(i-1,-1,1),0xbc8359)
  }
  quad(edge(0,-1,0),edge(0,-1,1),edge(0,1,1),edge(0,1,0),slate)
  quad(edge(5,-1,0),edge(5,-1,1),edge(5,1,1),edge(5,1,0),bright)
  // Mainsail and jib have a changing camber along the mast. Horizontal strips
  // are sewn in different shades and one reefing band carries the hull colour.
  for(const jib of [true,false]){
    function panel(u:number,v:number):Point {
      const h=1-v
      const breadth=jib?2.31:2.79
      return [.13+(jib?1:-1)*(.08+h*breadth*u),1.54+v*(jib?4.65:5.45)+(jib?-.73:.1)*u*h,
        h*(.41*Math.sin(u*Math.PI)+u*(jib?.22:.52))]
    }
    for(let v=0;v<10;v++)for(let u=0;u<6;u++){
      const a=panel(u/6,v/10),b=panel((u+1)/6,v/10),c=panel((u+1)/6,(v+1)/10),d=panel(u/6,(v+1)/10)
      const tone=v===(jib?1:6)?accent:v%2===0?sail:0xe2ebef
      if(v===9)triangle(a,b,c,tone);else quad(a,b,c,d,tone)
    }
  }
  deck.box([-.48,.674,0],1.73,.26,1.133,0,bright)
  deck.box([-.54,.87,0],1.21,.18,1.01,0,slate)
  deck.box([-.54,.996,0],1.43,.08,1.13,0,bright)
  deck.rod([.13,.61,0],[.13,7.15,0],.04,slate)
  deck.rod([.12,1.48,0],[-2.78,1.585,.52],.04,slate)
  deck.rod([.13,7.11,0],[2.75,.63,0],.014,0xacbcc1)
  deck.rod([.13,7.11,0],[-2.69,.58,0],.014,0xacbcc1)
  triangle([.11,7.15,0],[.11,6.91,0],[-.78,7.05,.1],accent)
  for(const [col,pts] of curves) {
    const section=new BufferGeometry()
    section.setAttribute('position',new Float32BufferAttribute(pts,3))
    section.setIndex(Array.from({length:pts.length/3},(_,i)=>i))
    section.computeVertexNormals()
    deck.stamp(section,neutral,col)
    section.dispose()
  }
  const paint=new MeshStandardMaterial({vertexColors:true,roughness:.71,side:DoubleSide})
  paint.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',
    'totalEmissiveRadiance+=diffuseColor.rgb*.199;')}
  const boat=deck.build(scene,'Sea breeze • racing sloop',paint)
  boat.castShadow=boat.receiveShadow=false

  // Subtle warm masthead & cabin lantern lights visible at dusk/night
  const lampGeo=new SphereGeometry(.13,8,6)
  const mastMat=new MeshBasicMaterial({color:0xffe4a8,transparent:true,opacity:0})
  const mastLight=new Mesh(lampGeo,mastMat)
  mastLight.position.set(.13,7.22,0)
  const cabinLight=new Mesh(lampGeo,mastMat)
  cabinLight.position.set(-.54,.96,0)
  cabinLight.scale.set(1.8,.65,1.8)
  boat.add(mastLight,cabinLight)

  return {boat,mastMat}
}

function sightseeingLiner(scene:Scene) {
  // White coastal sightseeing liner 白鷗丸 (cruising the south/east outer sea channel).
  const group=new Group()
  group.name='白鷗丸 • coastal sightseeing liner'
  const white=new MeshStandardMaterial({color:0xf6f6f2,roughness:.42,metalness:.06})
  const navy=new MeshStandardMaterial({color:0x1b3c5e,roughness:.48,metalness:.14})
  const red=new MeshStandardMaterial({color:0xb8382c,roughness:.60,metalness:.06})
  const deckWood=new MeshStandardMaterial({color:0x9b7a54,roughness:.78})
  const glass=new MeshStandardMaterial({color:0x1f3648,roughness:.18,metalness:.55,emissive:0xffcb78,emissiveIntensity:0})
  const portLight=new MeshBasicMaterial({color:0xff3322,transparent:true,opacity:0})
  const stbdLight=new MeshBasicMaterial({color:0x19e88a,transparent:true,opacity:0})
  const mastLight=new MeshBasicMaterial({color:0xfff4d0,transparent:true,opacity:0})

  const box=(w:number,h:number,d:number,x:number,y:number,z:number,m:MeshStandardMaterial)=>{
    const mesh=new Mesh(new BoxGeometry(w,h,d),m)
    mesh.position.set(x,y,z)
    group.add(mesh)
    return mesh
  }
  // Hull (+X = bow)
  box(26,1.65,6.4,0,0.42,0,navy)
  box(26.4,0.85,6.5,0,-0.25,0,red)
  const bow=new Mesh(new CylinderGeometry(0.15,3.2,6.4,4),navy)
  bow.rotation.z=-Math.PI/2
  bow.scale.set(1.0,1.0,0.42)
  bow.position.set(16.0,0.38,0)
  group.add(bow)
  const bowRed=new Mesh(new CylinderGeometry(0.12,3.25,6.4,4),red)
  bowRed.rotation.z=-Math.PI/2
  bowRed.scale.set(1.0,1.0,0.42)
  bowRed.position.set(16.0,-0.32,0)
  group.add(bowRed)

  // Promenade decks & superstructure
  box(25.2,0.16,6.1,0,1.30,0,deckWood)
  box(19.5,2.2,5.3,-0.6,2.45,0,white)
  box(19.9,0.14,5.7,-0.6,3.62,0,deckWood)
  box(14.0,1.9,4.5,-1.2,4.62,0,white)
  box(4.2,1.65,4.1,4.8,6.25,0,white) // Wheelhouse
  box(1.5,2.6,1.4,-2.8,6.65,0,navy)  // Funnel base
  box(1.56,0.55,1.46,-2.8,7.35,0,red) // Funnel stripe

  // Illuminated cabin windows (both sides) + bridge glass
  for(const s of [-1,1]){
    box(17.8,0.68,0.08,-0.6,2.55,s*2.67,glass)
    box(12.2,0.58,0.08,-1.2,4.70,s*2.27,glass)
  }
  box(0.12,0.68,3.6,6.92,6.42,0,glass)

  // Signal mast + red/green/white navigation lights
  const mast=new Mesh(new CylinderGeometry(0.08,0.12,4.8,8),white)
  mast.position.set(4.5,9.3,0)
  group.add(mast)
  const lampGeo=new SphereGeometry(0.24,8,6)
  const lp=new Mesh(lampGeo,portLight); lp.position.set(5.2,6.9,-2.25)
  const ls=new Mesh(lampGeo,stbdLight); ls.position.set(5.2,6.9,2.25)
  const lm=new Mesh(lampGeo,mastLight); lm.position.set(4.5,11.75,0)
  group.add(lp,ls,lm)

  // Tapered V-shaped fading foam wake (attenuates cleanly at night)
  const wakeUniforms={uTime:{value:0},uDay:{value:1}}
  const wakeGeo=new PlaneGeometry(36,16,1,1)
  wakeGeo.rotateX(-Math.PI/2)
  wakeGeo.translate(-31,0.06,0)
  const wakeMat=new ShaderMaterial({
    uniforms:wakeUniforms,
    transparent:true,
    depthWrite:false,
    blending:AdditiveBlending,
    vertexShader:`
      varying vec2 vUv;
      void main(){
        vUv=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
      }
    `,
    fragmentShader:`
      uniform float uTime, uDay;
      varying vec2 vUv;
      void main(){
        float along = 1.0 - vUv.x; // 0 at stern, 1 far behind
        float y = abs(vUv.y - 0.5) * 2.0; // 0 center, 1 edge
        float spread = mix(0.20, 0.92, along);
        float edge = exp(-pow((y - spread) * 7.5, 2.0));
        float center = exp(-pow(y * 3.8, 2.0)) * 0.45;
        float ripple = 0.72 + 0.28 * sin(along * 26.0 - uTime * 3.2);
        float fade = smoothstep(0.0, 0.08, along) * pow(1.0 - along, 1.75);
        float alpha = (edge * 0.7 + center) * ripple * fade * (0.14 + 0.86 * uDay) * 0.42;
        gl_FragColor = vec4(vec3(0.88, 0.95, 1.0), alpha);
      }
    `,
  })
  group.add(new Mesh(wakeGeo,wakeMat))
  scene.add(group)
  return {group,glass,portLight,stbdLight,mastLight,wakeUniforms}
}

export function regatta(scene:Scene) {
  const palette=[
    {color:0xce5137,scale:1.0},   // vermilion (SE)
    {color:0x427eae,scale:.824},  // cobalt (SE)
    {color:0x228b8a,scale:.95},   // teal (SW bay)
    {color:0xd99b2b,scale:.88},   // saffron (W bay outside loop)
    {color:0xe06d5a,scale:1.04},  // coral (North channel)
    {color:0x25406b,scale:.92},   // navy (East strait)
    {color:0x2f9b76,scale:.90},   // emerald (SW outer sea)
    {color:0xb84a5e,scale:.96},   // crimson (SE outer sea)
    {color:0x3e88b5,scale:.86},   // sky (NE outer channel)
    {color:0xd67c3a,scale:.94},   // amber (NW outer bay)
  ]
  const fleet=palette.map(({color,scale})=>{
    const item=sloop(scene,color)
    item.boat.scale.setScalar(scale)
    return item
  })
  // All 4 quadrants, strictly outside loop viaduct x∈[-270,160], z∈[-1.34,198.66] & islands
  const leg:[number,number,number,number,number,number][]=[
    [89,-59,22,35,2.63,.035],
    [147,-38,25,25,1.1,.034],
    [-118,-58,34,24,0.6,-.029],
    [-335,-18,32,26,2.2,.027],
    [-75,252,48,22,3.8,-.024],
    [222,114,28,44,1.5,.028],
    [-210,-82,30,22,1.9,.025],
    [228,-68,28,30,4.4,-.028],
    [105,258,36,22,0.9,.024],
    [-295,215,28,22,2.7,-.026],
  ]
  const liner=sightseeingLiner(scene)
  return (time:number,daylight=1)=>{
    const night=Math.max(0,Math.min(1,1-daylight*1.4))
    for(let i=0;i<fleet.length;i++) {
      const [x,z,rx,rz,start,w]=leg[i]
      const angle=(time-5)*w+start
      const bx=x+rx*Math.cos(angle),bz=z+rz*Math.sin(angle)
      const a=.22*bx+.67*bz-2.6301*time+.3,b=-.47*bx+.37*bz-2.4223*time+2.9
      const az=Math.atan2(-rz*w*Math.cos(angle),-rx*w*Math.sin(angle))
      const item=fleet[i]
      item.boat.position.set(bx,.051*Math.sin(a)+.037*Math.sin(b),bz)
      item.boat.rotation.set(.09+.027*Math.cos(a),az,.021*Math.cos(b),'YXZ')
      item.mastMat.opacity=night*.92
    }
    // Cruise 白鷗丸 smoothly along the south outer sea lane (z ∈ [-108, -66], clear of reefs & viaduct).
    const lt=time*0.042+0.45
    const lx=30+165*Math.cos(lt)
    const lz=-87+21*Math.sin(lt)
    const lvx=-165*Math.sin(lt), lvz=21*Math.cos(lt)
    liner.group.position.set(lx,0.08*Math.sin(time*0.95),lz)
    liner.group.rotation.set(0.014*Math.sin(time*0.72),-Math.atan2(lvz,lvx),0.018*Math.cos(time*0.64),'YXZ')
    liner.glass.emissiveIntensity=0.06+1.25*night
    liner.portLight.opacity=night*0.95
    liner.stbdLight.opacity=night*0.95
    liner.mastLight.opacity=night*0.95
    liner.wakeUniforms.uTime.value=time
    liner.wakeUniforms.uDay.value=daylight
  }
}
