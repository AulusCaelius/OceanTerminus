// Run with Node 24+ from the Ocean Terminus root after exporting ocean.glb.
// Exercises the runtime motor against GLTFLoader's geometry, without a renderer.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from '../../realtime/node_modules/three/build/three.module.js'
import { createWalk, doors, seatTarget, aisleZ } from '../../realtime/src/explore/walk.ts'
import { createExplorer } from '../../realtime/src/explore/index.ts'
import { load, centre, shrineRoute } from './load.mjs'

const {ground, world, ms}=await load()
console.log('GLB collision grid',ms.toFixed(1),'ms')
function walker(x,z) {
  const p=new Vector3(x,2.16,z)
  const motion=createWalk(ground,p)
  motion.place()
  function go(tx,tz,door=0,speed=2.15,hz=60,train=0) {
    const dx=tx-p.x,dz=tz-p.z,n=Math.max(1,Math.ceil(Math.hypot(dx,dz)*hz/speed))
    for(let i=0;i<n;i++) motion.move(1/hz,dx/n,dz/n,train,door)
  }
  function check(tx,tz,epsilon=.001) {
    assert.ok(Math.hypot(p.x-tx,p.z-tz)<epsilon,
      'Expected ('+tx.toFixed(2)+','+tz.toFixed(2)+'), reached ('+p.x.toFixed(2)+','+p.z.toFixed(2)+')')
  }
  return {p,motion,go,check}
}

test('Station front, wings, plaza, entrance and return at three frame rates',()=>{
  for (const hz of [10,30,120]) {
    const route=[[2.4,2.25],[-12,2.25],[-12,9],[-.5,9],[-.5,10.12],[1.3,10.12],
      [1.30,12.8],[1.3,10.12],[12.8,10.12],[12.8,2.25],[2.4,2.25]]
    for (const path of [route,[...route].reverse()]) {
      const w=walker(...path[0])
      for (const [x,z] of path) {
        w.go(x,z,0,4.75,hz)
        w.check(x,z)
        assert.ok(w.p.y>=2 && w.p.y<2.45)
      }
    }
  }
})

test('Both torii through the 44-step shopping street, up and back',()=>{
  const w=walker(1.30,12.8)
  const route=[]
  for (let i=0;i<=560;i++) {
    const z=12.8+i/10
    route.push([centre(z),z])
  }
  for(const path of [route,[...route].reverse()]) {
    for (const [x,z] of path) {
      w.go(x,z)
      w.check(x,z)
      const groundY=ground.height(x,z)
      assert.ok(Math.abs(w.p.y-groundY-1.56)<.4)
    }
    if (w.p.z>68) assert.ok(w.p.y>15.3 && w.p.y<15.7)
  }
})

test('Upper torii to shrine and back, all 30 risers, guard rails and both turns',()=>{
  for(const side of [-.14,0,.14]) {
    const route=shrineRoute(side)
    const h=ground.height(...route[0])
    let y=h, rises=0
    for(let j=1;j<route.length;j++) {
      const [a,b]=route[j-1],[c,d]=route[j]
      const n=Math.ceil(Math.hypot(a-c,b-d)/.03)
      for(let k=1;k<=n;k++){
        const next=ground.stand(a+(c-a)*k/n,b+(d-b)*k/n,y)
        assert.ok(next>=y-.001 && next<=y+.21,'uneven stair or blocked turn')
        if(next-y>.01)rises++
        y=next
      }
    }
    assert.equal(rises,30)
    assert.ok(Math.abs(y-19.532)<.01)
    for (const hz of [10,30,120]) {
      const w=walker(...route[0])
      for(const path of [route,[...route].reverse()]) {
        for(const [x,z] of path) {
          w.go(x,z,0,4.75,hz)
          w.check(x,z)
          assert.ok(Math.abs(w.p.y-ground.height(x,z)-1.56)<.37)
        }
      }
    }
  }
  for(const [x,z,tx,tz] of [[-4.2,70.42,-4.2,68.1],[3.96,70.42,6,70.42],[-1,69.12,-1,66.2]]){
    const w=walker(x,z)
    w.go(tx,tz,0,4.75,10)
    assert.ok(Math.hypot(w.p.x-tx,w.p.z-tz)>1)
    assert.ok(Number.isFinite(ground.stand(w.p.x,w.p.z)))
  }
})

