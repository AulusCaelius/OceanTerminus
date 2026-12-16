// Node 24. Exercise the same event handlers, walking motor and v4 static
// colliders as the browser. The only placement is the start of each run.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { PerspectiveCamera, Vector3 } from '../../realtime/node_modules/three/build/three.module.js'
import { createExplorer } from '../../realtime/src/explore/controls.ts'
import { load } from './load.mjs'
import { east, west, beacon, coast } from './coast.mjs'
import { coastSurvey, waterfront } from './coast-mesh.mjs'

const {world,ground}=await load()
const props=await waterfront(world,ground)
props.attach(ground)
ground.setHall(0)
const viaWest=west.concat(beacon.slice(1))
const offsets=[[0,0],...Array.from({length:12},(_,i)=>[.06*Math.cos(i*Math.PI/6),.06*Math.sin(i*Math.PI/6)])]
const shift=(route,[dx,dz])=>route.map(([x,z])=>[x+dx,z+dz])
const length=route=>route.slice(1).reduce((sum,[x,z],i)=>sum+Math.hypot(x-route[i][0],z-route[i][1]),0)

test('East quay to the plaza, west harbour and Sea Candle has a 6 cm steering allowance',()=>{
  assert.deepEqual(props.path,beacon)
  assert.equal(props.markers,6)
  assert.equal(props.crates,51)
  const centre=[]
  let samples=0,maxRise=0,maxDrop=0
  for(const offset of offsets){
    const route=shift(coast,offset)
    let last
    for(let i=1;i<route.length;i++) {
      const [x,z]=route[i-1],dx=route[i][0]-x,dz=route[i][1]-z
      const n=Math.ceil(Math.hypot(dx,dz)/.025)
      for(let j=i===1?0:1;j<=n;j++){
        const u=x+dx*j/n,v=z+dz*j/n
        const h=ground.stand(u,v,last)
        if(!Number.isFinite(h))assert.fail('blocked at '+[u,v]+' after '+last+' m, offset '+offset)
        if(offset===offsets[0])centre.push([u,h,v])
        maxRise=Math.max(maxRise,h-(last??h))
        maxDrop=Math.max(maxDrop,(last??h)-h)
        last=h
        samples++
      }
    }
  }
  console.log('coast metres', {east:length(east), west:length(west), beacon:length(beacon),
    oneWay:length(coast),samples,maxRise,maxDrop})
  const survey=coastSurvey(world,props.scene,centre)
  console.log('coast v4 and replacement harbour props',survey)
  assert.ok(survey.minimum>=.16 && survey.pairs>0,survey.closest)
})

function checkFrame(stats,row,previous,dt) {
  const [,x,y,z]=row,foot=ground.stand(x,z)
  if(!Number.isFinite(foot))assert.fail('no footing at '+[x,z])
  const stride=previous ? Math.hypot(x-previous[1],z-previous[3]) : 0
  assert.ok(stride<=4.75*dt+.001,'stride '+stride+' at '+[x,z])
  stats.length+=stride
  stats.stride=Math.max(stats.stride,stride)
  stats.gap=Math.max(stats.gap,Math.abs(y-1.56-foot))
  stats.frames++
}
function checkMark(stats,row,[x,z]) {
  const error=Math.hypot(row[1]-x,row[3]-z)
  assert.ok(error<.084,'missed '+[x,z]+' by '+error+' m')
  stats.error=Math.max(stats.error,error)
}
const counters=()=>({length:0,frames:0,error:0,stride:0,gap:0})

test('Shift + W and arrow keys from the plaza, from the east harbour, and 6 cm off course',()=>{
  const camera=new PerspectiveCamera(),dir=new Vector3()
  globalThis.window=new EventTarget()
  globalThis.document=new EventTarget()
  globalThis.HTMLElement=class {}
  globalThis.matchMedia=()=>({matches:false})
  const canvas=Object.assign(new EventTarget(),{style:{touchAction:'auto'}})
  const e=createExplorer(camera,canvas,world)
  props.attach(e)
  e.setHall(0)
  const stats=counters()
  const send=(type,code)=>window.dispatchEvent(Object.assign(new Event(type),{code}))
  let prev
  function tick(dt,n) {
    for(let i=0;i<n;i++){
      e.update(dt,0,0)
      assert.equal(e.boarded,false)
      const row=[0,...camera.position.toArray()]
      checkFrame(stats,row,prev,dt)
      prev=row
    }
  }
  function key(code,duration,moving=false) {
    if(duration<1e-5)return
    const n=Math.ceil(duration/.095),dt=duration/n
    if(moving)send('keydown','ShiftLeft')
    send('keydown',code)
    tick(dt,n)
    send('keyup',code)
    if(moving){
      send('keyup','ShiftLeft')
      tick(dt,7)
    }
  }
  function reach([x,z]) {
    const {x:ax,z:az}=camera.position
    const {x:dx,z:dz}=camera.getWorldDirection(dir)
    const turn=Math.atan2(ax-x,az-z)-Math.atan2(-dx,-dz)
    const delta=Math.atan2(Math.sin(turn),Math.cos(turn))
    key(delta>0?'ArrowLeft':'ArrowRight',Math.abs(delta)/1.5)
    key('KeyW',Math.hypot(x-ax,z-az)/4.75,true)
    checkMark(stats,prev,[x,z])
  }
  try {
    for(const route of [east,viaWest,coast])for(const offset of offsets){
      const points=shift(route,offset)
      const [x,z]=points[0],eye=ground.stand(x,z)+1.56
      e.teleport(x,eye,z,x,eye,z-1)
      e.enter(false)
      prev=[0,x,eye,z]
      assert.ok(camera.position.distanceTo(new Vector3(x,eye,z))<1e-6)
      for(const target of points.slice(1))reach(target)
      e.leave()
    }
    console.log('coast keyboard',stats)
    assert.ok(stats.gap<.25)
  } finally {
    e.dispose()
    for(const k of ['window','document','HTMLElement','matchMedia'])delete globalThis[k]
  }
})

if(process.env.OCEAN_COAST_REPLAY)test('Recorded browser walk crosses every coastal mark on foot',async()=>{
  const record=JSON.parse(await readFile(process.env.OCEAN_COAST_REPLAY,'utf8'))
  assert.equal(record.passed,true)
  assert.deepEqual(record.events,[])
  const stats=counters(),marks=new Map(record.marks.map(m=>[m.id,m.index]))
  let last=-1
  for(const [name,route] of [['east',east],['coast',coast]])for(let i=1;i<route.length;i++){
    const index=marks.get(name+'-'+(i-1))
    assert.ok(index>last,'out-of-order or missing mark '+name+' '+i)
    checkMark(stats,record.steps[index],route[i])
    last=index
  }
  for(const [i,row] of record.steps.entries()){
    ground.setHall(row[9])
    checkFrame(stats,row,record.steps[i-1],.095)
  }
  ground.setHall(0)
  console.log('coast recorded',stats)
  assert.ok(stats.gap<.25)
  assert.ok(Math.abs(record.length-stats.length)<.01)
})
