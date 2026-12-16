// Decode with the same loader as the application. The baseline inventory comes from MCP.
import { Box3, Vector3 } from '../../realtime/node_modules/three/build/three.module.js'
import { GLTFLoader } from '../../realtime/node_modules/three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from '../../realtime/node_modules/three/examples/jsm/libs/meshopt_decoder.module.js'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const tag = process.argv[2] || 'v4'
assert(/^[a-zA-Z0-9_-]+$/.test(tag))
const path = p => new URL('../../'+p,import.meta.url)
const validation = 'validation/blender/'
const json = name => JSON.parse(readFileSync(path(validation+name+'.json'),'utf8'))
const original = json('inventory')
const expected = json('export-'+tag)
const archive = readFileSync(path('exports/versions/ocean-'+tag+'-meshopt.glb'))
if (process.argv.includes('--live')) assert(archive.equals(readFileSync(path('realtime/public/assets/ocean.glb'))))
const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  .parseAsync(archive.buffer.slice(archive.byteOffset,archive.byteOffset+archive.length),'')
scene.updateMatrixWorld(true)
const materials = new Set(), transparent = new Set()
const names = new Set(scene.children.map(o=>o.name))
const omitted = Object.keys(original).filter(k=>['FONT','MESH'].includes(original[k].type) && !names.has(k))
assert.deepEqual(omitted.sort(),expected.excluded)
const report = {
  tag, sha256:createHash('sha256').update(archive).digest('hex'), nodes:names.size,
  comparedBounds:0, maxErrorMetres:0, convertedSigns:0, adjustedSpans:0,
  activeMaterials:0, transparent:[], unusedSourceSlots:[], doors:[], steps:[],
  normals:0, maxNormalError:0, triangles:0, zeroArea:{},
}
const [a,b,c] = [new Vector3(),new Vector3(),new Vector3()]
for (const obj of scene.children) {
  const src=original[obj.name]
  const applied=[]
  obj.traverse(o=>{
    if (!o.isMesh) return
    const {position,normal}=o.geometry.attributes
    const idx=o.geometry.index
    assert(o.material.name && normal.count===position.count && idx.count%3===0)
    applied.push(o.material.name)
    materials.add(o.material.name)
    if(o.material.transparent) {
      assert(o.material.opacity>0 && o.material.opacity<1)
      transparent.add(o.material.name)
    }
    for(let i=0;i<normal.count;i++) {
      const delta=Math.abs(a.fromBufferAttribute(normal,i).length()-1)
      assert(delta<.001,'Invalid normal at '+obj.name)
      report.maxNormalError=Math.max(report.maxNormalError,delta)
      report.normals++
    }
    for(let i=0;i<idx.count;i+=3) {
      a.fromBufferAttribute(position,idx.getX(i))
      b.fromBufferAttribute(position,idx.getX(i+1))
      c.fromBufferAttribute(position,idx.getX(i+2))
      const area2=b.sub(a).cross(c.sub(a)).lengthSq()
      assert(Number.isFinite(area2),'Invalid coordinate or index at '+obj.name)
      if(!area2) report.zeroArea[obj.name]=(report.zeroArea[obj.name]||0)+1
      report.triangles++
    }
  })
  if(!src) {
    if(obj.name.startsWith('Train_Door_')) {
      assert.equal(applied.length,6)
      report.doors.push(obj.name)
    } else {
      assert(obj.name.startsWith('Train_Step_'),'Unknown node: '+obj.name)
      report.steps.push(obj.name)
    }
    assert.equal(obj.position.lengthSq(),0)
    continue
  }
  assert(applied.every(name=>src.materials.includes(name)))
  for(const slot of src.materials) {
    if(!applied.includes(slot)) report.unusedSourceSlots.push([obj.name,slot])
  }
  if(src.type==='FONT') { report.convertedSigns++; continue }
  if(obj.name==='Enoshima_Town_PolesWires') { report.adjustedSpans++; continue }
  const [x,y,z]=src.bounds
  const ref=[x,z,[-y[1],-y[0]]]
  const box=new Box3().setFromObject(obj,true)
  const min=box.min.toArray(),max=box.max.toArray()
  const delta=Math.max(...ref.flatMap(([lo,hi],i)=>[Math.abs(lo-min[i]),Math.abs(hi-max[i])]))
  assert(delta<.0002,'Source-space bounds mismatch: '+obj.name)
  report.comparedBounds++
  report.maxErrorMetres=Math.max(report.maxErrorMetres,delta)
}
report.activeMaterials=materials.size
report.transparent=[...transparent].sort()
assert.equal(report.triangles,expected.triangles)
assert.equal(report.nodes,expected.meshNodes)
assert.equal(report.activeMaterials,expected.materials)
assert.equal(report.convertedSigns,24)
assert.equal(report.doors.length,8)
assert.equal(report.steps.length,4)
assert.deepEqual(report.unusedSourceSlots,[['Station_Roof_Main','Station_Mat_PlaqueGold']])
writeFileSync(path(validation+'glb-'+tag+'.json'),JSON.stringify(report,null,2)+'\n')
console.log(report)
if (!process.argv.includes('--diagnose')) assert.deepEqual(report.zeroArea,{})
