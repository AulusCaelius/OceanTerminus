// Build byte visibility in exactly the GLTFLoader vertex order. No source mesh is edited.
import { GLTFLoader } from '../../realtime/node_modules/three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from '../../realtime/node_modules/three/examples/jsm/libs/meshopt_decoder.module.js'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { readFileSync as read, writeFileSync as write, existsSync, mkdirSync, mkdtempSync, readdirSync, renameSync, rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { endianness } from 'node:os'
import assert from 'node:assert/strict'

const {positionals, values} = parseArgs({allowPositionals:true, options:{
  rays:{type:'string',default:'64'}, jobs:{type:'string',default:'3'}, publish:{type:'boolean'}, reuse:{type:'boolean'}
}})
const tag = positionals[0] || 'v4'
const rays = Number(values.rays), jobs = Number(values.jobs)
assert(positionals.length<=1 && /^[a-zA-Z0-9_-]+$/.test(tag))
assert(Number.isInteger(rays) && rays>=8 && rays<=512)
assert(Number.isInteger(jobs) && jobs>=1 && jobs<=8)
assert.equal(endianness(),'LE')
const path = name => fileURLToPath(new URL('../../'+name,import.meta.url))
const sha = b => createHash('sha256').update(b).digest('hex')
const bytes = a => Buffer.from(a.buffer,a.byteOffset,a.byteLength)
const words = (...ints) => bytes(Uint32Array.from(ints))
const elapsed = start => Number(((performance.now()-start)/1e3).toFixed(3))
const start = performance.now()
const archive = read(path('exports/versions/ocean-'+tag+'-meshopt.glb'))
const hash = sha(archive)
const checkModel = () => assert.equal(sha(read(path('realtime/public/assets/ocean.glb'))),hash,'Live GLB is a different revision')
if(values.publish) checkModel()
const glb = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  .parseAsync(archive.buffer.slice(archive.byteOffset,archive.byteOffset+archive.length),'')
const json = glb.parser.json
const header = {version:1,sha256:hash,meshes:{}}
const streams = []
const chunks = []
const skipped = new Set()
const groups = ['environment','train','doors','steps']
let total = 0
glb.scene.updateMatrixWorld(true)
for(const obj of glb.scene.children) {
  const name = obj.name
  const node = json.nodes.find(n=>n.name===name)
  assert(node && !Object.hasOwn(header.meshes,name), 'Unknown or duplicate node '+name)
  const prims = json.meshes[node.mesh].primitives
  const meshes = obj.isMesh ? [obj] : obj.children
  assert.equal(meshes.length,prims.length)
  const slices = header.meshes[name] = []
  const group = name.startsWith('Train_Door_') ? 2 : name.startsWith('Train_Step_') ? 3 : name.startsWith('Train_') ? 1 : 0
  for(const [i,mesh] of meshes.entries()) {
    const material = mesh.material
    const key = material.name
    const p = prims[i]
    const geometry = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld)
    const {position,normal} = geometry.attributes
    const index = geometry.index
    assert.equal(json.materials[p.material].name,key)
    assert.equal(json.accessors[p.attributes.POSITION].count,position.count)
    assert.equal(json.accessors[p.attributes.NORMAL].count,normal.count)
    assert.equal(json.accessors[p.indices].count,index.count)
    assert(position.count===normal.count && index.count%3===0 && position.itemSize===3 && normal.itemSize===3)
    assert(position.array instanceof Float32Array && normal.array instanceof Float32Array)
    assert(!position.isInterleavedBufferAttribute && !normal.isInterleavedBufferAttribute)
    // Keep glass, fake lighting, moving boats and cloth out of the blocker set.
    // Wheels are rotationally symmetric blockers, with no fixed shadow painted on them.
    const skip = material.transparent || /Glass|Foam|Wake|Glow|ContactAO|SleeperAO/i.test(key) ||
      /Sailboats|Harbor_Boats|_Noren|FloretCards|_Glow|InteriorGlow|ShopGlow/.test(name)
    const flags = skip ? 0 : name.startsWith('Train_Wheel_') ? 2 : 3
    if(skip) skipped.add(key)
    streams.push(words(group,flags,position.count,index.count),
                 bytes(position.array),bytes(normal.array),bytes(Uint32Array.from(index.array)))
    slices.push([total,position.count])
    chunks.push({name,group,flags,offset:total,count:position.count,triangles:index.count/3})
    total+=position.count
  }
}
assert.equal(Object.keys(header.meshes).length,json.nodes.length)
const work = path('exports/ao')
mkdirSync(work,{recursive:true})
const tmp = mkdtempSync(work+'/bake-')
const geometryTime = elapsed(start)
const compiler = process.env.CXX || 'clang++'
const stats = (raw,predicate) => {
  let count=0, sum=0, casters=0, receivers=0
  const bins = new Uint32Array(256)
  for(const chunk of chunks.filter(predicate)) {
    const {offset,count:n,flags,triangles}=chunk
    count+=n
    if(flags&1) receivers+=n
    if(flags&2) casters+=triangles
    for(let i=offset;i<offset+n;i++) {
      bins[raw[i]]++
      sum+=raw[i]
      if(!(flags&1)) assert.equal(raw[i],255)
    }
  }
  assert(count>0)
  function percentile(q) {
    let n = Math.floor(q*(count-1))
    for(let i=0;i<256;i++) if((n-=bins[i])<0) return i
    throw Error('Empty distribution')
  }
  return {count,receivers,blockerTriangles:casters,mean:+(sum/count).toFixed(2),
          min:percentile(0),p01:percentile(.01),p10:percentile(.1),median:percentile(.5),
          p90:percentile(.90),p99:percentile(.99),max:percentile(1)}
}
const id = 'occlusion-'+tag+'-s'+rays
const dir = path('exports/versions')
const target = dir+'/'+id+'.bin'
const log = path('validation/blender/'+id+'.json')
function publish(result) {
  checkModel()
  const live = path('realtime/public/assets/occlusion.bin')
  if(existsSync(live)) {
    const previous=read(live)
    if(previous.equals(result)) return
    const known=readdirSync(dir).some(f=> f.endsWith('.bin') && read(dir+'/'+f).equals(previous))
    if(!known) write(dir+'/previous-'+sha(previous).slice(0,12)+'.bin',previous,{flag:'wx'})
  }
  write(tmp+'/ready',result)
  renameSync(tmp+'/ready',live)
  assert(read(live).equals(result))
}
function reuse() {
  const result = read(target)
  const report = JSON.parse(read(log))
  assert.equal(sha(result),report.visibilitySHA256)
  assert.equal(result.length,4+result.readUInt32LE(0)+total)
  assert.deepEqual(JSON.parse(result.toString('utf8',4,4+result.readUInt32LE(0))),header)
  if(values.publish) publish(result)
  console.log('Verified cached visibility',report.visibilitySHA256)
}
function bakeVisibility() {
  write(tmp+'/geo',Buffer.concat([words(chunks.length),...streams]))
  const t1 = performance.now()
  execFileSync(compiler,['-O3','-ffp-contract=off','-std=c++17','-pthread','-Wall','-Wextra',
    path('tools/blender/occlusion.cpp'),'-o',tmp+'/visibility'],{stdio:'inherit'})
  const compile = elapsed(t1)
  const t2 = performance.now()
  console.log({tag,rays,jobs,geometryTime,compile,total})
  execFileSync('nice',['-n','8',tmp+'/visibility',tmp+'/geo',tmp+'/raw',String(rays),String(jobs)],{stdio:'inherit'})
  const bake = elapsed(t2)
  const raw = read(tmp+'/raw')
  assert.equal(raw.length,total)
  const meta = Buffer.from(JSON.stringify(header),'utf8')
  const result = Buffer.concat([words(meta.length),meta,raw])
  const measured = stats(raw,()=>true)
  assert(measured.min<32 && measured.max===255 && measured.mean>40 && measured.mean<255)
  const report = {
    tag,modelSHA256:hash,visibilitySHA256:sha(result),rays,jobs,vertices:total,primitives:chunks.length,
    nodes:Object.keys(header.meshes).length,bytes:result.length,headerBytes:meta.length,
    seconds:{geometry:geometryTime,compile,bake,total:elapsed(start)},
    sampledRays:rays*measured.receivers,all:measured,groups:{},objects:{},skippedMaterials:[...skipped].sort()
  }
  for(const [g,name] of groups.entries()) report.groups[name]=stats(raw,c=>c.group===g)
  for(const name of ['Station_Roof_Main','Station_Main_DoorsWindows','Station_PlatformSign_Frame',
    'Train_Bogie_Frames','Train_Car1_Side_Cream','Train_Car1_Interior_Seats',
    'Enoshima_Town_WallsCedar','Enoshima_Nakamise_Street','Track_Sleepers','Sakura_FG_Trunk'])
    report.objects[name]=stats(raw,c=>c.name===name)
  if(!existsSync(target)) write(target,result,{flag:'wx'})
  assert(read(target).equals(result),'Baked data differs from existing archive. Use a new tag.')
  if(!existsSync(log)) write(log,JSON.stringify(report,null,2)+'\n',{flag:'wx'})
  assert.equal(JSON.parse(read(log)).visibilitySHA256,report.visibilitySHA256)
  if(values.publish) publish(result)
  console.log(JSON.stringify(report,null,2))
}
try {
  if(values.reuse) reuse()
  else bakeVisibility()
} finally {
  rmSync(tmp,{recursive:true,force:true})
}
