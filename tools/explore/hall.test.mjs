// Hall passability follows the measured v4 doorways and the new interior GLB.
// Keep facade-only tests in walk.test.mjs as a regression for fallback scenes.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Raycaster, Vector3, Triangle } from '../../realtime/node_modules/three/build/three.module.js'
import { createWalk } from '../../realtime/src/explore/walk.ts'
import { entranceDoors } from '../../realtime/src/world/doors.ts'
import { load, loadAsset } from './load.mjs'

const {ground,world}=await load()
const hall=await loadAsset('hall.glb')
hall.updateWorldMatrix(true,true)
const doors=entranceDoors()
const base=new Map()
world.traverse(mesh=>{
  if(!mesh.isMesh || !mesh.name.startsWith('Station_Main_DoorsWindows'))return
  const pos=mesh.geometry.attributes.position, idx=mesh.geometry.index
  base.set(mesh,pos.array.slice())
  doors.register(pos,idx.array,0,idx.count)
})
const slider=doors.bind()

function walk(path,hz,door) {
  const p=new Vector3(path[0][0],0,path[0][1])
  const w=createWalk(ground,p)
  ground.setHall(door)
  w.place()
  for(const [x,z] of path.slice(1)) {
    const dx=x-p.x,dz=z-p.z
    const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)*hz/4.75))
    for(let i=0;i<n;i++) w.move(1/hz,dx/n,dz/n,0,0)
    if(door===1) assert.ok(Math.hypot(p.x-x,p.z-z)<.001,'hall blocked at '+[x,z].join(','))
  }
  return p
}

test('Sliding entrance, two ticket lanes and return at three frame rates',()=>{
  for(const hz of [10,30,120]) {
    for(const slide of [0,.25,.50]){
      const stopped=walk([[1.3,2.25],[1.3,6.3]],hz,slide)
      assert.ok(stopped.z<4.016 && stopped.z>3.71)
    }
    for(const lane of [.93,1.70]) for(const entrance of [1.13,1.3,1.47]){
      const path=[[entrance,2.25],[entrance,4.55],[1.3,5.75],[lane,7.85],[lane,10.12],[1.3,10.12]]
      for(const points of [path,[...path].reverse()])walk(points,hz,1)
    }
  }
  for(const [x,z] of [[1.3,9.1],[.1,5.71],[2.28,7.55],[.85,4.1],[1.74,4.1]])assert.ok(Number.isNaN(ground.stand(x,z)))
  for(const [z,y] of [[3.7,.6],[3.83,.70],[3.90,.77],[4,.815],[6,.82],[8.52,.81],[9.18,.77],[9.66,.69],[9.8,.6]]){
    const x=z>8.35 ? 1.70 : 1.3
    assert.ok(Math.abs(ground.stand(x,z)-y)<.002,'ground height at '+z)
  }
})

test('Opening and closing does not alter the rear exit or leave the hall unusable',()=>{
  ground.setHall(-1)
  assert.ok(Number.isNaN(ground.stand(1.3,6)))
  for(let frame=0;frame<=100;frame++){
    const open=Math.sin(frame*Math.PI/100)
    ground.setHall(open)
    const clearance=.01+.41*open
    assert.equal(Number.isFinite(ground.stand(1.3,4.04)),clearance>=.23)
    assert.equal(ground.stand(1.3,6),.82)
    assert.ok(Number.isFinite(ground.stand(.93,8.75)))
  }
})

