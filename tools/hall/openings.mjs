// Read both delivered files: test the retained v4 glass, old false walls and new clear route.
import {GLTFLoader} from '../../realtime/node_modules/three/examples/jsm/loaders/GLTFLoader.js'
import {MeshoptDecoder} from '../../realtime/node_modules/three/examples/jsm/libs/meshopt_decoder.module.js'
import {Raycaster,Vector3} from '../../realtime/node_modules/three/build/three.module.js'
import {createHash} from 'node:crypto'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import assert from 'node:assert/strict'

const tag=process.argv[2]||'v1'
assert(/^[a-zA-Z0-9_-]+$/.test(tag))
const path=p=>new URL('../../'+p,import.meta.url)
const report={tag,hashes:{},windows:[],axis:[]}
async function load(key) {
  const bytes=read(path('realtime/public/assets/'+key+'.glb'))
  report.hashes[key]=createHash('sha256').update(bytes).digest('hex')
  const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
  scene.updateMatrixWorld(true)
  return scene
}
const old=await load('ocean'),hall=await load('hall')
assert.equal(report.hashes.hall,JSON.parse(read(path('validation/hall/verified-'+tag+'.json'))).glbSHA256)
const front=old.getObjectByName('Station_Main_DoorsWindows'),rear=old.getObjectByName('Station_RearGate_Portal')
const prior=old.getObjectByName('Station_Main_InteriorGlow')
assert(front && rear && prior)
const ray=new Raycaster()
const xyz=(x,y,z)=>new Vector3(x,y,z)
for(const [key,pieces,inward,at] of [
  ['waiting',front,xyz(0,0,1), (u,h)=>xyz(-.835+.93*u,h,3.81)],
  ['ticket-front',front,xyz(0,0,1),(u,h)=>xyz(2.505+.93*u,h,3.81)],
  ['ticket-rear',rear,xyz(0,0,-1),(u,h)=>xyz(2.58+.84*u,h,8.81)],
  ['side-west',front,xyz(1,0,0),(u,h)=>xyz(-1.22,h,4.08+.45*u)],
  ['side-east',front,xyz(-1,0,0),(u,h)=>xyz(3.83,h,7.77+.66*u)]
]) {
  let tested=0,minDistance=Infinity
  for(const u of [.125,.375,.625,.875]) for(const h of [1.693,1.958,2.339]) {
    ray.set(at(u,h),inward)
    const orig=ray.intersectObject(pieces,true)[0]
    assert(orig?.object.material.name==='Station_Mat_Glass','Expected retained glass at '+key+' '+[u,h])
    const next=ray.intersectObject(hall,true)[0]
    const offset=next ? next.distance-orig.distance : Infinity
    assert(offset>.038,'Interior crosses original pane at '+key+' '+[u,h,offset])
    minDistance=Math.min(minDistance,offset)
    tested++
  }
  report.windows.push({key,tested,minDistance:+minDistance.toFixed(5)})
}
for(const x of [.92,1.10,1.30,1.53,1.68]) for(const h of [1.15,1.69,2.16,2.38,2.56]) {
  ray.set(xyz(x,h,8.435),xyz(0,0,-1))
  ray.far=4.29
  const before=ray.intersectObject(prior,true)[0]
  const after=ray.intersectObject(hall,true)[0]
  assert(before && !after)
  report.axis.push({x,h,priorHitZ:+before.point.z.toFixed(4),clearAfter:true})
}
const text=JSON.stringify(report,null,2)+'\n'
write(path('validation/hall/openings-'+tag+'.json'),text)
console.log(report.hashes,report.windows,report.axis.length+' formerly blocked paths clear')
