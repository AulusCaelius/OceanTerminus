// Independent narrow-phase check against the visible GLB, including open leaves.
// Sample a 10 cm eye sphere, slightly larger than the 16:9 near plane at 64°.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { Matrix4, Triangle, Vector3 } from '../../realtime/node_modules/three/build/three.module.js'
import { createWalk, doors } from '../../realtime/src/explore/walk.ts'
import { createRail, service } from '../../realtime/src/world/rail.ts'
import { load, centre, shrineRoute } from './load.mjs'
import { prepareCarriage } from './carriage.mjs'

const {world,ground,shrine}=await load()
const carriage=await prepareCarriage(world)
const samples=new Map()
const key=(x,z)=>z*2048+x
const r=.1
function record(id,pos) {
  const k=key(Math.floor(pos.x),Math.floor(pos.z))
  if(!samples.has(k)) samples.set(k,[])
  samples.get(k).push({id,p:pos.clone()})
}

function trace(id,points,door=0) {
  const [x,z]=points[0], p=new Vector3(x,0,z)
  const walk=createWalk(ground,p)
  walk.place()
  record(id,p)
  for(const [tx,tz] of points.slice(1)){
    const dx=tx-p.x,dz=tz-p.z,n=Math.ceil(Math.hypot(dx,dz)/.035)
    for(let i=0;i<n;i++) {
      walk.move(1/60,dx/n,dz/n,0,door)
      if(i%2===0) record(id,p)
    }
    assert.ok(Math.hypot(tx-p.x,tz-p.z)<.001,'route blocked at '+id+' / '+tx+' / '+tz)
    record(id,p)
  }
}

// A production QA capture can be checked against the currently loaded model.
// The fixed-step traversal records eye positions, not the intermediate substeps.
function replay(path) {
  const session=JSON.parse(readFileSync(path,'utf8'))
  assert.ok(session.passed && session.steps.length && !session.events.length)
  const pos=new Vector3()
  let maxGap=0,maxStride=0
  for(const [i,[,x,y,z]] of session.steps.entries()) {
    const h=ground.stand(x,z)
    assert.ok(Number.isFinite(h),'captured position became invalid at frame '+i)
    maxGap=Math.max(maxGap,Math.abs(y-h-1.56))
    if (i>0) maxStride=Math.max(maxStride,Math.hypot(pos.x-x,pos.z-z))
    record('capture '+i,pos.set(x,y,z))
  }
  console.log('Browser replay:',session.steps.length,'frames, max smoothed height delta',maxGap.toFixed(4),
    'm, max stride',maxStride.toFixed(4),'m')
  assert.ok(maxGap<.4 && maxStride<.6)
}

