// Lossless EXT_meshopt_compression for the Blender export. No quantization or face reordering.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { MeshoptEncoder } from '../../realtime/node_modules/meshoptimizer/meshopt_encoder.js'
import { MeshoptDecoder } from '../../realtime/node_modules/three/examples/jsm/libs/meshopt_decoder.module.js'
import { GLTFLoader } from '../../realtime/node_modules/three/examples/jsm/loaders/GLTFLoader.js'

const root = fileURLToPath(new URL('../../', import.meta.url))
const tag = process.argv[2] || 'v4'
assert(/^[a-zA-Z0-9_-]+$/.test(tag))
const train=process.argv.includes('--train')
const base = resolve(root, 'exports', 'versions', (train?'shiokaze-':'ocean-') + tag)
const out = resolve(root, 'realtime/public/assets',train?'shiokaze.glb':'ocean.glb')
const ext = 'EXT_meshopt_compression'
const sha = b => createHash('sha256').update(b).digest('hex')
const bytes = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)
const pad = (n, value=0) => Buffer.alloc((4 - n % 4) % 4, value)
const u32 = n => { const b = Buffer.alloc(4); b.writeUInt32LE(n); return b }

function parse(raw) {
  assert.equal(raw.toString('ascii',0,4),'glTF')
  assert.equal(raw.readUInt32LE(4),2)
  assert.equal(raw.readUInt32LE(8),raw.length)
  const end = 20 + raw.readUInt32LE(12)
  assert.equal(raw.toString('ascii',16,20),'JSON')
  assert.equal(raw.toString('ascii',end+4,end+8),'BIN\0')
  return { doc:JSON.parse(raw.toString('utf8',20,end)), bin:raw.subarray(end+8) }
}

function serialize(doc, bin) {
  const json = Buffer.from(JSON.stringify(doc))
  const meta = Buffer.concat([json, pad(json.length,32)])
  return Buffer.concat([Buffer.from('glTF'), u32(2), u32(28+meta.length+bin.length),
    u32(meta.length), Buffer.from('JSON'),meta,u32(bin.length),Buffer.from('BIN\0'),bin])
}

function groupStreams(doc, bin) {
  // Blender emits many small deinterleaved buffer views. Group by semantic and stride
  // to reduce repetitive metadata and the number of JS/Wasm boundary crossings.
  assert(doc.buffers.length===1 && !doc.images && !doc.animations && !doc.skins)
  const source = new Map()
  for (const mesh of doc.meshes) for (const p of mesh.primitives) {
    source.set(p.indices,'INDICES')
    for (const [semantic, index] of Object.entries(p.attributes)) source.set(index,semantic)
  }
  const streams = new Map()
  for (const [i,a] of doc.accessors.entries()) {
    const view = doc.bufferViews[a.bufferView]
    const semantic = source.get(i)
    const stride = view.byteLength/a.count
    const mode = semantic==='INDICES' ? 'INDICES' : 'ATTRIBUTES'
    assert(semantic && !a.byteOffset && !a.sparse && !view.byteStride && view.buffer===0)
    assert(Number.isInteger(stride) && (mode==='INDICES' ? [2,4].includes(stride) : stride%4===0))
    const key = semantic+'/'+stride
    if (!streams.has(key)) streams.set(key,{id:streams.size, mode, stride, target:view.target,
                                           byteLength:0, chunks:[]})
    const group = streams.get(key)
    const offset = view.byteOffset || 0
    group.chunks.push(bin.subarray(offset, offset + view.byteLength))
    a.bufferView = group.id
    a.byteOffset = group.byteLength
    group.byteLength += view.byteLength
  }
  return [...streams.values()]
}

function compress(raw) {
  const {doc,bin} = parse(raw)
  const views = [], parts = []
  let byteOffset=0, physical=0
  for (const s of groupStreams(doc,bin)) {
    const { stride:byteStride, target, mode, byteLength } = s
    const count = byteLength/byteStride
    // INDICES preserves each index exactly. TRIANGLES may rotate a face's three indices.
    const coded = MeshoptEncoder.encodeGltfBuffer(Buffer.concat(s.chunks),count,byteStride,mode,0)
    const description = { buffer:0, byteOffset:physical, byteLength:coded.length, byteStride, count, mode }
    const view = { buffer:1, byteOffset, byteLength, target, extensions:{ [ext]:description } }
    if (mode==='ATTRIBUTES') view.byteStride=byteStride
    views.push(view)
    const padding = pad(coded.length)
    parts.push(coded,padding)
    physical += coded.length+padding.length
    byteOffset += byteLength+pad(byteLength).length
  }
  doc.extensionsUsed = [...(doc.extensionsUsed||[]),ext]
  doc.extensionsRequired = [...(doc.extensionsRequired||[]),ext]
  doc.bufferViews = views
  doc.buffers = [{byteLength:physical},{byteLength:byteOffset,extensions:{[ext]:{fallback:true}}}]
  return serialize(doc,Buffer.concat(parts))
}