test('Door occupancy holds the current gap until both shoulders have cleared',()=>{
  for(const hz of [10,30,120]) for(const dz of [1,-1]) for(const x of [1.13,1.30,1.47]) {
    for(const start of [3.80,4.04,4.27]) {
      const p=new Vector3(x,0,start)
      const w=createWalk(ground,p)
      assert.equal(ground.setHall(1),1)
      w.place()
      assert.ok(Math.abs(p.z-start)<.001 && Math.abs(p.x-x)<.001)
      for(let i=0;i<=hz;i++) {
        assert.equal(ground.setHall(1-i/hz,p),1)
        w.move(1/hz,0,0,0,0)
        assert.ok(Number.isFinite(ground.stand(p.x,p.z)))
      }
      for(let i=0;i<hz;i++){
        ground.setHall(0,p)
        w.move(1/hz,0,dz*1.4/hz,0,0)
        assert.ok(Number.isFinite(ground.stand(p.x,p.z)))
      }
      assert.equal(ground.setHall(0,p),0)
      assert.ok(Math.abs(p.z-start-1.4*dz)<.001)
    }
  }
  // A partly open door may still open wider while a traveller crosses.
  const p=new Vector3(1.3,2.375,4.04)
  ground.setHall(.6)
  assert.equal(ground.setHall(.3,p),.6)
  assert.equal(ground.setHall(.85,p),.85)
  assert.equal(ground.setHall(0,p),.85)
  assert.equal(ground.setHall(0),0)
})

test('Runtime proximity sensor opens the actual v4 panels before a fast approach',()=>{
  let frames=0
  for(const hz of [10,30,120])for(const entrance of [1.13,1.30,1.47])for(const speed of [2.15,4.75]){
    const p=new Vector3(-.8,2.16,1.01), motor=createWalk(ground,p)
    const sync=()=>slider.update(p,true,n=>ground.setHall(n,p))
    sync()
    motor.place()
    assert.equal(slider.open,0)
    const route=[[-.8,2.25],[entrance,2.25],[entrance,4.04],[entrance,5.9],[.93,7.9],
      [.93,10.12],[1.30,12.8],[1.70,10.12],[1.70,7.9],[entrance,5.9],[entrance,4.04],
      [entrance,2.25],[-.8,2.25],[-.8,1.01]]
    for(const [x,z] of route) {
      const dx=x-p.x,dz=z-p.z
      const n=Math.ceil(Math.hypot(dx,dz)*hz/speed)
      for(let i=0;i<n;i++){
        sync()
        motor.move(1/hz,dx/n,dz/n,0,0)
        assert.ok(Number.isFinite(ground.stand(p.x,p.z)))
        if(Math.abs(p.z-4.04)<.25)assert.equal(slider.open,1)
        frames++
      }
      assert.ok(Math.hypot(p.x-x,p.z-z)<.001,'sensor blocked passage at '+x+', '+z)
      if(z===4.04){
        slider.update(p,false,n=>ground.setHall(n,p))
        assert.equal(slider.open,1,'closing command must respect doorway occupancy')
      }
      if(z>7)assert.equal(slider.open,0)
    }
    assert.equal(slider.open,0)
  }
  console.log('Rendered door sensor frames:',frames)
})

test('Seating and ticket office footprints are solid, floor height matches live meshes',()=>{
  slider.update(new Vector3(1.3,2.375,4.04),true,n=>ground.setHall(n))
  for(const [lo,hi] of [[-.96,.18],[2.17,3.56]])for(let x=lo;x<=hi;x+=.04)for(let z=4.14;z<=8.46;z+=.04){
    assert.ok(Number.isNaN(ground.stand(x,z)),'inside furniture at '+x+', '+z)
  }
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,.6)
  const props=[hall]
  world.traverse(mesh=>{
    if(mesh.isMesh && /^Station_(Main_(Plinth|DoorsWindows)|RearGate_(Lanes|Portal))/.test(mesh.name))props.push(mesh)
  })
  let samples=0,worst=0
  for(const lane of [.93,1.7])for(let z=3.79;z<9.72;z+=.025){
    const x=1.3+Math.min(1,Math.max(0,(z-6.5)/1.5))*(lane-1.3)
    ray.ray.origin.set(x,1.05,z)
    const hit=ray.intersectObjects(props)[0]
    const foot=ground.stand(x,z)
    assert.ok(hit && Number.isFinite(foot),'missing floor at '+x+', '+z)
    const error=Math.abs(foot-hit.point.y)
    worst=Math.max(worst,error)
    assert.ok(error<.012,'floor mismatch at '+[x,z,foot,hit.point.y].join(','))
    samples++
  }
  console.log('Hall floor raycasts:',samples,'largest floor delta',worst.toFixed(4))
})