test('Eye clearance against rendered triangles, open doors and glass',()=>{
  if(process.env.OCEAN_REPLAY) replay(process.env.OCEAN_REPLAY)
  trace('wings',[[2.4,2.25],[-12,2.25],[-12,9],[-.5,9],[-.5,10.12],[1.3,10.12],[12.8,10.12],[12.8,2.25],[2.4,2.25]])
  trace('jetty',[[12.8,9.7],[17.4,9.7],[17.4,12.55],[28.8,12.55],[28.8,4.4]])
  const stairs=[[1.3,10.12]]
  for(let i=0;i<=560;i++) { const z=12.8+i/10; stairs.push([centre(z),z]) }
  trace('stairs',stairs)
  trace('downhill',[...stairs].reverse())
  for(const side of [-.14,0,.14]){
    const path=shrineRoute(side)
    trace('shrine',path)
    trace('descending',[...path].reverse())
  }
  for(const x of doors) {
    const other=doors[doors.indexOf(x)^1]
    for(const offset of [-.24,0,.24]) {
      const z=-.90+offset*.70
      trace('car '+x,[[x+offset,1],[x+offset,z],[other+offset,z],[other+offset,1]],1)
    }
  }

  assert.equal(carriage.removed,64)
  for(const z of [-1.01,-.90,-.79]){
    const path=[[-.8,1],[-.8,z],[-11.3,z],[-11.3,1]]
    trace('gangway west',path,1)
    trace('gangway east',[...path].reverse(),1)
  }

  let minimum=Infinity, count=0
  const results=new Map(), tri=new Triangle(), near=new Vector3(), offset=new Vector3()
  for(const points of samples.values()) count+=points.length
  const rail=createRail()
  rail.update(service(5))
  function check(mesh,matrix) {
    const pos=mesh.geometry.attributes.position, idx=mesh.geometry.index
    function vertex(v,i) { v.fromBufferAttribute(pos,idx?idx.getX(i):i).applyMatrix4(matrix).add(offset) }
    for(let i=0;i<(idx?.count??pos.count);i+=3){
      vertex(tri.a,i)
      vertex(tri.b,i+1)
      vertex(tri.c,i+2)
      const {a,b,c}=tri
      const ymax=Math.max(a.y,b.y,c.y), ymin=Math.min(a.y,b.y,c.y)
      if(ymax<1.8 || ymin>22)continue
      const x0=Math.floor(Math.min(a.x,b.x,c.x)-.3),x1=Math.floor(Math.max(a.x,b.x,c.x)+.3)
      const z0=Math.floor(Math.min(a.z,b.z,c.z)-.3),z1=Math.floor(Math.max(a.z,b.z,c.z)+.3)
      if(z0>72 || z1< -2 || x1< -14 || x0>30)continue
      for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){
        const bucket=samples.get(key(x,z))
        if(!bucket) continue
        for(const {id,p} of bucket){
          if (p.y<ymin-.3 || p.y>ymax+.3) continue
          const dist=tri.closestPointToPoint(p,near).distanceTo(p)
          if(dist<minimum)minimum=dist
          if(dist<r && (!results.has(mesh.name)||results.get(mesh.name).dist>dist)) {
            results.set(mesh.name,{id,dist,point:p.toArray()})
          }
        }
      }
    }
  }
  world.traverse(mesh=>{
    if(!mesh.isMesh) return
    let obj=mesh
    while(obj.parent && obj.parent!==world) obj=obj.parent
    offset.set(0,0,0)
    if(/^Train_(Door|Step)_/.test(obj.name)) offset.copy(rail.parent(obj.name).position)
    check(mesh,mesh.matrixWorld)
  })
  const transform=new Matrix4()
  shrine.updateWorldMatrix(true,true)
  offset.set(0,0,0)
  for(const mesh of shrine.children) for(let i=0;i<mesh.count;i++) {
    mesh.getMatrixAt(i,transform)
    check(mesh,transform.premultiply(mesh.matrixWorld))
  }
  console.log('Path samples:',count,'minimum clearance (m):',minimum.toFixed(4))
  assert.ok(results.size===0,JSON.stringify([...results.entries()].slice(0,10)))
})

test('Station edge conditions near clock, guy wire, sign, railings and tree',()=>{
  // Scan legal camera positions close to every station triangle at eye height,
  // including the partially overlapping plaza and its raised ticket landing.
  const eye=new Vector3(), nearest=new Vector3(), tri=new Triangle()
  const margin=.14
  let count=0,minimum=Infinity,closest=''
  world.traverse(mesh=>{
    if (!mesh.isMesh || !/^(Station_|Platform_|UtilityPole_|Catenary_|Sakura_FG|Env_Left)/.test(mesh.name)) return
    const pos=mesh.geometry.attributes.position,idx=mesh.geometry.index
    const vertex=(p,i)=>p.fromBufferAttribute(pos,idx?idx.getX(i):i).applyMatrix4(mesh.matrixWorld)
    for(let i=0;i<(idx?.count??pos.count);i+=3) {
      const {a,b,c}=tri
      vertex(a,i);vertex(b,i+1);vertex(c,i+2)
      if(Math.max(a.y,b.y,c.y)<2.16-margin || Math.min(a.y,b.y,c.y)>2.33+margin)continue
      const x0=Math.max(-16,Math.min(a.x,b.x,c.x)-margin),x1=Math.min(16,Math.max(a.x,b.x,c.x)+margin)
      const z0=Math.max(.23,Math.min(a.z,b.z,c.z)-margin),z1=Math.min(13,Math.max(a.z,b.z,c.z)+margin)
      for(let z=z0;z<=z1;z+=.04)for(let x=x0;x<=x1;x+=.04) {
        const h=ground.stand(x,z)
        if(!Number.isFinite(h))continue
        eye.set(x,h+1.56,z)
        count++
        const dist=tri.closestPointToPoint(eye,nearest).distanceTo(eye)
        if(dist<minimum) {minimum=dist;closest=mesh.name+' @ '+eye.toArray().map(n=>n.toFixed(2)).join(',')}
      }
    }
  })
  console.log('Station eye/face pairs:',count,'minimum sampled distance (m):',minimum.toFixed(4),closest)
  assert.ok(count>20000 && minimum>=margin,closest)
})