test('Continuous walk from the front car to the shrine, return and round trip without teleport',()=>{
  const w=walker(1.55,.97)
  const footpath=[[1.55,2.25],[-12,2.25],[-12,9],[-.5,9],[-.5,10.12],[1.3,10.12]]
  for(let i=0;i<=552;i++) {
    const z=12.8+i*.1
    footpath.push([centre(z),z])
  }
  footpath.push(...shrineRoute())
  const route=[...footpath,...footpath.slice(0,-1).reverse()]
  for(const [x,z] of route){
    w.go(x,z)
    w.check(x,z)
  }
  w.go(1.55,aisleZ,1,1.18)
  assert.ok(w.motion.boarded)
  for(let i=0;i<=1800;i++){
    const train=-74*(1-Math.cos(Math.PI*i/900))
    w.motion.move(1/30,0,0,train,0)
    w.check(1.55+train,aisleZ)
  }
  w.go(1.55,.97,1,1.18)
  w.check(1.55,.97)
  assert.equal(w.motion.boarded,false)
})

test('Jetty path skirts the parked truck and fish crates',()=>{
  const w=walker(12.8,9.7)
  for (const [x,z] of [[17.4,9.7],[17.4,12.55],[28.8,12.55],[28.8,4.4]]) {
    w.go(x,z)
    w.check(x,z)
  }
  w.go(28.8,-4)
  assert.ok(w.p.z>3 && w.p.z<3.7)
})

test('Seaward limit, building, sign, lamp, mast, vending machine and shoreline',()=>{
  for (const [x,z,tx,tz] of [
    [1.3,2.25,1.3,6], [5,2.25,5,4], [-5.7,2.25,-5.7,6], [-4.2,.8,-4.2,2.6],
    [1.3,10.9,-2,10.9],[1,1.55,1,-3], [13,6,24,6],
  ]) {
    const w=walker(x,z)
    w.go(tx,tz,0,4.75,10)
    assert.ok(Math.hypot(w.p.x-tx,w.p.z-tz)>.5)
    assert.ok(Number.isFinite(ground.stand(w.p.x,w.p.z)))
    assert.ok(w.p.z>=.23)
  }
})

test('Four moving doorways, cab barriers, seats and return after a 148 m trip',()=>{
  for (const x of doors) {
    const w=walker(x,1)
    w.go(x,-1,.94)
    assert.equal(w.motion.boarded,false)
    assert.ok(w.p.z>=.23)
    w.go(x,aisleZ,1)
    w.check(x,aisleZ)
    assert.equal(w.motion.boarded,true)
    w.go(x,1.2,0)
    assert.ok(w.p.z<=-.42)
    w.go(x,aisleZ)
    const other=doors[doors.indexOf(x)^1]
    w.go(other,aisleZ)
    w.check(other,aisleZ)
    for(const side of [-1,1]){
      w.go(other,aisleZ+side*3)
      assert.ok(Math.abs(w.p.z-aisleZ)<=.921)
      w.go(other,aisleZ)
      const mid=(x+other)/2
      w.go(mid,aisleZ)
      w.go(mid,aisleZ+side*3,1)
      assert.ok(Math.abs(w.p.z-aisleZ)<=.376)
      w.go(mid,aisleZ)
      w.go(other,aisleZ)
    }
    w.go(Math.sign(x)*13,aisleZ)
    assert.ok(Math.abs(w.p.x)<=10.071 && Math.abs(w.p.x)>10)
    w.go(other,aisleZ)
    for(let i=0;i<=600;i++) {
      const train=-74*(1-Math.cos(Math.PI*i/300))
      w.motion.move(1/30,0,0,train,0)
      w.check(other+train,aisleZ)
      assert.ok(Math.abs(w.p.y-2.66)<.01)
    }
    w.go(other,1.0,1)
    w.check(other,1.0)
    assert.equal(w.motion.boarded,false)
  }
})

