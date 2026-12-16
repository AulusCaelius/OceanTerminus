// Verify the forest lift preserves each baked vertex and recheck low eaves,
// canopy and foundations independently of the motor's collision triangles.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Matrix4, Raycaster, Scene, Triangle, Vector3 } from '../../realtime/node_modules/three/build/three.module.js'
import { prepareForest, addShrineSteps } from '../../realtime/src/explore/index.ts'
import { buildGround } from '../../realtime/src/explore/ground.ts'
import { load, shrineRoute } from './load.mjs'

const {world}=await load(false)
const records=[]
world.traverse(obj=>{
  if (!obj.isMesh) return
  const {geometry}=obj,pos=geometry.attributes.position
  // GLB can store an interleaved view. Reading through the attribute mirrors the bake.
  const before=/^Enoshima_(Woods_|AccentSakura_)/.test(obj.name)
    ? Float32Array.from({length:pos.count*3},(_,i)=>pos.getComponent(Math.floor(i/3),i%3)) : null
  records.push({obj,name:obj.name,pos,count:pos.count,index:geometry.index.array.slice(),before})
})
const forest=prepareForest(world)
const ground=buildGround(world)
const shrine=addShrineSteps(new Scene(),ground)

// Reconstruct connected sets directly from the untouched index stream, then
// check each root individually. Total untouched vertex counts can hide a missed tree.
function inspectParts({before,index,pos,name}) {
  const parent=Int32Array.from({length:pos.count},(_,i)=>i)
  function root(i) {
    while(i!==parent[i]) i=parent[i]
    return i
  }
  for(let i=0;i<index.length;i+=3){
    const a=root(index[i])
    parent[root(index[i+1])]=a
    parent[root(index[i+2])]=a
  }
  const parts=new Map()
  for(let i=0;i<pos.count;i++){
    const id=root(i),y=before[3*i+1],dy=pos.getY(i)-y
    const info=parts.get(id)??{lo:y,hi:y,baseLift:dy,dy}
    if(y<info.lo){info.lo=y;info.baseLift=dy}
    info.hi=Math.max(info.hi,y)
    if(!name.endsWith('_Trunks')) assert.ok(Math.abs(dy-info.dy)<.00001,'lobe distortion')
    parts.set(id,info)
  }
  if(!name.endsWith('_Trunks'))return 0
  const stems=[...parts.values()].filter(p=>p.hi-p.lo>1.7)
  for(const stem of stems)assert.equal(stem.baseLift,0,'a tree was lifted off the ground')
  return stems.length
}

test('Forest lift preserves GLB node order, triangle indices and planar positions',()=>{
  const after=[]
  world.traverse(obj=>{if(obj.isMesh)after.push(obj)})
  assert.equal(after.length,records.length)
  let moved=0,base=0,vertices=0,roots=0
  for(let i=0;i<after.length;i++){
    const {obj,name,pos,count,index,before}=records[i]
    assert.ok(obj===after[i] && name===obj.name)
    assert.ok(pos===obj.geometry.attributes.position && pos.count===count,name)
    assert.deepEqual(obj.geometry.index.array,index,name)
    vertices+=count
    if(!before)continue
    roots+=inspectParts(records[i])
    for(let j=0;j<count;j++){
      assert.equal(pos.getX(j),before[j*3])
      assert.equal(pos.getZ(j),before[j*3+2])
      const dy=pos.getY(j)-before[j*3+1]
      assert.ok(dy>=0 && dy<=(name.includes('Woods') ? 1.35001 : 3.2))
      if(dy>0)moved++
      else if(name.endsWith('_Trunks'))base++
    }
  }
  assert.ok(prepareForest(world)===forest,'repeat invocation moved trees a second time')
  assert.equal(roots,197)
  assert.equal(forest.trees.length,192)
  for(const t of forest.trees){
    assert.ok(t.radius>0 && t.top>t.y && Number.isFinite(t.y),'tree support or crown lost')
  }
  assert.ok(moved>0 && base>=192*6)
  console.log('Forest:',forest.raised,'of',forest.trees.length,'raised,',moved,'lifted vertices,',
    base,'trunk vertices untouched,',vertices,'indexed bake positions')
})

