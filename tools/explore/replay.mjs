// Independently verify recorded browser eye positions against the current hall
// and rolling stock. Replays only the frames actually present in session.json.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Triangle, Vector3 } from '../../realtime/node_modules/three/build/three.module.js'
import { entranceDoors } from '../../realtime/src/world/doors.ts'
import { createRail } from '../../realtime/src/world/rail.ts'
import { load, loadAsset } from './load.mjs'
import { prepareCarriage } from './carriage.mjs'

const files=process.argv.slice(2)
assert.ok(files.length,'Pass cross or transfer session.json paths')
const {world,ground}=await load()
const {trim}=await prepareCarriage(world)
const hall=await loadAsset('hall.glb')
hall.updateWorldMatrix(true,true)

const station=[],train=[],door=entranceDoors(),rail=createRail()
function add(mesh,list,parent=''){
  mesh.geometry.computeBoundingBox()
  const box=mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld)
  list.push({mesh,box,parent})
}
world.traverse(mesh=>{
  if(!mesh.isMesh)return
  let root=mesh
  while(root.parent && root.parent!==world) root=root.parent
  if(mesh.name.startsWith('Station_Main_DoorsWindows')){
    const p=mesh.geometry.attributes.position,index=mesh.geometry.index
    door.register(p,index.array,0,index.count)
  }
  if(/^(Station_|Platform_)/.test(root.name) && !root.name.startsWith('Station_Main_InteriorGlow'))
    add(mesh,station)
  if(root.name.startsWith('Train_') || root===trim) add(mesh,train,root.name)
})
hall.traverse(mesh=>{if(mesh.isMesh)add(mesh,station)})
const slider=door.bind()
const tri=new Triangle(),p=new Vector3(),closest=new Vector3()
function clearance(eye,list) {
  let min=Infinity
  for(const {mesh,box,parent} of list){
    p.copy(eye)
    if(/^Train_(Door|Step)_/.test(parent))p.sub(rail.parent(parent).position)
    if(box.distanceToPoint(p)>min)continue
    const pos=mesh.geometry.attributes.position,idx=mesh.geometry.index
    const get=(v,i)=>v.fromBufferAttribute(pos,idx ? idx.getX(i) : i).applyMatrix4(mesh.matrixWorld)
    for(let i=0;i<(idx?.count??pos.count);i+=3) {
      get(tri.a,i);get(tri.b,i+1);get(tri.c,i+2)
      min=Math.min(min,tri.closestPointToPoint(p,closest).distanceTo(p))
    }
  }
  return min
}

for(const file of files) {
  const session=JSON.parse(await readFile(file,'utf8'))
  assert.ok(session.passed && !session.events.length,file)
  const eye=new Vector3()
  let gap=Infinity
  if(session.steps && session.legend.includes('hallOpen')){
    let stride=0,error=0,doorGap=Infinity
    for(const [i,[,x,y,z,,,,,,open]] of session.steps.entries()){
      slider.update(eye,true,()=>ground.setHall(open))
      const h=ground.stand(x,z)
      assert.ok(Number.isFinite(h),'blocked at frame '+i)
      error=Math.max(error,Math.abs(y-h-1.56))
      if(i)stride=Math.max(stride,Math.hypot(eye.x-x,eye.z-z))
      const local=Math.abs(x-1.30),edge=.01+.41*open
      const dx=Math.max(0,edge-local,local-edge-.45),dz=Math.max(0,4.016-z,z-4.057)
      doorGap=Math.min(doorGap,Math.hypot(dx,dz))
      gap=Math.min(gap,clearance(eye.set(x,y,z),station))
    }
    console.log(file,session.steps.length,'poses, max stride / eye lag / min panel / min face (m)',
      ...[stride,error,doorGap,gap].map(n=>n.toFixed(4)))
    assert.ok(error<.25 && stride<.6 && doorGap>.229)
  }else if(session.log){
    let crossings=0
    const directions=new Set()
    for(const sample of session.log){
      const service=sample.train
      rail.update(service)
      eye.fromArray(sample.eye)
      eye.x-=service.x
      if(sample.boarded && Math.abs(eye.x+6.025)<.435){
        crossings++
        directions.add(Math.sign(service.speed))
        assert.ok(Math.abs(eye.y-2.44)<.02 && Math.abs(eye.z+.90)<=.1101)
      }
      gap=Math.min(gap,clearance(eye,train))
    }
    console.log(file,session.log.length,'poses, bridge poses',crossings,'min face (m)',gap.toFixed(4))
    const byId=id=>session.log.find(s=>s.id===id)
    if(byId('barrier')&&byId('turn')&&byId('wall')){
      // A one-car trip must touch the shut door, stay aboard around the
      // turnaround and alight at the original entrance. It never uses the bridge.
      assert.equal(crossings,0)
      for(const id of ['board','barrier','turn','inbound','reopen'])assert(byId(id).boarded,id)
      assert.equal(byId('barrier').train.door,0)
      assert(Math.abs(byId('turn').train.x+148)<.01)
      assert(byId('inbound').train.speed>0&&byId('outbound').train.speed<0)
      assert(!byId('alight').boarded&&Math.abs(byId('alight').eye[0]+.8)<.05)
    }else{
      assert.ok(crossings>=2&&directions.has(1)&&directions.has(-1),'expected passage in both directions')
      assert(!byId('16-alight').boarded&&Math.abs(byId('16-alight').eye[0]+5.16)<.05)
    }
  }else throw Error('Expected a cross or transfer capture in '+file)
  assert.ok(gap>.1)
}
