// Exercise real procedural train geometry without a renderer. The sign planes,
// trim, lining, handrails and bridge are built by the shipped code. Only canvas
// ink operations are inert here. Browser captures check the print textures.
import { registerHooks } from 'node:module'
import { Group } from '../../realtime/node_modules/three/build/three.module.js'
import { openBellows } from '../../realtime/src/world/gangway.ts'

export async function prepareCarriage(world) {
  let removed=0
  world.traverse(mesh=>{
    if(mesh.isMesh && mesh.name.startsWith('Train_Gangway_Bellows'))removed+=openBellows(mesh.geometry)
  })
  // Vite resolves extensionless local imports; limit that behaviour to this
  // one load and to the neighbouring TypeScript modules.
  const hooks=registerHooks({
    resolve(spec,context,next) {
      if(context.parentURL?.includes('/realtime/src/world/') && /^\.\/[a-z-]+$/.test(spec))
        return next(spec+'.ts',context)
      return next(spec,context)
    },
  })
  const original=globalThis.document
  try {
    const {fitCarriages}=await import('../../realtime/src/world/carriage.ts')
    const ink={createLinearGradient:()=>({addColorStop(){}})}
    for(const name of ['save','restore','beginPath','rect','clip','translate','scale','moveTo','lineTo',
      'stroke','closePath','arc','fill','fillRect','fillText'])ink[name]=()=>{}
    globalThis.document={createElement:()=>({getContext:()=>ink})}
    const trim=new Group()
    trim.name='Interior fittings'
    fitCarriages(trim)
    world.add(trim)
    trim.updateWorldMatrix(true,true)
    return {removed,trim}
  } finally {
    hooks.deregister()
    if(original===undefined)delete globalThis.document
    else globalThis.document=original
  }
}
