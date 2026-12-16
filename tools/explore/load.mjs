import { readFile } from 'node:fs/promises'
import { Scene } from '../../realtime/node_modules/three/build/three.module.js'
import { GLTFLoader } from '../../realtime/node_modules/three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from '../../realtime/node_modules/three/examples/jsm/libs/meshopt_decoder.module.js'
import { connectPark, waterline } from '../../realtime/src/world/promenade.ts'
import { reefs, upperCanopy } from '../../realtime/src/world/headland.ts'
import { prepareForest, roofGarden } from '../../realtime/src/explore/forest.ts'
import { buildGround } from '../../realtime/src/explore/ground.ts'
import { addShrineSteps } from '../../realtime/src/explore/shrine.ts'

export async function loadAsset(filename) {
  const asset=new URL('../../realtime/public/assets/'+filename,import.meta.url)
  const data=await readFile(asset)
  const glb=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'')
  return glb.scene
}

export async function load(forest=true,stairs=forest) {
  const world=await loadAsset('ocean.glb')
  const start=performance.now()
  if(forest){connectPark(world);waterline(world)}
  const garden=forest?roofGarden(world):null
  const trees=forest ? prepareForest(world,garden) : null
  if(forest)reefs(world)
  const ground=buildGround(world)
  const shrine=stairs ? addShrineSteps(new Scene(),ground) : null
  if(trees)upperCanopy(world,trees.trees,ground.height,garden.clearance)
  return {trees,ground,world,shrine,ms:performance.now()-start}
}
export function centre(z) {
  const t=Math.max(0,Math.min(1,(z-12.8)/55.2))
  return 1.3-3.2*Math.sin(Math.PI*t)-5.5*t**1.35
}

// Input points for the actual walking motor, separate from the builder.
export function shrineRoute(offset=0) {
  return [[-4.2+offset,68.05],[-4.2+offset,69.12+offset],[3.96+offset,69.12+offset],
    [3.96+offset,70.42+offset],[-4.2+offset,70.42+offset]]
}
