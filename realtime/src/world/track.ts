import type {Group} from 'three'

// Source track centre -0.90 m, Shioden centre -1.34 m. Move the whole
// markers (including lettering) beyond the 2.50 m body + open doors.
// Apply once before computing the waterline and batching the static meshes.
export function alignTrack(model:Group) {
  for(const node of model.children){
    const name=node.userData.name||node.name
    if(!name.startsWith('Track_'))continue
    node.position.z-=.44
    if(/^Track_(WhistleSign|SpeedSign|HalfKmPost|Kilopost)/.test(name))node.position.z-=.65
  }
  model.updateMatrixWorld(true)
}

// Preserve the foot and the sleeper fastenings while lowering the top
// of the rail from 35 cm to the 30 cm wheel contact datum.
export function railHeight(y:number) {
  return y<=.19?y:.19+(y-.19)*(.11/.16)
}
