// Check the actual, exported train in the same Y-up local frame as the motor.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {alignTrack,railHeight} from '../../realtime/src/world/track.ts'
import {Box3,Ray,Triangle,Vector3} from '../../realtime/node_modules/three/build/three.module.js'
import {aisleZ,doors,eyeHeight,seatTarget,trainFloor} from '../../realtime/src/explore/walk.ts'
import {loadAsset} from './load.mjs'

const train=await loadAsset('shiokaze.glb')
train.updateMatrixWorld(true)
const solid=new Map(),open=new Map(),closed=new Map()
const bin=x=>Math.floor(x*4)
function add(mesh,grid,dx=0,dz=0){
  const {index,attributes:{position:p}}=mesh.geometry
  const at=i=>new Vector3().fromBufferAttribute(p,index?index.getX(i):i).applyMatrix4(mesh.matrixWorld).add(new Vector3(dx,0,dz))
  for(let i=0;i<(index?.count??p.count);i+=3){
    const a=at(i),b=at(i+1),c=at(i+2)
    const y0=Math.min(a.y,b.y,c.y),y1=Math.max(a.y,b.y,c.y)
    if(y1<1.05||y0>3.0)continue
    const f={tri:new Triangle(a,b,c),y0,y1,z0:Math.min(a.z,b.z,c.z),z1:Math.max(a.z,b.z,c.z),name:mesh.name}
    for(let j=bin(Math.min(a.x,b.x,c.x));j<=bin(Math.max(a.x,b.x,c.x));j++){
      if(!grid.has(j))grid.set(j,[])
      grid.get(j).push(f)
    }
  }
}
train.traverse(m=>{
  if(!m.isMesh)return
  const leaf=m.name.match(/^door(Plus|Minus)__/)
  if(leaf){
    add(m,closed)
    add(m,open,leaf[1]==='Plus'?1.14:-1.14,.09)
  }else add(m,solid)
})

const ray=new Ray(new Vector3(),new Vector3(0,-1,0))
const hit=new Vector3(),eye=new Vector3()
function support(x,z){
  let top=-Infinity
  ray.origin.set(x,1.63,z)
  for(const {tri,y0,z0,z1} of solid.get(bin(x))||[]){
    if(y0>1.63||z0>z||z1<z)continue
    if(ray.intersectTriangle(tri.a,tri.b,tri.c,false,hit))top=Math.max(top,hit.y)
  }
  return top
}
function clear(x,y,z,r,grid=solid) {
  eye.set(x,y,z)
  for(let j=bin(x-r);j<=bin(x+r);j++){
    for(const {tri,y0,y1,z0,z1,name} of grid.get(j)||[]){
      if(y0>y+r||y1<y-r||z0>z+r||z1<z-r)continue
      tri.closestPointToPoint(eye,hit)
      if(eye.distanceToSquared(hit)<r*r)assert.fail(name+' within '+r+' m of '+eye.toArray()+' at '+hit.toArray())
    }
  }
}

test('307 and 357: each seated camera is over a real cushion and clear of backrests and handles',()=>{
  let n=0
  for(const car of [-1,1])for(const facing of [0,Math.PI])for(let i=0;i<14;i++){
    const {x,z}=seatTarget(car*(2.18+(i+.5)*6.64/14),aisleZ,facing)
    const y=support(x,z)
    assert.ok(Math.abs(y-1.54)<.01,'Seat surface at '+[x,y,z])
    clear(x,trainFloor+eyeHeight-.39,z,.13)
    n++
  }
  assert.equal(n,56)
})

test('307 and 357: continuous deck over the circular plate, walking and crouching headroom',()=>{
  for(let i=-201;i<=201;i++){
    const x=i/20
    for(const offset of [-.32,0,.32]){
      const z=aisleZ+offset
      assert.ok(Math.abs(support(x,z)-trainFloor)<.02,'Missing deck at '+[x,z])
      for(const y of [2.05,2.66])clear(x,y,z,.13)
    }
  }
})

test('All four openings clear the player when fully open, each has a blocking leaf when shut',()=>{
  for(const center of doors){
    const beam=new Ray(new Vector3(center,1.7,.25),new Vector3(0,0,-1))
    assert.ok(closed.get(bin(center))?.some(({tri})=>beam.intersectTriangle(tri.a,tri.b,tri.c,false,hit)),'Missing closed leaf '+center)
    for(const x of [center-.29,center,center+.29]){
      for(let i=-26;i<=4;i++){
        const z=i/20
        for(const y of [1.56,2.05,2.66]){
          clear(x,y,z,.16)
          clear(x,y,z,.16,open)
        }
      }
    }
  }
})

test('All four marker posts and their labels clear the swept train body, rail heads meet wheels',async()=>{
  const island=await loadAsset('ocean.glb')
  alignTrack(island)
  let poles=0,rails=0
  for(const node of island.children){
    const name=node.userData.name||node.name
    if(/^Track_(WhistleSign|SpeedSign|HalfKmPost|Kilopost)/.test(name)){
      const bounds=new Box3().setFromObject(node)
      assert(bounds.max.z < aisleZ-1.25-.25,name)
      if(!name.endsWith('_Label'))poles++
    }
    if(/^Track_Rail_/.test(name)){
      const bounds=new Box3().setFromObject(node)
      assert(Math.abs(railHeight(bounds.max.y)-(.62-.32))<.001)
      assert(Math.abs(Math.abs(bounds.getCenter(new Vector3()).z-aisleZ)-.5)<.01)
      rails++
    }
  }
  assert.equal(poles,4)
  assert.equal(rails,2)
})
