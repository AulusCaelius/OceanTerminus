import {
  BufferGeometry, DoubleSide, Float32BufferAttribute, Matrix4, MeshStandardMaterial,
  type Scene,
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
  return boat
}

export function regatta(scene:Scene) {
  const fleet=[sloop(scene,0xce5137),sloop(scene,0x427eae)]
  fleet[1].scale.setScalar(.824)
  const leg=[[89,-59,22,35,2.63,.035],[147,-38,25,25,1.1,.034]]
  return (time:number)=>{
    for(let i=0;i<2;i++) {
      const [x,z,rx,rz,start,w]=leg[i]
      const angle=(time-5)*w+start
      const bx=x+rx*Math.cos(angle),bz=z+rz*Math.sin(angle)
      const a=.22*bx+.67*bz-2.6301*time+.3,b=-.47*bx+.37*bz-2.4223*time+2.9
      const az=Math.atan2(-rz*Math.cos(angle),-rx*Math.sin(angle))
      fleet[i].position.set(bx,.051*Math.sin(a)+.037*Math.sin(b),bz)
      fleet[i].rotation.set(.09+.027*Math.cos(a),az,.021*Math.cos(b),'YXZ')
    }
  }
}