function survey(x0,z0,w,h,step,margin,{world:sceneWorld,ground:surface,shrine:steps}={world,ground,shrine}) {
  const heights=new Float32Array(w*h)
  let legal=0,pairs=0,minimum=Infinity,closest='',leafMinimum=Infinity
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const y=surface.stand(x0+step*i,z0+step*j)
    if(Number.isFinite(y)){heights[j*w+i]=y+1.56;legal++}
  }
  const tri=new Triangle(),eye=new Vector3(),nearest=new Vector3()
  const issues=new Map()
  function check(mesh,matrix){
    const pos=mesh.geometry.attributes.position,idx=mesh.geometry.index
    const vertex=(p,i)=>p.fromBufferAttribute(pos,idx?idx.getX(i):i).applyMatrix4(matrix)
    for(let k=0;k<(idx?.count??pos.count);k+=3){
      const {a,b,c}=tri
      vertex(a,k);vertex(b,k+1);vertex(c,k+2)
      const ymin=Math.min(a.y,b.y,c.y)-margin,ymax=Math.max(a.y,b.y,c.y)+margin
      if(ymax<1.6)continue
      const left=Math.max(0,Math.ceil((Math.min(a.x,b.x,c.x)-x0-margin)/step))
      const right=Math.min(w-1,Math.floor((Math.max(a.x,b.x,c.x)-x0+margin)/step))
      const front=Math.max(0,Math.ceil((Math.min(a.z,b.z,c.z)-z0-margin)/step))
      const back=Math.min(h-1,Math.floor((Math.max(a.z,b.z,c.z)-z0+margin)/step))
      for(let j=front;j<=back;j++)for(let i=left;i<=right;i++) {
        const y=heights[j*w+i]
        if(!y || y<ymin || y>ymax)continue
        eye.set(x0+i*step,y,z0+j*step)
        const d=tri.closestPointToPoint(eye,nearest).distanceTo(eye)
        pairs++
        if(mesh.name.startsWith('Enoshima_Woods_') && !mesh.name.endsWith('Trunks')) leafMinimum=Math.min(leafMinimum,d)
        if(d<minimum){minimum=d;closest=mesh.name+' / '+eye.toArray().map(t=>t.toFixed(2)).join(',')}
        if(d<.1) {
          const issue=issues.get(mesh.name)??{d:Infinity,count:0}
          issue.count++
          if(d<issue.d){issue.d=d;issue.p=eye.toArray()}
          issues.set(mesh.name,issue)
        }
      }
    }
  }
  sceneWorld.traverse(mesh=>{
    if(!mesh.isMesh)return
    let obj=mesh
    while(obj.parent && obj.parent!==sceneWorld)obj=obj.parent
    if(obj.name.startsWith('Enoshima_'))check(mesh,mesh.matrixWorld)
  })
  steps.updateWorldMatrix(true,true)
  const transform=new Matrix4()
  for(const mesh of steps.children)for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,transform)
    check(mesh,transform.premultiply(mesh.matrixWorld))
  }
  console.log('Grid',step,'m:',legal,'valid positions,',pairs,'near face pairs, minimum m',minimum.toFixed(4),
    closest,'/ canopy m',leafMinimum.toFixed(4))
  if(issues.size)console.log(JSON.stringify([...issues]))
  assert.ok(minimum>=.1,closest)
  return {legal,leafMinimum}
}

test('Full production island, upper canopy, western promenade and reef clearance',async()=>{
  const scene=await load()
  const {legal,leafMinimum}=survey(-108,3,1800,1280,.1,.28,scene)
  assert.ok(legal>800000 && leafMinimum>.20)
})

test('Island eye clearance around low roofs, forest, harbour and shrine stair',()=>{
  const {legal,leafMinimum}=survey(-108,3,1800,1280,.1,.28)
  assert.ok(legal>800000 && leafMinimum>.20)
})

test('Sea Candle hillside, canopy and terrace at 5 cm resolution',()=>{
  const {legal,leafMinimum}=survey(-95,69,680,680,.05,.35)
  assert.ok(legal>100000 && leafMinimum>=.2)
  assert.ok(Math.abs(ground.stand(-78,75)+1.56-14.294)<.01)
})

test('Shrine approach, lanterns, railings and sanctuary at 2.5 cm resolution',()=>{
  const {legal}=survey(-12,66,720,560,.025,.2)
  assert.ok(legal>10000)
})

// Sample each registered tread's visible top, buried structural core and the
// pre-extension terrain independently of the analytical foot heights.
test('Thirty risers have rendered capstones, mortar and foundations reaching the slope',()=>{
  const initial=buildGround(world,true)
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,.8)
  const route=shrineRoute()
  const positions=[]
  let prev=ground.height(...route[0])
  for(let j=1;j<route.length;j++){
    const [x,z]=route[j-1],[tx,tz]=route[j],n=Math.ceil(Math.hypot(tx-x,tz-z)/.01)
    for(let i=1;i<=n;i++){
      const cx=x+(tx-x)*i/n,cz=z+(tz-z)*i/n,y=ground.height(cx,cz)
      if(y>prev+.15)positions.push([x+(tx-x)*(i+9)/n,z+(tz-z)*(i+9)/n,y])
      prev=y
    }
  }
  assert.equal(positions.length,30)
  shrine.updateWorldMatrix(true,true)
  for(const [x,z,y] of positions){
    ray.ray.origin.set(x,y+.3,z)
    const hits=ray.intersectObject(shrine).map(h=>h.point.y)
    for(const height of [y,y-.0485,y-.09]){
      assert.ok(hits.some(h=>Math.abs(h-height)<.0001),'missing tread or core at '+[x,z,y].join(','))
    }
    assert.ok(initial.height(x,z)>11.5,'foundation does not meet hill at '+[x,z,y].join(','))
  }
})