test('All 56 seats face into the aisle; no snaps through the gangway or from the step',()=>{
  const points=new Set()
  for(const side of [-1,1])for(const facing of [0,Math.PI]){
    for(let i=0;i<14;i++){
      const x=side*(2.18+(i+.5)*6.64/14)
      const p=seatTarget(x,aisleZ,facing)
      assert.ok(Math.abs(x-p.x)<.001)
      assert.ok(Math.abs(Math.abs(p.z-aisleZ)-.905)<.001)
      assert.ok((p.z-aisleZ)*Math.cos(p.yaw)>0)
      points.add(p.x+','+p.z)
    }
  }
  assert.equal(points.size,56)
  for(const x of doors){
    assert.ok(seatTarget(x,aisleZ,0))
    assert.equal(seatTarget(x,-.25,0),undefined)
  }
  assert.equal(seatTarget(0,aisleZ,0),undefined)
})

test('Circular gangway in both directions, shoulder alignment and in-motion passage',()=>{
  for(const hz of [10,30,120]) for(const direction of [-1,1]) for(const z of [aisleZ-.374,aisleZ,aisleZ+.374]){
    const entry=-direction*9.45,exit=-entry,next=-direction*1.55
    const w=walker(entry,1.3)
    w.go(entry,z,1,1.18,hz)
    w.go(next,z,0,1.18,hz)
    w.check(next,z)
    let before=z
    const count=Math.ceil(Math.abs(next)*hz/1.18)
    for(let i=1;i<=count;i++){
      const train=-100*i/count
      w.motion.move(1/hz,-next/count,0,train,0)
      const local=w.p.x-train
      assert.ok(Math.abs(w.p.z-before)<.82/hz+.001)
      if(Math.abs(local)<=.55)assert.ok(Math.abs(w.p.z-aisleZ)<=.3201)
      assert.ok(w.motion.boarded)
      before=w.p.z
    }
    assert.ok(Math.abs(w.p.x+100)<.005)
    assert.ok(Math.abs(w.p.y-2.66)<.004)
    for(let i=0;i<20;i++)w.motion.move(.1,0,.1,-100,0)
    assert.ok(w.p.z<=aisleZ+.321)
    for(let i=0;i<20;i++)w.motion.move(.1,0,-.1,-100,0)
    assert.ok(w.p.z>=aisleZ-.321)
    w.go(exit-100,aisleZ,0,1.18,hz,-100)
    assert.ok(Math.abs(w.p.x-exit+100)<.005)
    w.motion.move(.1,0,0,0,0)
    w.go(exit,1.3,1,1.18,hz)
    w.check(exit,1.3)
    assert.equal(w.motion.boarded,false)
  }
})

test('Slightly oblique views can cross without passing through the lateral frame',()=>{
  for(const direction of [-1,1])for(const drift of [-.2,.2]){
    const entry=-direction*1.55
    const w=walker(entry,1.3)
    w.go(entry,aisleZ,1)
    for(let i=0;i<46;i++) {
      w.motion.move(1/20,direction*.05,drift*.05,0,0)
      assert.ok(w.motion.boarded)
      if(Math.abs(w.p.x)<.55)assert.ok(Math.abs(w.p.z-aisleZ)<=.3201)
    }
    assert.ok(direction*w.p.x>.65)
  }
})

test('A door closing on the threshold safely nudges the traveller to the nearer side',()=>{
  for (const x of doors)for (const z of [.03,-.16]) {
    const w=walker(x,.8)
    w.go(x,z,1)
    for(let i=0;i<=30;i++) w.motion.move(1/30,0,0,0,1-i/30)
    assert.equal(w.motion.boarded,z<-.13)
    assert.ok(z<-.13 ? w.p.z<=-.42 : w.p.z>=.23)
  }
})

