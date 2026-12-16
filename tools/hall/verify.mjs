import {GLTFLoader} from '../../realtime/node_modules/three/examples/jsm/loaders/GLTFLoader.js'
import {Vector3,Matrix4,DoubleSide,Raycaster} from '../../realtime/node_modules/three/build/three.module.js'
import {readFileSync as read,writeFileSync as write,existsSync as exists,renameSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

const tag=process.argv[2]||'v1'
assert(/^[a-zA-Z0-9_-]+$/.test(tag))
const path=p=>new URL('../../'+p,import.meta.url)
const digest=b=>createHash('sha256').update(b).digest('hex')
const native=read(path('blender_work/Hall-'+tag+'.blend'))
const file=read(path('exports/hall/hall-'+tag+'.glb'))
const expected=['Floor','Furniture','Hour','Lamps','Minute','Timber','Warm'].map(s=>'Hall_'+s)
const report={tag,blendSHA256:digest(native),glbSHA256:digest(file),bytes:file.length,
  triangles:0,vertices:0,zeroArea:0,normalError:0,parts:{},clearRays:0,floorRays:0,labels:{}}
const {scene}=await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'')
scene.updateMatrixWorld(true)
assert.deepEqual(scene.children.map(o=>o.name).sort(),expected)
const [a,b,c]=[new Vector3(),new Vector3(),new Vector3()]
const rounded=v=>v.toArray().map(x=>+x.toFixed(5))
for(const mesh of scene.children) {
  assert(mesh.isMesh && mesh.matrixWorld.equals(new Matrix4()))
  assert(mesh.material.vertexColors && mesh.material.side===DoubleSide)
  assert(mesh.material.name===mesh.name+'_Paint' && mesh.material.color.getHex()===0xffffff)
  const g=mesh.geometry
  const {position,normal,color}=g.attributes
  assert(position.count===normal.count && position.count===color.count && color.itemSize===3)
  assert(g.index && g.index.count%3===0)
  for(let i=0;i<position.count;i++) {
    const d=Math.abs(a.fromBufferAttribute(normal,i).length()-1)
    assert(d<.0001,mesh.name+' non-unit normal')
    report.normalError=Math.max(report.normalError,d)
    assert(a.fromBufferAttribute(color,i).toArray().every(v=>v>=0 && v<=1))
  }
  for(let i=0;i<g.index.count;i+=3) {
    a.fromBufferAttribute(position,g.index.getX(i))
    b.fromBufferAttribute(position,g.index.getX(i+1))
    c.fromBufferAttribute(position,g.index.getX(i+2))
    const area=b.sub(a).cross(c.sub(a)).length()
    assert(Number.isFinite(area))
    if(area<1e-11) report.zeroArea++
  }
  g.computeBoundingBox()
  const {min,max}=g.boundingBox
  report.parts[mesh.name]={vertices:position.count,triangles:g.index.count/3,lower:rounded(min),upper:rounded(max)}
  report.vertices+=position.count
  report.triangles+=g.index.count/3
}
assert(report.triangles<28000 && !report.zeroArea)
const ray=new Raycaster()
function cast(origin,dir,distance) {
  ray.set(origin,dir)
  ray.far=distance
  return ray.intersectObjects(scene.children,false)[0]
}
for(const x of [.181,.25,.40,.60,.79,.835,.885,.938,1.05,1.19,1.30,1.49,1.62,1.715,1.765,1.90,2.02,2.169]) {
  // Only the facade openings extend beyond the room. Avoid treating the
  // lower aprons of the ticket windows as walking area.
  const start=x>.88 && x<1.72 ? 4.025 : 4.205
  const end=x>.60 && x<2.00 ? 8.55 : 8.395
  for(const y of [.825,1.08,1.32,1.68,1.95,2.18,2.38,2.52,2.61,2.679]) {
    const hit=cast(a.set(x,y,start),b.set(0,0,1),end-start)
    assert(!hit,'Passage blocked '+JSON.stringify(hit?.point))
    report.clearRays++
  }
  for(let i=0;i<=16;i++) {
    const z=4.205+4.19*i/16
    const floor=cast(a.set(x,2.38,z),b.set(0,-1,0),1.59)
    assert(floor && floor.object.name==='Hall_Floor' && Math.abs(floor.point.y-.82)<.0025)
    report.floorRays++
  }
}
for(const [name,origin,normal,w,h] of [
  ['poster1',[-.841,2.18,5.24],[1,0,0],.606,.818],
  ['poster2',[-.841,2.18,6.08],[1,0,0],.606,.818],
  ['schedule',[-.841,2.18,7.31],[1,0,0],1.116,.818],
  ['tickets',[2.205,2.655,6.30],[-1,0,0],1.062,.196],
  ['platform',[1.30,2.82,4.235],[0,0,1],.970,.152],
  ['market',[1.30,2.82,8.365],[0,0,-1],.970,.152]]) {
  const n=new Vector3(...normal),u=new Vector3(0,1,0).cross(n)
  let gap=Infinity
  for(const i of [-.5,0,.5]) for(const j of [-.5,0,.5]) {
    const p=new Vector3(...origin).addScaledVector(n,.03).addScaledVector(u,i*w)
    p.y+=j*h
    const board=cast(p,n.clone().negate(),.055)
    assert(board && board.distance>.033,name+' mounting offset insufficient '+board?.distance)
    gap=Math.min(gap,board.distance-.03)
  }
  report.labels[name]={origin,normal,w,h,gap:+gap.toFixed(5)}
}
const log=path('validation/hall/verified-'+tag+'.json')
const data=JSON.stringify(report,null,2)+'\n'
if(!exists(log)) write(log,data,{flag:'wx'})
const previous=JSON.parse(read(log))
assert(previous.glbSHA256===report.glbSHA256 && previous.blendSHA256===report.blendSHA256)
if(process.argv.includes('--publish')) {
  const live=path('realtime/public/assets/hall.glb')
  if(exists(live) && !read(live).equals(file)) {
    const old=read(live)
    const archive=path('exports/hall/previous-'+digest(old).slice(0,12)+'.glb')
    if(!exists(archive)) write(archive,old,{flag:'wx'})
    assert(read(archive).equals(old))
  }
  if(!exists(live) || !read(live).equals(file)) {
    const temp=path('exports/hall/.publish-'+process.pid+'.glb')
    write(temp,file,{flag:'wx'})
    renameSync(temp,live)
  }
  assert(read(live).equals(file))
}
console.log(data)
