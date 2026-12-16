// Independent read-only alignment check against the v4 quay, not just its source constants.
import {GLTFLoader} from '../../realtime/node_modules/three/examples/jsm/loaders/GLTFLoader.js'
import {MeshoptDecoder} from '../../realtime/node_modules/three/examples/jsm/libs/meshopt_decoder.module.js'
import {Vector3,Raycaster} from '../../realtime/node_modules/three/build/three.module.js'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

const tag=process.argv[2]||'v1'
assert(/^[a-zA-Z0-9_-]+$/.test(tag))
const path=p=>new URL('../../'+p,import.meta.url)
const report={tag,sha256:{},tires:[],masts:[],mooring:[]}
async function load(name) {
  const buf=read(path('realtime/public/assets/'+name))
  report.sha256[name]=createHash('sha256').update(buf).digest('hex')
  const glb=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength),'')
  glb.scene.updateMatrixWorld(true)
  return glb.scene
}
const origin=await load('ocean.glb'), update=await load('harbour.glb')
assert.equal(report.sha256['harbour.glb'],JSON.parse(read(path('validation/props/verified-'+tag+'.json'))).glbSHA256)
const truck=update.getObjectByName('Harbour_Truck')
const boats=update.getObjectByName('Harbour_Boat')
const quay=origin.getObjectByName('Enoshima_Breakwater_Harbor')
const oldBoats=origin.getObjectByName('Enoshima_Harbor_Boats')
const oldTruck=origin.getObjectByName('Enoshima_Harbor_KeiTruck')
assert(truck && oldTruck && boats && oldBoats && quay)
const world=(cx,cz,yaw,x,z)=>{
  const a=yaw*Math.PI/180
  return [cx+x*Math.cos(a)-z*Math.sin(a),cz-x*Math.sin(a)-z*Math.cos(a)]
}
const down=new Vector3(0,-1,0)
const ray=new Raycaster()
const round=n=>+n.toFixed(5)
const height=(o,x,z)=>{
  ray.set(new Vector3(x,5,z),down)
  const hits=ray.intersectObject(o,true)
  assert(hits.length,'No match at '+[x,z])
  return round(hits[0].point.y)
}
const p=new Vector3()
function distance(mesh,x,y,z) {
  const pos=mesh.geometry.attributes.position
  let d=Infinity
  const sample=new Vector3(x,y,z)
  for(let i=0;i<pos.count;i++) d=Math.min(d,p.fromBufferAttribute(pos,i).distanceTo(sample))
  return round(d)
}
for(const i of [-.98,1.02]) for(const j of [-.677,.677]) {
  const [x,z]=world(21.8,10.8,24,i,j)
  const ground=height(quay,x,z)
  const corner=world(21.8,10.8,24,i,j+Math.sign(j)*.068)
  const gap=distance(truck,corner[0],ground,corner[1])
  assert(gap<.0001)
  report.tires.push({x:round(x),z:round(z),ground,gap})
}
for(const [cx,cz,yaw,b1,b2] of [[20.4,5.2,78,18.8,22.5],[39.4,5.6,108,38.5,43],
    [-20.8,7,-14,-23.5,-18.5],[-26.8,7.2,8,-29,-23.5]]) {
  const [x,z]=world(cx,cz,yaw,.1,0)
  const before=height(oldBoats,x,z), after=height(boats,x,z)
  assert(Math.abs(before-after)<.0001 && before===3.05)
  report.masts.push({x:round(x),z:round(z),before,after})
  for(const bx of [b1,b2]) {
    const bollardTop=height(quay,bx,8.95)
    const closestCord=distance(boats,bx,.919,8.95)
    assert(Math.abs(bollardTop-.99)<.0001 && Math.abs(closestCord-.0155)<.0001)
    report.mooring.push({x:bx,z:8.95,bollardTop,closestCord})
  }
}
let hullGap=Infinity
const pos=boats.geometry.attributes.position
for(let i=0;i<pos.count;i++) {
  p.fromBufferAttribute(pos,i)
  if(p.y>.56) continue
  const lip=p.x<0?8.50:8.52
  hullGap=Math.min(hullGap,lip-p.z)
  if(p.x>0) hullGap=Math.min(hullGap,Math.max(24.41-p.x,p.x-35.59))
}
assert(hullGap>.02)
report.lowHullGap=round(hullGap)
const json=JSON.stringify(report,null,2)+'\n'
write(path('validation/props/berths-'+tag+'.json'),json)
console.log(json)