test('Pointer drag, keyboard, touch cancellation, flight and teardown',()=>{
  class Surface extends EventTarget {
    style={touchAction:'auto'}
    capture=new Set()
    setPointerCapture(n){this.capture.add(n)}
    hasPointerCapture(n){return this.capture.has(n)}
    releasePointerCapture(n){this.capture.delete(n)}
    getBoundingClientRect(){return {left:100,top:30,width:800,height:400}}
  }
  function send(obj,type,props={}) {
    const event=Object.assign(new Event(type),props)
    obj.dispatchEvent(event)
  }
  globalThis.window=new EventTarget()
  globalThis.document=new EventTarget()
  globalThis.HTMLElement=class {}
  globalThis.matchMedia=()=>({matches:false})
  const canvas=new Surface(), camera=new PerspectiveCamera()
  const e=createExplorer(camera,canvas,world)
  const tick=(n=60)=>{for(let i=0;i<n;i++)e.update(1/60,0,0)}
  e.teleport(2.4,2.16,2.25,2.4,2.16,0)
  e.enter(false)
  send(window,'keydown',{code:'KeyW'})
  // A successful asynchronous lock must not consume the first W input.
  document.pointerLockElement=canvas
  send(document,'pointerlockchange')
  tick(90)
  document.pointerLockElement=null
  send(document,'pointerlockchange')
  assert.ok(camera.position.z<.3 && camera.position.z>=.23)
  send(window,'blur')
  e.teleport(2.4,2.16,2.25,2.4,2.16,0)
  send(canvas,'pointerdown',{pointerId:2,pointerType:'touch',button:0,clientX:200,clientY:200})
  send(canvas,'pointermove',{pointerId:2,clientX:200,clientY:153})
  send(canvas,'pointerdown',{pointerId:3,pointerType:'touch',button:0,clientX:700,clientY:200})
  send(canvas,'pointermove',{pointerId:3,clientX:735,clientY:170})
  tick(20)
  assert.ok(camera.position.x>2.4 && camera.position.z<2)
  send(canvas,'pointercancel',{pointerId:2})
  send(canvas,'lostpointercapture',{pointerId:3})
  assert.equal(canvas.capture.size,0)
  tick(70)
  const resting=camera.position.clone()
  tick()
  assert.ok(resting.distanceTo(camera.position)<.001)
  // A thin prop on the boundary of two spatial bins must affect both.
  assert.ok(Number.isFinite(e.stand(1.80,2.25)) && Number.isFinite(e.stand(2.20,2.25)))
  e.addBox(2.00,2.01,2.22,2.28)
  assert.ok(Number.isNaN(e.stand(1.80,2.25)) && Number.isNaN(e.stand(2.20,2.25)))
  assert.ok(Number.isFinite(e.stand(1.69,2.25)) && Number.isFinite(e.stand(2.31,2.25)))
  e.setHall(1)
  e.teleport(1.3,2.38,4.04,1.3,2.38,6)
  assert.equal(e.setHall(0),1,'live walk must protect an occupied doorway')
  e.enter(true)
  assert.equal(e.setHall(0),0,'a flying debug camera must not hold doors open')
  send(window,'keydown',{code:'KeyE'})
  tick()
  assert.ok(camera.position.y>7)
  e.dispose()
  assert.equal(canvas.style.touchAction,'auto')
  const end=camera.position.clone()
  send(window,'keydown',{code:'KeyW'})
  tick()
  assert.ok(end.equals(camera.position))
})

test('Ride motion lags acceleration, settles, respects reduced motion and never moves the collision eye',async()=>{
  const {createBodycam}=await import('../../realtime/src/explore/bodycam.ts')
  const camera=new PerspectiveCamera()
  camera.position.set(4,2.66,aisleZ)
  const start=camera.position.clone(),rig=createBodycam(camera)
  let peak=0,low=0,high=0
  for(let i=0;i<=1800;i++){
    const speed=i<1440?-12*Math.sin(Math.PI*i/1440)**2:0
    rig.apply(1/60,0,false,false,true,speed)
    const {railX,railY}=rig.pose
    low=Math.min(low,railX);high=Math.max(high,railX)
    peak=Math.max(peak,Math.hypot(railX,railY))
    assert.ok(peak<.012)
    assert.equal(rig.pose.contact,0)
    rig.restore()
    assert.ok(camera.position.equals(start))
  }
  assert.ok(low<-.005 && high>.005)
  assert.ok(Math.hypot(rig.pose.railX,rig.pose.railY)<1e-6)
  rig.apply(.1,.12,true,false,false,-8)
  assert.equal(rig.pose.railY,0);assert.equal(rig.pose.railX,0)
})
