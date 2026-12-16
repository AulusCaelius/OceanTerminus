import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Scene } from '../../realtime/node_modules/three/build/three.module.js'
import {load} from './load.mjs'
import {examine} from './eaves.mjs'
import {coastSurvey} from './coast-mesh.mjs'
import {promenade} from '../../realtime/src/world/promenade.ts'

const {world,ground,trees}=await load()
test('Roof tiles versus the trunks, branches and new crown meshes',()=>{
  const s=examine(world)
  console.log('Roof audit',s.tests,'nearby pairs,',s.total,'intersections')
  assert(s.tests>1000)
  assert.equal(s.total,0)
  assert.equal(trees.trees.length,192)
  assert(trees.trees.some(t=>Math.abs(t.x+40.4)<.01&&Math.abs(t.z-19.05)<.01))
})

test('Western park ramp across the kerb, five benches, five lamps and handrails',()=>{
  const deck=world.getObjectByName('Enoshima_CoastalPark_Ramp')
  assert.equal(deck.geometry.attributes.position.count,(promenade.length-1)*6)
  let samples=0,steepest=0,maxError=0,blocked=0
  const points=[]
  for(let i=1;i<promenade.length;i++){
    const [ax,ay,az]=promenade[i-1],[bx,by,bz]=promenade[i]
    const dx=bx-ax,dz=bz-az,span=Math.hypot(dx,dz)
    const n=Math.ceil(span/.02)
    for(const offset of [-.36,-.18,0,.18,.36]){
      let last
      for(let k=0;k<=n;k++){
        const t=k/n,x=ax+t*dx-offset*dz/span,z=az+t*dz+offset*dx/span
        const y=ground.stand(x,z,last)
        assert(Number.isFinite(y),'obstructed at '+[x,z])
        samples++
        if(offset===0){maxError=Math.max(maxError,Math.abs(y-ay-(by-ay)*t));points.push([x,y,z])}
        if(last!==undefined)steepest=Math.max(steepest,Math.abs(y-last))
        last=y
      }
    }
    if(i>=5){
      const stopped=(t,side)=>!Number.isFinite(ground.stand(ax+t*dx-side*dz/span,az+t*dz+side*dx/span))
      assert(stopped(.5,1.82),'walk through railing '+i)
      assert(stopped(.5,-1.53),'walk through bench '+i)
      assert(stopped(.145,-1.63),'walk through lamp '+i)
      blocked+=3
    }
  }
  const s=coastSurvey(world,new Scene(),points)
  console.log('Promenade samples',samples,'max support error',maxError,'max 2 cm rise',steepest,'obstacles',blocked,'body/eye clearance',s)
  assert(maxError<.018 && steepest<.013 && s.minimum>.17)
})

if(process.env.OCEAN_PARK_REPLAY)test('Verify browser walk from the west harbour to the far end, return on the ramp',async()=>{
  const s=JSON.parse(await readFile(process.env.OCEAN_PARK_REPLAY,'utf8'))
  assert(s.passed&&!s.events.length)
  const indexes=new Map(s.marks.map(m=>[m.id,m.index]))
  assert(indexes.has('park-14')&&indexes.has('06-pier'))
  let largest=0,delta=0
  for(let i=indexes.get('park-0');i<s.steps.length;i++){
    const [,x,y,z]=s.steps[i]
    const floor=ground.stand(x,z)
    assert(Number.isFinite(floor),'blocked recorded step '+[i,x,z])
    const [,,prev]=s.steps[i-1]
    largest=Math.max(largest,Math.abs(y-prev))
    delta=Math.max(delta,Math.abs(y-floor-1.56))
  }
  console.log('Recorded park walk',s.length,'metres,',s.steps.length,'samples, largest eye change',largest,'max eased height difference',delta)
  assert(s.length>160&&largest<.22&&delta<.37)
})