function verifyBytes(raw,packed) {
  const original = parse(raw)
  const {doc,bin}=parse(packed)
  for (const key of ['nodes','meshes','materials','scenes']) {
    assert.deepEqual(doc[key],original.doc[key])
  }
  const streams = doc.bufferViews.map(view=>{
    const e=view.extensions[ext], decoded=Buffer.alloc(view.byteLength)
    MeshoptDecoder.decodeGltfBuffer(decoded,e.count,e.byteStride,
      bin.subarray(e.byteOffset,e.byteOffset+e.byteLength),e.mode)
    return decoded
  })
  for (const [i,a] of doc.accessors.entries()) {
    const source=original.doc.bufferViews[original.doc.accessors[i].bufferView]
    const offset=source.byteOffset||0, n=source.byteLength
    const result=streams[a.bufferView].subarray(a.byteOffset,a.byteOffset+n)
    assert(original.bin.subarray(offset,offset+n).equals(result),'Decoded data changed at accessor '+i)
  }
  return {originalViews:original.doc.bufferViews.length, streams:streams.length,
          verifiedAccessors:doc.accessors.length}
}

async function parseTime(data) {
  global.gc?.()
  const buffer=bytes(data)
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const begin=performance.now()
  const {scene}=await loader.parseAsync(buffer,'')
  const elapsed=performance.now()-begin
  let primitives=0, triangles=0
  scene.traverse(o=>{
    if(o.isMesh) {
      primitives++
      triangles+=o.geometry.index.count/3
      assert(o.material.name && o.geometry.attributes.normal)
    }
  })
  if(train){
    for(const prefix of ['body','straps','doorPlus','doorMinus','wheel0','wheel5'])
      assert(scene.children.some(o=>o.name.startsWith(prefix+'__')&&o.geometry.attributes.color),prefix)
    return {ms:Number(elapsed.toFixed(2)),primitives,triangles}
  }
  assert(scene.getObjectByName('Station_Plaque_TextJP'))
  assert(scene.getObjectByName('Train_Door_C1_D1_L')?.children.length===6)
  if(tag!=='v2') for (let i=0;i<4;i++) assert(scene.getObjectByName('Train_Step_'+i))
  return {ms:Number(elapsed.toFixed(2)), primitives, triangles}
}

await Promise.all([MeshoptEncoder.ready,MeshoptDecoder.ready])
const raw = readFileSync(base+'.glb')
const packed = compress(raw)
const report={tag, node:process.version, sourceBytes:raw.length, packedBytes:packed.length,
  beforeSHA256:sha(raw), afterSHA256:sha(packed), ...verifyBytes(raw,packed)}
const path = base+'-meshopt.glb'
if (existsSync(path)) assert(readFileSync(path).equals(packed),'Existing candidate differs. Use a new tag.')
else writeFileSync(path,packed,{flag:'wx'})
if (process.argv.includes('--bench')) {
  const runs = {raw:[],packed:[]}
  const variants={raw,packed}
  const gold = await parseTime(raw)
  await parseTime(packed)
  for(let i=0;i<6;i++) for(const key of (i%2 ? ['packed','raw']:['raw','packed'])) {
    const result=await parseTime(variants[key])
    assert(result.primitives===gold.primitives && result.triangles===gold.triangles)
    runs[key].push(result.ms)
  }
  const median=a=>{const b=[...a].sort((x,y)=>x-y);return Number(((b[2]+b[3])/2).toFixed(2))}
  const timing = { ...report, notes:'GLTFLoader.parseAsync in Node. One warmup per file, alternating order. Excludes disk and GPU.',
    exposeGC:!!global.gc, primitives:gold.primitives, triangles:gold.triangles, ms:runs,
    medianMs:{raw:median(runs.raw),packed:median(runs.packed)} }
  console.log(timing)
  writeFileSync(resolve(root,'validation/blender/meshopt-'+tag+'.json'),JSON.stringify(timing,null,2)+'\n')
} else {
  console.log(report, await parseTime(packed))
}
if (process.argv.includes('--publish')) {
  // Keep an immutable fallback. Never replace a manually edited runtime asset silently.
  if (existsSync(out)) {
    const previous=readFileSync(out)
    const archive=resolve(root,'exports/versions/previous-'+sha(previous).slice(0,12)+'.glb')
    const dir=resolve(root,'exports/versions')
    const known=readdirSync(dir).some(f=> f.endsWith('.glb') && readFileSync(resolve(dir, f)).equals(previous))
    if (!known && !existsSync(archive)) {
      writeFileSync(archive,previous,{flag:'wx'})
    }
  }
  if(!existsSync(out) || !readFileSync(out).equals(packed)) {
    const tmp=resolve(root,'exports','publish-'+process.pid+'.tmp')
    writeFileSync(tmp, packed,{flag:'wx'})
    renameSync(tmp,out)
  }
  assert.equal(sha(readFileSync(out)),report.afterSHA256)
  console.log('Published and verified',report.afterSHA256)
}
