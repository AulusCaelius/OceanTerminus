// Use the application loader to verify final coordinates, contact heights and vertex colour.
import {GLTFLoader} from '../../realtime/node_modules/three/examples/jsm/loaders/GLTFLoader.js'
import {Vector3, Matrix4, DoubleSide} from '../../realtime/node_modules/three/build/three.module.js'
import {readFileSync as read,writeFileSync as write,existsSync as exists,renameSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

const tag=process.argv[2] || 'v1'
assert(/^[a-zA-Z0-9_-]+$/.test(tag))
const path=p=>new URL('../../'+p,import.meta.url)
const digest=b=>createHash('sha256').update(b).digest('hex')
const native=read(path('blender_work/Harbour-'+tag+'.blend'))
const file=read(path('exports/props/harbour-'+tag+'.glb'))
const expected=['Harbour_Bicycle','Harbour_Boat','Harbour_Gear','Harbour_Truck']
const report={tag,blendSHA256:digest(native),glbSHA256:digest(file),bytes:file.length,
  triangles:0,vertices:0,zeroArea:0,normalError:0,parts:{}}
const {scene}=await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'')
assert.deepEqual(scene.children.map(o=>o.name).sort(),expected)
const [a,b,c]=[new Vector3(),new Vector3(),new Vector3()]
const rounded=v=>v.toArray().map(x=>+x.toFixed(5))
for(const mesh of scene.children) {
  assert(mesh.isMesh && mesh.matrix.equals(new Matrix4()))
  assert(mesh.material.vertexColors && mesh.material.side===DoubleSide)
  assert.equal(mesh.material.color.getHex(),0xffffff)
  const g=mesh.geometry
  const {position,normal,color}=g.attributes
  assert(position.count===normal.count && position.count===color.count && color.itemSize===3)
  assert(g.index && g.index.count%3===0)
  const palette=new Set()
  for(let i=0;i<position.count;i++) {
    const n=a.fromBufferAttribute(normal,i)
    const err=Math.abs(n.length()-1)
    assert(err<.0001)
    report.normalError=Math.max(report.normalError,err)
    const rgb=a.fromBufferAttribute(color,i).toArray()
    assert(rgb.every(v=>v>=0 && v<=1))
    palette.add(rgb.join(','))
  }
  for(let i=0;i<g.index.count;i+=3) {
    a.fromBufferAttribute(position,g.index.getX(i))
    b.fromBufferAttribute(position,g.index.getX(i+1))
    c.fromBufferAttribute(position,g.index.getX(i+2))
    const twiceArea=b.sub(a).cross(c.sub(a)).length()
    assert(Number.isFinite(twiceArea))
    if(twiceArea<1e-11) report.zeroArea++
  }
  g.computeBoundingBox()
  const {min,max}=g.boundingBox
  const lower=rounded(min),upper=rounded(max)
  const size=rounded(max.clone().sub(min))
  const paletteCount=palette.size
  assert(paletteCount>=12)
  report.parts[mesh.name]={vertices:position.count,triangles:g.index.count/3,lower,upper,size,paletteCount}
  report.vertices+=position.count
  report.triangles+=g.index.count/3
  const ground={Harbour_Bicycle:0,Harbour_Gear:0,Harbour_Boat:-.26,Harbour_Truck:.59}[mesh.name]
  assert(Math.abs(min.y-ground)<1e-5)
  if(mesh.name==='Harbour_Bicycle') {
    assert(Math.abs(size[0]-1.78)<.04)
    for(const x of [-.535,.535]) {
      let gap=Infinity
      for(let i=0;i<position.count;i++) gap=Math.min(gap,a.fromBufferAttribute(position,i).distanceTo(new Vector3(x,0,0)))
      assert(gap<.001)
    }
  }
}
assert(report.triangles<40000 && !report.zeroArea)
const log=path('validation/props/verified-'+tag+'.json')
const data=JSON.stringify(report,null,2)+'\n'
if(!exists(log)) write(log,data,{flag:'wx'})
assert.equal(JSON.parse(read(log)).glbSHA256,report.glbSHA256)
if(process.argv.includes('--publish')) {
  const live=path('realtime/public/assets/harbour.glb')
  if(exists(live) && !read(live).equals(file)) {
    const old=read(live)
    const backup=path('exports/props/previous-'+digest(old).slice(0,12)+'.glb')
    if(!exists(backup)) write(backup,old,{flag:'wx'})
    assert(read(backup).equals(old))
  }
  if(!exists(live) || !read(live).equals(file)) {
    const temp=path('exports/props/.publish-'+process.pid+'.glb')
    write(temp,file,{flag:'wx'})
    renameSync(temp,live)
  }
  assert(read(live).equals(file))
}
console.log(data)
