import { MathUtils, PerspectiveCamera, Vector3 } from 'three'

export type Point = [number, number, number]
export type View = { id: string, name: string, jp: string, eye: Point, aim: Point, fov: number }

// Coordinates in metres, +Y up, +Z inland. FOV is vertical at 16:9.
export const views: View[] = [
  { id: 'platform', name: '海边站台', jp: '海の終着駅', eye:[23.2,3.32,-13.1], aim:[5.6,2.65,.46], fov:34.8 },
  { id: 'train', name: '汐風電鉄', jp: '307 / 357', eye:[16.65,1.91,-5.86], aim:[10,2.14,-1.03], fov:42 },
  { id: 'entrance', name: '木造站房', jp: '駅舎の入口', eye:[3.94,2.09,.39], aim:[2.1,2.73,4.02], fov:63 },
  { id: 'end', name: '轨道尽头', jp: '線路の先', eye:[11.2,2.04,.79], aim:[17.2,1.4,-1.1], fov:54 },
  { id: 'sakura', name: '樱树下', jp: '桜の木陰', eye:[9.46,1.87,3.15], aim:[6,2.93,2.59], fov:68 },
  { id: 'street', name: '仲见世商店街', jp: '仲見世通り', eye:[-2.65,5.88,32.51], aim:[-4.15,7.23,37.35], fov:62 },
  { id: 'island', name: '小岛全景', jp: '春の島', eye:[79,66,-92], aim:[-13.5,3.8,49], fov:39 },
  { id: 'walk', name: '站台漫步', jp: 'ホーム散歩', eye:[5.21,2.16,1.62], aim:[1.55,1.96,1.62], fov:64 }
]
export function frame(camera: PerspectiveCamera, view:View) {
  camera.position.fromArray(view.eye)
  camera.lookAt(...view.aim)
  setLens(camera,view.fov)
}
export function setLens(camera:PerspectiveCamera, fov:number) {
  const ratio = camera.aspect
  const widening = MathUtils.clamp((1.68-ratio)*.65,0,.86)
  // Portrait favours the central subject without fisheye distortion.
  camera.fov = Math.min(91, MathUtils.radToDeg(2*Math.atan(Math.tan(MathUtils.degToRad(fov/2))*(1+widening))))
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
}
const from = new Vector3(), to = new Vector3(), look = new Vector3()
export function interpolate(camera:PerspectiveCamera, a:View, b:View, t:number) {
  camera.position.lerpVectors(from.fromArray(a.eye), to.fromArray(b.eye), t)
  camera.lookAt(look.lerpVectors(from.fromArray(a.aim),to.fromArray(b.aim),t))
  setLens(camera,MathUtils.lerp(a.fov,b.fov,t))
}