test('Eyes, waist and knees clear the real hall, open doors, furniture and barriers',()=>{
  slider.update(new Vector3(1.3,2.375,4.04),true,n=>ground.setHall(n))
  const tri=new Triangle(),eye=new Vector3(),nearest=new Vector3()
  const leaves=[0,0]
  let pairs=0,minimum=Infinity,eyeMin=Infinity,closest=''
  const heightSamples=[.36,.93,1.56]
  const margin=.29,step=.025,width=81,depth=263
  const px=i=>.20+i*step,pz=j=>3.425+j*step
  const grid=Float32Array.from({length:width*depth},(_,n)=>ground.stand(px(n%width),pz(Math.floor(n/width))))
  function verify(mesh){
    if(!mesh.isMesh || mesh.name.startsWith('Station_Main_InteriorGlow'))return
    const pos=mesh.geometry.attributes.position,idx=mesh.geometry.index
    const vertex=(p,i)=>p.fromBufferAttribute(pos,idx?idx.getX(i):i).applyMatrix4(mesh.matrixWorld)
    for(let i=0;i<(idx?.count??pos.count);i+=3){
      const {a,b,c}=tri
      vertex(a,i);vertex(b,i+1);vertex(c,i+2)
      if(base.has(mesh)){
        const source=base.get(mesh)
        const dx=a.x-source[idx.getX(i)*3]
        if(Math.abs(dx)>.001){
          assert.ok(Math.abs(Math.abs(dx)-.41)<1e-5)
          assert.ok(Math.abs(b.x-source[idx.getX(i+1)*3]-dx)<1e-5)
          assert.ok(Math.abs(c.x-source[idx.getX(i+2)*3]-dx)<1e-5)
          leaves[dx<0 ? 0 : 1]++
        }
      }
      const y0=Math.min(a.y,b.y,c.y)-margin,y1=Math.max(a.y,b.y,c.y)+margin
      if(y0>2.39||y1<.95)continue
      const x0=Math.max(0,Math.ceil((Math.min(a.x,b.x,c.x)-margin-px(0))/step))
      const x1=Math.min(width-1,Math.floor((Math.max(a.x,b.x,c.x)+margin-px(0))/step))
      const z0=Math.max(0,Math.ceil((Math.min(a.z,b.z,c.z)-margin-pz(0))/step))
      const z1=Math.min(depth-1,Math.floor((Math.max(a.z,b.z,c.z)+margin-pz(0))/step))
      if(x1<x0 || z1<z0)continue
      for(let v=z0;v<=z1;v++)for(let u=x0;u<=x1;u++) {
        const x=px(u),z=pz(v),foot=grid[v*width+u]
        if(!Number.isFinite(foot))continue
        for(const level of heightSamples) {
          const y=foot+level
          if(y<y0 || y>y1)continue
          eye.set(x,y,z)
          const d=tri.closestPointToPoint(eye,nearest).distanceTo(eye)
          pairs++
          if(level===1.56)eyeMin=Math.min(eyeMin,d)
          if(d<minimum){minimum=d;closest=mesh.name+' / '+eye.toArray().map(n=>n.toFixed(3)).join(',')}
        }
      }
    }
  }
  world.traverse(mesh=>{ if(/^Station_/.test(mesh.name))verify(mesh) })
  hall.traverse(verify)
  console.log('Hall: movable triangles',leaves,'body/face pairs',pairs,'eye min m',eyeMin.toFixed(4),
    'body min m',minimum.toFixed(4),closest)
  assert.deepEqual(leaves,[276,276])
  assert.ok(minimum>.14 && pairs>0,closest)
})

