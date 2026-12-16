// Compare the grouped v4 export with the original ishigaki layout, independent
// of the runtime wall classifier. The production code never reads this list.
import test from 'node:test'
import assert from 'node:assert/strict'
import { Raycaster, Vector3 } from '../../realtime/node_modules/three/build/three.module.js'
import { prepareForest } from '../../realtime/src/explore/forest.ts'
import { load } from './load.mjs'

const {world,ground}=await load(false)
const shrubs=world.getObjectByName('Enoshima_Shrubs')
const masonry=world.getObjectByName('Enoshima_Town_Foundations')
const geo=shrubs.geometry,attr=geo.attributes.position
const before=Array.from({length:attr.count},(_,i)=>new Vector3().fromBufferAttribute(attr,i))
const indices=geo.index.array.slice(),edges=before.map(()=>new Set())
for(let i=0;i<indices.length;i+=3) {
  const a=indices[i],b=indices[i+1],c=indices[i+2]
  edges[a].add(b).add(c)
  edges[b].add(c).add(a)
  edges[c].add(a).add(b)
}
const parts=[],seen=new Set()
for(let i=0;i<before.length;i++) {
  if(seen.has(i))continue
  const ids=[i],center=new Vector3()
  seen.add(i)
  let gap=Infinity,contact=0
  for(const j of ids) {
    const p=before[j],d=p.y-ground.height(p.x,p.z)
    if(d<gap){gap=d;contact=j}
    center.add(p)
    for(const k of edges[j])if(!seen.has(k)){seen.add(k);ids.push(k)}
  }
  parts.push({ids,center:center.divideScalar(ids.length),gap,contact})
}
// scripts/mod_environment.py, ishigaki_walls in (x,-y,length,yaw).
const layout=[
  [-18.5,22.8,11,-6],[-32.5,22.2,10.5,-12],[-24,33.6,12,-10],
  [-38,33.2,11,-15],[-28,45.8,13,-12],[18.5,21.8,11,6],
  [31.5,22.4,10.5,12],[20,32.8,12,8],[33,33.5,10.5,14],[19.5,44.2,11.5,8],
]
const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0))
const anchors=new Map()
for(const [x,z,length,angle] of layout)for(const pos of [-1,0,1]){
  const u=x+pos*.28*length*Math.cos(angle*Math.PI/180)
  const v=z-pos*.28*length*Math.sin(angle*Math.PI/180)
  ray.ray.origin.set(u,40,v)
  const top=ray.intersectObject(masonry,false)[0].point.y
  const candidates=parts.filter(({center:c})=>Math.hypot(c.x-u,c.z-v)<.04)
  assert.equal(candidates.length,1)
  anchors.set(candidates[0],top)
}

test('Original wall caps and disconnected shrub groups correspond to the authored terraces',()=>{
  assert.equal(parts.length,159)
  assert.ok(parts.every(p=>p.ids.length===42))
  assert.equal(anchors.size,30)
  const below=[...anchors].map(([part,top])=>top-Math.max(...part.ids.map(i=>before[i].y)))
  assert.ok(Math.min(...below)>.07)
  const floating=parts.filter(p=>!anchors.has(p)&&p.gap>.05)
  console.log('shrub groups',parts.length,'wall groups',anchors.size,'below cap min/max',
    Math.min(...below),Math.max(...below),'terrain gaps >5cm',floating.length,'max',Math.max(...floating.map(p=>p.gap)))
  assert.equal(floating.length,62)
})

test('Prepared shrubs sit in masonry and hillside soil with the original vertex order and silhouette',()=>{
  const floors=[]
  world.traverse(o=>{
    if(o.isMesh&&/^(Enoshima_Terrain|Enoshima_CoastalPark_[12]$|Enoshima_Breakwater_Harbor_1$|Enoshima_Shrine_Hetsumiya_4$)/.test(o.name))
      floors.push(o)
  })
  const forest=prepareForest(world)
  assert.strictEqual(prepareForest(world),forest)
  assert.strictEqual(geo.attributes.position,attr)
  assert.deepEqual(geo.index.array,indices)
  let unchanged=0,lowered=0,raised=0,maxUp=0,minUp=Infinity,maxDown=0,minSeat=Infinity
  for(const part of parts) {
    const {ids,gap,contact}=part,dy=attr.getY(ids[0])-before[ids[0]].y
    for(const i of ids) {
      assert.equal(attr.getX(i),before[i].x)
      assert.equal(attr.getZ(i),before[i].z)
      assert.ok(Math.abs(attr.getY(i)-before[i].y-dy)<.000005)
    }
    if(anchors.has(part)){
      const top=anchors.get(part),bottom=Math.min(...ids.map(i=>attr.getY(i)))
      assert.ok(Math.abs(top-bottom-.1)<.000005)
      const core=ids.filter(i=>Math.hypot(before[i].x-part.center.x,before[i].z-part.center.z)<.2)
      const seat=top-Math.min(...core.map(i=>attr.getY(i)))
      assert.ok(seat>.05)
      minSeat=Math.min(minSeat,seat)
      minUp=Math.min(minUp,dy)
      maxUp=Math.max(maxUp,dy)
      raised++
    } else if(gap>.05) {
      const v=before[contact]
      ray.ray.origin.set(v.x,40,v.z)
      const support=ray.intersectObjects(floors,false)[0]?.point.y
      const depth=support-attr.getY(contact)
      assert.ok(depth>.075 && depth<.14,'ground contact at '+v.toArray()+' depth '+depth)
      assert.ok(dy<0)
      maxDown=Math.max(maxDown,-dy)
      lowered++
    } else {
      assert.equal(dy,0)
      unchanged++
    }
  }
  console.log('shrub adjustments',{raised,lowered,unchanged,minUp,maxUp,maxDown,minSeat})
  assert.equal(raised,30)
  assert.equal(lowered,62)
  assert.equal(unchanged,67)
})
