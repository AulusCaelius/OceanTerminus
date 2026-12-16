// Verify the actual v4 bellows with the same hollowing and additional geometry
// as the browser. Work in the train frame, independent of service phase.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Raycaster, Triangle, Vector3 } from '../../realtime/node_modules/three/build/three.module.js'
import { load } from './load.mjs'
import { prepareCarriage } from './carriage.mjs'

const {world}=await load()
const {removed,trim}=await prepareCarriage(world)
const carriage=[]
world.traverse(m=>{
  if(!m.isMesh || !(m.name.startsWith('Train_') || m.parent===trim))return
  m.geometry.computeBoundingBox()
  const b=m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld)
  if(b.max.x< -6.8 || b.min.x> -5.25 || b.max.z< -1.4 || b.min.z>-.4 || b.max.y<1.02 || b.min.y>2.8)return
  carriage.push(m)
})

test('Seamless rendered floor across the original flanges and beneath the new arch',()=>{
  assert.equal(removed,64)
  assert.ok(trim.children.length>=2)
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,.75)
  let samples=0,lowest=Infinity,highest=-Infinity
  for(const z of [-1.01,-.9,-.79])for(let k=0;k<=174;k++){
    const x=-6.46+k*.005
    ray.ray.origin.set(x,1.64,z)
    const hit=ray.intersectObjects(carriage,false)[0]
    assert.ok(hit,'open floor at '+x+', '+z)
    lowest=Math.min(lowest,hit.point.y)
    highest=Math.max(highest,hit.point.y)
    samples++
  }
  console.log('Gangway support rays:',samples,'floor range (m)',lowest.toFixed(4),highest.toFixed(4))
  assert.ok(lowest>=1.104 && highest<1.114)
})

test('Open bellows, handrails, arch, lining and new signs leave safe shoulder and eye space',()=>{
  const tri=new Triangle(),p=new Vector3(),q=new Vector3()
  const margin=.30
  let pairs=0,minimum=Infinity,closest=''
  for(const mesh of carriage) {
    const pos=mesh.geometry.attributes.position,idx=mesh.geometry.index
    function point(v,n){v.fromBufferAttribute(pos,idx ? idx.getX(n) : n).applyMatrix4(mesh.matrixWorld)}
    for(let i=0;i<(idx?.count??pos.count);i+=3){
      const {a,b,c}=tri
      point(a,i);point(b,i+1);point(c,i+2)
      const y0=Math.min(a.y,b.y,c.y)-margin,y1=Math.max(a.y,b.y,c.y)+margin
      const x0=Math.max(0,Math.ceil((Math.min(a.x,b.x,c.x)-margin+6.46)*100))
      const x1=Math.min(87,Math.floor((Math.max(a.x,b.x,c.x)+margin+6.46)*100))
      const z0=Math.max(0,Math.ceil((Math.min(a.z,b.z,c.z)-margin+1.01)*100))
      const z1=Math.min(22,Math.floor((Math.max(a.z,b.z,c.z)+margin+1.01)*100))
      if(x1<x0 || z1<z0)continue
      for(const y of [1.42,1.88,2.23,2.44,2.48]){
        if(y<y0 || y>y1)continue
        for(let k=x0;k<=x1;k++)for(let j=z0;j<=z1;j++){
          p.set(-6.46+k*.01,y,-1.01+j*.01)
          const distance=tri.closestPointToPoint(p,q).distanceTo(p)
          pairs++
          if(distance<minimum){
            minimum=distance
            closest=mesh.name+' / '+p.toArray().map(n=>n.toFixed(3)).join(',')
          }
        }
      }
    }
  }
  console.log('Gangway body/face pairs:',pairs,'minimum m',minimum.toFixed(4),closest)
  assert.ok(pairs>1000 && minimum>.14,closest)
})
