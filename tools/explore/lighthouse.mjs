// Ground-level Sea Candle framing diagnostic. This considers the solid imported
// island only. Fine grass and wind-driven detail are checked in the browser.
import { Triangle, Vector3, Ray } from '../../realtime/node_modules/three/build/three.module.js'
import { load } from './load.mjs'

const {world,ground}=await load()
const triangles=[]
const eye=new Vector3(),target=new Vector3(),hit=new Vector3(),ray=new Ray()
const targets=[[-78,15.5,86],[-78,20,86],[-78,23,86],[-78,25.98,86],[-80,23.3,86],[-76,23.3,86]]

world.traverse(mesh=>{
  if(!mesh.isMesh || !mesh.name.startsWith('Enoshima_') || mesh.name.includes('SeaCandle'))return
  const p=mesh.geometry.attributes.position,idx=mesh.geometry.index
  const tri=new Triangle()
  for(let i=0;i<idx.count;i+=3){
    const {a,b,c}=tri
    a.fromBufferAttribute(p,idx.getX(i)).applyMatrix4(mesh.matrixWorld)
    b.fromBufferAttribute(p,idx.getX(i+1)).applyMatrix4(mesh.matrixWorld)
    c.fromBufferAttribute(p,idx.getX(i+2)).applyMatrix4(mesh.matrixWorld)
    if(Math.max(a.x,b.x,c.x)<-94 || Math.min(a.x,b.x,c.x)>-62)continue
    if(Math.max(a.z,b.z,c.z)<70 || Math.min(a.z,b.z,c.z)>102)continue
    triangles.push(tri.clone())
  }
})

function clear([x,y,z]){
  target.set(x,y,z)
  const dist=target.distanceTo(eye)
  ray.set(eye,target.sub(eye).normalize())
  for(const t of triangles){
    if(ray.intersectTriangle(t.a,t.b,t.c,false,hit) && hit.distanceTo(eye)<dist)return false
  }
  return true
}

const candidates=[]
for(let j=0;j<65;j++)for(let i=0;i<65;i++){
  const z=70+j*.5, x=-94+i*.5, y=ground.stand(x,z)+1.56
  if(!Number.isFinite(y))continue
  const distance=Math.hypot(x+78,z-86)
  if(distance<5.5 || distance>17)continue
  eye.set(x,y,z)
  if(x===-78 && z===75)console.log('Original hillside view',eye.toArray(),targets.map(clear))
  if(targets.every(clear))candidates.push({eye:eye.toArray(),fromOriginal:Math.hypot(x+78,z-75),distance})
}
console.log('Six clear sightlines:',candidates.length)
console.log('Nearest to original',candidates.sort((a,b)=>a.fromOriginal-b.fromOriginal).slice(0,5))
console.log('Wide shots',candidates.sort((a,b)=>b.distance-a.distance).slice(0,5))
